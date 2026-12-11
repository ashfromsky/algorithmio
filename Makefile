.PHONY: infra-up migrate contracts dev-back dev-front

infra-up:
	docker compose --env-file .env -f infra/docker-compose.yml up -d

migrate:
	cd backend && uv run alembic upgrade head

contracts:
	./contracts/generate.sh

dev-back:
	cd backend && uv run granian --interface asgi app.main:app --reload

dev-front:
	cd frontend && pnpm dev
