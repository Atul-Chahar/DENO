# Deno Studio (site name: Kinora, working name)

> **Your Claude makes the video.** Find what is going viral in your niche, study how a creator edits, turn a raw
> clip of you talking into a finished short, or make a launch film, explainer or story video from one sentence.
> Rendered on your computer. Pay once, no AI credits.

**Live:** https://deno-web-eight.vercel.app

---

## Overview

Since December 2026 Deno is an all-round AI video tool for YouTubers, marketers, founders and personal brands
(docs/17 §"2026-12-03 pivot"). It has three parts:

1. **The MCP server** (`/mcp` on the API): playbooks, 14 recipes, 8 styles, licensed media search, copy checks,
   saving versions (with or without a project: videos default to "My videos") and frame-pinned review notes.
2. **The Claude Code plugin `deno-studio`** and its local **`studio` kit**: renders the film Claude writes, plus
   `studio viral` (the most-watched videos in a niche), `studio study` (a video or a creator's edit taken apart),
   `studio trim` (pauses cut out of a talking clip), captions, voice-over, mixing and a local review page.
3. **The web app**: the homepage (`web/app/(v2)`), sign-in, the dashboard home with "What do you make?" onboarding,
   the video library and review pages, public docs and the video gallery.

The idea-validation and content-planning engine (LangGraph agents, NVIDIA NIM) is still in the codebase and the
MCP still exposes it, but it is no longer part of the product's front door (`/app` redirects to `/app/home`).

**Non-negotiable:** Deno never posts for anyone. Other creators' videos are studied for style only and never
re-hosted or reused in a video.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Web | Next.js 16 + React 19 (TypeScript), Supabase Auth via `@supabase/ssr` — on **Vercel** |
| API | Python 3.12, FastAPI, Pydantic v2 — a **Vercel** Python function (Tokyo) |
| Agents | LangGraph + LangChain, Postgres checkpointer — one **Vercel Queues** message per run, run by a push subscriber |
| LLM | NVIDIA NIM (Nemotron 3.5 Super 120B, Nemotron 3.5 Lightning 30B fallback, Nemotron embed/rerank) |
| Data | **Supabase** Postgres + pgvector (SQLAlchemy async, Alembic); **Upstash** Redis |
| Search | Keyless sources (Reddit via Arctic Shift, HN, GitHub, websites) + optional Brave Search API for `site:` discovery |

Full breakdown: [`docs/11_TECH_STACK.md`](docs/11_TECH_STACK.md).

---

## Documentation

| Doc | What it covers |
|---|---|
| [`docs/09_FREE_DEPLOYMENT.md`](docs/09_FREE_DEPLOYMENT.md) | **How it's deployed and how to deploy** — live URLs, resources, from-scratch setup, releases, rollback, gotchas |
| [`docs/10_CONFIGURATION.md`](docs/10_CONFIGURATION.md) | **Every environment variable** — backend, web, secrets, prod values |
| [`docs/11_TECH_STACK.md`](docs/11_TECH_STACK.md) | Stack, repo layout, request paths, local development |
| [`docs/supabase-setup.md`](docs/supabase-setup.md) | Supabase Auth settings and keys |
| [`docs/runbooks.md`](docs/runbooks.md) | Incident procedures |
| [`docs/01_PRD.md`](docs/01_PRD.md) … [`docs/08_DEVELOPMENT_PLAN.md`](docs/08_DEVELOPMENT_PLAN.md) | Product, architecture, research, plan |
| [`progress.md`](progress.md) | Build log |

---

## Quickstart (local)

Prerequisites: Python 3.12+ with [uv](https://docs.astral.sh/uv/), Node 20+. Postgres and Redis are the hosted
Supabase and Upstash from `.env`: no containers.

```bash
cp .env.example .env              # NIM key, Supabase DATABASE_URL etc. — docs/10_CONFIGURATION.md
cp web/.env.example web/.env.local
uv sync && uv run alembic upgrade head
uv run uvicorn deno_api.main:app --host 127.0.0.1 --port 8000
uv run taskiq worker deno_worker.tasks:broker --workers 1
cd web && npm install && npm run dev   # http://localhost:3000
```

Without Supabase keys the app runs in dev mode (no login). Next.js proxies `/api/*` to `BACKEND_URL`.

## Tests

```bash
uv run ruff check . && uv run mypy && uv run pytest     # integration tests need TEST_DATABASE_URL (CI provides one)
uv run pytest -m live                                   # live NIM tests (opt-in)
cd web && npm run lint && npx tsc --noEmit && npm run build
```

## Deploy

```bash
uv run alembic upgrade head     # first, if the change has a migration
git push origin main            # Vercel redeploys both projects: deno-web (web/) and deno-api (repo root)
```

Details, first-time setup and rollback: [`docs/09_FREE_DEPLOYMENT.md`](docs/09_FREE_DEPLOYMENT.md).
