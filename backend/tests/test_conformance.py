"""Cross-language conformance tests for all 9 algorithms across all 6 languages."""

from __future__ import annotations

import pytest

from app.services.catalog import LANGUAGE_FILES, get_extracted_sources, load_catalog
from app.services.executor import execute_batch, execute_runner

LANGUAGES = list(LANGUAGE_FILES.keys())
SORT_ALGOS = [
    "quicksort",
    "bubble_sort",
    "merge_sort",
    "insertion_sort",
    "counting_sort",
    "radix_sort",
]
SEARCH_ALGOS = [
    "binary_search",
    "ternary_search",
    "linear_search",
]

SORT_EDGE_CASES: list[tuple[str, list[int]]] = [
    ("empty", []),
    ("single", [42]),
    ("duplicates", [5, 2, 5, 1, 2, 5, 0]),
    ("negatives", [-50, 0, 12, -3, -50, 7, -1]),
    ("sorted", [1, 2, 3, 4, 5, 6, 7]),
    ("reversed", [9, 8, 7, 6, 5, 4, 3, 2, 1]),
]


@pytest.mark.asyncio
@pytest.mark.parametrize("algorithm", SORT_ALGOS)
async def test_sorting_conformance_all_languages(algorithm: str) -> None:
    sources = get_extracted_sources()
    for case_name, arr in SORT_EDGE_CASES:
        expected = sorted(arr)
        results = await execute_batch(
            [
                {
                    "algorithm": algorithm,
                    "language": lang,
                    "trace_array": arr,
                    "benchmark_arrays": None,
                    "allow_unverified": True,
                }
                for lang in LANGUAGES
            ]
        )

        ref_counts: tuple[int, int] | None = None
        for out in results:
            lang = out["language"]
            assert out["result"] == expected, f"{algorithm}/{lang}/{case_name} mismatch"
            trace = out["trace"]
            assert len(trace) >= 2, f"{algorithm}/{lang}/{case_name} missing init/done trace"
            assert trace[0]["operation"] == "init"
            assert trace[-1]["operation"] == "done"

            src = sources[(algorithm, lang)]
            for step in trace:
                code_ref = step["code_ref"]
                assert code_ref in src.code_refs, (
                    f"{algorithm}/{lang} missing @ref for {code_ref}"
                )
                assert 1 <= step["line"] <= len(src.lines)

            if algorithm in {"quicksort", "bubble_sort", "merge_sort", "insertion_sort"}:
                counts = (out["comparisons"], out["swaps"])
                if ref_counts is None:
                    ref_counts = counts
                else:
                    assert counts == ref_counts, (
                        f"{algorithm}/{lang}/{case_name} op counts {counts} != {ref_counts}"
                    )


@pytest.mark.asyncio
@pytest.mark.parametrize("algorithm", SEARCH_ALGOS)
async def test_searching_conformance_all_languages(algorithm: str) -> None:
    sources = get_extracted_sources()
    cases: list[tuple[str, list[int], int, int]] = [
        ("empty", [], 10, -1),
        ("single_found", [7], 7, 0),
        ("single_absent", [7], 3, -1),
        ("duplicates_first_occ", [-10, -3, 2, 2, 2, 8, 15], 2, 2),
        ("negatives_found", [-50, -20, -3, 0, 4, 9], -20, 1),
        ("not_found_gap", [-10, 0, 5, 10, 20], 7, -1),
        ("not_found_above", [1, 3, 5, 7], 99, -1),
    ]

    for case_name, arr, target, expected_idx in cases:
        results = await execute_batch(
            [
                {
                    "algorithm": algorithm,
                    "language": lang,
                    "options": {"target": target},
                    "trace_array": arr,
                    "benchmark_arrays": None,
                    "allow_unverified": True,
                }
                for lang in LANGUAGES
            ]
        )
        for out in results:
            lang = out["language"]
            assert out["result"] == [expected_idx], (
                f"{algorithm}/{lang}/{case_name} expected [{expected_idx}], got {out['result']}"
            )
            src = sources[(algorithm, lang)]
            for step in out["trace"]:
                assert step["code_ref"] in src.code_refs
                assert 1 <= step["line"] <= len(src.lines)


@pytest.mark.asyncio
async def test_catalog_contains_only_sorting_and_searching() -> None:
    catalog = load_catalog()
    assert set(catalog["categories"]) == {"sorting", "searching"}
    for entry in catalog["algorithms"]:
        assert entry["category"] in {"sorting", "searching"}
        assert "upstream" in entry
        assert "license" in entry["upstream"]


@pytest.mark.asyncio
async def test_runner_benchmark_pass_consistency() -> None:
    arr = [10, 4, 8, 1, 9, 2, 7, 3, 6, 5]
    bench_payload = [{"size": 10, "runs": [arr, arr, arr, arr, arr]}]
    out = await execute_runner(
        algorithm="quicksort",
        language="rust",
        trace_array=None,
        benchmark_arrays=bench_payload,
        allow_unverified=True,
    )
    assert out["trace"] == []
    assert len(out["benchmarks"]) == 1
    metric = out["benchmarks"][0]
    assert metric["size"] == 10
    assert metric["min_ms"] <= metric["avg_ms"] <= metric["max_ms"]
    assert metric["ops_per_sec"] > 0
    assert metric["comparisons"] > 0
