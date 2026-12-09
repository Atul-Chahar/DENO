# 27 — Website on a new Vercel account, backend on a Vultr server

Status: **website and backend deployed** (2026-12-09): site https://deno-web-zeta.vercel.app, API
https://45-76-19-61.sslip.io. Left: §4 C (Supabase URLs), D (plugin address), E (signed-in tests). Decided by Atul on 2026-12-05 after the old Vercel Hobby
account was paused for going over the Fluid Active CPU limit (`FAIR_USE_LIMITS_EXCEEDED`,
`fluidCpuDuration`, 2026-12-04 20:36 UTC). This replaces the "Vercel + Supabase + Upstash only" rule.

## 1. Why
- The paused account ran 10 projects on one Hobby CPU allowance. `deno-api` (Python, 3–4 minute AI runs,
  MCP, live progress streams, heavy cold starts) used most of it.
- Long AI runs and open streams are cheap on a server that is always on, and costly on per-CPU-second
  serverless. The website itself (Next.js pages + Supabase sign-in) is light and stays on Vercel.

## 2. The new shape

| Piece | Where | Notes |
|---|---|---|
| Website (new UI, `web/`) | **new Vercel account**, project root `web/` | Same Next.js app. `/api/*` is rewritten to the server (`BACKEND_URL`), so the browser never talks to the server directly. |
| API + MCP (`deno_api`) | **Vultr server**, `deno-api.service` (uvicorn, 2 processes, 127.0.0.1:8000) | Caddy in front gives HTTPS. MCP = `https://<api host>/mcp`. |
| Graph runs | Vultr, `deno-worker.service` (taskiq) | `TASK_RUNNER=taskiq`. Runs at once = `WORKER_MAX_RUNS` (2 per NIM key); others wait in the queue. No 300 s limit, so no hand-offs. |
| Daily purge + stale-run requeue | Vultr, `deno-scheduler.service` (taskiq scheduler) | Replaces the two Vercel crons; `CRON_SECRET` is no longer needed. |
| Redis | Vultr, local `redis-server` (127.0.0.1 only) | Events, run leases, rate limits, job queue. Upstash is no longer used by the backend. |
| Database + sign-in | **Supabase, unchanged** | Same project `bfinvyflanpjfzlisspq`. |
| Video rendering + review | the creator's machine, unchanged | |

Files: `deploy/vultr/` (`setup.sh`, three `.service` units, `Caddyfile`, `env.example`).

## 3. What changes in the code
- `web/lib/site.ts`: `API_URL`/`MCP_URL` come from `NEXT_PUBLIC_API_URL` (fallback: the old address), so the
  homepage, docs, `/install`, the setup prompt and the Studio page all show the server's MCP address.
- **Still pointing at the old address, changed only once the server's address is final** (changing them
  earlier would break everyone already installed):
  - `plugin/.mcp.json` (`url`), `plugin/kit/lib/api.mjs` (`DEFAULT_API`)
  - `plugin/.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` (website links)
  - Docs and READMEs that print the URLs (`README.md`, `docs/09`, `docs/10`, `CLAUDE.md`)
  Creators get the new plugin with `/plugin marketplace update deno`; people who added the MCP by hand must
  re-add it with the new address.
- Nothing in the Python code changes: everything is set by environment variables (`API_URL`, `APP_URL`,
  `WEB_ORIGINS`, `TASK_RUNNER`, `VALKEY_URL`). The Vercel-only pieces (`server/`, `vercel.json`, Vercel Queues
  in `deno_core/jobs.py`) stay in the repo, unused, until the move is proven.

## 4. Steps (in order)

### A. Server (Vultr)
1. Vultr → Deploy → **Cloud Compute, Ubuntu 24.04**, 2 vCPU / 4 GB RAM (≈ $24/month from the $350 credit;
   1 vCPU / 2 GB works for a few users). Region: **Tokyo** (next to Supabase ap-northeast-1). Add your SSH key.
2. Pick the API address. With a domain: an `A` record `api.<domain>` → server IP. Without one:
   `<ip-with-dashes>.sslip.io` (e.g. `203-0-113-7.sslip.io`). Caddy gets a real HTTPS certificate either way.
3. On the server: `DENO_API_HOST=<api host> bash setup.sh` (see the top of `deploy/vultr/setup.sh`). The first
   run stops after writing `/opt/deno/.env`.
4. Fill `/opt/deno/.env` (values from the old Vercel `deno-api` project; lines marked NEW change), run
   `setup.sh` again. It runs `alembic upgrade head` (shared DB, additive only) and starts the services.
5. Check: `curl https://<api host>/readyz` → ok; `systemctl status deno-api deno-worker deno-scheduler`;
   logs: `journalctl -u deno-worker -f`.

### B. Website (new Vercel account)
1. New Vercel account → Add New → Project → import `Atul-Chahar/DENO`, **Root Directory `web`**.
2. Environment variables (Production): `BACKEND_URL=https://<api host>`,
   `NEXT_PUBLIC_API_URL=https://<api host>`, `NEXT_PUBLIC_SITE_URL=https://<site>`, plus the Supabase ones
   from the old `deno-web` project (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
   Deploy.
3. Back on the server: set `APP_URL` and `WEB_ORIGINS` to the site's address, `sudo systemctl restart deno-api`.

### C. Supabase (dashboard, Atul)
1. Authentication → URL Configuration: **Site URL** = new site; add `https://<site>/**` to Redirect URLs.
2. Authentication → OAuth Server: authorization/consent path stays `/oauth/consent` on the **new site**.
3. Google sign-in (if used): add the new site to Google Cloud's authorised origins.

### D. Switch the plugin (only after A–C pass)
1. One PR: new address in `plugin/.mcp.json`, `plugin/kit/lib/api.mjs`, the plugin/marketplace JSON, docs.
2. Merge; creators run `/plugin marketplace update deno`.

### E. Test checklist (all must pass before telling users)
- [ ] `https://<api host>/readyz` ok; `/mcp` answers 401 with an OAuth `WWW-Authenticate` header.
- [ ] Website: homepage loads, the live offer shows (it reads `/api/v1/billing/offer`), sign-in with email
      works, `/app/home` loads, persona saves.
- [ ] Claude Code: add the MCP at the new address, sign in through the consent page, `list_studio` works.
- [ ] A validation run from the dashboard finishes in under 5 minutes, live progress arrives, Stop works.
- [ ] `studio upload` from the kit (with `DENO_API_URL` set to the new address) saves a version.
- [ ] Next morning: `journalctl -u deno-scheduler` shows the purge ran.

## 5. Costs and limits
- Server: one Vultr instance, paid from the $350 credit (≈ 14 months at $24). Set a reminder before it runs out.
- New Vercel Hobby account: only the website. Hobby is for non-commercial use; before taking payments, the
  website needs Pro or another host (docs/17).
- Upstash: no longer used by the backend; keep the database until the move is proven, then delete it.

## 6. Rollback
The old Vercel projects are untouched. If the server fails, point `BACKEND_URL`/`NEXT_PUBLIC_API_URL` back
to the old API (once that account is unpaused) and redeploy the website.
