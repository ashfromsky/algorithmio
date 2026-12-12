"""Orchestration of multi-language trace and benchmark execution."""

from __future__ import annotations

from typing import Any

from app.schemas.compare import (
    BenchmarkPoint,
    CompareRequest,
    CompareResponse,
    RunResult,
    RunTarget,
    TraceStep,
)
from app.services.catalog import (
    LANGUAGE_FILES,
    get_algorithm_record,
    get_extracted_sources,
    is_algorithm_available,
)
from app.services.executor import ExecutionValidationError, execute_batch
from app.services.generator import (
    BENCHMARK_SIZES,
    MAX_BENCHMARK_SIZE,
    build_benchmark_arrays,
    generate_array,
    prepare_search_input,
)


def _resolve_trace_targets(req: CompareRequest) -> list[RunTarget]:
    if req.runs:
        return list(req.runs)
    targets: list[RunTarget] = []
    for idx, algo in enumerate(req.algorithms):
        lang = (
            req.languages[idx]
            if req.languages and idx < len(req.languages)
            else req.language
        )
        targets.append(RunTarget(algorithm=algo, language=lang))
    return targets


def _resolve_benchmark_targets(req: CompareRequest, trace_targets: list[RunTarget]) -> list[RunTarget]:
    if not req.include_benchmark:
        return []
    if req.benchmark_mode == "language":
        algo = req.benchmark_algorithm or trace_targets[0].algorithm
        langs = req.benchmark_languages or list(LANGUAGE_FILES.keys())
        return [RunTarget(algorithm=algo, language=lang) for lang in langs]

    algos = req.benchmark_algorithms or list(dict.fromkeys(t.algorithm for t in trace_targets))
    lang = req.benchmark_language or trace_targets[0].language
    return [RunTarget(algorithm=algo, language=lang) for algo in algos]


