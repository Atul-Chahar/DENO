# Deno Studio (Claude Code plugin)

Your Claude makes the video. Find what is going viral in your niche, study how a creator edits, turn a raw clip of
you talking into a finished short, or make a launch film, explainer or story video from one sentence. Everything
renders on your machine; there are no AI credits.

- **The `deno` MCP server** (hosted): playbooks, 14 recipes and 8 named styles; licensed stock footage, images,
  CC0 sound effects and music; copy checks; your brand kit; saving versions to your dashboard (videos without a
  project go to "My videos"); frame-pinned review notes.
- **The `studio` command** (local, no API keys):
  - `studio viral "<niche>" --shorts`: the most-watched short videos in a niche and what their titles share.
  - `studio study "<link>"` or `--creator "<link>" --latest 5`: a video or a creator's edit taken apart (cut pace,
    pauses, loudness, colour, words per minute, the spoken hook) with a contact sheet.
  - `studio trim <clip>`: jump-cuts the pauses out of a talking clip.
  - Renders the film your Claude writes (HTML where every frame is a function of time) with headless Chromium and
    ffmpeg, checks it, makes contact sheets, analyses beats, writes captions, records voice-over, mixes to -14 LUFS,
    and serves a review page on your machine.
- **Skills**: `video`, `research`, `clone`, `footage`, `sound`, `captions`, `voice`, `stills`, `posts`, `review`.
  **Agents**: `director`, `scene-builder`, `reviewer`.

## Install
```
/plugin marketplace add Atul-Chahar/DENO
/plugin install deno-studio@deno
```
Then in a terminal: `studio doctor --install` (Node 22+; the kit brings its own ffmpeg) and `studio login`.
`studio viral` and `studio study` also need yt-dlp (`pipx install yt-dlp`, `winget install yt-dlp` or
`brew install yt-dlp`).

## Use
> find what is going viral in home workouts on Shorts and write me three hooks

> cut the pauses out of ~/Desktop/take1.mp4 and make it a Punch-style Reel with captions

> make a 45-second Short about how the first credit card was invented

Your Claude asks a few questions once, writes a treatment for your OK, builds, checks and renders, then opens a
review page. Press play and type when something feels off: the note pins to that frame. Your Claude reads the notes
and fixes them one by one.

## Commands
`studio help` lists them all. Heavy dependencies (Playwright, speech models) install into `~/.deno-studio/`.
Voice uses Kokoro locally by default; `--engine elevenlabs|sarvam` uses your own key (`studio config set
elevenlabs_key …`, typed in your terminal, never in chat).
