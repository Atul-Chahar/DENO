# 17 — Handoff: where we are and what's next

Last updated **2026-12-03** (pivot to an all-round AI video tool, below). Read this first in a new chat, after `CLAUDE.md`.
Before acting on anything below, re-check it live (`gh pr list`, `git log origin/main`, `vercel env ls`):
this file can be a few hours stale.

## 1. The product (one paragraph)
Deno validates startup ideas with real public evidence (Reddit, HN, GitHub, the founder's website, X, LinkedIn
posts, Product Hunt) and helps launch them. **Deno is also an MCP server**: a founder connects their own Claude
or ChatGPT; their AI does the creative thinking, Deno supplies what only Deno has (evidence, verdict rules,
founder context, anti-slop gates, licensed media, a review loop). The **Creation Studio** makes marketing videos
and stills: the founder's Claude Code writes the film as HTML/JS, the local `studio` kit (Claude Code plugin
`deno-studio`) renders it on their machine, and Deno's dashboard reviews it. Docs: 16 (BYO AI), 18 (Studio),
14 (money), 19 (many users at once).

## 1b. Latest
### 2026-12-09: website tuned for the free Vercel plan (docs/27 §7)
Every public page is static (home per price region `/` + `/in`, docs, videos, legal, install scripts, 404); the proxy
runs only on `/` (country → `/in`) and sign-in/dashboard routes; the browser calls the API server directly
(`NEXT_PUBLIC_API_URL`); homepage logos inlined. Budget for 10k users/month: ~75 % of CDN requests (the limit to
watch), ~45 % Active CPU, ~28 % invocations. Static pages use a fixed CSP (`'unsafe-inline'` scripts); dynamic pages
keep the nonce CSP.

