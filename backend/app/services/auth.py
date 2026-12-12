"""GitHub OAuth and JWT session utilities using httpx and PyJWT."""

from __future__ import annotations

import secrets
import uuid
from datetime import UTC, datetime, timedelta
from typing import Annotated, Any
from urllib.parse import urlencode

import httpx
import jwt
from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.db.session import get_db
from app.models import User

GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize"
GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token"
GITHUB_USER_URL = "https://api.github.com/user"


def create_oauth_state_token() -> tuple[str, str]:
    """Return (raw_state, signed_state_jwt) for CSRF-safe OAuth state cookie."""
    nonce = secrets.token_urlsafe(24)
    now = datetime.now(UTC)
    payload = {
        "purpose": "github_oauth_state",
        "nonce": nonce,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=10)).timestamp()),
    }
    signed = jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)
    return nonce, signed


def verify_oauth_state_token(state_param: str | None, state_cookie: str | None) -> bool:
    if not state_param or not state_cookie:
        return False
    try:
        decoded = jwt.decode(
            state_cookie,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm],
        )
    except jwt.PyJWTError:
        return False
    if decoded.get("purpose") != "github_oauth_state":
        return False
    return secrets.compare_digest(str(decoded.get("nonce", "")), state_param)


def build_github_authorize_url(state: str) -> str:
    params = {
        "client_id": settings.github_client_id,
        "redirect_uri": settings.github_redirect_uri,
        "scope": "read:user",
        "state": state,
    }
    return f"{GITHUB_AUTHORIZE_URL}?{urlencode(params)}"


def create_session_jwt(user_id: uuid.UUID, username: str) -> str:
    now = datetime.now(UTC)
    payload = {
        "sub": str(user_id),
        "username": username,
        "purpose": "session",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(seconds=settings.jwt_ttl_seconds)).timestamp()),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_session_jwt(token: str) -> dict[str, Any] | None:
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm],
        )
    except jwt.PyJWTError:
        return None
    if payload.get("purpose") != "session" or not payload.get("sub"):
        return None
    return payload


async def exchange_github_code(
    code: str,
    http_client: httpx.AsyncClient | None = None,
) -> dict[str, Any]:
    """Exchange OAuth authorization code for GitHub user profile."""
    owns_client = http_client is None
    client = http_client or httpx.AsyncClient(timeout=10.0)
    try:
        token_resp = await client.post(
            GITHUB_TOKEN_URL,
            headers={"Accept": "application/json"},
            data={
                "client_id": settings.github_client_id,
                "client_secret": settings.github_client_secret,
                "code": code,
                "redirect_uri": settings.github_redirect_uri,
            },
        )
        token_resp.raise_for_status()
        token_data = token_resp.json()
        access_token = token_data.get("access_token")
        if not access_token:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="GitHub OAuth token exchange failed",
            )

        user_resp = await client.get(
            GITHUB_USER_URL,
            headers={
                "Authorization": f"Bearer {access_token}",
                "Accept": "application/vnd.github+json",
            },
        )
        user_resp.raise_for_status()
        return user_resp.json()
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"GitHub OAuth request failed: {exc}",
        ) from exc
    finally:
        if owns_client:
            await client.aclose()


async def upsert_github_user(session: AsyncSession, profile: dict[str, Any]) -> User:
    github_id = int(profile["id"])
    username = str(profile["login"])
    display_name = profile.get("name") or username
    avatar_url = profile.get("avatar_url")

    result = await session.execute(select(User).where(User.github_id == github_id))
    user = result.scalar_one_or_none()
    if user is None:
        user = User(
            github_id=github_id,
            username=username,
            display_name=display_name,
            avatar_url=avatar_url,
        )
        session.add(user)
    else:
        user.username = username
        user.display_name = display_name
        user.avatar_url = avatar_url
    await session.commit()
    await session.refresh(user)
    return user


async def get_optional_current_user(
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> User | None:
    token = request.cookies.get(settings.session_cookie_name)
    if not token:
        return None
    payload = decode_session_jwt(token)
    if not payload:
        return None
    try:
        user_uuid = uuid.UUID(str(payload["sub"]))
    except ValueError:
        return None
    result = await db.execute(select(User).where(User.id == user_uuid))
    return result.scalar_one_or_none()


async def get_required_current_user(
    user: Annotated[User | None, Depends(get_optional_current_user)],
) -> User:
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )
    return user
