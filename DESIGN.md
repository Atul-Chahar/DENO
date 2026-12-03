# DESIGN.md — the new site (rebrand of Deno)

Direction: **quiet, light, product-first.** A warm off-white page, one grotesk typeface, black pill buttons,
and real video in every section. The product is the decoration. Studied on 2026-12-03 from
slideshow.sh and orionedits.com (layout, type and colour patterns only: no logos, copy, images or fonts
copied). Tokens live in `web/styles/tokens.css`; pages use the token names, never raw values.

This replaces the old editorial look in `web/styles/base.css` (hard 1.5px rules, offset shadows,
no radius, serif + mono, lime). Users said that look felt confusing: too much text, only boxes.

## Rules that matter more than tokens
1. **Every section shows something real**: a playing video, a phone frame, a screenshot of the app.
   No section is text and boxes only.
2. **Two lines of heading, at most two lines of body.** Then the visual. If it needs a paragraph, cut it.
3. **Two-tone headings**: line 1 in `--text`, line 2 in `--text-2`. "Make the video. / Your AI does the editing."
4. **One action per screen.** Primary = black pill. A second action, if any, is the secondary pill.
5. **Show the price in the header** (pill: "Get it · $49"). No hidden pricing.
6. **No fake urgency.** Seat counts must be real; no countdown that restarts.
7. **Show the tools.** Logos of the AI apps it works in and the platforms it makes videos for; small feature chips in the hero ("Inside Claude, through MCP").
8. **No gradients.** Flat colours only; the one texture allowed is hairline stripes (licence card, waveforms).
9. **Pricing levers, all honest:** free plan, monthly price as the anchor, first-year saving, country price (India), public price ladder with real seat counts, a first-visit offer that opens once. Never a countdown or invented counts.
10. **Videos are big and clean.** Instagram examples play in Instagram's own player, cropped to the video, with an "i" button for credit. Never re-host other people's videos.
11. **Doodles for personality, not decoration everywhere.** Hand-drawn strokes (`components/v2/Doodle.tsx`: burst, arrow, squiggle underline, ring, sparkle, heart, swirl, trend, spark lines) and Kino, the clapperboard mascot, in `--doodle` only. At most one per section, only where a section is plain (headings, the price ring, the FAQ). No text in doodles, no handwriting fonts. Hidden from screen readers.
12. **Install is free and public.** The one-line install (`/install`, `/install.sh`, `/install.ps1`) is on the homepage for everyone, no card; paying only removes the end card on finals.

## Colour
| Token | Light | Dark | Role |
|---|---|---|---|
| `--bg` | `#F6F5F2` | `#0E0E0D` | Page background |
| `--surface` | `#FFFFFF` | `#181817` | Cards, media frames, inputs |
| `--surface-2` | `#EEEDE8` | `#222220` | Tabs track, pricing panel, code blocks |
| `--text` | `#161615` | `#F3F2EE` | Headings, body, primary button fill |
| `--text-2` | `#55544F` | `#A3A29C` | Second heading line, body copy under headings |
| `--text-3` | `#6E6D68` | `#7C7B76` | Captions, labels, footnotes (4.7:1 light, 4.6:1 dark) |
| `--line` | `rgba(22,22,21,.10)` | `rgba(243,242,238,.10)` | Card borders, dividers |
| `--line-strong` | `rgba(22,22,21,.18)` | `rgba(243,242,238,.20)` | Input borders, secondary button border |
| `--accent` | `#4B4FE0` | `#7C80FF` | Indigo. Only the small "New" / "Best deal" tags. Never text, never headings. |
| `--accent-soft` | `#ECECFD` | `#1E1F45` | Fill of prompt bubbles and skill chips in the install steps; badges |
| `--accent-ink` | `#3A3DC4` | `#A9ACFF` | Text on `--accent-soft` (skill chips) |
| `--doodle` | `#E2683C` | `#F08A5D` | Coral. Hand-drawn doodles and the mascot's cheeks only. Never text. |
| `--success` | `#2F8A45` | `#5BC274` | Rendered, saved, paid |
| `--warning` | `#B7791F` | `#E3A94A` | Draft-only licence, low credits |
| `--danger` | `#C6362B` | `#F0655A` | Errors, destructive actions |
| `--focus` | `#2F6FEB` | `#6E9BFF` | Focus ring only |

