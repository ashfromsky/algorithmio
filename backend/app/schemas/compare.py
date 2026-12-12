from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

Distribution = Literal["random", "reversed", "nearly-sorted", "sorted"]
SearchScenario = Literal["found", "not_found"]
BenchmarkMode = Literal["algorithm", "language"]


class CompareOptions(BaseModel):
    target: int | None = None
    search_scenario: SearchScenario = "found"


class RunTarget(BaseModel):
    algorithm: str
    language: str = "python"


class CompareRequest(BaseModel):
    values: list[int] | None = Field(default=None, max_length=60)
    array_size: int = Field(default=25, ge=0, le=60)
    distribution: Distribution = "reversed"
    seed: int = Field(default=42, ge=0, le=2_147_483_647)
    algorithms: list[str] = Field(default=["quicksort", "bubble_sort"], min_length=1, max_length=6)
    languages: list[str] | None = None
    language: str = "python"
    runs: list[RunTarget] | None = Field(default=None, min_length=1, max_length=6)
    include_trace: bool = True
    include_benchmark: bool = True
    benchmark_mode: BenchmarkMode = "algorithm"
    benchmark_language: str = "python"
    benchmark_algorithm: str | None = None
    benchmark_algorithms: list[str] | None = None
    benchmark_languages: list[str] | None = None
    benchmark_sizes: list[int] | None = None
    options: CompareOptions = Field(default_factory=CompareOptions)


class TraceStep(BaseModel):
    sequence: int
    operation: str
    code_ref: str = ""
    line: int = 1
    indices: list[int] = Field(default_factory=list)
    value: int | None = None


class RunResult(BaseModel):
    algorithm: str
    language: str
    category: str = "sorting"
    duration_ms: float
    result: list[int]
    comparisons: int = 0
    swaps: int = 0
    target: int | None = None
    filename: str = ""
    code_lines: list[str] = Field(default_factory=list)
    trace: list[TraceStep] = Field(default_factory=list)


class BenchmarkPoint(BaseModel):
    algorithm: str
    language: str = "python"
    input_size: int
    duration_ms: float
    min_ms: float = 0.0
    avg_ms: float = 0.0
    max_ms: float = 0.0
    ops_per_sec: float = 0.0
    comparisons: int = 0
    swaps: int = 0


class CompareResponse(BaseModel):
    seed: int = 42
    distribution: Distribution = "reversed"
    input_values: list[int] = Field(default_factory=list)
    target: int | None = None
    search_scenario: SearchScenario | None = None
    benchmark_mode: BenchmarkMode = "algorithm"
    runs: list[RunResult]
    benchmarks: list[BenchmarkPoint]


class CreateComparisonRequest(BaseModel):
    config: dict[str, Any]
    summary: dict[str, Any] | None = None


class ComparisonRecord(BaseModel):
    id: str
    user_id: str | None = None
    config: dict[str, Any]
    summary: dict[str, Any]
    created_at: datetime
    share_path: str


class ComparisonHistoryResponse(BaseModel):
    items: list[ComparisonRecord]
