---
title: Talking-head looks
summary: Six finished looks for a raw talking clip (Billboard, Punch, Sideline, Serif, Spotlight, Collage), each a full recipe for the cut, captions, motion and sound.
tags: [talking-head, looks, captions, footage, reels, shorts, edit]
---
# Talking-head looks

A person sends a raw clip of themselves talking and wants a finished short. Pick one look, say its name and what
it will feel like in one sentence, then build it. Every look starts the same way.

## Every look starts here
1. Bring the clip in (skill `footage`): `assets/footage/<name>.mp4`.
2. Cut the dead air: `studio trim assets/footage/<name>.mp4` (add `--min 0.5` to keep breaths for a calmer look).
3. Words with times: `studio transcribe assets/footage/<name>-trim.mp4`. Pick the hook: the strongest line goes
   first, even if it was said last.
4. Frames to draw from: `studio frames assets/footage/<name>-trim.mp4 --name talk`.
5. Captions from the trimmed audio with the look's preset: `studio captions assets/footage/<name>-trim.mp4 --preset <preset>`.
6. Draft, `studio check`, review, then the final with `studio mix`.

## Billboard
- One huge word behind the person on every phrase, thin words sliding in beside it. Feels bold and editorial.
- Captions preset `billboard`. The word is the phrase's key noun, set behind the speaker with a matte
  (`studio matte talk`, playbook `behind-subject`).
- A soft zoom-out on the first second, then still camera. Whoosh on each new word, quiet.

## Punch
- Fast and loud for entertainment and hot takes: a cut or zoom every 1.5–2.5 s.
- Captions preset `beast-mode` (two to three words, heavy, one highlight colour on the key word).
- Punch-in zooms of 8–12% on key words in `seek(t)`, a hit sound on each, a pop on each caption change.
- Music bed under the voice from the first frame, ducked by `studio mix`.

## Sideline
- Calm and clear for teaching: captions to one side, the person on the other, cards with the point being made.
- Captions preset `sideline`. Cards (numbers, lists, screenshots) slide in on the word they belong to.
- Cuts only on sentence ends; no zooms on every word.

## Serif
- Quiet and premium for founders and brands: soft serif captions, warm grade, room to breathe.
- Captions preset `butter-serif`. Keep breaths: `studio trim … --min 0.6`.
- One slow push-in across the whole clip; a single piano or ambient bed; no hit sounds.

## Spotlight
- The person's name, a big number or a single claim sits behind them for the first three seconds, then captions.
- Matte from `behind-subject`; the title is the hook in at most four words. Captions preset `billboard` after it.
- Best when the hook is a number ("$40K in 30 days") or a name.

## Collage
- No camera needed: a story told with archive photos, paper textures and moving cut-outs, voice-over and captions.
- Style `paper-cutout`; recipe `story-44` or `essay-180`. Media from `search_media` and Openverse, licences checked.
- Good for history, explainers and "how X happened" stories.

## Choosing
- Ask nothing if the person named a creator: study them (playbook `research`) and pick the closest look, then
  adjust its pace and caption style to the profile numbers.
- Otherwise: entertainment → Punch; teaching → Sideline; personal brand or founder → Serif or Billboard;
  a big number or name → Spotlight; no footage → Collage.
