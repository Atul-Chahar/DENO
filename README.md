# Deno — go-to-market for founders

Deno checks a startup idea against real public evidence, then helps the founder launch it: posts that don't read
as AI, and marketing videos and stills made by the founder's own AI through Deno's MCP server and the
`deno-studio` Claude Code plugin.

**Live:** https://deno-web-eight.vercel.app · **User docs:** https://deno-web-eight.vercel.app/docs

Deno never posts, votes or messages by itself. A person reviews and presses send.

## The three parts

| Part | What happens | Code |
|---|---|---|
| **Validate** | Idea → search queries → public posts (Reddit, Hacker News, GitHub, websites, X, LinkedIn, Product Hunt) → retrieval → analyst claims → citation check → Build / Pivot / Kill / Insufficient evidence | `packages/graphs` (`validation/`), `packages/sources`, `packages/rag` |
| **Write** | A 7, 14 or 30 day content plan in the founder's voice; every draft passes anti-slop, voice and ban-risk checks | `packages/graphs` (`content/`), `packages/gates` |
| **Create (Studio)** | The founder's AI writes a film as HTML and JavaScript, the local `studio` kit renders it, the dashboard keeps and reviews it | `packages/studio`, `plugin/`, `apps/api` (`mcp_server.py`) |

## Repository map

```
apps/api/           deno_api     FastAPI app: REST routes (v1/), MCP server, sign-in checks, cron
apps/worker/        deno_worker  runs the graphs: Vercel Queues subscriber (live), taskiq worker (local)
packages/core/      deno_core    settings, database models and queries, job queue, fair run line, events
packages/llm/       deno_llm     model router, rate limiter, prompts
packages/sources/   deno_sources clients for the public sources
packages/rag/       deno_rag     store, search and rank the collected posts
packages/graphs/    deno_graphs  the two LangGraph graphs (validation, content)
packages/gates/     deno_gates   anti-slop checks and quality scoring
packages/studio/    deno_studio  playbooks, styles, recipes, film manifest checks, media search
plugin/                          Claude Code plugin and the `studio` command line kit (kit/)
web/                             Next.js app: public site, docs, sign-in, dashboard
server/                          the two files Vercel starts the backend from
migrations/                      database migrations (Alembic)
scripts/                         developer tools: run a validation, probe sources, build the plugin, set a plan
evals/                           quality checks for the gates, retrieval and verdicts
tests/                           unit and integration tests
deploy/backup/                   database backup and restore scripts
docs/                            design notes and runbooks (see below)
```

## How a validation run flows

1. The browser calls `POST /api/v1/projects/{id}/runs` (`apps/api/src/deno_api/v1/projects.py`).
2. `deno_core.jobs.enqueue` puts the run in the fair run line, then on the queue.
3. `deno_worker/queue.py` receives it and starts the graph (`deno_graphs/validation/graph.py`).
4. The graph's steps are in `validation/nodes.py`; the verdict rules are in `validation/verdict.py`.
5. Progress events go through Redis and stream to the browser.

## Documentation

| Doc | What it covers |
|---|---|
| [`docs/11_TECH_STACK.md`](docs/11_TECH_STACK.md) | Stack, request paths, key choices |
| [`docs/09_FREE_DEPLOYMENT.md`](docs/09_FREE_DEPLOYMENT.md) | How it is deployed, releases, rollback |
| [`docs/10_CONFIGURATION.md`](docs/10_CONFIGURATION.md) | Every environment variable |
| [`docs/supabase-setup.md`](docs/supabase-setup.md) | Supabase Auth settings and keys |
| [`docs/18_CREATION_STUDIO_PLAN.md`](docs/18_CREATION_STUDIO_PLAN.md) | The Studio: MCP tools, plugin, kit |
| [`docs/19_DEMO_DAY.md`](docs/19_DEMO_DAY.md) | Many users at once |
| [`docs/17_HANDOFF.md`](docs/17_HANDOFF.md) | Current state and next steps |

## Run it locally

Needs Python 3.12+ with [uv](https://docs.astral.sh/uv/) and Node 22+. Postgres and Redis are the hosted Supabase
and Upstash from `.env`: no containers.

```bash
cp .env.example .env              # NIM key, Supabase DATABASE_URL etc. (docs/10_CONFIGURATION.md)
cp web/.env.example web/.env.local
uv sync && uv run alembic upgrade head
uv run uvicorn deno_api.main:app --host 127.0.0.1 --port 8000
uv run taskiq worker deno_worker.tasks:broker --workers 1
cd web && npm install && npm run dev   # http://localhost:3000
```

Without Supabase keys the app runs in dev mode (no login). Next.js proxies `/api/*` to `BACKEND_URL`.

## Checks

```bash
uv run ruff check . && uv run ruff format --check . && uv run mypy && uv run pytest   # integration tests need TEST_DATABASE_URL
uv run python scripts/build_plugin.py --check
node --test plugin/kit/test/*.test.mjs
cd web && npm run lint && npm run typecheck && npm run build
```

## Deploy

```bash
uv run alembic upgrade head     # first, if the change has a migration
git push origin main            # Vercel redeploys both projects: deno-web (web/) and deno-api (repo root)
```

## License

Source-available, not open source. You may read the code and use the Deno Studio plugin for your own projects; you may not copy, republish or redistribute it. See [LICENSE](LICENSE).
