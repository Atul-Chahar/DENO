# 17 — Handoff: where we are and what's next

Last updated **2026-11-27** (creator personas, docs/18 §17; landing v2 + one-line installer, docs/21 §8). Read this first in a new chat, after `CLAUDE.md`.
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

### 2026-12-05: line-art faceless short recipe, `studio study`, `studio pack` (branch `claude/project-thread-9kbb08`)
Built on the Toon3D branch (PR #55; merge that first, then this PR's diff is only the line-art work).
`studio init <folder> --recipe lineart-short-60`: a 53 s faceless short in black-and-white line art (style
`line-art`), the second engine recipe (`plugin/kit/template/engines/lineart/`: Canvas2D, story as data keyed to
"word i of line n"). Ported from the engine behind a real channel's Shorts; renders a 53 s draft in ~17 s on CPU.
Kit: `scriptWords`/`align` keep each word's script line (captions.json `line`); `studio mix` reads
film.json `audio.master` (lufs/lra/tp, default -14/11/-1.5); new `studio study <ref> [--against <ours>]` (cuts, still
frames, holds, motion, loudness via ffmpeg) and `studio pack` (publish.json + CREDITS.json → UPLOAD-PACK.md with
platform limit checks). New playbook `faceless-shorts`. Next: an offline Whisper fallback for `studio captions` when
Hugging Face is blocked (an npm-hosted faster-whisper small model worked), and `studio capture` highlight boxes.

### 2026-12-04: Toon3D cartoon story recipe (branch `claude/project-thread-nnol79`)
`studio init <folder> --recipe cartoon-story-60`: a 67 s vertical cartoon true story (2D bean-head characters in a
3D toon world, ink lines, lens blur, gliding cameras), style `toon-3d`. First **engine recipe**: the film is code in
`plugin/kit/template/engines/toon3d/` (plain three.js under the `seek(t)` contract; a port of
github.com/mromidev/claude-animated-shorts, MIT, from Remotion/R3F), not blocks. `studio init` copies the engine and
vendors three 0.187 + postprocessing 6.39 from the new deps group `toon3d` into the project (`vendor/`, importmap).
Frames match the Remotion original. Kenney CC0 props are optional (`assets/kenney/index.json`). Software WebGL
(no GPU) takes 2–5 s a frame. Next: turn the bridge-specific world into reusable blocks (town, street, workshop,
room, cast roles) so a new story is mostly data.

### 2026-11-27: the website around personas (branch `feat/site-personas`, docs/21 §9)
New `/for` and `/for/<persona>` pages, a "Who are you?" section on the landing page, `/docs/personas`, header
link "Who it's for", persona rows on pricing and gallery format pages, persona prompts on the dashboard home,
`SETUP_PROMPT` step 3 (ask who they are, `set_persona`). Built on **both** #46 (landing v2) and #47 (personas):
merge #46 and #47 first, then this PR's diff shrinks to the site work. `web/lib/personas.json` is generated by
`build_plugin.py`.

### 2026-11-27: creator personas (branch `feat/creator-personas`, docs/18 §17)
"Who are you?" (founder, content creator, indie hacker / developer, agency / marketer, educator / coach) is asked
once, on `/app/home` or by the `video` skill in Claude Code, and saved in `profiles.studio_prefs.persona`
(**no migration**: an existing JSONB column). Each persona sets the recipe, ratios, length, pacing, hook, tone,
caption preset and style the AI suggests; the skills follow it unless the founder asks otherwise. Change it on the
Account page. **It learns** (§17.1): videos saved (+1) and approved (+2) move the recipe, ratio, style, caption,
length and pacing defaults after 3 votes; review notes like "too slow" or "too long" nudge pacing and length;
stored in `studio_prefs.persona_learned`, shown on the Account page. New MCP tool `set_persona` (20 tools); `get_founder_context` returns the persona. Checked: all unit
tests, tsc, eslint, plugin build. **Not checked:** the home card and Account select against a real signed-in
account (no local secrets), and a full video run in Claude Code with a persona. The landing page still says
"19 tools" (`web/app/(marketing)/page.tsx`); left alone because PR #46 rewrites that page: fix it after #46 merges.
Founders get the new skills after merge with `/plugin marketplace update deno`.

### 2026-11-27: landing v2 and the one-line installer (branch `feat/landing-v2`, docs/21 §8)
**One command installs everything:** `curl -fsSL https://deno-web-eight.vercel.app/install.sh | bash`
(Windows: `irm …/install.ps1 | iex`). Files: `web/public/install.sh`, `install.ps1`. It checks Claude Code
(and offers Anthropic's installer), adds the plugin, writes a `studio` command to `~/.local/bin`, runs
`studio doctor --install` and `studio login`. Flags: `--posts-only`, `--no-login`, `--no-deps`, `--yes`.
This fixes a real bug: the docs told founders to run `studio` "in a normal terminal", but the plugin only puts it
on the PATH inside Claude Code. Tested on Linux in an isolated `CLAUDE_CONFIG_DIR` and `HOME` (fresh install with the renderer step, re-run,
posts-only, piped through bash, missing plugin, bad flag). **Not tested:** `install.ps1` (no Windows here), macOS,
the browser sign-in step (needs a keyboard). PR previews sit behind Vercel login, so `curl … | bash` against a
preview URL gets a login page; test the installer on production after merge.
Landing page: install box in the hero (auto-picks Windows, posts-only switch, "No terminal" tab with one-click
Cursor / VS Code deeplinks), an animated install terminal, chat mock and cards that play on scroll, count-up
stats, FAQ that opens in place, quiet Web Audio click sounds with an on/off speaker button, a compact header
below 980 px; cards, steps, stats, the example verdict and the ledger are links to the matching docs/gallery. Header button is now "Install Deno" → `/#install`. Docs, SetupTabs and `SETUP_PROMPT` use the installer.
**Pending (Atul):** `hello@deno.gtm` is not a real address (`.gtm` is not a domain). Every contact link now reads
`CONTACT_EMAIL` in `web/lib/site.ts`; set Vercel env `NEXT_PUBLIC_CONTACT_EMAIL` on `deno-web` to a real inbox.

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
`/takedown` note. New optional field `promptUrl` ("Read the maker's prompt" link); `app` is now optional. Cards
show X's preview image; videos play on our page from claudevideo.org's MP4 copies (Atul's call), falling back to
X's official embed if a file stops loading. Rules, sources and that risk: docs/23 §3.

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

### 2026-12-02: codebase cleanup (branch `chore/cleanup-dead-code`)
Removed the v1 prototype (`public/`, `gateway/`, `design/`, `spikes/`), docs 01–04, 06–08, 12, 14, 15, the runbooks,
the old build log and PRD, one-off scripts, the unused LLM cache and other unreferenced code, unused CSS rules and
the visual-diff tooling. README, docs/11 and `.env.example` now match the code. Older text that mentions removed
docs refers to git history. **Kept on purpose, ask before removing:** the Stripe billing code (until Razorpay
replaces it), the local taskiq worker, the SearXNG backend (docs/24), `deploy/backup/`.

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
