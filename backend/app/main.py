import os

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.auth import router as auth_router
from app.db import make_session_factory


def error(code: str, message: str, status: int, details=None) -> JSONResponse:
    body = {"error": {"code": code, "message": message}}
    if details is not None:
        body["error"]["details"] = details
    return JSONResponse(status_code=status, content=body)


def create_app(database_url: str | None = None) -> FastAPI:
    app = FastAPI(title="CodeMentor AI API", version="v1")
    # ponytail: sqlite file default for local dev; production sets DATABASE_URL
    # to Neon Postgres. Same models both ways.
    app.state.session_factory = make_session_factory(
        database_url or os.getenv("DATABASE_URL", "sqlite:///./codementor.db")
    )
    # Web (cookie) and Expo web origins only; native mobile sends no Origin.
    # Production sets CORS_ORIGINS to the deployed web origin, never "*"
    # because credentials are allowed.
    origins = os.getenv(
        "CORS_ORIGINS", "http://localhost:3000,http://localhost:8081"
    ).split(",")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[o.strip() for o in origins if o.strip()],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(StarletteHTTPException)
    async def http_error(_: Request, exc: StarletteHTTPException):
        code = {401: "unauthorized", 403: "forbidden", 404: "not_found", 409: "conflict", 429: "rate_limited"}.get(exc.status_code, "http_error")
        return error(code, str(exc.detail), exc.status_code)

    @app.exception_handler(RequestValidationError)
    async def validation_error(_: Request, exc: RequestValidationError):
        # ponytail: field paths only, never echo submitted values (may hold secrets)
        details = [{"field": ".".join(str(p) for p in e["loc"]), "issue": e["msg"]} for e in exc.errors()]
        return error("validation_error", "Request validation failed.", 422, details)

    @app.get("/health")
    def health():
        return {"status": "ok", "service": "codementor-api", "version": "v1"}

    app.include_router(auth_router)
    return app


app = create_app()
