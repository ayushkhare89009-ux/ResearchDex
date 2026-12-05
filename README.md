# ResearchDex

**ResearchDex** is an open-source, self-hostable research assistant built for verifiable multi-paper synthesis. Every extracted claim is tied to a page number and an exact quote from its source PDF.

## Phase 1 Scope

This repository implements **Phase 1 (Foundation & Authentication)**:

- **Frontend** (`frontend/`): Next.js (App Router), TypeScript, Tailwind CSS, React
  - Top navigation bar (`Overview`, `Projects`, `Papers`, `Comparison`, `Research Gaps`) with light/dark theme toggle and logout
  - Connected `/signup` and `/login` pages backed by FastAPI authentication
  - Protected workspace views with real session state and honest empty states (no fake research data, no PDF/RAG pipeline yet)
- **Backend** (`backend/`): Python, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic
  - `User` model (`id`, `name`, `email`, `password_hash`, `created_at`)
  - Argon2 password hashing (`pwdlib`), JWT authentication (`PyJWT`) via `HttpOnly` cookie and `Authorization: Bearer` header
  - Endpoints: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `GET /api/health`
- **Infrastructure** (`docker-compose.yml`): PostgreSQL (`pgvector/pgvector:pg16`), Redis (`redis:7-alpine`), backend, and frontend services.

## Project Structure

```text
.
├── .env.example
├── docker-compose.yml
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── alembic.ini
│   ├── alembic/
│   │   ├── env.py
│   │   ├── script.py.mako
│   │   └── versions/
│   │       └── 20261204_0001_create_users_table.py
│   ├── app/
│   │   ├── main.py
│   │   ├── api/
│   │   │   ├── deps.py
│   │   │   └── routes/
│   │   │       ├── auth.py
│   │   │       └── health.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   └── security.py
│   │   ├── db/
│   │   │   ├── base.py
│   │   │   └── session.py
│   │   ├── models/
│   │   │   └── user.py
│   │   └── schemas/
│   │       └── auth.py
│   └── tests/
│       └── test_auth.py
└── frontend/
    ├── Dockerfile
    ├── next.config.ts
    ├── package.json
    ├── postcss.config.mjs
    ├── tsconfig.json
    └── src/
        ├── app/
        │   ├── globals.css
        │   ├── layout.tsx
        │   ├── page.tsx
        │   ├── login/page.tsx
        │   ├── signup/page.tsx
        │   ├── projects/page.tsx
        │   ├── papers/page.tsx
        │   ├── comparison/page.tsx
        │   └── gaps/page.tsx
        ├── components/
        │   ├── AuthForm.tsx
        │   ├── EmptyStatePanel.tsx
        │   ├── PageHeader.tsx
        │   ├── ThemeProvider.tsx
        │   ├── TopNavBar.tsx
        │   └── WorkspaceShell.tsx
        └── lib/
            ├── api.ts
            └── auth-context.tsx
```

## Setup & Running

### Option 1: Docker Compose (recommended)

1. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
   Update `JWT_SECRET_KEY` in `.env` before deploying outside local development.

2. Start all services (PostgreSQL, Redis, FastAPI backend with Alembic migrations, and Next.js frontend):
   ```bash
   docker compose up --build
   ```

3. Open the application:
   - Frontend: `http://localhost:3000`
   - Backend API & OpenAPI docs: `http://localhost:8000/docs`

### Option 2: Local Development (without full Docker stack)

1. Ensure PostgreSQL 16 (and optionally Redis) is running and create the database/user matching `.env`:
   ```bash
   cp .env.example .env
   ```

2. Start the backend:
   ```bash
   cd backend
   python -m venv .venv
   # Windows PowerShell: .venv\Scripts\Activate.ps1
   # Linux/macOS: source .venv/bin/activate
   pip install -r requirements.txt
   alembic upgrade head
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

3. Start the frontend in a second terminal:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. Run backend tests:
   ```bash
   cd backend
   pytest -v
   ```
