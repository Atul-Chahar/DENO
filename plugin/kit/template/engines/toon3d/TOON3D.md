# Toon3D: cartoon story films (read before touching engine/)

A recipe for 55–70 s vertical story shorts: flat 2D "bean-head" cartoon characters (plum ink outline) standing in
a colourful 3D toon world with black ink lines, painted textures, lens blur, gliding cameras and day / golden light.
Everything is code (three.js); no image or video generation. The engine is a port of
github.com/mromidev/claude-animated-shorts (MIT, `engine/LICENSE`) from Remotion to Deno Studio's `seek(t)` contract,
so `studio render`, `check`, `review`, `captions` and `mix` all work on it.

The project starts as that repo's worked example, "The Bridge That Fell for a Song" (74 soldiers march a bridge
down in 1831). It renders as it is. A new film keeps the look and replaces the story.

## Files
| File | What lives there | Change it for a new story? |
|---|---|---|
| `engine/story.js` | timeline: `SHOTS` (frames, light, crowd, story time), `XFADE`, `FLASH_AT`, cameras (`CAMS`), impact `KICKS`, lens blur per beat (`DOF`), foreground props, story physics | **yes, first** |
| `engine/build.js`, `engine/world.js` | the place: town, props, sky, river, per-frame posing, sight-line culling | **yes** |
| `engine/toon.js`, `engine/cast.js` | character drawing (`Pen` API, 14 faces), crowds, effect cards, blinks, walks | add roles and props |
| `engine/paint.js` | painted Canvas2D textures (brick, stone, planks, water, clouds) | rarely |
| `engine/lights.js`, `shade.js`, `cardshade.js`, `ink.js`, `lensblur.js`, `grade.js`, `main.js` | **the look**: light presets, two-tone shading, ink lines, lens blur, grade, the post chain | no |
| `assets/kenney/` | Kenney CC0 3D props (`.glb`) and `index.json`, the list of the ones present | add props |

## The script (about 3.7 words per second, 210–250 words)
1. **Hook:** the absurd true fact in one line, no setup.
2. **Setting:** year, place, pride; 1–2 lines, present tense, concrete.
3. **Escalation:** 3–4 beats, each a bit bigger; people doubt or laugh.
4. **Snap:** the moment it breaks.
5. **Deadpan double line:** "Luckily … / Unluckily …".
6. **"You see,"** the one real mechanism through an everyday analogy.
7. **Consequence:** the rule or invention it created.
8. **Callback twist:** the last line; the film ends on the last word.
One surprising TRUE story with a visible physical cause and effect. Facts with sources at the top of `SCRIPT.md`.
Never describe on screen what the viewer already sees; every sentence is illustrated literally.

## Making a new film
1. Script → `SCRIPT.md`, approved. Voice → `voice.wav` (one steady narrator).
2. `studio captions voice.wav --text SCRIPT.md --preset beast-mode --words 1` → `captions.json` (word times; the
   captions draw from it). Everything is timed to those word times: each visual reaction lands 0–3 frames before its word.
3. Rewrite `engine/story.js` (shots, cameras, kicks, DOF), then the world and the cast. Set film.json `chapters` to the beats.
4. Look per chapter: `studio sheet --chapter <id>`; preview `?post=ink:0,lens:0` switches post passes off to compare.
5. SFX: `studio fetch` real sounds (Openverse) into film.json `sfx`, cues in film.json `cues`; `studio mix` ducks them
   and any music under the voice.
6. `studio render --draft` → `studio check` → `studio review` → final `studio render`, `studio mix`, `studio check`.

## Look values that make it read (keep them)
- Ink #030303, 5.1 px near → 3.3 px far at 1080×1920; creases from 35°; character cards are never outlined by the
  world ink (layer `NOINK`), they carry their own plum ink #241726.
- Lens blur only on close and medium shots (cInf 10–16 px at 1080), focus on the eyes; wides stay sharp.
- Camera: hard cuts on big jumps, otherwise smootherstep glides of 18–40 frames; every hold creeps in (no static
  hold of 4+ frames); impact kicks flip sign every frame and decay over 7 frames; rolls of 4–5°.
- Characters about 3.5 head-heights, blinks every 0.5–2.3 s, walk bob 5 %, planted feet.
- Day: sky #3e7fd2 → #b8d0ec, fog = horizon colour. Golden: backlit low sun, violet-blue shade, peach fog.

## Readability traps (check every new prop and shot)
- A swing drawn with one rope reads as a hanging: two ropes, a wide plank, an A-frame.
- Props closer than ~2 m to the lens become cut-off blobs; a cut-off foreground bush reads as a "green ball".
- Painted signs lit from the side go grey: give the sign face an unlit material.
- Rails at chest height cut through characters: put the lens ~2.5 m up so rails cross legs.
- Flat holds read as freezes: every hold needs a creeping push-in.

## Machine notes
- Needs WebGL. With a GPU a 1080×1920 frame takes well under a second; on a CPU-only machine (software WebGL)
  about 2–5 s. Draft first.
- Kenney props: download the free Nature Kit and Fantasy Town Kit from kenney.nl, copy the `.glb` files named in
  `engine/world.js` `KENNEY` into `assets/kenney/`, and list their names in `assets/kenney/index.json`.
