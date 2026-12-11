from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.core.config import async_database_url, settings

engine = create_async_engine(
    async_database_url(settings.database_url),
    pool_pre_ping=True,
)
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False)
