from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated, Any

from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse
from sqlalchemy import desc, select, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.db.session import engine, get_db
from app.models import Comparison, User, generate_comparison_id
from app.schemas.auth import LogoutResponse, UserResponse
from app.schemas.catalog import (
    AlgorithmCatalogItem,
    AlgorithmSourceBundle,
    CatalogResponse,
    ComplexityInfo,
    LanguageInfo,
    UpstreamInfo,
)
from app.schemas.compare import (
    CompareRequest,
    CompareResponse,
    ComparisonHistoryResponse,
    ComparisonRecord,
    CreateComparisonRequest,
)
from app.services.auth import (
    build_github_authorize_url,
    create_oauth_state_token,
    create_session_jwt,
    exchange_github_code,
    get_optional_current_user,
    get_required_current_user,
    upsert_github_user,
    verify_oauth_state_token,
)
from app.services.catalog import (
    LANGUAGE_FILES,
    get_source_bundle,
    is_algorithm_available,
    load_catalog,
)
from app.services.compare import run_comparison
from app.services.executor import (
    ExecutionRuntimeError,
    ExecutionTimeoutError,
    ExecutionValidationError,
)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    yield
    await engine.dispose()


app = FastAPI(title="Algorithmio API", version="0.2.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _comparison_to_record(row: Comparison) -> ComparisonRecord:
    return ComparisonRecord(
        id=row.id,
        user_id=str(row.user_id) if row.user_id else None,
        config=row.config,
        summary=row.summary,
        created_at=row.created_at,
        share_path=f"/?c={row.id}",
    )


def _user_to_response(user: User) -> UserResponse:
    return UserResponse(
        id=str(user.id),
        github_id=user.github_id,
        username=user.username,
        display_name=user.display_name,
        avatar_url=user.avatar_url,
        created_at=user.created_at,
    )


@app.get("/api/health", tags=["health"])
async def health() -> JSONResponse:
    try:
        async with engine.connect() as connection:
            await connection.execute(text("SELECT 1"))
    except (SQLAlchemyError, OSError):
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={"status": "error", "database": "unavailable"},
        )
    return JSONResponse(content={"status": "ok"})


@app.get("/api/algorithms", response_model=CatalogResponse, tags=["catalog"])
async def list_algorithms() -> CatalogResponse:
    catalog = load_catalog()
    languages = [
        LanguageInfo(id=lang_id, label=meta["label"], filename=meta["filename"])
        for lang_id, meta in LANGUAGE_FILES.items()
    ]
    items: list[AlgorithmCatalogItem] = []
    for raw in catalog.get("algorithms", []):
        algo_id = str(raw["id"])
        available = is_algorithm_available(algo_id)
        bundle_raw = get_source_bundle(algo_id) if available else {}
        sources = {
            lang: AlgorithmSourceBundle(**info)
            for lang, info in bundle_raw.items()
        }
        items.append(
            AlgorithmCatalogItem(
                id=algo_id,
                name=str(raw["name"]),
                category=str(raw["category"]),
                complexity=ComplexityInfo(**raw["complexity"]),
                description=str(raw.get("description", "")),
                upstream=UpstreamInfo(**raw["upstream"]),
                implemented_languages=list(raw.get("implemented_languages", [])),
                tested_languages=list(raw.get("tested_languages", [])),
                missing_languages=list(raw.get("missing_languages", [])),
                available=available,
                sources=sources,
            )
        )
    return CatalogResponse(
        schema_version=int(catalog.get("schema_version", 1)),
        synced_at=catalog.get("synced_at"),
        categories=list(catalog.get("categories", ["sorting", "searching"])),
        languages=languages,
        algorithms=items,
    )


@app.post("/api/compare", response_model=CompareResponse, tags=["compare"])
async def compare(request: CompareRequest) -> CompareResponse:
    try:
        return await run_comparison(request)
    except ExecutionValidationError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
    except ExecutionTimeoutError as exc:
        raise HTTPException(status_code=status.HTTP_504_GATEWAY_TIMEOUT, detail=str(exc)) from exc
    except ExecutionRuntimeError as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)) from exc


