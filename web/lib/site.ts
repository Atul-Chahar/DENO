/** Public addresses and the one-paste setup prompt, shared by the landing page, docs and dashboard. */

import { BRAND } from '@/lib/v2/content';

/** The backend (API + MCP). Set NEXT_PUBLIC_API_URL on Vercel to the server's address (docs/27). */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'https://deno-api-swart.vercel.app').replace(/\/$/, '');
export const MCP_URL = `${API_URL}/mcp`;
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://deno-web-eight.vercel.app').replace(/\/$/, '');
export const PLUGIN_REPO = 'Atul-Chahar/DENO';

/** One line to paste into Claude Code; it fetches /install (the setup prompt below) and does every step. */
export const INSTALL_LINE = `Read ${SITE_URL}/install and set up ${BRAND} for me`;
/** The same install without Claude: scripts served by app/install.sh and app/install.ps1. */
export const INSTALL_SH = `curl -fsSL ${SITE_URL}/install.sh | bash`;
export const INSTALL_PS1 = `irm ${SITE_URL}/install.ps1 | iex`;
/** For apps where the plugin can't be installed: add the MCP server by hand. */
export const MCP_ADD = `claude mcp add --transport http deno ${MCP_URL} -s user`;

/**
 * A prompt a founder pastes into any AI agent so the agent sets everything up by itself.
 * Keep it self-contained: the agent may have no web access, so every step is spelled out here.
 */
export const SETUP_PROMPT = `Set up ${BRAND} for me.

${BRAND} is a video studio for my AI, with an MCP server and a local "studio" command. Its plugin is called deno-studio and its MCP server is called Deno. Once it is connected, you (my AI) can find what is going viral in my niche, study how a creator edits, turn my raw clips into finished shorts, and make videos, reels and carousels from an idea: script, licensed footage, voice-over, captions, motion graphics and music, rendered on my computer and saved to my ${BRAND} dashboard.

Facts you need
- MCP server address: ${MCP_URL}
- Transport: Streamable HTTP.
- Sign-in: OAuth in my browser. There is no API key. Never ask me for a password or a token.
- If I have no account yet, the sign-in page lets me make a free one (no card): ${SITE_URL}/auth?mode=signup
- Full docs in plain text: ${SITE_URL}/llms-full.txt

Step 1. Work out which app you are running in, then follow the matching section. If you are not sure, ask me.

A) Claude Code (you can run shell commands)
1. Run: claude plugin marketplace add ${PLUGIN_REPO}
2. Run: claude plugin install deno-studio@deno
   If those commands are not available, ask me to type these two lines into Claude Code myself:
   /plugin marketplace add ${PLUGIN_REPO}
   /plugin install deno-studio@deno
3. The plugin adds the Deno MCP server, the video skills and a local command called "studio".
4. Check that Node 22 or newer and ffmpeg are installed (node --version, ffmpeg -version). Tell me what is missing and how to install it on my system.
5. Run: studio doctor --install
6. Run: studio login   (this opens my browser; wait while I sign in)
7. If I only want posts and no video, skip steps 1 to 6 and run instead:
   claude mcp add --transport http deno ${MCP_URL}

B) Cursor, VS Code, Windsurf or another editor with an MCP config file
1. Add this server to the MCP config (for Cursor: .cursor/mcp.json in the project, or the global one):
   { "mcpServers": { "deno": { "url": "${MCP_URL}" } } }
2. Keep any servers that are already in the file.
3. Tell me to reload the editor and to approve the sign-in when it opens.

C) Claude Desktop or claude.ai (you cannot add connectors yourself)
Give me these exact clicks:
1. Open Settings, then Connectors.
2. Click "Add custom connector".
3. Name: ${BRAND}. Address: ${MCP_URL}
4. Click Connect, sign in to ${BRAND}, then press Allow.
5. Start a new chat so the tools load.

D) ChatGPT (you cannot add connectors yourself)
Give me these exact clicks:
1. Open Settings, then Connectors (it may be under "Apps and connectors").
2. Create a new connector with the address ${MCP_URL} and choose OAuth.
3. Sign in to ${BRAND} and press Allow.
4. Start a new chat so the tools load.

E) Any other MCP client
Add a remote MCP server with the address above (Streamable HTTP, OAuth). If the client only supports local servers, use: npx mcp-remote ${MCP_URL}

Step 2. Check that it worked
Call the Deno tool "list_studio". If it returns my videos, or an empty list, the connection works. If the tool is missing, tell me to start a new chat. If sign-in fails, tell me to disconnect ${BRAND} in the connector settings and connect again.

Step 3. Tell me what I can do now
Call get_my_profile. If it says what I make, offer its three first prompts and ask which I want first. If it doesn't,
ask me once what I make (YouTube videos, marketing a product or brand, a startup, or a personal brand), save it with
set_my_persona, then offer the matching prompts. If those tools are missing, in four short lines offer me these:
1. Find what is going viral in my niche and write three hooks in the same pattern (studio viral, needs Claude Code).
2. Turn a raw clip of me talking into a finished short (the "looks" playbook: Billboard, Punch, Sideline, Serif, Spotlight, Collage).
3. Make a video from an idea: a launch film, an explainer, a story or a reel (Claude Code with the deno-studio plugin).
4. Edit my clip like a creator I like (studio study --creator, then the clone skill).

Rules while you work
- Do one step at a time and show me the result before the next one.
- Do not invent numbers, quotes or features. Use only what ${BRAND} returns or what I tell you.
- Study other creators' style only; never reuse their footage, music or scripts in my videos.
- ${BRAND} never posts for me. Do not try to post anything on my behalf.`;

/** Prompts a founder can paste once Deno is connected. */
export const STARTER_PROMPTS: { tag: string; tone: 'green' | 'peach' | 'blue' | 'amber'; text: string }[] = [
  { tag: 'Video', tone: 'green', text: 'Make a 20 second launch video for my validated idea.' },
  { tag: 'Edit', tone: 'peach', text: 'Read my review notes on my latest Deno video and fix them one by one.' },
  { tag: 'Posts', tone: 'blue', text: 'Write a week of posts from my Story Bank and save them to Deno.' },
  { tag: 'Carousel', tone: 'amber', text: 'Turn my strongest evidenced pain into a LinkedIn carousel.' },
];
