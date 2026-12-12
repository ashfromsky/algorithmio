"""Async multi-language subprocess executor using asyncio.create_subprocess_exec."""

from __future__ import annotations

import asyncio
import json
import sys
from pathlib import Path
from typing import Any

from app.core.config import settings
from app.services.catalog import (
    LANGUAGE_FILES,
    is_algorithm_available,
    resolve_code_ref_line,
)
from app.services.generator import MAX_BENCHMARK_SIZE, MAX_TRACE_SIZE

REPO_ROOT = Path(__file__).resolve().parents[3]
RUNNERS_DIR = REPO_ROOT / "backend" / "runners"
BIN_DIR = RUNNERS_DIR / "bin"
ALT_BIN_DIR = REPO_ROOT / "backend" / "bin"


class ExecutionValidationError(ValueError):
    """Raised when execution inputs fail validation or readiness checks."""


class ExecutionTimeoutError(TimeoutError):
    """Raised when a language runner exceeds the configured timeout."""


class ExecutionRuntimeError(RuntimeError):
    """Raised when a language runner exits non-zero or returns malformed output."""


def _resolve_binary(name: str) -> Path:
    candidate = BIN_DIR / name
    if candidate.exists():
        return candidate
    alt = ALT_BIN_DIR / name
    if alt.exists():
        return alt
    return candidate


def _resolve_java_cp() -> Path:
    candidate = BIN_DIR / "java"
    if candidate.exists():
        return candidate
    alt = ALT_BIN_DIR / "java"
    if alt.exists():
        return alt
    return candidate


def build_runner_command(language: str) -> list[str]:
    if language == "python":
        return [sys.executable, str(RUNNERS_DIR / "runner.py")]
    if language == "javascript":
        return ["node", str(RUNNERS_DIR / "runner.mjs")]
    if language == "go":
        return [str(_resolve_binary("runner_go"))]
    if language == "rust":
        return [str(_resolve_binary("runner_rust"))]
    if language == "cpp":
        return [str(_resolve_binary("runner_cpp"))]
    if language == "java":
        return ["java", "-cp", str(_resolve_java_cp()), "Runner"]
    raise ExecutionValidationError(f"Unsupported language: {language}")


_semaphore: asyncio.Semaphore | None = None
_semaphore_loop: asyncio.AbstractEventLoop | None = None


def _get_semaphore() -> asyncio.Semaphore:
    global _semaphore, _semaphore_loop
    loop = asyncio.get_running_loop()
    if _semaphore is None or _semaphore_loop is not loop:
        _semaphore = asyncio.Semaphore(settings.executor_max_concurrency)
        _semaphore_loop = loop
    return _semaphore


def validate_execution_request(
    *,
    algorithm: str,
    language: str,
    trace_array: list[int] | None,
    benchmark_arrays: list[dict[str, Any]] | None,
    allow_unverified: bool = False,
) -> None:
    if language not in LANGUAGE_FILES:
        raise ExecutionValidationError(f"Unsupported language: {language}")
    if not allow_unverified and not is_algorithm_available(algorithm):
        raise ExecutionValidationError(
            f"Algorithm '{algorithm}' is unavailable or has not passed 6-language verification"
        )
    if trace_array is not None and len(trace_array) > MAX_TRACE_SIZE:
        raise ExecutionValidationError(
            f"Trace array length {len(trace_array)} exceeds maximum {MAX_TRACE_SIZE}"
        )
    if benchmark_arrays:
        for entry in benchmark_arrays:
            size = int(entry.get("size", 0))
            if size < 0 or size > MAX_BENCHMARK_SIZE:
                raise ExecutionValidationError(
                    f"Benchmark size {size} exceeds maximum {MAX_BENCHMARK_SIZE}"
                )
            for run in entry.get("runs", []):
                if len(run) > MAX_BENCHMARK_SIZE:
                    raise ExecutionValidationError(
                        f"Benchmark run length {len(run)} exceeds maximum {MAX_BENCHMARK_SIZE}"
                    )


async def execute_runner(
    *,
    algorithm: str,
    language: str,
    options: dict[str, Any] | None = None,
    trace_array: list[int] | None = None,
    benchmark_arrays: list[dict[str, Any]] | None = None,
    seed: int = 42,
    distribution: str = "random",
    timeout_seconds: float | None = None,
    command_override: list[str] | None = None,
    allow_unverified: bool = False,
) -> dict[str, Any]:
    validate_execution_request(
        algorithm=algorithm,
        language=language,
        trace_array=trace_array,
        benchmark_arrays=benchmark_arrays,
        allow_unverified=allow_unverified,
    )

    cmd = command_override or build_runner_command(language)
    if not command_override and language in {"go", "rust", "cpp"} and not Path(cmd[0]).exists():
        raise ExecutionRuntimeError(
            f"Compiled runner binary not found for {language}: {cmd[0]}. Run `make build-runners`."
        )
    if not command_override and language == "java" and not (Path(cmd[2]) / "Runner.class").exists():
        raise ExecutionRuntimeError(
            f"Compiled Java runner classes not found in {cmd[2]}. Run `make build-runners`."
        )

    payload = json.dumps(
        {
            "algorithm": algorithm,
            "options": options or {},
            "trace_array": trace_array,
            "benchmark_arrays": benchmark_arrays or [],
            "seed": seed,
            "distribution": distribution,
        }
    ).encode("utf-8")

    timeout = timeout_seconds if timeout_seconds is not None else settings.executor_timeout_seconds

    async with _get_semaphore():
        proc = await asyncio.create_subprocess_exec(
            *cmd,
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        try:
            stdout_bytes, stderr_bytes = await asyncio.wait_for(
                proc.communicate(payload),
                timeout=timeout,
            )
        except TimeoutError as exc:
            proc.kill()
            await proc.wait()
            raise ExecutionTimeoutError(
                f"Runner '{language}' timed out after {timeout:.2f}s for algorithm '{algorithm}'"
            ) from exc

    if proc.returncode != 0:
        err_msg = stderr_bytes.decode("utf-8", errors="replace").strip()
        raise ExecutionRuntimeError(
            f"Runner '{language}' failed (exit {proc.returncode}): {err_msg or 'unknown error'}"
        )

    try:
        parsed: dict[str, Any] = json.loads(stdout_bytes.decode("utf-8"))
    except json.JSONDecodeError as exc:
        raise ExecutionRuntimeError(
            f"Runner '{language}' returned malformed JSON: {exc}"
        ) from exc

    for step in parsed.get("trace", []):
        code_ref = step.get("code_ref", "")
        step["line"] = resolve_code_ref_line(algorithm, language, code_ref)

    return parsed


async def execute_batch(tasks: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return await asyncio.gather(*(execute_runner(**task) for task in tasks))
