# Deno — Configuration Reference

Every variable the backend and the web app read: what it does, its default, and what production uses
today. Deployment steps are in [`09_FREE_DEPLOYMENT.md`](09_FREE_DEPLOYMENT.md).

## 1. Where values live

| Place | Read by | Committed? |
|---|---|---|
| `.env` (repo root) | API, worker, scheduler, Alembic, scripts, when run locally | **No** (gitignored) |
| `.env.example` | template for `.env` | yes |
| `web/.env.local` | Next.js dev server and builds on your machine; `vercel link` also adds `VERCEL_OIDC_TOKEN` | **No** |
| `web/.env.example` | template for `web/.env.local` | yes |
| Vercel project `deno-api` env (Production + Preview) | production API and queue worker | set with `vercel env add` (docs/09 §3) |
| Vercel project `deno-web` env (Production) | production web build and runtime | set with `vercel env add` |

How the backend loads settings (`packages/core/src/deno_core/settings.py`, pydantic-settings), highest
priority first:
1. Environment variables.
2. Secret files in `DENO_SECRETS_DIR`, one file per setting name (Docker / Kubernetes secrets).
3. The env file `DENO_ENV_FILE` (default `.env` in the working directory).

Names are case-insensitive, and unknown variables are ignored (so `NVIDIA_NIM_MODEL`, `GATEWAY_PORT`
and other leftovers in an old `.env` do nothing). Lists are comma-separated.

With `ENVIRONMENT=production` the process **refuses to start** unless `SUPABASE_URL` and a
`postgresql…` `DATABASE_URL` are set (`NVIDIA_NIM_API_KEY` is optional since 2026-12-09: without it idea
validation and content plans answer 503 `feature_unavailable`, the video tools work as usual), and, with `WEB_SEARCH_PROVIDER=brave`,
a `BRAVE_SEARCH_API_KEY`.

Legend for the **Prod** column: 🔒 = a secret Vercel env var, `—` = not set (default applies).

---

## 2. Backend variables

### Core
| Variable | Default | Prod | Purpose |
|---|---|---|---|
| `ENVIRONMENT` | `development` | `production` | `development` / `test` / `staging` / `production`. Production turns on the startup checks above |
| `LOG_LEVEL` | `info` | — | `debug` / `info` / `warning` / `error` |
| `LOG_JSON` | `true` | `true` | structlog JSON lines (Cloud Logging parses them). `false` = readable dev output |

