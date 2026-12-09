import { SETUP_PROMPT } from '@/lib/site';

// Served from Vercel's CDN: no function runs per request (docs/27 §7).
export const dynamic = 'force-static';

/** The one-paste setup prompt as plain text, so an agent can fetch it. */
export function GET() {
  return new Response(`${SETUP_PROMPT}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
