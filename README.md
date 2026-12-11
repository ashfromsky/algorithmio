# Algorithmio

Algorithmio is a multi-language algorithm sandbox and benchmark. This repository
contains the initial API, typed frontend, contract-generation pipeline, and local
PostgreSQL infrastructure; algorithm runners and full product screens are not
implemented yet.

## Requirements

- Python 3.12+
- Node.js 20.19+ and pnpm
- uv
- Docker Compose (for local PostgreSQL)

## Local development

1. Copy `.env.example` to `.env`.
2. Start PostgreSQL with `make infra-up`.
3. Run database migrations with `make migrate`.
4. Start the API with `make dev-back`.
5. In another terminal, start the frontend with `make dev-front`.

The backend runs from `backend/` with:

```sh
uv run granian --interface asgi app.main:app --reload
```

The API health endpoint is `http://localhost:8000/api/health`. The frontend
proxies `/api` requests to the local backend.

## API contract

Run `make contracts` after changing backend schemas or routes. This exports
`contracts/openapi.json` and regenerates `frontend/src/api/schema.d.ts`.
