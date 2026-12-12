from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL, make_url

root_dir = Path(__file__).resolve().parents[3]
env_file = root_dir / ".env" if (root_dir / ".env").exists() else root_dir / ".env.local"


def async_database_url(value: str) -> URL:
    url = make_url(value)
    if url.drivername in {"postgres", "postgresql"}:
        return url.set(drivername="postgresql+psycopg")
    return url


class Settings(BaseSettings):
    database_url: str = (
        "postgresql+psycopg://algorithmio:algorithmio@localhost:5432/algorithmio"
    )
    database_url_unpooled: str | None = None
    cors_origins: list[str] = ["http://localhost:5173"]

    # Execution engine
    executor_max_concurrency: int = 6
    executor_timeout_seconds: float = 15.0

    # GitHub OAuth & JWT sessions
    github_client_id: str = ""
    github_client_secret: str = ""
    github_redirect_uri: str = "http://localhost:8000/api/auth/github/callback"
    frontend_url: str = "http://localhost:5173"
    jwt_secret: str = "dev-insecure-change-me-in-production"
    jwt_algorithm: str = "HS256"
    jwt_ttl_seconds: int = 60 * 60 * 24 * 7
    session_cookie_name: str = "algorithmio_session"
    oauth_state_cookie_name: str = "algorithmio_oauth_state"
    cookie_secure: bool = False
    cookie_samesite: Literal["lax", "strict", "none"] = "lax"

    model_config = SettingsConfigDict(
        env_file=env_file,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def migration_database_url(self) -> str:
        return self.database_url_unpooled or self.database_url


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