### 2026-12-05: old Vercel account paused; moving to a new Vercel account + a Vultr server (docs/27)
The old Hobby account (10 projects) was paused on 2026-12-04 20:36 UTC: `FAIR_USE_LIMITS_EXCEEDED`,
`fluidCpuDuration`. Every project on it answers 402 `DEPLOYMENT_DISABLED`, including the MCP. Atul's decision:
the website (this branch's new UI) goes to a **new Vercel account**, the API + MCP + worker go to **one Vultr
server**. Built (not deployed): `deploy/vultr/` (setup script, systemd units, Caddy, env template),
`NEXT_PUBLIC_API_URL` in `web/lib/site.ts`. Checks: tsc, eslint, `next build`, ruff, 429 unit tests; API run
locally with uvicorn (healthz 200, `/mcp` 401 with OAuth metadata), worker + scheduler import with both crons.
**Website deployed 2026-12-05** on the new Vercel account (team `luna-5982`, project `deno-web`):
https://deno-web-zeta.vercel.app, deployed from this branch with the CLI (no Git connection yet). Env: Supabase URL +
publishable key, `NEXT_PUBLIC_SITE_URL`. `BACKEND_URL` / `NEXT_PUBLIC_API_URL` wait for the server.
**Backend live 2026-12-09** on Vultr `45.76.19.61` (Tokyo, High Performance AMD 2 vCPU / 4 GB, $24/mo):
https://45-76-19-61.sslip.io (`/readyz` ok: database + Redis), MCP `https://45-76-19-61.sslip.io/mcp`. SSH as root with
the key from this PC. Code from branch `feat/new-homepage` (`/opt/deno`; update = re-run
`DENO_API_HOST=45-76-19-61.sslip.io BRANCH=feat/new-homepage bash setup.sh`). Migration 0007 (payments table) applied
to the shared DB. **No NVIDIA key on purpose** (Atul, 2026-12-09): the key is now optional; validation and content
plans answer 503 `feature_unavailable`. The website's `BACKEND_URL` / `NEXT_PUBLIC_API_URL` point at the server.
**Waiting on Atul:** Supabase Site URL + redirect URL for the new site (docs/27 §4 C), then sign in and add the MCP
in Claude to finish the test list (§4 E). After that: switch the plugin/kit address (§4 D) and merge to `main`. The plugin
and kit still point at the old API on purpose until the server passes the test list (docs/27 §4 D).

### 2026-12-03: pivot to an all-round AI video tool (branch `feat/new-homepage`, local commits, NOT pushed)
Atul's decision: drop idea validation and content planning from the product's front door; become a video tool
for YouTubers, marketers, founders and personal brands. Research behind it: `reports/AI video editor competitor
plan.md` (gitignored notes in `research_notes/`), competitor skills summary in `docs/reference/competitor_skills.md`.
Design rules: `DESIGN.md` (flat colours, no gradients, Geist, real video in every section, honest pricing).

**Built (all checks green: ruff, format, mypy, 409 unit tests, build_plugin --check, kit tests 35/36 with the
known Windows chmod failure, web tsc + eslint, `next build`):**
- **Kit** (`plugin/kit/lib/research.mjs`, tests in `test/research.test.mjs`): `studio viral <niche> [--shorts]`
  (yt-dlp search, YouTube's under-4-minutes filter, ranked by views, title patterns), `studio study <link>… |
  --creator <link> --latest 5` (cut pace with merged scene detections, pauses, loudness, colour, Whisper words/min
  and spoken hook, contact sheet, style profile), `studio trim <video>` (padded jump cuts; ffmpeg 9 safe). Tried
  live on real YouTube videos. Kit + plugin 0.2.0.
- **Studio content**: playbooks `research` and `looks` (Billboard, Punch, Sideline, Serif, Spotlight, Collage),
  skills `research` and `clone`; video/footage skills, plugin preamble and MCP INSTRUCTIONS speak to any creator.
- **Backend**: `save_video` (MCP) and `POST /studio/versions` take an optional idea; without one the version goes
  to the person's "My videos" project (`studio_service.default_project_id`, no validation run, no migration).
  `studio upload` no longer needs `--idea`.
- **Web**: the new homepage is `/` (`web/app/(v2)/page.tsx`; content and placeholders in `web/lib/v2/content.ts`,
  real `studio viral` results in `web/lib/v2/viral.ts`). Reels play through Instagram's own embed cropped to the
  video with an "i" credit (CSP `frame-src` allows instagram.com); three reels that Instagram won't play off-site
  are marked `blocked`. `/new` → `/`, `/pricing` → `/#pricing`, `/app` and `/welcome` → `/app/home`. New sign-in,
  MCP consent screen and dashboard home ("What do you make?" saved to Supabase `user_metadata.persona`, persona
  prompts). `styles/bridge.css` re-themes the older pages (docs, gallery, studio library/review, account). New mark
  (`app/icon.svg`, `apple-icon.png`, `BrandMark`), OG image `app/(v2)/opengraph-image.png` (has "Kinora" baked in).
  Docs: video-first Get started + guides `find-viral`, `looks`, `clone`.

**Waiting on Atul (nothing here is decided by me):**
1. **The name.** "Kinora" is a placeholder: `BRAND` in `web/lib/v2/content.ts`, the OG image, plugin/README.
   Technical names (`deno` MCP server, `deno-studio` plugin, `deno-api` URLs) are unchanged on purpose.
2. **Prices** (placeholders in `deno_core/pricing.py`, mirrored in `PRICE`): $49 founding ladder → $79 → $119 →
   $149, $19/month, India ₹1,599 (was ₹3,999), free plan contents. **Razorpay keys**: checkout is built; follow
   docs/10 "Payments" (migration 0007, international payments on, webhook, 4 env vars, a test purchase).
3. ~~Next.js security upgrade~~ done: `next` 16.4.1 → 16.4.6 (patch release; `npm audit` was 7 moderate Next.js
   advisories + 1 high in `source-map-js`, now 0). `next build`, tsc and eslint pass.
4. **Push and PR**: commits are local on `feat/new-homepage`. Open a PR against `main` when happy.
5. Re-run `studio viral` and refresh reel stats (`STATS_DATE`, `VIRAL_DATE`) just before launch.
6. **Read the rewritten Terms and Privacy** (`web/app/(workspace)/legal/`): plain-language drafts for the video
   product (rights to media, studying others for style only, lifetime licence wording). Not legal advice; have them
   checked before taking payments.
7. **A support email.** The FAQ points to GitHub issues because the only address in the code (`hello@deno.gtm` in
   the legal pages) is not a real domain. Give me a working address and I will put it in the FAQ and legal pages.
8. **Disk space on this PC**: C: had under 200 MB free and `npm install` / `next dev` failed with ENOSPC. I cleared
   only caches (npm cache, `.next`); about 1 GB is free now. Free more before the next big install.

**Later the same day (also local, not pushed):**
- **One-paste install, free for everyone** (after OrionEdits): `/install` serves the setup prompt as text, so
  "Read <site>/install and set up Kinora for me" in Claude Code does the whole setup; `/install.sh` and
  `/install.ps1` (`web/lib/installers.ts`) add the plugin with `claude plugin marketplace add` + `claude plugin
  install deno-studio@deno` and check Node. Tested with a fake `claude` on PATH (success, failed install, no Claude
  Code) in bash and Windows PowerShell, then with the real Claude Code in a throwaway `CLAUDE_CONFIG_DIR`
  (installs and enables `deno-studio@deno`; a second run is safe and updates it). The setup prompt now says the
  brand, sends people to sign-in instead of sign-up first, and checks the connection with `list_studio`.
- Homepage: 4-step "Add it to Claude" section (`components/v2/Install.tsx`, copy buttons, Mac/Windows tabs picked
  from the visitor's system), two-column FAQ with 11 questions (`components/v2/Faq.tsx`, data in `FAQ`), hand-drawn
  doodles and Kino the mascot (`components/v2/Doodle.tsx`, colour `--doodle`, DESIGN.md rules 11–12). Hero, header
  and final CTA link to `#install`. Docs quickstart and `/llms-full.txt` show the one-line install.

**Later still (local, not pushed): checkout and the free plan's end card**
- **Razorpay checkout, built and waiting for keys** (docs/10 "Payments" has the 4 steps to turn it on).
  `deno_core/pricing.py` is now the one place for prices; `GET /api/v1/billing/offer` serves the live offer with the
  real count of paid Lifetime licences, and the homepage reads it (60 s cache, falls back to `web/lib/v2/content.ts`).
  `POST /billing/razorpay/checkout` makes an order at the server's price (India: ₹1,599, charged in rupees;
  PLACEHOLDER), `/razorpay/verify` checks Checkout's signature and turns Pro on, `/razorpay/webhook` is the backstop
  (signature-checked, idempotent by event id). Monthly uses a Razorpay Subscription plan. New table `payments`
  (**migration 0007, additive, NOT applied**: run `uv run alembic upgrade head` before setting the keys). Web
  `/checkout` page opens Razorpay's own window; CSP allows razorpay.com. Unit tests pass; the Postgres tests
  (`tests/integration/api/test_payments.py`) run in CI only. Not tried against Razorpay itself (no keys).
- **Free plan end card is real now**: `studio mix` asks the API for the plan (cached for offline use) and on Free
  adds a 1.6 s "Made with Kinora" card to finished videos (`plugin/kit/lib/endcard.mjs`). Tried on a real render:
  6.0 s film → 7.6 s with the card. `BRAND` there is a placeholder too.
- Next.js: dashboard step 1 is the one-line install; `?welcome=pro` after payment shows a thank-you.

**Not done / known gaps:** the studio library, review, account and rulebook pages only got the bridge re-theme,
not a rebuild; Instagram/TikTok creator profiles for `studio study --creator` need `--browser chrome` and were not
tested; the persona is now saved on the profile (`studio_prefs.persona`, `PATCH /me`) and Claude reads it
through the new MCP tools `get_my_profile` / `set_my_persona` (`deno_studio/personas.py`, 21 tools); the old `components/workspace/Workspace.tsx`
validation UI and `lib/plans.ts` are unused by the site now.


## 2. State of `main` (all merged, CI green, deployed)
| PR | What | Docs |
|---|---|---|
| #22–#28 | Vercel-only infra (no GCP), MCP server + OAuth consent, Exa web search, CLAUDE.md | 09, 15, 16 |
| #29 (+#31) | Creation Studio: MCP grew to 19 tools + 5 prompts; `packages/studio`; migration **0006** (applied); Studio library / review / Rulebook pages; `deno-studio` plugin + local `studio` kit | 18 §1–12 |
| #30 (via #31) | Director upgrade: persona, place-before-fill placeholders, upload done-gate, sheet stats, mattes, caption presets, yt-dlp, ElevenLabs SFX, transcribe/silence/loudness. **Zero-key media** (Wikimedia Commons + Internet Archive fallbacks, `archive-pd` licence). **No MP4s on Supabase** (poster + contact-sheet JPEGs, ~250 KB/version; sheet scrubbing; `external_url`/`stream_url` embeds) | 18 §13–14 |
| #32 | Openverse in the kit (CC0 / CC BY / CC BY-SA images + audio, keyless; `studio openverse register` optional) | 18 §15 |
| #33 | **Burst readiness**: fair run line (`deno_core/runqueue.py`), polite 503 when the line is full, `queue_position` in MCP, optional NIM key pool (`NVIDIA_NIM_EXTRA_API_KEYS`), friendly Supabase Auth errors | 19 |

Live checks on 2026-11-13: `/readyz` 200, web 200, DB at migration head **0006**.

Production env (`deno-api`) has: `NVIDIA_NIM_API_KEY`, `WEB_SEARCH_PROVIDER`, `TASK_RUNNER`, `VALKEY_URL`,
`DATABASE_URL`, `SUPABASE_*`, `CRON_SECRET`, `APP_URL`, `API_URL`, `WEB_ORIGINS`. **Not set (all optional):**
`EXA_API_KEY`, `PEXELS_API_KEY`, `PIXABAY_API_KEY`, `FREESOUND_API_KEY`, `NVIDIA_NIM_EXTRA_API_KEYS`,
`RUN_QUEUE_*` (defaults: 2 runs per key, 60 waiting max).

### 2026-11-16: website redesign (branch `feat/site-mcp-studio-redesign`, docs/21)
New landing page ("Edit your marketing by talking to your AI"), `/pricing` (Free / Launch $29 / Studio $49 /
Agency $149, yearly preselected), public docs at `/docs` with `/llms.txt`, `/llms-full.txt`, `/md/<slug>` and
`/setup-prompt.txt`, a one-paste setup prompt, and a dashboard home at `/app/home` (sign-in now lands there).
Checked locally: tsc, eslint, `next build`, pages at 375 px and 1280 px. **Not checked:** the dashboard home with
real account data (the local API had no secrets), and the Cursor / ChatGPT setup steps against the live server.
**Payments are now Razorpay** (Atul's decision); nothing is wired, paid buttons lead to sign-up.
docs/21 §6 lists plan features the site shows that the product does not enforce yet.
The repo is now also checked out on Atul's Windows machine (LF line endings forced in the repo config; the kit's
chmod test fails there because Windows has no Unix file modes).

### 2026-11-16: launch plan + day 1 (branch `feat/studio-fast-loop`, docs/22)
docs/22 is the 10-day plan: why a 1-minute film takes hours, the speed plan (S1–S7), the review page (R1–R3),
other AI tools (A1–A5). Day 1 is built, **not merged**: bounded build/review loop in the skills, playbooks and
agents; `studio upload --draft`; `out/timings.json`; the kit installs its own ffmpeg; three Windows fixes
(npm spawn, verify purity on the template, CRLF from `build_plugin.py`). Numbers and what was not tested:
docs/22 §8. Also built (docs/22 §9): **`studio review`**, a review page served from the founder's machine (their
Cut Notes page, rebuilt): the video plays from disk and is never uploaded, notes pin to frames, the AI reads
them with `studio notes --wait` and answers with `studio reply`. Next: runnable recipes + blocks (S4), then
`studio check` (S2), npm publish + `AGENTS.md` (A1, A2).

### 2026-11-17: public video gallery (branch `feat/video-gallery`, docs/23)
`/videos`: 14 format pages with copyable prompts (generated from the Studio recipes), video pages that link to
where the maker posted (never hosted by us), `/videos/submit`, plus the site's first `sitemap.xml` and
`robots.txt`. Merged (#40). **Filled 2026-11-17 (branch `claude/gallery-videos-bf19d6`):** 28 community
entries (Claude Opus 5.5 launch videos, app promos and explainers; 18 at 16:9, 2 square, 1 at 4:3, 7 at 9:16),
taken from the claudevideo.org index at Atul's instruction, each linking to the maker's X post with credit and a
`/takedown` note. New optional field `promptUrl` ("Read the maker's prompt" link); `app` is now optional. All X
links, so cards draw colour blocks (CSP allows only YouTube thumbnails). Rules and sources: docs/23 §3.

### 2026-11-17: runnable recipes (branch `feat/studio-recipes`, docs/22 §10)
`studio init <name> --recipe saas-launch-32|vertical-feature-15` creates a film that already renders, built from
blocks (`template/lib/blocks.js`) and described in `film.json` `scenes`. The AI edits data, not code. Sample
copy blocks a full render until each scene is filled. Open PRs, in merge order: #39 (loop + review), #40
(gallery), then the recipes PR. Next: more recipes, `studio check` (S2), npm publish + `AGENTS.md` (A1, A2).

### 2026-11-17: kit speed (branch `claude/launch-plan-rest-e0999a`, docs/22 §11)
`studio check` replaces verify + sheet + phone sheet + stats with one command, one browser and one image. Draft
renders are 15 fps JPEG and redo only the 2-second chunks whose scene or chapter changed. The motion-blur shutter
is centred and averaged in linear light (docs/18 §16.3 #1). `verify` warns on seeks over 50 ms and scans text at
4/s. **Measured fix round on `saas-launch-32`: 85–105 s before → 16–17 s after.** The warm browser (S3) was not
built: Chromium starts in 0.5 s. Next: more runnable recipes, then npm + `AGENTS.md` + `studio connect` (A1–A3),
then the Free plan limit and pricing-page honesty.

### 2026-11-17: four more runnable recipes (branch `feat/more-recipes`, docs/22 §12)
`explainer-30`, `changelog-30`, `repo-promo-20`, `data-story-20` render straight after `studio init --recipe` and
pass `studio check` once filled. New blocks `compare` (before/after wipe), `terminal` (typing commands) and `chart`
(line chart, axis from zero); scenes can be `"theme": "dark"`. Six of 14 recipes are runnable now. Next: npm +
`AGENTS.md` + `studio connect` (A1–A3), then the Free plan limit and pricing-page honesty.

### 2026-11-18: Vultr credits plan (docs/24, plan only)
College gives $350 of Vultr credit. docs/24 plans: a search VPS (SearXNG, **spike first**: datacenter IPs get
blocked, X coverage is weak), Vultr Serverless Inference as a second LLM, and DB backups to Object Storage. Note:
Exa is keyless in prod today, so removing it saves no money. Needs Atul's decisions (docs/24 §9) before any code.

## 3. Waiting on the user (ask before assuming)
1. **Before a demo with many people on one Wi-Fi** (docs/19 §2), all dashboard-only, not verified by us:
   Supabase Auth → Rate Limits (per-IP sign-in/refresh limits up), custom SMTP (or everyone uses Google; the
   built-in sender only mails a few addresses an hour), Google OAuth consent screen **In production**.
2. **Re-measure a validation** on an idle system after #33 (hard rule: < 5 min; last measured 207–257 s).
3. Optional throughput: `NVIDIA_NIM_EXTRA_API_KEYS` (each key ≈ +15 validations/hour). Unknown whether NIM's
   40/min cap is per key or per account.
4. **Create a separate production Supabase project** (dev and prod share one DB: the biggest risk).
5. **Shut down the GCP project `deno-gtm`** (unused).
6. **Decide LinkedIn policy:** posts come from Exa's extracted text, bypassing the robots.txt opt-in gate.
7. Housekeeping: delete merged branches on GitHub (`feat/studio*`, `feat/burst-ready`, `docs/*`, `infra/vercel`,
   `feat/mcp-connect`, `feat/exa-web-search`, `fix/exa-*`, `integrate/contributor-prs`); triage Dependabot PRs
   (#1, #3, #5, #6, #7, #9, #10, #15; #5/#6/#10 touch Docker and are obsolete; #9 bumps Stripe, which Dodo replaces).
8. For billing: Razorpay key id, key secret, webhook secret and plan ids (Atul will send them).

## 4. Next steps (suggested order)
1. **Openverse in the server's `search_media`** (MCP-only clients don't get it yet; the kit does). Small.
2. **BYO-AI validation (docs/16 phase 2)**: the founder's AI writes brief + queries → Deno collects + ingests
   (no LLM) → `get_evidence` → AI `submit_claims` with verbatim quotes → Deno checks quotes, computes signals +
   verdict. Also the real fix for NIM throughput: the founder's AI pays for the thinking. Needs an `executor`
   column (additive migration) and a collection-only job on the existing queue (it must also use the run line).
3. **Content via MCP**: create plan, `save_draft` through `deno_gates`, calendar on the dashboard.
4. **Billing with Razorpay** (was Dodo; replace Stripe code in `apps/api/src/deno_api/v1/billing.py`) + Connect plan quotas.
5. Reddit fallback (Arctic Shift times out; see §5).

## 5. Known issues and gotchas
- **NIM throughput**: one key ≈ 15 validations/hour no matter what; the run line makes bursts wait fairly
  instead of failing (docs/19). Content plans share the same line.
- **Reddit returned 0 posts** in recent tests: Arctic Shift (its upstream) times out.
- **Stacked PRs:** merging a PR whose base is another feature branch does NOT reach `main` (this happened with
  #30; #31 fixed it). Retarget the base to `main` first, or open PRs against `main`. The repo does not delete
  branches on merge, so GitHub doesn't auto-retarget.
- **MCP tool errors:** raise `ToolError` (resources: `ResourceError`), never `ValueError`. MCP SDK 2.x hides any
  other exception's text and the model sees only "Error executing tool <name>" (a founder over the 5/month quota
  got no reason until the fix on 2026-11-14).
- Schemathesis can flag random fuzz edge cases on PRs; check whether a failure is the PR's fault.
- `vercel.json` (root) is the API only; `web/vercel.json` must keep `"framework": "nextjs"`. The root
  `.vercelignore` applies to BOTH projects: never ignore `web/`.
- Vercel entrypoints must be files under the repo root (`server/app.py`, `server/queues.py`); don't build
  `Settings()` at import time (Vercel imports the subscriber during the build).
- NIM can stall a request ~60 s; LLM timeout is 20 s with retry + fallback. If NIM retires models, probe
  `https://integrate.api.nvidia.com/v1/models` and test with a real call (listed ≠ callable).
- Web CSP (`web/lib/csp.ts`): `media-src` allows `https:` (founders' own video links); `frame-src` only
  youtube-nocookie.com + player.vimeo.com.
- Private, never commit: `docs/reference/` (third-party prompt text), `launch-video/`, `docs/OJT_DEMO_PREP.md`
  (all in `.gitignore`).

## 6. Key measurements (for regression checks)
- Validation on Vercel: queued → running in 3 s, finished in 207 s (PIVOT 0.37); with Exa 257 s.
- A run makes ~28 chat calls (intake, 2 planners, 7 analysts, ~12 citation-judge batches, critic, refiner,
  rationale) plus embeddings/rerank, all under the shared 36/min limiter.
- Studio upload: contact sheet JPEG ~90–150 KB, poster ~30–80 KB (test sheet: 92 KB).
- Openverse anonymous: 20 requests/min, 200/day.
- Tests on 2026-11-13: 406 unit (Python), 23 kit (Node); integration tests run in CI (Postgres).