async def run_comparison(req: CompareRequest) -> CompareResponse:
    trace_targets = _resolve_trace_targets(req) if req.include_trace else []
    bench_targets = _resolve_benchmark_targets(req, _resolve_trace_targets(req))

    all_targets = trace_targets + bench_targets
    if not all_targets:
        raise ExecutionValidationError("At least one trace or benchmark target is required")

    for tgt in all_targets:
        if tgt.language not in LANGUAGE_FILES:
            raise ExecutionValidationError(f"Unsupported language: {tgt.language}")
        if not is_algorithm_available(tgt.algorithm):
            raise ExecutionValidationError(
                f"Algorithm '{tgt.algorithm}' is unavailable or has not passed 6-language verification"
            )

    # Determine categories and guard against mixing incompatible categories in same trace/benchmark
    categories = {
        tgt.algorithm: (get_algorithm_record(tgt.algorithm) or {}).get("category", "sorting")
        for tgt in all_targets
    }
    primary_category = categories[all_targets[0].algorithm]

    # Prepare trace input
    raw_trace_vals = (
        list(req.values)
        if req.values is not None
        else generate_array(req.array_size, req.distribution, req.seed)
    )
    resolved_target: int | None = req.options.target
    if primary_category == "searching":
        trace_vals, resolved_target = prepare_search_input(
            raw_trace_vals,
            req.options.search_scenario,
            req.seed + 17,
            explicit_target=req.options.target,
        )
    else:
        trace_vals = raw_trace_vals

    # Prepare benchmark inputs
    bench_sizes = req.benchmark_sizes or BENCHMARK_SIZES
    for sz in bench_sizes:
        if sz < 1 or sz > MAX_BENCHMARK_SIZE:
            raise ExecutionValidationError(
                f"Benchmark size {sz} must be between 1 and {MAX_BENCHMARK_SIZE}"
            )

    bench_arrays_by_category: dict[str, list[dict[str, Any]]] = {}
    if bench_targets:
        for cat in {categories[t.algorithm] for t in bench_targets}:
            bench_arrays_by_category[cat] = build_benchmark_arrays(
                category=cat,
                distribution=req.distribution,
                seed=req.seed,
                search_scenario=req.options.search_scenario,
                sizes=bench_sizes,
            )

    # Deduplicate runner executions by (algorithm, language) so matching pairs run in one subprocess
    trace_keys = [(t.algorithm, t.language) for t in trace_targets]
    bench_keys = [(t.algorithm, t.language) for t in bench_targets]
    unique_keys = list(dict.fromkeys(trace_keys + bench_keys))

    probe_arrays_by_category: dict[str, list[dict[str, Any]]] = {}
    probe_needed_cats = {
        categories[algo]
        for algo, lang in trace_keys
        if (algo, lang) not in bench_keys
    }
    for cat in probe_needed_cats:
        probe_arrays_by_category[cat] = build_benchmark_arrays(
            category=cat,
            distribution=req.distribution,
            seed=req.seed,
            search_scenario=req.options.search_scenario,
            sizes=[250],
        )

    tasks: list[dict[str, Any]] = []
    for algo, lang in unique_keys:
        cat = categories[algo]
        wants_trace = (algo, lang) in trace_keys
        wants_bench = (algo, lang) in bench_keys
        t_arr: list[int] | None = None
        if wants_trace:
            if cat == "searching":
                t_arr, tgt_for_run = prepare_search_input(
                    raw_trace_vals,
                    req.options.search_scenario,
                    req.seed + 17,
                    explicit_target=req.options.target,
                )
            else:
                t_arr = list(raw_trace_vals)
                tgt_for_run = resolved_target
        else:
            tgt_for_run = resolved_target

        bench_payload = (
            bench_arrays_by_category.get(cat)
            if wants_bench
            else probe_arrays_by_category.get(cat)
            if wants_trace
            else None
        )

        tasks.append(
            {
                "algorithm": algo,
                "language": lang,
                "options": {"target": tgt_for_run if tgt_for_run is not None else 0},
                "trace_array": t_arr,
                "benchmark_arrays": bench_payload,
                "seed": req.seed,
                "distribution": req.distribution,
            }
        )

    outputs = await execute_batch(tasks)
    out_by_key = {(algo, lang): res for (algo, lang), res in zip(unique_keys, outputs, strict=True)}
    sources = get_extracted_sources()

    run_results: list[RunResult] = []
    for tgt in trace_targets:
        raw_out = out_by_key[(tgt.algorithm, tgt.language)]
        cat = categories[tgt.algorithm]
        src = sources.get((tgt.algorithm, tgt.language))
        bench_list = raw_out.get("benchmarks") or []
        duration_ms = float(bench_list[0]["avg_ms"]) if bench_list else 0.0
        steps = [
            TraceStep(
                sequence=int(st["sequence"]),
                operation=str(st["operation"]),
                code_ref=str(st.get("code_ref", "")),
                line=int(st.get("line", 1)),
                indices=[int(x) for x in st.get("indices", [])],
                value=int(st["value"]) if st.get("value") is not None else None,
            )
            for st in raw_out.get("trace", [])
        ]
        run_results.append(
            RunResult(
                algorithm=tgt.algorithm,
                language=tgt.language,
                category=cat,
                duration_ms=round(duration_ms, 4),
                result=[int(x) for x in raw_out.get("result", [])],
                comparisons=int(raw_out.get("comparisons", 0)),
                swaps=int(raw_out.get("swaps", 0)),
                target=resolved_target if cat == "searching" else None,
                filename=src.filename if src else LANGUAGE_FILES[tgt.language]["filename"],
                code_lines=src.lines if src else [],
                trace=steps,
            )
        )

    benchmark_points: list[BenchmarkPoint] = []
    for tgt in bench_targets:
        raw_out = out_by_key[(tgt.algorithm, tgt.language)]
        for pt in raw_out.get("benchmarks", []):
            avg_ms = float(pt["avg_ms"])
            benchmark_points.append(
                BenchmarkPoint(
                    algorithm=tgt.algorithm,
                    language=tgt.language,
                    input_size=int(pt["size"]),
                    duration_ms=round(avg_ms, 6),
                    min_ms=float(pt["min_ms"]),
                    avg_ms=avg_ms,
                    max_ms=float(pt["max_ms"]),
                    ops_per_sec=float(pt["ops_per_sec"]),
                    comparisons=int(pt.get("comparisons", 0)),
                    swaps=int(pt.get("swaps", 0)),
                )
            )

    return CompareResponse(
        seed=req.seed,
        distribution=req.distribution,
        input_values=trace_vals,
        target=resolved_target if primary_category == "searching" else None,
        search_scenario=req.options.search_scenario if primary_category == "searching" else None,
        benchmark_mode=req.benchmark_mode,
        runs=run_results,
        benchmarks=benchmark_points,
    )
