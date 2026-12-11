#!/usr/bin/env sh
set -eu

repo_root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
backend_dir="$repo_root/backend"

PYTHONPATH="$backend_dir${PYTHONPATH:+:$PYTHONPATH}" \
    uv run --project "$backend_dir" python "$backend_dir/scripts/export_openapi.py"

cd "$repo_root/frontend"
pnpm exec openapi-typescript ../contracts/openapi.json -o src/api/schema.d.ts
uv run --project "$backend_dir" python -c \
    "import re; from pathlib import Path; path = Path('src/api/schema.d.ts'); path.write_text(re.sub(r'/\\*.*?\\*/\\s*', '', path.read_text(), flags=re.S))"