Text is black and grey only. Colour on the page comes from real videos, tool logos and the pastel icon tiles.

## Typography
- **Geist** (UI, headings, body) + **Geist Mono** (commands, prompts, file names). Both OFL, load with `next/font/google`.
- Headings: weight 600, tight tracking. Body: 400, labels 500.

| Token | Size / line height | Tracking | Use |
|---|---|---|---|
| `--fs-display` | 72 / 76 (mobile 44 / 48) | -0.045em | Hero heading only |
| `--fs-h1` | 52 / 56 (mobile 36 / 40) | -0.04em | Section headings |
| `--fs-h2` | 32 / 38 | -0.03em | Pricing, big stats labels |
| `--fs-h3` | 22 / 28 | -0.02em | Card titles |
| `--fs-lg` | 18 / 28 | -0.01em | Lead copy under a heading |
| `--fs-body` | 16 / 24 | 0 | Body |
| `--fs-sm` | 14 / 20 | 0 | Buttons, captions, nav |
| `--fs-xs` | 12 / 16 | 0.02em | Badges, labels (500 weight) |

Body measure: max 60ch (`--measure`).

## Spacing and layout
- 4px base: `--space-1` 4 · `-2` 8 · `-3` 12 · `-4` 16 · `-5` 24 · `-6` 32 · `-7` 48 · `-8` 64 · `-9` 96 · `-10` 128.
- Sections: `--section-y` = 128px desktop, 80px mobile. Content width `--content` 1120px; wide media 1280px.
- Header: sticky, 64px, `--bg` at 80% with backdrop blur, thin `--line` bottom border after scroll.
- Hero and section headings centred; feature rows alternate text-left / media-right. Not every section centred.

## Shape and depth
- Radius: `--r-sm` 8 (inputs, small chips) · `--r-md` 14 (cards) · `--r-lg` 24 (media frames, pricing panel) · `--r-pill` 999 (buttons, badges, tabs).
- Shadows, two only: `--shadow-card` (`0 1px 2px rgba(0,0,0,.04), 0 4px 16px rgba(0,0,0,.04)`) for cards;
  `--shadow-media` (`0 24px 60px -20px rgba(0,0,0,.25)`) for the hero video/app frame.

## Components
- **Button primary**: `--text` fill, `--bg` text, pill, 44px tall, 0 20px, 14px/500. Hover: 88% opacity. Focus: 2px `--focus` ring, 2px offset. Disabled: 40% opacity, no pointer.
- **Button secondary**: `--surface` fill, `--line-strong` border, `--text` label. Hover: `--surface-2`.
- **Button quiet**: text only, `--text-2`, underline on hover.
- **Badge**: pill, `--accent-soft` fill, `--accent-ink` text, 12px/500, optional 12px icon. Hero uses one above the heading.
- **Tabs (segmented)**: `--surface-2` track, pill; active tab is `--surface` with `--shadow-card`.
- **Media frame**: `--surface`, `--r-lg`, 1px `--line`, `--shadow-media`, autoplaying muted looping video inside.
- **Phone frame**: 9:16 video inside a rounded device outline; used for Reels/Shorts/TikTok output.
- **Stat row**: 3–4 big numbers (`--fs-h1`, 600) with a `--text-3` label under each.
- **Card**: `--surface`, `--r-md`, 1px `--line`, `--shadow-card`, 24px padding. Never three identical cards in a row with only an icon and text: each card holds a video or image.
- **Pricing panel**: `--surface-2`, `--r-lg`; seat ladder as a bar (`--accent` fill) with real counts.
- **Input**: 44px, `--surface`, `--line-strong` border, `--r-sm`; focus border `--text` plus focus ring.
- **FAQ**: one column, rows split by `--line`, plus/minus icon, closed by default.
- **Footer**: `--bg`, small `--text-3` links in 3–4 columns, one last CTA line above it.

## Imagery and icons
- Icons: **Lucide**, 1.5px stroke, 16 or 20px, `currentColor`. No emoji as icons.
- Video first: real outputs made with the product, muted autoplay loops, poster JPEG for first paint.
- Screenshots of the real app/Claude chat, never mock dashboards. Show the persona's output (YouTube
  creator → long video + chapters; marketer → ad cut; founder → launch film).
- No gradients on headings, no glassmorphism except the header blur, no purple-to-blue washes.
