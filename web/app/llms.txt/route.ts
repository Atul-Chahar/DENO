import { llmsTxt } from '@/lib/docs/markdown';

// Served from Vercel's CDN: no function runs per request (docs/27 §7).
export const dynamic = 'force-static';

export function GET() {
  return new Response(llmsTxt(), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
