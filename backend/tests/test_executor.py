"""Tests for async executor validation, concurrency, timeouts, and readiness gate."""

from __future__ import annotations

import json
import sys

import pytest

from app.services import catalog as catalog_svc
from app.services.executor import (
    ExecutionRuntimeError,
    ExecutionTimeoutError,
    ExecutionValidationError,
    execute_batch,
    execute_runner,
)


@pytest.mark.asyncio
async def test_executor_rejects_trace_over_60() -> None:
    with pytest.raises(ExecutionValidationError, match="exceeds maximum 60"):
        await execute_runner(
            algorithm="quicksort",
            language="python",
            trace_array=list(range(61)),
            allow_unverified=True,
        )


@pytest.mark.asyncio
async def test_executor_rejects_benchmark_over_3000() -> None:
    with pytest.raises(ExecutionValidationError, match="exceeds maximum 3000"):
        await execute_runner(
            algorithm="quicksort",
            language="python",
            trace_array=None,
            benchmark_arrays=[{"size": 3001, "runs": [[1, 2, 3]]}],
            allow_unverified=True,
        )


@pytest.mark.asyncio
async def test_executor_rejects_unverified_algorithm(monkeypatch: pytest.MonkeyPatch) -> None:
    original_load = catalog_svc.load_catalog

    def fake_catalog():
        data = json.loads(json.dumps(original_load()))
        for algo in data["algorithms"]:
            if algo["id"] == "bubble_sort":
                algo["available"] = False
                algo["tested_languages"] = ["python"]
        return data

    monkeypatch.setattr(catalog_svc, "load_catalog", fake_catalog)
    with pytest.raises(ExecutionValidationError, match="unavailable"):
        await execute_runner(
            algorithm="bubble_sort",
            language="python",
            trace_array=[3, 2, 1],
            allow_unverified=False,
        )


@pytest.mark.asyncio
async def test_executor_timeout() -> None:
    with pytest.raises(ExecutionTimeoutError, match="timed out"):
        await execute_runner(
            algorithm="quicksort",
            language="python",
            trace_array=[3, 2, 1],
            timeout_seconds=0.1,
            command_override=[sys.executable, "-c", "import time; time.sleep(2)"],
            allow_unverified=True,
        )


@pytest.mark.asyncio
async def test_executor_nonzero_exit() -> None:
    with pytest.raises(ExecutionRuntimeError, match="failed"):
        await execute_runner(
            algorithm="quicksort",
            language="python",
            trace_array=[3, 2, 1],
            command_override=[sys.executable, "-c", "import sys; sys.stderr.write('boom'); sys.exit(2)"],
            allow_unverified=True,
        )


@pytest.mark.asyncio
async def test_executor_parallel_batch() -> None:
    results = await execute_batch(
        [
            {
                "algorithm": "quicksort",
                "language": lang,
                "trace_array": [5, 1, 4, 2, 3],
                "allow_unverified": True,
            }
            for lang in ["python", "javascript", "go", "rust", "cpp", "java"]
        ]
    )
    assert len(results) == 6
    assert all(r["result"] == [1, 2, 3, 4, 5] for r in results)
