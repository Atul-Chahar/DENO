# Deno — Tech Stack

What Deno is built with, why, and where each piece lives in the repo. Deployment:
[`09_FREE_DEPLOYMENT.md`](09_FREE_DEPLOYMENT.md). Variables: [`10_CONFIGURATION.md`](10_CONFIGURATION.md).

## 1. At a glance

| Layer | Technology | Hosted on (prod) |
|---|---|---|
| Web app | Next.js 16, React 19, TypeScript, hand-written CSS | Vercel |
| Auth | Supabase Auth (email + password, Google OAuth, TOTP 2FA) via `@supabase/ssr` | Supabase |
| API | Python 3.12, FastAPI, Pydantic v2, MCP server | Vercel Python function (`hnd1`) |
| Agents | LangGraph `StateGraph` + LangChain (structured output, Postgres checkpointer) | Vercel Queues push subscriber |
| LLM | NVIDIA NIM (OpenAI-compatible): Nemotron chat, fallback, embed and rerank models (docs/10) | NVIDIA |
| Database | PostgreSQL + pgvector (`halfvec` 2048-d), SQLAlchemy 2 async + asyncpg, Alembic | Supabase |
| Cache / events / limits | Redis (`redis[hiredis]`) | Upstash |
| Background jobs | Vercel Queues (production) or taskiq (local) | Vercel |
| Scheduled jobs | Vercel Cron → `/internal/cron/*` (local: taskiq scheduler) | Vercel |
| Web search | Exa (default), Brave or SearXNG (optional) | hosted API |
| Scraping | httpx (HTTP/2), selectolax, defusedxml | — |
| Text analysis | NumPy (Burrows' Delta stylometry), regex anti-slop gates | — |
| Observability | structlog JSON logs, Prometheus metrics, Sentry, Langfuse | Vercel logs |
| Billing (not live) | Stripe code in place; Razorpay planned | — |
| Tooling | uv workspace, ruff, mypy `--strict`, pytest, schemathesis, ESLint, tsc | GitHub Actions |

## 2. Repository layout

The folder map is in the [README](../README.md#repository-map).

## 3. Request paths

**Page load:** browser → Vercel (Next.js renders the page; `proxy.ts` refreshes the Supabase session cookie
and protects `/app`).

**API call:** browser → `https://deno-web-eight.vercel.app/api/v1/...` → Next.js rewrite (`BACKEND_URL`) →
the Vercel function `deno-api`. The browser sends `Authorization: Bearer <Supabase access token>`. FastAPI verifies it
against the project's JWKS and scopes every query to the token's `sub`. Users with 2FA must hold an `aal2` session.

**Validation run:** API → Vercel Queues message (`graph-runs`) → push subscriber function → LangGraph graph:
query planning → parallel source fetches (keyless sources + optional Brave `site:` search) → retrieval and
rerank → analysts → citation check → critic → verdict. State is checkpointed in Postgres, so a redelivered
message resumes (also when a run hands off at its 270 s budget). Progress events go to Redis and stream to the
browser over SSE.

## 4. Key choices

- **Supabase for Postgres and Auth:** no auth code to maintain; pgvector built in; free tier.
- **LangGraph rather than ad-hoc scripts:** typed state, checkpoints and retries, parallel `Send` branches,
  and the same graph runs in a worker or a one-shot job.
- **NVIDIA NIM:** free trial key, OpenAI-compatible. The 40 req/min cap is enforced client-side through Redis.
- **Vercel Queues instead of an always-on worker:** one push-delivered message per run; nothing runs while
  idle, and a redelivered message resumes from the checkpoint. No containers, no second cloud.
- **Same code everywhere:** the API and the queue subscriber are two functions built from one deploy.
- **Tokyo region for everything:** Supabase, Upstash and the Vercel functions (`hnd1`) sit side by side,
  which keeps database round trips short.

## 5. Local development

```bash
uv sync
uv run alembic upgrade head
uv run uvicorn deno_api.main:app --host 127.0.0.1 --port 8000
uv run taskiq worker deno_worker.tasks:broker --workers 1    # runs the graphs locally (TASK_RUNNER=taskiq)
cd web && npm install && npm run dev                         # http://localhost:3000
```

Checks before pushing:
```bash
uv run ruff check . && uv run mypy && uv run pytest          # integration tests need TEST_DATABASE_URL (CI provides one)
cd web && npm run lint && npm run typecheck && npm run build
```
