# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

GFD v2 is a full-stack mining management system (Gestión Minera) with:
- **Backend:** FastAPI + PostgreSQL/PostGIS (Python 3.12)
- **Frontend:** Next.js App Router + TypeScript

## Commands

### Backend
```bash
# Start full stack (PostgreSQL + FastAPI with hot-reload)
docker-compose up

# Run backend directly (requires DB running)
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# Run database migrations
alembic upgrade head

# Run tests
pytest

# Run a single test file
pytest app/tests/test_auth.py

# Run a single test
pytest app/tests/test_auth.py::test_login
```

### Frontend
```bash
cd frontend
npm run dev      # Development server (port 3000)
npm run build    # Production build
npm start        # Production server
```

## Architecture

### Backend (`/app`)

**Entry point:** `app/main.py` — configures FastAPI app, registers all routers, CORS middleware.

**API layer** (`app/api/v1/`): One file per resource. Each router is imported in `main.py`. Resources: `auth`, `users`, `titulos_mineros`, `frentes_produccion`, `produccion`, `operarios`, `minerales`, `turnos`, `archivos_geoespaciales`, `titulos_mineros_minerales`.

**Core utilities** (`app/core/`):
- `database.py` — async SQLAlchemy engine and session factory
- `dependencies.py` — FastAPI dependencies: `get_current_user()`, `require_role()`
- `security.py` — JWT creation/verification, password hashing
- `audit.py` — `audit()` and `audit_durable()` for action logging

**Models** (`app/models/`): SQLAlchemy ORM models using the `gfd` PostgreSQL schema. All tables include `created_at`/`updated_at` timestamps.

**Schemas** (`app/schemas/`): Pydantic v2 schemas for request/response validation, one file per resource.

### Frontend (`/frontend`)

**Routing:** Next.js App Router under `frontend/app/`. Key route groups:
- `/login` — authentication entry
- `/dashboard/*` — titular/operario views
- `/admin/*` — admin-only views

**Feature modules** (`frontend/src/features/`): `auth`, `geovisor`, `operarios`, `titles`, `users`. Each feature encapsulates its own components, hooks, and API calls.

**Shared utilities** (`frontend/src/shared/`):
- `api/` — fetch wrapper with Bearer token injection and 401/403 redirect handling
- `auth/` — token storage (localStorage)
- `rbac/` — role-based rendering helpers

**TypeScript path alias:** `@/*` maps to `frontend/` root.

### Auth & RBAC

- JWT Bearer tokens stored in localStorage
- Three roles: `admin_gfd`, `titular`, `operario`
- Backend: use `Depends(get_current_user)` or `Depends(require_role("admin_gfd"))` on endpoints
- Frontend: role-aware rendering via `frontend/src/shared/rbac/`

### Database

- PostgreSQL with PostGIS extension, schema `gfd`
- Async access via `asyncpg`; sync access (scripts/migrations) via `psycopg`
- All migrations in `alembic/versions/`
- Key tables: `usuarios`, `titulos_mineros`, `frentes_produccion`, `produccion`, `minerales`, `titulo_mineral`, `turnos`, `usuarios_operarios`, `audit_logs`

### Environment

Backend config via `.env` (see `.env.example`). Key variables:
- `DATABASE_URL` — async connection string
- `JWT_SECRET` — signing key
- `CORS_ORIGINS` — allowed frontend origins

Frontend config via `.env.local`:
- `NEXT_PUBLIC_API_BASE_URL` — backend API URL (production: Railway)
