"""Algorithm catalog & source-code marker registry (no network calls at runtime)."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[3]
ALGORITHMS_DIR = REPO_ROOT / "backend" / "algorithms"
CATALOG_PATH = ALGORITHMS_DIR / "catalog.json"
IMPLEMENTATIONS_DIR = ALGORITHMS_DIR / "implementations"

LANGUAGE_FILES: dict[str, dict[str, str]] = {
    "python": {"path": "python/algorithms.py", "filename": "algorithms.py", "comment": "#", "label": "Python"},
    "javascript": {"path": "javascript/algorithms.mjs", "filename": "algorithms.mjs", "comment": "//", "label": "JavaScript"},
    "go": {"path": "go/algorithms.go", "filename": "algorithms.go", "comment": "//", "label": "Go"},
    "rust": {"path": "rust/algorithms.rs", "filename": "algorithms.rs", "comment": "//", "label": "Rust"},
    "cpp": {"path": "cpp/algorithms.cpp", "filename": "algorithms.cpp", "comment": "//", "label": "C++"},
    "java": {"path": "java/Algorithms.java", "filename": "Algorithms.java", "comment": "//", "label": "Java"},
}


@dataclass(frozen=True)
class ExtractedSource:
    algorithm: str
    language: str
    filename: str
    lines: list[str]
    code_refs: dict[str, int]


def extract_all_sources() -> dict[tuple[str, str], ExtractedSource]:
    """Parse @algo:start/@algo:end and @ref markers from the 6 unified language files."""
    sources: dict[tuple[str, str], ExtractedSource] = {}

    for lang, meta in LANGUAGE_FILES.items():
        file_path = IMPLEMENTATIONS_DIR / meta["path"]
        if not file_path.exists():
            continue
        comment = re.escape(meta["comment"])
        start_re = re.compile(rf"^\s*{comment}\s*@algo:start\s+([a-z0-9_]+)\s*$")
        end_re = re.compile(rf"^\s*{comment}\s*@algo:end\s+([a-z0-9_]+)\s*$")
        ref_re = re.compile(rf"\s*{comment}\s*@ref:\s*([a-z0-9_.]+)\s*$")

        current_id: str | None = None
        current_lines: list[str] = []
        current_refs: dict[str, int] = {}

        for raw_line in file_path.read_text(encoding="utf-8").splitlines():
            m_start = start_re.match(raw_line)
            if m_start:
                current_id = m_start.group(1)
                current_lines = []
                current_refs = {}
                continue

            m_end = end_re.match(raw_line)
            if m_end and current_id == m_end.group(1):
                sources[(current_id, lang)] = ExtractedSource(
                    algorithm=current_id,
                    language=lang,
                    filename=meta["filename"],
                    lines=current_lines,
                    code_refs=current_refs,
                )
                current_id = None
                continue

            if current_id is not None:
                m_ref = ref_re.search(raw_line)
                clean_line = ref_re.sub("", raw_line) if m_ref else raw_line
                current_lines.append(clean_line)
                if m_ref:
                    current_refs[m_ref.group(1)] = len(current_lines)

    return sources


@lru_cache(maxsize=1)
def load_catalog() -> dict[str, Any]:
    if not CATALOG_PATH.exists():
        return {"schema_version": 1, "categories": ["sorting", "searching"], "languages": list(LANGUAGE_FILES), "algorithms": []}
    return json.loads(CATALOG_PATH.read_text(encoding="utf-8"))


@lru_cache(maxsize=1)
def get_extracted_sources() -> dict[tuple[str, str], ExtractedSource]:
    return extract_all_sources()


def clear_catalog_cache() -> None:
    load_catalog.cache_clear()
    get_extracted_sources.cache_clear()


def get_algorithm_record(algorithm_id: str) -> dict[str, Any] | None:
    catalog = load_catalog()
    for entry in catalog.get("algorithms", []):
        if entry.get("id") == algorithm_id:
            return entry
    return None


def is_algorithm_available(algorithm_id: str) -> bool:
    entry = get_algorithm_record(algorithm_id)
    if not entry or not entry.get("available"):
        return False
    tested = set(entry.get("tested_languages", []))
    sources = get_extracted_sources()
    return all(lang in tested and (algorithm_id, lang) in sources for lang in LANGUAGE_FILES)


def resolve_code_ref_line(algorithm_id: str, language: str, code_ref: str) -> int:
    source = get_extracted_sources().get((algorithm_id, language))
    if not source:
        return 1
    if code_ref in source.code_refs:
        return source.code_refs[code_ref]
    # Fallback to prefix match if a sub-ref shares a parent marker
    parts = code_ref.split(".")
    while len(parts) > 1:
        parts.pop()
        prefix = ".".join(parts)
        if prefix in source.code_refs:
            return source.code_refs[prefix]
    return 1


def get_source_bundle(algorithm_id: str) -> dict[str, dict[str, Any]]:
    sources = get_extracted_sources()
    bundle: dict[str, dict[str, Any]] = {}
    for lang in LANGUAGE_FILES:
        src = sources.get((algorithm_id, lang))
        if src:
            bundle[lang] = {
                "filename": src.filename,
                "lines": src.lines,
                "code_refs": src.code_refs,
            }
    return bundle
