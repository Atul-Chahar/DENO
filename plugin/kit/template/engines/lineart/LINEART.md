# Line art: faceless voice-led shorts (read before touching engine/)

A recipe for 45–60 s vertical shorts with no person on camera: pure black, thick white line art, one hero shape
that morphs from beat to beat, one glowing dot ("you") that never leaves the screen, a cartoon line hand that pushes
the story along, small real images that hard-cut in, and tiny lowercase captions. The voice carries the film; the
picture reacts to it word by word. Made from a faceless channel's real shorts, tuned against reference reels by
measuring them (`studio study`), not by eye.

The project starts as a finished 53 s example, "Why CAPTCHAs used to show you two words" (9 lines, word times in
`captions.json`). It renders as it is. A new film keeps the look and replaces the story.

## Files
| File | What lives there | Change it? |
|---|---|---|
| `SCRIPT.md` | the spoken script, **one line per row** (row n = line n in the story) | **yes, first** |
| `captions.json` | word times with their line (`studio captions assets/voice.wav --text SCRIPT.md`) | regenerate |
| `engine/story.js` | the film: HERO, DOT, HAND, RIDES, SFX, images, `details()`, `overlay()` (the hook title) | **yes** |
| `engine/lineart.js` | the look: drawing kit (line, circ, box, poly, dot, hand, text, code, warped, file, folder, bot, bubble, image), morphing, captions | no |
| `real/` | real photos and captures, named in `images` | add |
| `publish.json` | title, description, sources, tags, pinned comment, Instagram caption (`studio pack`) | **yes, last** |

## The rules that made it work (learned the hard way)
- **Script:** 53–60 s, ~150–175 words, 9 lines. The hook is stakes for someone who does not know the field, never the
  topic. No jargon anywhere ("a master key", not "an SSH backdoor"). Facts with sources go in `publish.json`.
- **Once the voice is recorded the script is frozen.** Improve the picture, not the words.
- **Real things beat drawn text:** the real person's public profile photo (credited), the real site or repo
  (`studio capture <url>`), logos, real photos, small and static. Never a screen of text. No gradients, no UI cards.
- **Every change lands on its word:** key everything to `Wt(line, word)` / `Et(line, word)`, never to guessed seconds.
- **Nothing is ever still:** one continuous world, no cuts; the hero morphs (0.45 s), the dot rides the outline in
  calm beats, the camera drifts. Target: ~0 % still frames, holds under ~0.8 s median (`studio study`).
- **The hook frame is already full:** a question title + a number that counts up, a quick punch-in over 0.6 s.
- **Sizes that read on a phone:** strokes 5 px at 1080, captions 36 px, top caption at 26 % of the height (sentence
  start, held for the sentence), bottom at 75 % (the beats, hard cuts). Hero ~55–60 % of the width. Keep every
  highlight fully inside the frame.
- **Sound is voice-forward:** no music, 4–8 soft real SFX (Openverse CC0, `studio fetch <id> --as <kind>`), always
  under the voice. Set film.json `"audio": { "master": { "lufs": -11.5, "lra": 4 } }`.
- **Perfect one film before batching.** Stills first, full renders last.

## Making a new film
1. `studio study <reference.mp4>` on 1–3 reference shorts: cuts, still frames, holds, loudness. Keep the numbers.
2. Script → `SCRIPT.md` (one spoken line per row), approved. Voice → `assets/voice.wav` (one steady narrator;
   a warm, close read with a breath after every comma works best).
3. `studio captions assets/voice.wav --text SCRIPT.md` → `captions.json`: every word with its time and its line.
4. Rewrite `engine/story.js`: one HERO entry per picture, DOT and HAND tracks, `details()` for what belongs to each
   beat, `images` for real pictures in `real/`, SFX on the words that make a sound. Set film.json `chapters`.
5. `studio sheet --every 1.5` (or `--chapter hook`) after each change. Fix what reads badly. Repeat.
6. `studio render --draft` → `studio study <reference.mp4> --against out/9x16/silent.mp4` → fix the gaps.
7. `studio render` → `studio mix` → `studio check` → `studio review`.
8. Fill `publish.json` → `studio pack` → `UPLOAD-PACK.md` (YouTube + Instagram, credits from CREDITS.json).

## Drawing kit (engine/lineart.js, 1080×1920 space, CX/CY = centre)
`line(x1,y1,x2,y2,progress,alpha,width)` · `circ(x,y,r,progress,…)` · `box(x,y,w,h,alpha,radius)` ·
`poly(points,progress)` · `dot(x,y,r)` · `hand(x,y,'point'|'grab'|'open')` · `text(s,x,y,size,alpha,weight)` ·
`code(lines,x,y,size,alpha,reveal,lineHeight,highlightRow)` · `warped(word,x,y,size,alpha,seed,faded,reveal)` ·
`file(x,y,w,h)` · `folder(x,y,w,h)` · `bot(x,y,scale)` · `bubble(x,y,w,h,alpha,side,label)` · `check`, `cross`,
`star` · `image(name,x,y,width,alpha,crop,round)` (returns false when the picture is missing: draw line art then).
Timing helpers: `P(t, start, dur)` eased 0→1, `on(t,a,b)`, `ease`, `eout`, `lerp`, `clamp`.