@app.post("/api/comparisons", response_model=ComparisonRecord, status_code=status.HTTP_201_CREATED, tags=["comparisons"])
async def create_comparison(
    payload: CreateComparisonRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User | None, Depends(get_optional_current_user)],
) -> ComparisonRecord:
    summary: dict[str, Any]
    if payload.summary is not None:
        summary = payload.summary
    else:
        try:
            compare_req = CompareRequest.model_validate(payload.config)
            compare_res = await run_comparison(compare_req)
        except ExecutionValidationError as exc:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
        except ExecutionTimeoutError as exc:
            raise HTTPException(status_code=status.HTTP_504_GATEWAY_TIMEOUT, detail=str(exc)) from exc
        except ExecutionRuntimeError as exc:
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)) from exc
        summary = compare_res.model_dump(mode="json")

    comparison = Comparison(
        id=generate_comparison_id(),
        user_id=current_user.id if current_user else None,
        config=payload.config,
        summary=summary,
    )
    db.add(comparison)
    await db.commit()
    await db.refresh(comparison)
    return _comparison_to_record(comparison)


@app.get("/api/comparisons/{comparison_id}", response_model=ComparisonRecord, tags=["comparisons"])
async def get_comparison(
    comparison_id: str,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ComparisonRecord:
    result = await db.execute(select(Comparison).where(Comparison.id == comparison_id))
    row = result.scalar_one_or_none()
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comparison not found")
    return _comparison_to_record(row)


@app.get("/api/me/comparisons", response_model=ComparisonHistoryResponse, tags=["comparisons"])
async def list_my_comparisons(
    current_user: Annotated[User, Depends(get_required_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ComparisonHistoryResponse:
    stmt = (
        select(Comparison)
        .where(Comparison.user_id == current_user.id)
        .order_by(desc(Comparison.created_at))
        .limit(10)
    )
    rows = (await db.execute(stmt)).scalars().all()
    return ComparisonHistoryResponse(items=[_comparison_to_record(r) for r in rows])


@app.get("/api/auth/github", tags=["auth"])
async def github_login() -> RedirectResponse:
    if not settings.github_client_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GitHub OAuth is not configured on the server",
        )
    nonce, signed_state = create_oauth_state_token()
    redirect_url = build_github_authorize_url(nonce)
    response = RedirectResponse(url=redirect_url, status_code=status.HTTP_302_FOUND)
    response.set_cookie(
        key=settings.oauth_state_cookie_name,
        value=signed_state,
        max_age=600,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        path="/",
    )
    return response


@app.get("/api/auth/github/callback", tags=["auth"])
async def github_callback(
    request: Request,
    code: Annotated[str, Query(min_length=1)],
    state: Annotated[str, Query(min_length=1)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> RedirectResponse:
    state_cookie = request.cookies.get(settings.oauth_state_cookie_name)
    if not verify_oauth_state_token(state, state_cookie):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OAuth state",
        )
    if not settings.github_client_id or not settings.github_client_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GitHub OAuth is not configured on the server",
        )

    profile = await exchange_github_code(code)
    user = await upsert_github_user(db, profile)
    session_jwt = create_session_jwt(user.id, user.username)

    response = RedirectResponse(url=settings.frontend_url, status_code=status.HTTP_302_FOUND)
    response.set_cookie(
        key=settings.session_cookie_name,
        value=session_jwt,
        max_age=settings.jwt_ttl_seconds,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        path="/",
    )
    response.delete_cookie(
        key=settings.oauth_state_cookie_name,
        path="/",
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
    )
    return response


@app.get("/api/auth/me", response_model=UserResponse, tags=["auth"])
async def auth_me(
    current_user: Annotated[User, Depends(get_required_current_user)],
) -> UserResponse:
    return _user_to_response(current_user)


@app.post("/api/auth/logout", response_model=LogoutResponse, tags=["auth"])
async def auth_logout(response: Response) -> LogoutResponse:
    response.delete_cookie(
        key=settings.session_cookie_name,
        path="/",
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
    )
    return LogoutResponse(ok=True)
