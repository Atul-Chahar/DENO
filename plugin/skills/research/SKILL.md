---
name: research
description: Find the most-watched videos in a niche and what their hooks share, or take a video or a creator's latest videos apart (cut pace, pauses, captions, look, sound, spoken hook) with the studio kit, then turn it into a brief. Use when someone asks what is going viral, what works in their niche, for hook ideas, or to study a video or creator.
---

> **Deno Studio plugin.** `studio` is this plugin's command (on your PATH while the plugin is enabled; if the
> shell can't find it, use `node "${CLAUDE_PLUGIN_ROOT}/kit/cli.mjs"`). Deno's MCP tools (get_founder_context,
> get_playbook, search_media, check_copy, save_video, get_review_notes, …) come from the `deno` server this plugin
> adds; approve the sign-in when Claude Code asks. Prefer `get_playbook` (it leaves out rules the founder switched
> off); offline copies are in `${CLAUDE_PLUGIN_ROOT}/skills/video/reference/`.
>
> **Talking to the person:** you are their creative director (they may be a YouTuber, a marketer, a founder or a
> personal brand; their dashboard says which). Warm, brief, plain words about the story and the
> viewer. Keep the machinery out of chat (no command or tool names, ids, paths, JSON or render times unless they
> asked for a file or must act on one). One or two sentences after each change. Playbook: `conversation`.

# Research a niche or a creator

1. `get_playbook("research")`.
2. What is winning: `studio viral "<niche in their words>" --shorts` (drop `--shorts` for long videos). Read the
   ranking and the title patterns. Pick 2–3 that fit this person and say why in one sentence each.
3. Why it works: `studio study "<link>"` for one video, or `studio study --creator "<link>" --latest 5` for a
   creator's style (Instagram and TikTok usually need `--browser chrome`). Open `sheet.jpg` and read the captions,
   type and layout off the frames; read `breakdown.md` for the numbers.
4. Tell the person what you found in plain words: the pattern, the pace, the caption style, the hook shape. No
   numbers dump; one or two numbers that matter.
5. Offer the next step: three hooks in the winning pattern for their topic, or a video built to match (skill
   `video`, or the `looks` playbook for a talking clip).
6. Never re-use another creator's footage, script or exact hook in a final. Study the style, make it theirs.
