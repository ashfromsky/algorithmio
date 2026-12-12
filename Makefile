.PHONY: infra-up migrate contracts dev-back dev-front sync-algorithms build-runners test

infra-up:
	docker compose --env-file .env -f infra/docker-compose.yml up -d

migrate:
	cd backend && uv run alembic upgrade head

contracts:
	./contracts/generate.sh

sync-algorithms:
	cd backend && uv run python scripts/sync_algorithms.py

build-runners:
	./backend/runners/build.sh

test:
	cd backend && uv run pytest

dev-back:
	cd backend && uv run granian --interface asgi app.main:app --reload

dev-front:
	cd frontend && pnpm dev
