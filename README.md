# Algorithmio

Algorithmio is a multi-language algorithm execution, source-aware tracing, and benchmarking platform supporting **Sorting** and **Searching** algorithms across **Python, JavaScript (Node.js), Go, Rust, C++, and Java**.

## Architecture

- **Algorithm Catalog (`backend/algorithms/`)**:
  - `catalog.json` and `sources/cp-algorithms/` store metadata, complexity estimates, upstream commit SHAs, URLs, and **CC BY-SA 4.0** attribution synchronized from `cp-algorithms` and `cp-algorithms-aux` via `make sync-algorithms` (no runtime network calls).
  - `implementations/{python,javascript,go,rust,cpp,java}/` holds one unified source file per language with `@algo:start` / `@algo:end` and `@ref:` markers for automatic code extraction and `code_ref` → line-number mapping.
  - Algorithms are only marked `available: true` once implemented and verified by conformance tests across all 6 languages.
- **Unified Execution Engine (`backend/runners/`, `backend/app/services/executor.py`)**:
  - Single JSON stdin/stdout protocol separating instrumented **Trace Pass** (`N <= 60`) and uninstrumented **Benchmark Pass** (`N in [100, 250, 500, 1000, 2000, 3000]`, 5 runs/size, JIT warm-up for Java & Node.js).
  - Go, Rust, C++, and Java runners are pre-compiled ahead of time (`make build-runners` and in `infra/Dockerfile.backend`).
  - Async execution via `asyncio.create_subprocess_exec`, `asyncio.gather`, concurrency semaphore, timeouts, and strict input validation.
- **Backend & Persistence (`backend/app/`)**:
  - FastAPI, SQLAlchemy 2.0, Alembic, PostgreSQL, Granian, Pydantic v2.
  - Two core tables: `users` and `comparisons` (with `user_id, created_at DESC` index).
  - GitHub OAuth via `httpx` + `PyJWT` (`HttpOnly` JWT session cookie & CSRF `state`), public Share links (`/?c=<id>`), and latest-10 user history.
- **Frontend (`frontend/`)**:
  - React + TypeScript + Zustand + Recharts + Tailwind CSS.
  - Split-screen trace with 6-language switching, real source code & `code_ref` line highlighting, Algorithm Benchmark & 6-Language Benchmark modes, search scenarios (`found` / `not_found`), Share, and GitHub profile history.

## Requirements

- Python 3.12+, `uv`
- Node.js 22+, `pnpm`
- Go 1.22+, Rust (`rustc`), `g++` (C++20), Java 17+ (`javac` / `java`)
- Docker Compose (for local PostgreSQL)

## Local Development

1. Copy `.env.example` to `.env` and fill in `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` / `JWT_SECRET` if using GitHub OAuth locally.
2. Start PostgreSQL: `make infra-up`
3. Run database migrations: `make migrate`
4. Pre-compile native runners: `make build-runners`
5. Start the API: `make dev-back`
6. In another terminal, start the frontend: `make dev-front`

## Commands

- `make sync-algorithms` — refresh `backend/algorithms/catalog.json` and `backend/algorithms/sources/cp-algorithms/` from upstream CP-Algorithms.
- `make build-runners` — compile Go, Rust, C++, and Java runners into `backend/runners/bin/`.
- `make contracts` — export `contracts/openapi.json` and regenerate `frontend/src/api/schema.d.ts`.
- `make test` — run conformance, executor, OAuth, persistence, and benchmark tests.
