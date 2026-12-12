from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel


class UserResponse(BaseModel):
    id: str
    github_id: int
    username: str
    display_name: str | None = None
    avatar_url: str | None = None
    created_at: datetime


class LogoutResponse(BaseModel):
    ok: bool = True