### LLM (NVIDIA NIM)
| Variable | Default | Prod | Purpose |
|---|---|---|---|
| `NVIDIA_NIM_API_KEY` | — | 🔒 `nim-key` | One key for every LLM, embedding and rerank call (40 req/min hard cap) |
| `NVIDIA_NIM_EXTRA_API_KEYS` | empty | 🔒 optional | More NIM keys, comma-separated. Each has its own 40/min budget; each run is bound to one key; the run line grows by `RUN_QUEUE_CAPACITY` per key. The only lever that raises validations per hour (~15/h per key) |
| `NVIDIA_NIM_BASE_URL` | `https://integrate.api.nvidia.com/v1` | same | OpenAI-compatible endpoint |
| `LLM_MODEL_FAST` | `nvidia/nemotron-3.5-super-vl-120b-a12b` | — | `Role.FAST`: short structured calls (max 1500 tokens, ½ timeout) |
| `LLM_MODEL_STRONG` | same | — | `Role.STRONG`: long reasoning (max 3000 tokens, 1.5× timeout) |
| `LLM_MODEL_JUDGE` | same | — | `Role.JUDGE`: grading (max 1200 tokens) |
| `LLM_MODEL_FALLBACK` | `nvidia/nemotron-3.5-lightning-30b-a3b` | — | Every role falls back to it on error (`deno_llm/router.py`) |
| `LLM_PROVIDER` | `openai` | — | LangChain `init_chat_model` provider; `openai` = NIM's OpenAI-compatible API |
| `LLM_STRUCTURED_METHOD` | `json_schema` | — | `json_schema` / `json_mode` / `function_calling` (function calling doesn't work on NIM) |
| `LLM_REQUESTS_PER_MINUTE` | `36` | — | Client-side limiter, 1–40, shared through Redis |
| `LLM_TIMEOUT_SECONDS` | `20` | — | Per call, scaled by role (fast 0.5x, strong 1.5x, judge 1x); then one retry, then the fallback model |
| `LLM_THINKING_ROLES` | empty | — | Roles that keep Nemotron "thinking" on (about 10× slower), e.g. `judge` |
| `LLM_RUN_TOKEN_BUDGET` | `400000` | — | Hard stop per validation run |
| `LLM_USD_PER_MTOK_INPUT` / `_OUTPUT` | `0` | — | Cost accounting; NIM trial keys are free |
| `EMBED_MODEL` | `nvidia/nemotron-3-embed-1b` | — | 2048-d embeddings (stored as `halfvec`) |
| `RERANK_MODEL` | `nvidia/llama-nemotron-rerank-vl-1b-v2` | — | Reranker for retrieval |
| `LANGFUSE_PUBLIC_KEY` / `LANGFUSE_SECRET_KEY` | empty | — | LLM tracing (optional) |
| `LANGFUSE_HOST` | `https://cloud.langfuse.com` | — | |

### Data
| Variable | Default | Prod | Purpose |
|---|---|---|---|
| `DATABASE_URL` | empty | 🔒 `database-url` | `postgresql+asyncpg://postgres.<ref>:<pw>@aws-0-<region>.pooler.supabase.com:5432/postgres` (session pooler :5432 in `.env`, used by Alembic). The production secret uses the **transaction pooler :6543**: the session pooler allows only 15 clients project-wide |
| `VALKEY_URL` | `redis://127.0.0.1:6379/0` | 🔒 `valkey-url` | Redis/Valkey: run events (SSE), run leases, rate limits, LLM cache, taskiq broker. `rediss://` for Upstash |
| `SCRAPED_TEXT_RETENTION_DAYS` | `90` | — | The purge cron deletes scraped text older than this |
| `TEST_DATABASE_URL` | local `postgres-test` | n/a | Integration tests only. Never point it at Supabase: the tests drop every table, and the test setup refuses Supabase hosts |

### Auth (Supabase)
| Variable | Default | Prod | Purpose |
|---|---|---|---|
| `SUPABASE_URL` | empty | `https://bfinvyflanpjfzlisspq.supabase.co` | JWKS for token checks. Empty = dev mode (every request is one fixed dev user) |
| `SUPABASE_JWT_AUDIENCE` | `authenticated` | — | Expected `aud` claim |
| `SUPABASE_LEGACY_JWT_SECRET` | empty | — | Only for old projects on shared HS256 secrets |
| `SUPABASE_SECRET_KEY` | empty | 🔒 `supabase-secret` | `sb_secret_…`, server only. `DELETE /me` uses it to remove the login too |

### Search and sources
| Variable | Default | Prod | Purpose |
|---|---|---|---|
| `WEB_SEARCH_PROVIDER` | `exa` | `exa` | `site:` discovery for X, LinkedIn posts, Product Hunt: `exa` (no key needed), `brave`, `searxng` (local), or `none`. Exa has no X index: tweets are found through mirror pages, so X coverage is thin without `brave` |
| `EXA_API_KEY` | empty | 🔒 recommended | With a key, searches go to Exa's documented API (`api.exa.ai/search`, billed per request, own rate limit). Without one, the keyless hosted endpoint (`mcp.exa.ai`), rate limited per shared IP. Capped at 600 searches a day here |
| `BRAVE_SEARCH_API_KEY` | empty | 🔒 when used | Brave Search API key (~1,000 queries a month on the free credit; capped at 30 a day) |
| `SEARXNG_URL` | `http://127.0.0.1:8890` | — | A local SearXNG, only with `WEB_SEARCH_PROVIDER=searxng` |
| `SOURCES_ROBOTS_OPT_IN` | empty | — | Hosts fetched even though robots.txt disallows bots. **Only after legal review** |
| `SOURCES_USER_AGENT` | empty | — | Custom fetcher user agent |
| `GITHUB_TOKEN` | empty | — | Optional. Ideas that link a public GitHub repo are read through api.github.com (description, topics, README). Without a token GitHub allows 60 requests/hour per IP (2 per run); a fine-grained token with no scopes raises that to 5,000 |
| `TAKEDOWN_RATE_LIMIT_PER_HOUR` | `5` | — | Public takedown form limit |

### Studio (docs/18)
| Variable | Default | Prod | Purpose |
|---|---|---|---|
| `PEXELS_API_KEY` | empty | 🔒 optional | Stock video and photos for `search_media` (free; 200 req/h until Pexels raises it). Results cached 24 h in Valkey |
| `PIXABAY_API_KEY` | empty | 🔒 optional | Stock video and photos (free; 100 req/min; the 24 h cache is required by their terms) |
| `FREESOUND_API_KEY` | empty | 🔒 optional | Sound effects and music loops, CC0 only (free; 2,000 req/day). Without the three media keys, `search_media` falls back to keyless Wikimedia Commons + Internet Archive |
| `STUDIO_BUCKET` | `studio` | — | Private Supabase Storage bucket (created by migration 0006). Uses `SUPABASE_SECRET_KEY` for signed URLs |
| `STUDIO_UPLOAD_MAX_BYTES` | `52428800` | — | Per-file cap for opt-in MP4/zip uploads (Supabase free plan: 50 MB per file, 1 GB in total). By default a version stores only poster (< 400 KB) + contact sheet (< 600 KB) JPEGs, about 250 KB; the MP4s stay on the founder's disk |
| `STUDIO_VERSIONS_PER_MONTH_FREE` / `_PRO` | `30` / `1000` | — | Saved studio versions per month by plan; `internal` is unlimited |
| `MCP_READS_PER_MINUTE` / `MCP_WRITES_PER_MINUTE` | `120` / `30` | — | Per-founder MCP rate limits by tool group |
| `MEDIA_SEARCHES_PER_HOUR` | `60` | — | Per-founder `search_media` limit (protects the providers' quotas) |

### Jobs and crons
| Variable | Default | Prod | Purpose |
|---|---|---|---|
| `TASK_RUNNER` | `taskiq` | `vercel_queue` | `taskiq` = Valkey queue + local worker; `vercel_queue` = one Vercel Queues message per run, run by the push subscriber |
| `RUN_QUEUE_CAPACITY` | `2` | — | Graph runs executing at once **per NIM key**; the rest wait in a fair first-come line with their place shown (docs/19) |
| `RUN_QUEUE_MAX_WAITING` | `60` | — | When this many runs are already waiting, new ones get a polite 503 ("try again in about N min; your idea is saved") |
| `RUN_QUEUE_AVG_RUN_S` | `240` | — | Average run length, only for the "about N min" estimate |
| `RUN_TIME_BUDGET_S` | `270` | — | Seconds a run may use per function invocation before handing off to the next delivery (Hobby functions stop at 300 s) |
| `CRON_SECRET` | empty | 🔒 | Vercel Cron's bearer token for `/internal/cron/*`; empty = those endpoints answer 404 |

### Payments (Razorpay: built, waiting for keys)
Lifetime is a Razorpay order at the server's price (`packages/core/src/deno_core/pricing.py`); Monthly is a Razorpay
Subscription. Code: `apps/api/src/deno_api/v1/payments.py`, web `/checkout`. Until the key pair is set, `/checkout`
says "Checkout opens soon" and offers the free install.

| Variable | Default | Prod | Purpose |
|---|---|---|---|
| `RAZORPAY_KEY_ID` | empty | `rzp_live_…` | Public key id; the browser's checkout needs it |
| `RAZORPAY_KEY_SECRET` | empty | 🔒 | Creates orders, checks payment signatures |
| `RAZORPAY_WEBHOOK_SECRET` | empty | 🔒 | The secret typed in Dashboard → Webhooks; verifies `/api/v1/billing/razorpay/webhook` |
| `RAZORPAY_PLAN_MONTHLY` | empty | `plan_…` | Monthly plan (Dashboard → Subscriptions → Plans, $19/month). Empty = Monthly says "opens soon" |

Turning it on, in this order:
1. Run migration 0007 (`uv run alembic upgrade head`): it only adds the `payments` table.
2. Razorpay Dashboard → Account & Settings → International payments: turn on, so non-Indian cards can pay in USD.
3. Dashboard → Webhooks → Add: URL `https://deno-api-swart.vercel.app/api/v1/billing/razorpay/webhook`, a secret
   of your choice, events `order.paid`, `payment.captured`, `payment.failed`, `subscription.activated`,
   `subscription.charged`, `subscription.cancelled`, `subscription.halted`, `subscription.completed`.
4. Set the four variables on the `deno-api` Vercel project, redeploy, and buy once with test keys (`rzp_test_…`)
   before switching to live keys.

### Billing (Stripe, not used: replaced by Razorpay)
| Variable | Default | Prod | Purpose |
|---|---|---|---|
| `STRIPE_SECRET_KEY` | empty | — | Billing endpoints answer 503 until this and the price are set |
| `STRIPE_WEBHOOK_SECRET` | empty | — | Verifies `/api/v1/billing/webhook` |
| `STRIPE_PRICE_PRO` | empty | — | `price_…` for Pro monthly |
| `APP_URL` | `http://localhost:3000` | `https://deno-web-eight.vercel.app` | Where Stripe sends people back |

### Observability
| Variable | Default | Prod | Purpose |
|---|---|---|---|
| `SENTRY_DSN` | empty | — | Error reporting |
| `SENTRY_TRACES_SAMPLE_RATE` | `0.05` | — | 0–1 |
| `METRICS_TOKEN` | empty | — | Bearer token for `GET /metrics`; empty = loopback only |
| `WORKER_METRICS_PORT` | `9000` | — | taskiq worker Prometheus port |

### HTTP
| Variable | Default | Prod | Purpose |
|---|---|---|---|
| `WEB_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | `https://deno-web-eight.vercel.app` | CORS allow-list for browsers calling the API directly |
| `BACKEND_HOST` / `BACKEND_PORT` | `127.0.0.1` / `8000` | — | Local uvicorn bind (the image always listens on `0.0.0.0:8000`) |
| `API_RATE_LIMIT_PER_MINUTE` | `60` | — | Per-user API limit |
| `REQUEST_MAX_BYTES` | `1048576` | — | Request body cap |

### Process-level
| Variable | Purpose |
|---|---|
| `DENO_ENV_FILE` | Env file path (default `.env`) |
| `DENO_SECRETS_DIR` | Directory of secret files |

---

## 3. Web variables (`web/`)

| Variable | Exposed to browser | Prod (Vercel) | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | `https://bfinvyflanpjfzlisspq.supabase.co` | Supabase client |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | `sb_publishable_…` | Browser-safe key. **Never** put the secret key in `web/` |
| `NEXT_PUBLIC_SITE_URL` | yes | `https://deno-web-eight.vercel.app` | Auth email and OAuth redirects |
| `BACKEND_URL` | no (Vercel "Secret" type) | `https://deno-api-46vgcwltwa-an.a.run.app` | Target of the `/api/*` rewrite in `next.config.ts` |

All four are read **at build time**: after changing one, redeploy. With both Supabase variables empty,
the web app runs in dev mode (no login needed).

---

## 4. Production secrets

Secrets live as Vercel environment variables on `deno-api` (marked sensitive): `DATABASE_URL`,
`NVIDIA_NIM_API_KEY`, `VALKEY_URL`, `SUPABASE_SECRET_KEY`, `CRON_SECRET`, and `BRAVE_SEARCH_API_KEY` when
used. Rotate one with `vercel env rm NAME production` then `vercel env add NAME production`, and redeploy
(`vercel deploy --prod`, or push to `main`). Deployment steps and every variable: docs/09.
