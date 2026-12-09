import { SETUP_PROMPT } from '@/lib/site';

// Served from Vercel's CDN: no function runs per request (docs/27 §7).
export const dynamic = 'force-static';

/**
 * What "Read <site>/install and set up … for me" fetches: the setup prompt as plain text, so Claude can follow it.
 * Same text as /setup-prompt.txt; this is the short address shown on the homepage.
 */
export function GET() {
  return new Response(`${SETUP_PROMPT}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
