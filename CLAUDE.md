# Deno — project guide for Claude

Since 2026-12-03 Deno is an all-round AI video tool (site name "Kinora", a placeholder): YouTubers, marketers,
founders and personal brands ask their own Claude for a video, and Deno's MCP + the `deno-studio` plugin + the local
`studio` kit make it (viral research, creator style study, raw clips to finished shorts, launch films, explainers).
Idea validation and content planning are still in the code but no longer in the product's front door (docs/17).
Owner: Atul (non-native English speaker; prefers plain, direct, step-by-step answers with exact click-paths).

**Start every session by reading `docs/17_HANDOFF.md`** (current state, pending user actions, next steps,
gotchas). Then the doc for the task at hand (map below). Re-check live state before acting (`gh pr list`,
`git log origin/main`, `npx --yes vercel@65.14.0 env ls production`): docs can lag by a few hours.

## Hard rules (decided by the user, don't re-litigate)
- **Infra (changed 2026-12-05, docs/27): website on a new Vercel account, backend on one Vultr server, Supabase
  unchanged.** The server runs the API + MCP, the taskiq worker, the scheduler, local Redis and Caddy as systemd
  services (`deploy/vultr/`), no Docker. The old Vercel account was paused for Fluid Active CPU (2026-12-04).
- **A validation run must finish in under 5 minutes** (measured 207–257 s; budget logic in
  `deno_graphs/validation/nodes.py` + `deno_worker/queue.py` hand-off). Re-measure after changes that touch runs.
- **Auth = hosted Supabase Auth.** Never propose local Supabase containers.
- **Agents = LangChain + LangGraph** (StateGraph, structured output, Postgres checkpointer). No ad-hoc agents.
- **Web = Next.js, design in `DESIGN.md`** (tokens `web/styles/tokens.css`, site `v2.css`, dashboard `dash.css`, sign-in
  `auth2.css`; `bridge.css` re-themes the older pages). Flat colours, **no gradients**, Geist, real video in every
  section. Pricing shown on the site is honest: real seat counts, no countdowns.
- **Other creators' videos are never re-hosted**: example reels play in Instagram's own embed with credit; study
  their style only, never reuse their footage, music or scripts.
- **Payments = Razorpay** (decided 2026-11-16, replacing the earlier Dodo plan and the Stripe code in
  `apps/api/src/deno_api/v1/billing.py`). Built behind env vars (`v1/payments.py`, web `/checkout`, docs/10
  "Payments"); waits for Atul's keys. Prices live in `deno_core/pricing.py` (the site reads them from the API).
- **Video rendering happens on the user's machine** (hosted rendering deferred). **Review happens there too**
  (`studio review`, decided 2026-11-17): never upload a founder's video to our servers just to show it back. **MP4s never go to Supabase
  Storage by default**: a version stores poster + contact-sheet JPEGs (~250 KB) and film.json (docs/18 §14).
- **Media must work with zero API keys** (Commons, Internet Archive, Openverse, yt-dlp, synthesized SFX); keys only
  add choice. Never put NC/ND-licensed media in a final; `unknown` licences are draft-only.
- **Every graph run goes through the fair run line** (`deno_core/runqueue.py`, via `enqueue`) because all runs share
  the NIM budget. New job types that call the LLM must use it too (docs/19).
- **Pricing is flexible**; don't over-plan it.

## Working with this user / environment
- The Claude Code auto-mode classifier **blocks**: merging my own PRs, production deploys, and production env-var
  changes on Vercel. Open PRs and give the user exact click-paths/commands; they merge and change prod env.
  Supabase/Google dashboard settings are also the user's to change.
- Merging to `main` auto-deploys BOTH Vercel projects (`deno-web` from `web/`, `deno-api` from repo root).
- **Open PRs against `main`.** A PR based on another feature branch doesn't reach `main` when merged (it happened with
  #30); the repo doesn't delete branches on merge, so GitHub won't retarget.
- **Dev and prod share ONE Supabase database** (no separate prod project yet). Test runs land in live data;
  migrations hit prod. Additive migrations only, and say so. Never write test keys into prod Redis without a
  throwaway prefix (e.g. `rqtest:*`) and delete them after.
