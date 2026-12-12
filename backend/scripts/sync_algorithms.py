#!/usr/bin/env python3
"""Synchronize the Algorithmio Sorting & Searching catalog from CP-Algorithms upstream."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import subprocess
import tempfile
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

CP_ALGO_REPO = "https://github.com/cp-algorithms/cp-algorithms.git"
CP_AUX_REPO = "https://github.com/cp-algorithms/cp-algorithms-aux.git"
CP_ALGO_SITE = "https://cp-algorithms.com"
LICENSE_NAME = "CC BY-SA 4.0"
LICENSE_URL = "https://creativecommons.org/licenses/by-sa/4.0/"

REPO_ROOT = Path(__file__).resolve().parents[2]
ALGORITHMS_DIR = REPO_ROOT / "backend" / "algorithms"
CATALOG_PATH = ALGORITHMS_DIR / "catalog.json"
SOURCES_DIR = ALGORITHMS_DIR / "sources" / "cp-algorithms"
IMPLEMENTATIONS_DIR = ALGORITHMS_DIR / "implementations"

LANGUAGES: dict[str, dict[str, str]] = {
    "python": {"path": "python/algorithms.py", "comment": "#"},
    "javascript": {"path": "javascript/algorithms.mjs", "comment": "//"},
    "go": {"path": "go/algorithms.go", "comment": "//"},
    "rust": {"path": "rust/algorithms.rs", "comment": "//"},
    "cpp": {"path": "cpp/algorithms.cpp", "comment": "//"},
    "java": {"path": "java/Algorithms.java", "comment": "//"},
}

# Curated Sorting & Searching catalog definitions enriched with CP-Algorithms upstream discovery.
ALGORITHM_SPECS: list[dict[str, Any]] = [
    {
        "id": "quicksort",
        "name": "Quick Sort",
        "category": "sorting",
        "complexity": {
            "best": "O(n log n)",
            "average": "O(n log n)",
            "worst": "O(n²)",
            "space": "O(log n)",
            "display": "O(n log n)",
        },
        "description": "Divide-and-conquer comparison sort using median-of-three Lomuto partitioning.",
        "upstream": {
            "source": "cp-algorithms",
            "article_path": "src/sequences/k-th.md",
            "note": "Partitioning scheme aligns with quick-order statistics in CP-Algorithms; preserved existing Algorithmio baseline.",
        },
    },
    {
        "id": "bubble_sort",
        "name": "Bubble Sort",
        "category": "sorting",
        "complexity": {
            "best": "O(n)",
            "average": "O(n²)",
            "worst": "O(n²)",
            "space": "O(1)",
            "display": "O(n²)",
        },
        "description": "Adjacent-swap comparison sort with early-exit optimization on sorted inputs.",
        "upstream": {
            "source": "algorithmio",
            "article_path": None,
            "note": "Preserved existing Algorithmio baseline sorting algorithm.",
        },
    },
    {
        "id": "merge_sort",
        "name": "Merge Sort",
        "category": "sorting",
        "complexity": {
            "best": "O(n log n)",
            "average": "O(n log n)",
            "worst": "O(n log n)",
            "space": "O(n)",
            "display": "O(n log n)",
        },
        "description": "Stable divide-and-conquer sort recursively merging sorted halves.",
        "upstream": {
            "source": "algorithmio",
            "article_path": None,
            "note": "Classic comparison sorting baseline.",
        },
    },
    {
        "id": "insertion_sort",
        "name": "Insertion Sort",
        "category": "sorting",
        "complexity": {
            "best": "O(n)",
            "average": "O(n²)",
            "worst": "O(n²)",
            "space": "O(1)",
            "display": "O(n²)",
        },
        "description": "Adaptive in-place sort inserting each element into the sorted prefix.",
        "upstream": {
            "source": "algorithmio",
            "article_path": None,
            "note": "Adaptive sorting baseline for nearly-sorted inputs.",
        },
    },
    {
        "id": "counting_sort",
        "name": "Counting Sort",
        "category": "sorting",
        "complexity": {
            "best": "O(n + k)",
            "average": "O(n + k)",
            "worst": "O(n + k)",
            "space": "O(n + k)",
            "display": "O(n + k)",
        },
        "description": "Non-comparative integer sort using value-offset frequency prefix sums.",
        "upstream": {
            "source": "cp-algorithms-aux",
            "article_path": "cp-algo/util/sort.hpp",
            "symbol": "cp_algo::count_sort",
            "note": "Adapted from cp-algorithms-aux count_sort with dynamic min-offset support for negative integers.",
        },
    },
    {
        "id": "radix_sort",
        "name": "Radix Sort",
        "category": "sorting",
        "complexity": {
            "best": "O(d · (n + b))",
            "average": "O(d · (n + b))",
            "worst": "O(d · (n + b))",
            "space": "O(n + b)",
            "display": "O(d(n + b))",
        },
        "description": "LSD base-256 non-comparative integer sort supporting negative numbers via offset.",
        "upstream": {
            "source": "cp-algorithms-aux",
            "article_path": "cp-algo/util/sort.hpp",
            "symbol": "cp_algo::radix_sort",
            "note": "Adapted from cp-algorithms-aux radix_sort.",
        },
    },
    {
        "id": "binary_search",
        "name": "Binary Search",
        "category": "searching",
        "complexity": {
            "best": "O(1)",
            "average": "O(log n)",
            "worst": "O(log n)",
            "space": "O(1)",
            "display": "O(log n)",
        },
        "description": "Half-interval lower-bound binary search returning the first index matching target or -1.",
        "upstream": {
            "source": "cp-algorithms",
            "article_path": "src/num_methods/binary_search.md",
            "note": "Derived from CP-Algorithms Binary Search article.",
        },
    },
    {
        "id": "ternary_search",
        "name": "Ternary Search",
        "category": "searching",
        "complexity": {
            "best": "O(1)",
            "average": "O(log₃ n)",
            "worst": "O(log₃ n)",
            "space": "O(1)",
            "display": "O(log n)",
        },
        "description": "Three-way interval-splitting search over sorted arrays returning the first matching index or -1.",
        "upstream": {
            "source": "cp-algorithms",
            "article_path": "src/num_methods/ternary_search.md",
            "note": "Derived from CP-Algorithms Ternary Search interval-splitting method adapted for discrete sorted lookup.",
        },
    },
    {
        "id": "linear_search",
        "name": "Linear Search",
        "category": "searching",
        "complexity": {
            "best": "O(1)",
            "average": "O(n)",
            "worst": "O(n)",
            "space": "O(1)",
            "display": "O(n)",
        },
        "description": "Sequential scan returning the first index matching target or -1.",
        "upstream": {
            "source": "cp-algorithms",
            "article_path": "src/num_methods/binary_search.md",
            "note": "Referenced in CP-Algorithms Binary Search as the O(n) baseline.",
        },
    },
]


def _run_git(args: list[str], cwd: Path | None = None) -> str:
    result = subprocess.run(
        ["git", *args],
        cwd=str(cwd) if cwd else None,
        check=True,
        capture_output=True,
        text=True,
    )
    return result.stdout.strip()


def clone_or_use_repo(repo_url: str, local_dir: Path | None, tmp_root: Path, name: str) -> tuple[Path, str]:
    if local_dir and local_dir.exists():
        sha = _run_git(["rev-parse", "HEAD"], cwd=local_dir)
        return local_dir, sha
    target = tmp_root / name
    _run_git(["clone", "--depth", "1", repo_url, str(target)])
    sha = _run_git(["rev-parse", "HEAD"], cwd=target)
    return target, sha


def parse_navigation(nav_path: Path) -> list[dict[str, str]]:
    """Discover Sorting & Searching articles from CP-Algorithms navigation.md."""
    discovered: list[dict[str, str]] = []
    if not nav_path.exists():
        return discovered

    link_re = re.compile(r"^\s*-\s+\[([^\]]+)\]\(([^)]+\.md)\)\s*$")
    section_stack: list[tuple[int, str]] = []

    for raw_line in nav_path.read_text(encoding="utf-8").splitlines():
        if not raw_line.strip().startswith("-"):
            continue
        indent = len(raw_line) - len(raw_line.lstrip(" "))
        while section_stack and section_stack[-1][0] >= indent:
            section_stack.pop()

        match = link_re.match(raw_line)
        if not match:
            title = raw_line.strip()[1:].strip()
            section_stack.append((indent, title))
            continue

        title, rel_path = match.group(1), match.group(2)
        trail = " / ".join(name for _, name in section_stack)
        # Keep only Search / Sorting-relevant articles; exclude Graphs, DP, Geometry, Strings.
        is_search_section = any(name.lower() == "search" for _, name in section_stack)
        is_kth_partition = rel_path == "sequences/k-th.md"
        if is_search_section or is_kth_partition:
            discovered.append(
                {
                    "title": title,
                    "path": f"src/{rel_path}",
                    "section": trail,
                    "category": "searching" if is_search_section else "sorting",
                    "site_url": f"{CP_ALGO_SITE}/{rel_path.removesuffix('.md')}.html",
                }
            )
    return discovered


def parse_aux_sort_header(aux_dir: Path) -> list[dict[str, str]]:
    """Discover sorting primitives from cp-algorithms-aux/cp-algo/util/sort.hpp."""
    sort_hpp = aux_dir / "cp-algo" / "util" / "sort.hpp"
    if not sort_hpp.exists():
        return []
    text = sort_hpp.read_text(encoding="utf-8")
    discovered: list[dict[str, str]] = []
    for symbol, algo_id, title in [
        ("count_sort", "counting_sort", "Counting Sort"),
        ("radix_sort", "radix_sort", "Radix Sort"),
    ]:
        if re.search(rf"\bvoid\s+{symbol}\b", text):
            discovered.append(
                {
                    "id": algo_id,
                    "title": title,
                    "symbol": f"cp_algo::{symbol}",
                    "path": "cp-algo/util/sort.hpp",
                    "category": "sorting",
                }
            )
    return discovered


def extract_article_metadata(article_path: Path) -> dict[str, Any]:
    if not article_path.exists():
        return {}
    text = article_path.read_text(encoding="utf-8")
    heading_match = re.search(r"^#\s+(.+)$", text, flags=re.MULTILINE)
    title = heading_match.group(1).strip() if heading_match else article_path.stem
    complexity_hits = re.findall(r"\$O\([^$]+\)\$", text)
    return {
        "markdown_title": title,
        "complexity_mentions": sorted(set(complexity_hits))[:6],
    }


def extract_implementation_blocks() -> dict[str, dict[str, dict[str, Any]]]:
    """Scan all 6 language files for @algo:start / @algo:end blocks and @ref markers."""
    by_algo: dict[str, dict[str, dict[str, Any]]] = {}

    for lang, meta in LANGUAGES.items():
        file_path = IMPLEMENTATIONS_DIR / meta["path"]
        if not file_path.exists():
            continue
        comment = re.escape(meta["comment"])
        start_re = re.compile(rf"^\s*{comment}\s*@algo:start\s+([a-z0-9_]+)\s*$")
        end_re = re.compile(rf"^\s*{comment}\s*@algo:end\s+([a-z0-9_]+)\s*$")
        ref_re = re.compile(rf"\s*{comment}\s*@ref:\s*([a-z0-9_.]+)\s*$")

        lines = file_path.read_text(encoding="utf-8").splitlines()
        current_id: str | None = None
        current_lines: list[str] = []
        current_refs: dict[str, int] = {}

        for raw_line in lines:
            m_start = start_re.match(raw_line)
            if m_start:
                current_id = m_start.group(1)
                current_lines = []
                current_refs = {}
                continue

            m_end = end_re.match(raw_line)
            if m_end and current_id == m_end.group(1):
                block_text = "\n".join(current_lines)
                block_hash = hashlib.sha256(block_text.encode("utf-8")).hexdigest()[:16]
                by_algo.setdefault(current_id, {})[lang] = {
                    "file": str(file_path.relative_to(REPO_ROOT)),
                    "hash": block_hash,
                    "line_count": len(current_lines),
                    "code_refs": current_refs,
                }
                current_id = None
                continue

            if current_id is not None:
                m_ref = ref_re.search(raw_line)
                clean_line = ref_re.sub("", raw_line) if m_ref else raw_line
                current_lines.append(clean_line)
                if m_ref:
                    current_refs[m_ref.group(1)] = len(current_lines)

    return by_algo


def load_existing_tested_hashes() -> dict[str, dict[str, str]]:
    if not CATALOG_PATH.exists():
        return {}
    try:
        data = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return {}
    tested: dict[str, dict[str, str]] = {}
    for entry in data.get("algorithms", []):
        algo_id = entry.get("id")
        if algo_id and isinstance(entry.get("tested_hashes"), dict):
            tested[algo_id] = dict(entry["tested_hashes"])
    return tested


def build_catalog(
    cp_algo_dir: Path,
    cp_algo_sha: str,
    cp_aux_dir: Path,
    cp_aux_sha: str,
    mark_tested: bool = False,
) -> tuple[dict[str, Any], dict[str, Any]]:
    nav_articles = parse_navigation(cp_algo_dir / "src" / "navigation.md")
    aux_sorts = parse_aux_sort_header(cp_aux_dir)
    impl_blocks = extract_implementation_blocks()
    prev_tested = load_existing_tested_hashes()

    nav_by_path = {item["path"]: item for item in nav_articles}
    aux_by_id = {item["id"]: item for item in aux_sorts}

    now_iso = datetime.now(UTC).replace(microsecond=0).isoformat()
    algorithms_out: list[dict[str, Any]] = []

    for spec in ALGORITHM_SPECS:
        algo_id = spec["id"]
        upstream = dict(spec["upstream"])
        source = upstream["source"]

        if source == "cp-algorithms":
            art_path = upstream["article_path"]
            rel_site = art_path.removeprefix("src/").removesuffix(".md") + ".html"
            upstream["commit_sha"] = cp_algo_sha
            upstream["repo_url"] = "https://github.com/cp-algorithms/cp-algorithms"
            upstream["source_url"] = f"https://github.com/cp-algorithms/cp-algorithms/blob/{cp_algo_sha}/{art_path}"
            upstream["canonical_url"] = nav_by_path.get(art_path, {}).get(
                "site_url", f"{CP_ALGO_SITE}/{rel_site}"
            )
            upstream["license"] = LICENSE_NAME
            upstream["license_url"] = LICENSE_URL
            upstream["metadata"] = extract_article_metadata(cp_algo_dir / art_path)
        elif source == "cp-algorithms-aux":
            art_path = upstream["article_path"]
            upstream["commit_sha"] = cp_aux_sha
            upstream["repo_url"] = "https://github.com/cp-algorithms/cp-algorithms-aux"
            upstream["source_url"] = f"https://github.com/cp-algorithms/cp-algorithms-aux/blob/{cp_aux_sha}/{art_path}"
            upstream["canonical_url"] = upstream["source_url"]
            upstream["license"] = LICENSE_NAME
            upstream["license_url"] = LICENSE_URL
            upstream["discovered"] = aux_by_id.get(algo_id, {})
        else:
            upstream["commit_sha"] = None
            upstream["repo_url"] = "https://github.com/ashfromsky/algorithmio"
            upstream["source_url"] = None
            upstream["canonical_url"] = None
            upstream["license"] = "MIT / Algorithmio"
            upstream["license_url"] = None

        algo_impls = impl_blocks.get(algo_id, {})
        implemented_languages = [lang for lang in LANGUAGES if lang in algo_impls]
        current_hashes = {lang: algo_impls[lang]["hash"] for lang in implemented_languages}

        if mark_tested:
            tested_hashes = dict(current_hashes)
        else:
            prev_algo_tested = prev_tested.get(algo_id, {})
            tested_hashes = {
                lang: h
                for lang, h in current_hashes.items()
                if prev_algo_tested.get(lang) == h
            }

        tested_languages = [lang for lang in LANGUAGES if lang in tested_hashes]
        missing_languages = [lang for lang in LANGUAGES if lang not in implemented_languages]
        available = len(implemented_languages) == len(LANGUAGES) and len(tested_languages) == len(LANGUAGES)

        algorithms_out.append(
            {
                "id": algo_id,
                "name": spec["name"],
                "category": spec["category"],
                "complexity": spec["complexity"],
                "description": spec["description"],
                "upstream": upstream,
                "implemented_languages": implemented_languages,
                "tested_languages": tested_languages,
                "missing_languages": missing_languages,
                "implementation_hashes": current_hashes,
                "tested_hashes": tested_hashes,
                "available": available,
                "code_refs": {
                    lang: sorted(algo_impls[lang]["code_refs"].keys())
                    for lang in implemented_languages
                },
            }
        )

    manifest = {
        "schema_version": 1,
        "synced_at": now_iso,
        "categories": ["sorting", "searching"],
        "sources": {
            "cp-algorithms": {
                "repo_url": "https://github.com/cp-algorithms/cp-algorithms",
                "commit_sha": cp_algo_sha,
                "license": LICENSE_NAME,
                "license_url": LICENSE_URL,
                "discovered_articles": nav_articles,
            },
            "cp-algorithms-aux": {
                "repo_url": "https://github.com/cp-algorithms/cp-algorithms-aux",
                "commit_sha": cp_aux_sha,
                "license": LICENSE_NAME,
                "license_url": LICENSE_URL,
                "discovered_symbols": aux_sorts,
            },
        },
    }

    catalog = {
        "schema_version": 1,
        "synced_at": now_iso,
        "categories": ["sorting", "searching"],
        "languages": list(LANGUAGES.keys()),
        "upstreams": {
            "cp-algorithms": {
                "repo": "https://github.com/cp-algorithms/cp-algorithms",
                "commit_sha": cp_algo_sha,
                "license": LICENSE_NAME,
                "license_url": LICENSE_URL,
            },
            "cp-algorithms-aux": {
                "repo": "https://github.com/cp-algorithms/cp-algorithms-aux",
                "commit_sha": cp_aux_sha,
                "license": LICENSE_NAME,
                "license_url": LICENSE_URL,
            },
        },
        "algorithms": algorithms_out,
    }
    return catalog, manifest


def write_attribution(manifest: dict[str, Any]) -> None:
    SOURCES_DIR.mkdir(parents=True, exist_ok=True)
    cp_algo = manifest["sources"]["cp-algorithms"]
    cp_aux = manifest["sources"]["cp-algorithms-aux"]

    (SOURCES_DIR / "manifest.json").write_text(
        json.dumps(manifest, indent=2) + "\n", encoding="utf-8"
    )

    lines = [
        "# CP-Algorithms Upstream Attribution",
        "",
        f"Synchronized at: `{manifest['synced_at']}`",
        "",
        "Materials referenced or adapted from CP-Algorithms are licensed under",
        f"[{LICENSE_NAME}]({LICENSE_URL}).",
        "",
        "## Upstream Repositories",
        "",
        f"- **cp-algorithms**: {cp_algo['repo_url']} (`{cp_algo['commit_sha']}`)",
        f"- **cp-algorithms-aux**: {cp_aux['repo_url']} (`{cp_aux['commit_sha']}`)",
        "",
        "## Discovered Sorting & Searching References",
        "",
    ]
    for art in cp_algo["discovered_articles"]:
        lines.append(
            f"- [{art['title']}]({art['site_url']}) — `{art['path']}` (`{art['category']}`, section `{art['section']}`)"
        )
    for sym in cp_aux["discovered_symbols"]:
        lines.append(
            f"- `{sym['symbol']}` ({sym['title']}) — `cp-algorithms-aux/{sym['path']}` (`{sym['category']}`)"
        )
    lines.append("")
    (SOURCES_DIR / "ATTRIBUTION.md").write_text("\n".join(lines), encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description="Sync Algorithmio catalog from CP-Algorithms")
    parser.add_argument("--cp-algorithms-dir", type=Path, default=None)
    parser.add_argument("--cp-algorithms-aux-dir", type=Path, default=None)
    parser.add_argument(
        "--mark-tested",
        action="store_true",
        help="Mark current implementation hashes as tested (used after conformance verification)",
    )
    args = parser.parse_args()

    tmp_dir = Path(tempfile.mkdtemp(prefix="algo_cp_sync_"))
    try:
        cp_algo_dir, cp_algo_sha = clone_or_use_repo(
            CP_ALGO_REPO, args.cp_algorithms_dir, tmp_dir, "cp-algorithms"
        )
        cp_aux_dir, cp_aux_sha = clone_or_use_repo(
            CP_AUX_REPO, args.cp_algorithms_aux_dir, tmp_dir, "cp-algorithms-aux"
        )
        catalog, manifest = build_catalog(
            cp_algo_dir,
            cp_algo_sha,
            cp_aux_dir,
            cp_aux_sha,
            mark_tested=args.mark_tested,
        )
        ALGORITHMS_DIR.mkdir(parents=True, exist_ok=True)
        CATALOG_PATH.write_text(json.dumps(catalog, indent=2) + "\n", encoding="utf-8")
        write_attribution(manifest)

        ready = sum(1 for a in catalog["algorithms"] if a["available"])
        print(
            f"Synced {len(catalog['algorithms'])} algorithms "
            f"({ready} ready across all 6 languages) | "
            f"cp-algorithms={cp_algo_sha[:10]} cp-algorithms-aux={cp_aux_sha[:10]}"
        )
    finally:
        if tmp_dir.exists():
            shutil.rmtree(tmp_dir, ignore_errors=True)


if __name__ == "__main__":
    main()
