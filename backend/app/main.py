"""FastAPI application entry point."""
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse

from app.api import admin, auth, bookings, events
from app.core.config import settings
from app.core.errors import AppError


def _readable(error: dict) -> str:
    field = ".".join(str(p) for p in error.get("loc", []) if p not in ("body", "query", "path"))
    return f"{field}: {error.get('msg')}" if field else str(error.get("msg"))


def create_app() -> FastAPI:
    app = FastAPI(title="EVENTRA API", version="1.0.0")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Every error response has the same shape: {"detail": "<message>"}
    @app.exception_handler(AppError)
    async def app_error_handler(_: Request, exc: AppError):
        headers = {"WWW-Authenticate": "Bearer"} if exc.status_code == 401 else None
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.message}, headers=headers)

    @app.exception_handler(RequestValidationError)
    async def validation_handler(_: Request, exc: RequestValidationError):
        errors = exc.errors()
        message = _readable(errors[0]) if errors else "Invalid request"
        safe = [{"field": _readable(e).split(":")[0], "message": e.get("msg")} for e in errors]
        return JSONResponse(status_code=422, content={"detail": message, "errors": safe})

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    @app.get("/", include_in_schema=False)
    def root():
        return RedirectResponse(url="/docs")

    app.include_router(auth.router)
    app.include_router(events.router)
    app.include_router(bookings.router)
    app.include_router(admin.router)
    return app


app = create_app()
