from pydantic import BaseModel, Field


class CompareRequest(BaseModel):
    values: list[int]
    algorithms: list[str] = Field(default=["bubble", "quick"], min_length=1)


class TraceStep(BaseModel):
    sequence: int
    operation: str
    indices: list[int]


class RunResult(BaseModel):
    algorithm: str
    language: str
    duration_ms: float
    result: list[int]
    trace: list[TraceStep]


class BenchmarkPoint(BaseModel):
    algorithm: str
    input_size: int
    duration_ms: float


class CompareResponse(BaseModel):
    runs: list[RunResult]
    benchmarks: list[BenchmarkPoint]
