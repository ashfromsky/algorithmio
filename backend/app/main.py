from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.core.config import settings
from app.db.session import engine
from app.schemas.compare import (
    BenchmarkPoint,
    CompareRequest,
    CompareResponse,
    RunResult,
    TraceStep,
)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    yield
    await engine.dispose()


app = FastAPI(title="Algorithmio API", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", tags=["health"])
async def health() -> dict[str, str]:
    async with engine.connect() as connection:
        await connection.execute(text("SELECT 1"))
    return {"status": "ok"}


@app.post("/api/compare", response_model=CompareResponse, tags=["compare"])
async def compare(request: CompareRequest) -> CompareResponse:
    return CompareResponse(
        runs=[
            RunResult(
                algorithm=algorithm,
                language="python",
                duration_ms=0.12,
                result=[1, 2, 3],
                trace=[TraceStep(sequence=0, operation="placeholder", indices=[])],
            )
            for algorithm in request.algorithms
        ],
        benchmarks=[
            BenchmarkPoint(
                algorithm=algorithm,
                input_size=len(request.values),
                duration_ms=0.12,
            )
            for algorithm in request.algorithms
        ],
    )