- A contributor (GitHub `945040ad`) opens PRs; review them carefully (run checks, test live) before recommending merge.
- Run `uv run ruff check . --exclude launch-video && uv run ruff format --check . --exclude launch-video && uv run mypy && uv run pytest tests/unit`
  plus `uv run python scripts/build_plugin.py --check`, `node --test plugin/kit/test/*.test.mjs` and
  `cd web && ./node_modules/.bin/tsc --noEmit && ./node_modules/.bin/eslint .` before any PR, then wait for CI.
  Integration tests need Postgres (CI provides it; none locally). Redis tests use `fakeredis[lua]` (dev dependency).
- **When an MCP tool or prompt changes, update `web/lib/docs/tools.ts`** (the public docs and `/llms-full.txt` are
  generated from it) and, if setup steps change, `SETUP_PROMPT` in `web/lib/site.ts`.
- Studio content (playbooks, styles, recipes, skills) is edited in `packages/studio/src/deno_studio/content/` only;
  then `uv run python scripts/build_plugin.py` regenerates `plugin/skills/`. Founders get kit/plugin changes after
  merge with `/plugin marketplace update deno`.
- Private, never commit (gitignored): `docs/reference/` (third-party prompt text), `launch-video/`, `docs/OJT_DEMO_PREP.md`.
- **End of a work session:** update `docs/17_HANDOFF.md` (state, pending user actions, next steps), the relevant
  plan doc section, and this file if a rule or map changed; ship docs in a PR like code.

## Live system
| Piece | Where |
|---|---|
| Web | https://deno-web-eight.vercel.app (Vercel `deno-web`, root `web/`); home `/app/home`, Studio `/app/studio`, public docs `/docs`, `/llms.txt` |
| API | https://deno-api-swart.vercel.app (Vercel `deno-api`, repo root, region hnd1) — `/readyz`, `/api/v1/*` |
| Graph runs | `enqueue` joins the run line → Vercel Queues topic `graph-runs` → subscriber `deno_worker/queue.py` (entry shim `server/queues.py`); 2 runs per NIM key execute, the rest wait with their place shown |
| MCP server | https://deno-api-swart.vercel.app/mcp (21 tools + 5 prompts; OAuth via Supabase OAuth server; consent page `web/app/(auth)/oauth/consent`) |
| Studio plugin | `plugin/` in this public repo: `/plugin marketplace add Atul-Chahar/DENO`, `/plugin install deno-studio@deno`; local CLI `studio` (`plugin/kit/cli.mjs`) |
| DB / Auth | Supabase project `bfinvyflanpjfzlisspq` (ap-northeast-1); transaction pooler :6543 for the API; migration head 0007; Storage bucket `studio` |
| Redis | Upstash (SSE events, run leases, **run line `rq:*`**, rate limits, source + media cache) |
| LLM | NVIDIA NIM, 40 req/min cap per key (we use 36): `nvidia/nemotron-3.5-super-vl-120b-a12b`, fallback `nvidia/nemotron-3.5-lightning-30b-a3b`; optional `NVIDIA_NIM_EXTRA_API_KEYS` pool |
| Web search | Exa (`WEB_SEARCH_PROVIDER=exa`; `EXA_API_KEY` → documented API, unset = keyless) for X / LinkedIn posts / Product Hunt |
| Media | Server `search_media`: Pexels/Pixabay/Freesound if keyed, else Wikimedia Commons + Internet Archive. Kit: + Openverse, YouTube via yt-dlp, synthesized SFX |

Vercel CLI: `npx --yes vercel@65.14.0 …` (team `chaharatul92-7596s-projects`). Cron secret is in Vercel env `CRON_SECRET`.

