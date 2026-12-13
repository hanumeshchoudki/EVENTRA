"""Application settings loaded from environment variables (.env supported)."""
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import field_validator


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://eventra:eventra@localhost:5433/eventra"
    jwt_secret: str = "dev-only-secret-change-me"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 120
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,https://eventra-iota-one.vercel.app,https://eventra-fullstack.vercel.app"
    admin_email: str = "admin@eventra.dev"
    admin_password: str = "Admin@12345"

    @field_validator("database_url")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        if value.startswith("postgres://"):
            return value.replace("postgres://", "postgresql+psycopg://", 1)
        if value.startswith("postgresql://"):
            return value.replace("postgresql://", "postgresql+psycopg://", 1)
        return value

    @property
    def cors_origin_list(self) -> list[str]:
        origins = {o.strip() for o in self.cors_origins.split(",") if o.strip()}
        origins.update({
            "https://eventra-iota-one.vercel.app",
            "https://eventra-fullstack.vercel.app",
        })
        return sorted(origins)


settings = Settings()
