---
name: clone
description: Edit someone's own clip in the style of a creator they like (cuts, captions, motion, look and sound), by studying that creator's latest videos with the studio kit and building to the measured profile. Use when someone says "edit this like @creator", "copy their style", or pastes a creator's link with their own footage.
---
# Edit their clip in a creator's style

1. `get_playbook("research")` and `get_playbook("looks")`.
2. Study the creator: `studio study --creator "<link>" --latest 5` (add `--browser chrome` for Instagram or TikTok).
   Open two or three `sheet.jpg` files and note the caption style: weight, case, words per line, highlight colour,
   position, and what appears on screen besides the person.
3. Say what you learned in one or two sentences ("fast cuts about every 2 seconds, two-word white captions with a
   yellow key word, a zoom on every point") and which look you'll start from. Wait for a yes.
4. `studio init <name> --ratio 9:16`. Bring in their clip (skill `footage`), then follow the look's steps in the
   `looks` playbook, tuned to the profile: cut pace and pause policy from `profile.json`, captions to match the sheet.
5. Write the match into `GUIDE.md` ("Edit to match") so every later change keeps it.
6. Draft, `studio check`, compare a frame of yours with the creator's sheet side by side, fix the biggest
   difference, then review with the person.
7. Their footage only. The creator's videos are a reference for style; nothing of theirs (footage, music, words)
   goes into the video.
