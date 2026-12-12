"""Deterministic array & target generation for trace and benchmark runs."""

from __future__ import annotations

import random
from typing import Literal

Distribution = Literal["random", "reversed", "nearly-sorted", "sorted"]
SearchScenario = Literal["found", "not_found"]

BENCHMARK_SIZES: list[int] = [100, 250, 500, 1000, 2000, 3000]
BENCHMARK_RUNS_PER_SIZE = 5
MAX_TRACE_SIZE = 60
MAX_BENCHMARK_SIZE = 3000


def generate_array(size: int, distribution: Distribution, seed: int) -> list[int]:
    if size <= 0:
        return []
    rng = random.Random(seed)
    arr = [round(12 + ((i + 1) / size) * max(84, size * 2)) for i in range(size)]

    if distribution == "sorted":
        return arr

    if distribution == "reversed":
        arr.reverse()
        return arr

    if distribution == "nearly-sorted":
        swaps = max(2, int(size * 0.14))
        if size > 1:
            for _ in range(swaps):
                idx = rng.randrange(0, size - 1)
                arr[idx], arr[idx + 1] = arr[idx + 1], arr[idx]
        return arr

    rng.shuffle(arr)
    return arr


def prepare_search_input(
    values: list[int],
    scenario: SearchScenario,
    seed: int,
    explicit_target: int | None = None,
) -> tuple[list[int], int]:
    sorted_vals = sorted(values)
    if explicit_target is not None:
        return sorted_vals, explicit_target
    if not sorted_vals:
        return [], 0
    rng = random.Random(seed)
    if scenario == "found":
        return sorted_vals, sorted_vals[rng.randrange(0, len(sorted_vals))]
    # Deterministic absent value guaranteed not to exist in sorted_vals
    candidate = sorted_vals[-1] + 1
    existing = set(sorted_vals)
    if len(sorted_vals) >= 3:
        for i in range(len(sorted_vals) - 1):
            if sorted_vals[i + 1] - sorted_vals[i] > 1:
                probe = (sorted_vals[i] + sorted_vals[i + 1]) // 2
                if probe not in existing and rng.random() < 0.35:
                    candidate = probe
                    break
    return sorted_vals, candidate


def build_benchmark_arrays(
    *,
    category: str,
    distribution: Distribution,
    seed: int,
    search_scenario: SearchScenario = "found",
    sizes: list[int] | None = None,
    runs_per_size: int = BENCHMARK_RUNS_PER_SIZE,
) -> list[dict[str, object]]:
    target_sizes = sizes or BENCHMARK_SIZES
    entries: list[dict[str, object]] = []

    for size in target_sizes:
        runs: list[list[int]] = []
        targets: list[int] = []
        for run_idx in range(runs_per_size):
            run_seed = seed + size * 1009 + run_idx * 97
            arr = generate_array(size, distribution, run_seed)
            if category == "searching":
                sorted_arr, tgt = prepare_search_input(arr, search_scenario, run_seed + 13)
                runs.append(sorted_arr)
                targets.append(tgt)
            else:
                runs.append(arr)
        entry: dict[str, object] = {"size": size, "runs": runs}
        if category == "searching":
            entry["targets"] = targets
        entries.append(entry)
    return entries
