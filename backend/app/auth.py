import base64
import hashlib
import hmac
import os
import re
import secrets
import uuid
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session as DbSession

from app.db import Allowance, Session, User, utcnow

router = APIRouter(prefix="/v1/auth", tags=["auth"])

SESSION_DAYS = 30
COOKIE = "codementor_session"
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


# Password hashing: stdlib scrypt, no extra dependency. Format carries its
# parameters so cost can rise later without breaking stored hashes.
def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)
    return "scrypt$16384$8$1${}${}".format(
        base64.b64encode(salt).decode(), base64.b64encode(digest).decode()
    )


def verify_password(password: str, stored: str) -> bool:
    try:
        _, n, r, p, salt_b64, digest_b64 = stored.split("$")
        digest = hashlib.scrypt(
            password.encode(),
            salt=base64.b64decode(salt_b64),
            n=int(n),
            r=int(r),
            p=int(p),
        )
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(digest, base64.b64decode(digest_b64))


# Verified against when the email is unknown, so login timing does not
# reveal whether an account exists.
_DUMMY_HASH = hash_password(secrets.token_urlsafe(16))


class Credentials(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: str = Field(max_length=320)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        value = value.strip().lower()
        if not EMAIL_RE.match(value):
            raise ValueError("invalid email address")
        return value


class Signup(Credentials):
    display_name: str = Field(default="", max_length=120)


def get_db(request: Request):
    with request.app.state.session_factory() as db:
        yield db


def _issue_session(db: DbSession, user: User, response: Response) -> str:
    token = secrets.token_urlsafe(32)
    db.add(
        Session(
            id=str(uuid.uuid4()),
            user_id=user.id,
            token_hash=hashlib.sha256(token.encode()).hexdigest(),
            expires_at=utcnow() + timedelta(days=SESSION_DAYS),
        )
    )
    db.commit()
    response.set_cookie(
        COOKIE,
        token,
        max_age=SESSION_DAYS * 24 * 3600,
        httponly=True,
        samesite="lax",
        # Secure in production (HTTPS); local http dev sets COOKIE_SECURE=0.
        secure=os.getenv("COOKIE_SECURE", "1") == "1",
        path="/",
    )
    return token


def _payload(db: DbSession, user: User, token: str | None = None) -> dict:
    allowance = db.get(Allowance, user.id)
    body = {
        "user": {
            "id": user.id,
            "email": user.email,
            "display_name": user.display_name,
            "plan": user.plan,
        },
        "allowance": {
            "questions_used": allowance.questions_used,
            "diagrams_used": allowance.diagrams_used,
            "sandbox_runs_used": allowance.sandbox_runs_used,
            "credit_balance": allowance.credit_balance,
            "rolled_credit_balance": allowance.rolled_credit_balance,
        },
    }
    if token is not None:
        # Bearer token for mobile; web uses the httpOnly cookie. Same session row.
        body["token"] = token
    return body


def current_user(request: Request, db: DbSession = Depends(get_db)) -> User:
    header = request.headers.get("authorization", "")
    token = header.removeprefix("Bearer ").strip() if header.startswith("Bearer ") else ""
    token = token or request.cookies.get(COOKIE, "")
    if not token:
        raise HTTPException(401, "Not signed in.")
    session = db.scalar(
        select(Session).where(
            Session.token_hash == hashlib.sha256(token.encode()).hexdigest()
        )
    )
    if session is None or session.expires_at.replace(tzinfo=utcnow().tzinfo) < utcnow():
        raise HTTPException(401, "Session expired. Sign in again.")
    user = db.get(User, session.user_id)
    if user is None:
        raise HTTPException(401, "Not signed in.")
    request.state.session_id = session.id
    return user


@router.post("/signup", status_code=201)
def signup(body: Signup, response: Response, db: DbSession = Depends(get_db)):
    if db.scalar(select(User).where(User.email == body.email)):
        raise HTTPException(409, "An account with this email already exists.")
    user = User(
        id=str(uuid.uuid4()),
        email=body.email,
        password_hash=hash_password(body.password),
        display_name=body.display_name.strip(),
    )
    db.add(user)
    db.add(Allowance(user_id=user.id))
    db.commit()
    return _payload(db, user, _issue_session(db, user, response))


@router.post("/login")
def login(body: Credentials, response: Response, db: DbSession = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email))
    ok = verify_password(body.password, user.password_hash if user else _DUMMY_HASH)
    if user is None or not ok:
        raise HTTPException(401, "Email or password is incorrect.")
    return _payload(db, user, _issue_session(db, user, response))


@router.post("/logout", status_code=204)
def logout(
    request: Request,
    response: Response,
    user: User = Depends(current_user),
    db: DbSession = Depends(get_db),
):
    session = db.get(Session, request.state.session_id)
    if session is not None:
        db.delete(session)
        db.commit()
    response.delete_cookie(COOKIE, path="/")
    response.status_code = 204
    return response


@router.get("/me")
def me(user: User = Depends(current_user), db: DbSession = Depends(get_db)):
    return _payload(db, user)
