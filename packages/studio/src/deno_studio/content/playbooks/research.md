---
title: Find what works, then make it yours
summary: Find the most-watched videos in a niche, take a creator's edit apart, and turn both into a brief you build to.
tags: [research, viral, hooks, clone, creator, study]
---
# Find what works, then make it yours

Before writing a single line, look at what already won in this niche. Two commands do the looking, both on this
machine with no API keys.

## 1. What is winning (`studio viral`)
- `studio viral "<niche>" --shorts` lists the most-watched short videos for the niche, ranked by views, and says what
  their titles share (length, numbers, how/why openers, questions, "you" vs "I"). Drop `--shorts` for long videos.
- Use the person's own words for the niche ("home workouts for busy mums", not "fitness").
- Pick 2–3 videos that fit the person and their audience, not just the biggest numbers. A video with fewer views
  from a small channel can beat a celebrity's for what it teaches.
- Results are saved in `research/viral-<niche>.json`; read it instead of searching again.

## 2. Why it works (`studio study`)
- `studio study "<link>"` downloads a video small, measures it and writes `research/study/<id>/breakdown.md`:
  cuts per minute, shot lengths, when the first cut lands, how much dead air is left, loudness, colour and contrast,
  words per minute and the spoken hook (when the captions engine is installed). It also writes `sheet.jpg`:
  open it and read captions, type, layout, graphics and b-roll off the frames.
- A creator's style: `studio study --creator "<channel or profile link>" --latest 5` studies their latest videos and
  writes `research/study/profile.json`, the average over all of them. Instagram and TikTok profiles usually need
  `--browser chrome` (the person's own sign-in on this machine).
- Trust the numbers over your impression: if the profile says 24 cuts a minute, a 40-second video has about 16 cuts.

## 3. Turn it into a brief
- Write the match into `GUIDE.md` under "Edit to match": cut pace, first cut, pause policy (cut it all or keep
  breaths), caption style from the sheet (font weight, case, words per line, highlight colour, position), how often
  something new appears on screen, loudness target.
- Hooks: write three in the winning pattern with the person's own topic and words, and say which pattern each
  follows. Never reuse another creator's exact hook, script or jokes.
- Show the person the brief in plain words ("fast: a cut about every 2.5 seconds, two-word captions, music under the
  voice from the first second") and build only after they agree.

## Rules
- Study style, never take content: no re-uploading, re-cutting or tracing someone else's footage, music or captions.
  Their video can shape a draft as a reference; it never appears in a final.
- Credit the creator when the person shares what inspired the edit.
- Views and likes are what the platform showed when you searched; say "about" and give the date if you quote them.
