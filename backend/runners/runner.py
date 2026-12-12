#!/usr/bin/env python3
"""Unified JSON stdin/stdout runner for Python algorithm implementations."""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
IMPL_DIR = REPO_ROOT / "backend" / "algorithms" / "implementations" / "python"
sys.path.insert(0, str(IMPL_DIR))

from algorithms import SEARCH_ALGORITHMS, SORT_ALGORITHMS  # noqa: E402


def _noop_emit(_op: str, _ref: str, _indices: list[int], _val: int | None) -> None:
    pass


def main() -> int:
    raw = sys.stdin.read()
    if not raw.strip():
        sys.stderr.write("Empty stdin payload\n")
        return 1
    payload = json.loads(raw)

    algorithm = payload["algorithm"]
    options = payload.get("options") or {}
    target = int(options.get("target", 0) or 0)
    trace_array = payload.get("trace_array")
    benchmark_arrays = payload.get("benchmark_arrays") or []

    is_sort = algorithm in SORT_ALGORITHMS
    is_search = algorithm in SEARCH_ALGORITHMS
    if not is_sort and not is_search:
        sys.stderr.write(f"Unsupported algorithm: {algorithm}\n")
        return 1

    result: list[int] = []
    comparisons = 0
    swaps = 0
    trace: list[dict[str, object]] = []

    if trace_array is not None:
        arr = [int(x) for x in trace_array]

        def emit(op: str, code_ref: str, indices: list[int], value: int | None) -> None:
            step: dict[str, object] = {
                "sequence": len(trace),
                "operation": op,
                "code_ref": code_ref,
                "indices": indices,
            }
            if value is not None:
                step["value"] = value
            trace.append(step)

        if is_sort:
            trace_fn, _ = SORT_ALGORITHMS[algorithm]
            result, comparisons, swaps = trace_fn(arr, emit)
        else:
            trace_fn, _ = SEARCH_ALGORITHMS[algorithm]
            result, comparisons, swaps = trace_fn(arr, target, emit)

    benchmarks: list[dict[str, object]] = []
    if benchmark_arrays:
        if is_sort:
            trace_fn, bench_fn = SORT_ALGORITHMS[algorithm]
            for entry in benchmark_arrays:
                size = int(entry["size"])
                runs = [[int(x) for x in r] for r in entry["runs"]]
                times_ms: list[float] = []
                for run_arr in runs:
                    buf = list(run_arr)
                    t0 = time.perf_counter_ns()
                    bench_fn(buf)
                    t1 = time.perf_counter_ns()
                    times_ms.append((t1 - t0) / 1_000_000.0)
                _, cmp_cnt, swp_cnt = trace_fn(runs[0], _noop_emit) if runs else ([], 0, 0)
                avg_ms = sum(times_ms) / len(times_ms)
                benchmarks.append(
                    {
                        "size": size,
                        "min_ms": round(min(times_ms), 6),
                        "avg_ms": round(avg_ms, 6),
                        "max_ms": round(max(times_ms), 6),
                        "ops_per_sec": round(1000.0 / max(avg_ms, 1e-9), 2),
                        "comparisons": cmp_cnt,
                        "swaps": swp_cnt,
                    }
                )
        else:
            trace_fn, bench_fn = SEARCH_ALGORITHMS[algorithm]
            batch = 200
            sink = 0
            for entry in benchmark_arrays:
                size = int(entry["size"])
                runs = [[int(x) for x in r] for r in entry["runs"]]
                targets = [int(t) for t in entry.get("targets", [target] * len(runs))]
                times_ms = []
                for idx, run_arr in enumerate(runs):
                    tgt = targets[idx] if idx < len(targets) else target
                    t0 = time.perf_counter_ns()
                    for _ in range(batch):
                        sink ^= bench_fn(run_arr, tgt)
                    t1 = time.perf_counter_ns()
                    times_ms.append(((t1 - t0) / batch) / 1_000_000.0)
                tgt0 = targets[0] if targets else target
                _, cmp_cnt, swp_cnt = trace_fn(runs[0], tgt0, _noop_emit) if runs else ([-1], 0, 0)
                avg_ms = sum(times_ms) / len(times_ms)
                benchmarks.append(
                    {
                        "size": size,
                        "min_ms": round(min(times_ms), 6),
                        "avg_ms": round(avg_ms, 6),
                        "max_ms": round(max(times_ms), 6),
                        "ops_per_sec": round(1000.0 / max(avg_ms, 1e-9), 2),
                        "comparisons": cmp_cnt,
                        "swaps": swp_cnt,
                    }
                )
            if sink == 0x7FFFFFFF:
                sys.stderr.write("")

    sys.stdout.write(
        json.dumps(
            {
                "algorithm": algorithm,
                "language": "python",
                "result": result,
                "comparisons": comparisons,
                "swaps": swaps,
                "trace": trace,
                "benchmarks": benchmarks,
            }
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
