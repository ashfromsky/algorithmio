from __future__ import annotations

from pydantic import BaseModel, Field


class LanguageInfo(BaseModel):
    id: str
    label: str
    filename: str


class ComplexityInfo(BaseModel):
    best: str
    average: str
    worst: str
    space: str
    display: str


class UpstreamInfo(BaseModel):
    source: str
    article_path: str | None = None
    commit_sha: str | None = None
    repo_url: str | None = None
    source_url: str | None = None
    canonical_url: str | None = None
    license: str | None = None
    license_url: str | None = None
    note: str | None = None


class AlgorithmSourceBundle(BaseModel):
    filename: str
    lines: list[str]
    code_refs: dict[str, int]


class AlgorithmCatalogItem(BaseModel):
    id: str
    name: str
    category: str
    complexity: ComplexityInfo
    description: str
    upstream: UpstreamInfo
    implemented_languages: list[str] = Field(default_factory=list)
    tested_languages: list[str] = Field(default_factory=list)
    missing_languages: list[str] = Field(default_factory=list)
    available: bool
    sources: dict[str, AlgorithmSourceBundle] = Field(default_factory=dict)


class CatalogResponse(BaseModel):
    schema_version: int = 1
    synced_at: str | None = None
    categories: list[str] = Field(default_factory=lambda: ["sorting", "searching"])
    languages: list[LanguageInfo] = Field(default_factory=list)
    algorithms: list[AlgorithmCatalogItem] = Field(default_factory=list)
