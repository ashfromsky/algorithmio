"""Pytest configuration and shared fixtures."""

from __future__ import annotations

import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import delete

from app.main import app
from app.models import Comparison, User


@pytest_asyncio.fixture
async def api_client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        yield client


@pytest_asyncio.fixture
async def clean_db():
    from app.db.session import AsyncSessionLocal

    async with AsyncSessionLocal() as session:
        await session.execute(delete(Comparison))
        await session.execute(delete(User))
        await session.commit()
    yield
    async with AsyncSessionLocal() as session:
        await session.execute(delete(Comparison))
        await session.execute(delete(User))
        await session.commit()