## Repo map
```
apps/api      deno_api     FastAPI app (app.py), v1 routers, mcp_server.py, studio_service.py, cron.py, auth.py
apps/worker   deno_worker  graph handlers, Vercel Queues subscriber (queue.py: run line, hand-offs), local taskiq
packages/core deno_core    settings, DB models/repositories (RLS-scoped UserScope), jobs.py (enqueue), runs,
                           runqueue.py (fair run line), events (Redis streams), ratelimit
packages/graphs            validation graph (nodes.py, verdict.py) + content graph
packages/sources           source clients (reddit, hn, x, linkedin, producthunt, github, website, Exa/Brave search)
packages/gates             anti-slop gates, quality scoring    packages/llm  NIM router, limiter, key pool (factory.py)
packages/rag               ingest, hybrid retrieval, rerank
packages/studio deno_studio  Studio content (playbooks/styles/recipes/skills), film.json manifest + checks,
                           media.py (keyed + keyless search), licences.py, brand kit, Rulebook
plugin/                    Claude Code plugin `deno-studio` (skills generated by scripts/build_plugin.py, agents, .mcp.json)
plugin/kit                 `studio` CLI: viral/study/trim (lib/research.mjs), init (`--recipe`: runnable recipes in template/recipes, blocks in template/lib/blocks.js: hook, screen, compare, terminal, chart, stat, points, quote, endcard)/place/fill, render (draft: 15 fps; only changed chunks), check (verify + phone sheet + colour in one run), sheet, verify, review (local review page, review/index.html), beats, captions, voice, mix, matte,
                           search/fetch/download (sources.mjs: Openverse, yt-dlp, synth sfx), upload (api.mjs, project.mjs)
server/                    Vercel entry shims (app.py, queues.py)   vercel.json  API project config
web/                       Next.js app (own vercel.json pins nextjs); homepage app/(v2) + components/v2 + lib/v2 (content,
                           placeholders, viral data); Studio UI in components/studio/; marketing site,
                           /pricing, /docs (content in lib/docs/content.ts), /llms.txt, dashboard home /app/home (docs/21)
migrations/                Alembic (head: 0007)   scripts/  run_validation.py, probe_sources.py, build_plugin.py
```

## Doc map
- `docs/17_HANDOFF.md` — **current state + next steps (read first)**
- `docs/27_VERCEL_VULTR_MIGRATION.md` — the move: website on a new Vercel account, backend on a Vultr server (steps + test list)
- `DESIGN.md` — the new site and dashboard design (2026-12-03): tokens, rules, components
- `docs/24_VULTR_PLAN.md` — plan (not built) to use the $350 Vultr credits: search VPS spike, 2nd LLM, backups; asks for an exception to the "no self-hosted" rule
- `docs/23_VIDEO_GALLERY.md` — the public gallery at `/videos` (formats with prompts, videos by link only, how to publish one)
- `docs/22_LAUNCH_PLAN.md` — the 10-day launch plan: Studio speed, review page, other AI tools; §8 = what is built
- `docs/21_WEBSITE_REDESIGN.md` — the public site: landing, pricing ladder, docs + llms.txt, setup prompt, dashboard
  home; §6 lists what the site promises that the product doesn't do yet
- `docs/18_CREATION_STUDIO_PLAN.md` — Studio: MCP tools, plugin, kit, media sources, review (§13 director upgrade,
  §14 zero keys + no MP4 storage, §15 Openverse)
- `docs/19_DEMO_DAY.md` — many users at once: fair run line, NIM key pool, Supabase Auth settings for one shared Wi-Fi
- `docs/16_BYO_AI_MCP.md` — bring-your-own-AI MCP plan (phase 1 shipped; phase 2 next)
- `docs/09_FREE_DEPLOYMENT.md` — deploy runbook (Vercel)   ·  `docs/10_CONFIGURATION.md` — every env var
- `docs/15_SERVERLESS_MIGRATION.md` — why/how GCP was replaced
- `docs/12_STUDIO_MCP_PLAN.md`, `docs/13_VIDEO_RESEARCH.md` — Studio background research
- `docs/14_MONETIZATION.md` — pricing model benchmarked on Pocket CD
- `docs/11_TECH_STACK.md`, `docs/02_ARCHITECTURE.md`, `docs/01_PRD.md` — background

## Useful commands
```bash
uv run python scripts/run_validation.py "idea text https://github.com/o/r" --no-review   # one run, prints node timings
uv run python scripts/probe_sources.py --query "…" --search exa                          # source health
uv run alembic upgrade head                                                               # migrations (shared DB!)
uv run python scripts/build_plugin.py [--check]                                           # regenerate plugin skills
node plugin/kit/cli.mjs --help                                                            # the studio kit
curl https://deno-api-swart.vercel.app/readyz
npx --yes vercel@65.14.0 logs --deployment deno-api-swart.vercel.app --since 30m --json   # function logs (grep queue_run)
```
