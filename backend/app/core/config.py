from functools import lru_cache
from pathlib import Path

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
