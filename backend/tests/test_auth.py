import sqlite3

import pytest
from fastapi.testclient import TestClient

from app.main import create_app

EMAIL = "student@example.com"
PASSWORD = "correct horse battery"


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("COOKIE_SECURE", "0")  # test client is http, prod is https
    db = tmp_path / "test.db"
    c = TestClient(create_app(f"sqlite:///{db}"))
    c.db_path = db
    return c


def signup(client, email=EMAIL, password=PASSWORD):
    return client.post(
        "/v1/auth/signup",
        json={"email": email, "password": password, "display_name": "Student"},
    )


def test_signup_creates_free_user_with_allowance_seam(client):
    r = signup(client)
    assert r.status_code == 201
    body = r.json()
    assert body["user"]["email"] == EMAIL
    assert body["user"]["plan"] == "free"
    assert body["allowance"] == {
        "questions_used": 0,
        "diagrams_used": 0,
        "sandbox_runs_used": 0,
        "credit_balance": 100,
        "rolled_credit_balance": 0,
    }
    assert body["token"]
    assert PASSWORD not in r.text
    assert "httponly" in r.headers["set-cookie"].lower()


def test_signup_duplicate_email_conflict_case_insensitive(client):
    assert signup(client).status_code == 201
    r = signup(client, email="STUDENT@example.com")
    assert r.status_code == 409
    assert r.json()["error"]["code"] == "conflict"


def test_login_and_me_with_bearer_and_cookie(client):
    signup(client)
    r = client.post("/v1/auth/login", json={"email": EMAIL, "password": PASSWORD})
    assert r.status_code == 200
    token = r.json()["token"]

    bearer = TestClient(client.app)
    me = bearer.get("/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["user"]["email"] == EMAIL

    # cookie set by login on the original client also authenticates
    assert client.get("/v1/auth/me").status_code == 200


def test_wrong_password_and_unknown_email_same_generic_401(client):
    signup(client)
    wrong = client.post(
        "/v1/auth/login", json={"email": EMAIL, "password": "wrong password"}
    )
    unknown = client.post(
        "/v1/auth/login", json={"email": "nobody@example.com", "password": PASSWORD}
    )
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def test_me_blocked_when_logged_out(client):
    r = client.get("/v1/auth/me")
    assert r.status_code == 401
    assert r.json()["error"]["code"] == "unauthorized"


def test_logout_revokes_session(client):
    token = signup(client).json()["token"]
    headers = {"Authorization": f"Bearer {token}"}
    assert client.post("/v1/auth/logout", headers=headers).status_code == 204
    assert client.get("/v1/auth/me", headers=headers).status_code == 401


def test_validation_errors_use_contract_and_never_echo_password(client):
    r = client.post(
        "/v1/auth/signup", json={"email": "not-an-email", "password": "short"}
    )
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "validation_error"
    assert "short" not in r.text

    r = client.post(
        "/v1/auth/signup",
        json={"email": EMAIL, "password": PASSWORD, "plan": "premium"},
    )
    assert r.status_code == 422  # unknown fields rejected, plan cannot be self-set


def test_password_and_session_token_stored_hashed(client):
    token = signup(client).json()["token"]
    con = sqlite3.connect(client.db_path)
    (password_hash,) = con.execute("select password_hash from users").fetchone()
    (token_hash,) = con.execute("select token_hash from sessions").fetchone()
    assert password_hash.startswith("scrypt$")
    assert PASSWORD not in password_hash
    assert token_hash != token
    assert token not in token_hash
