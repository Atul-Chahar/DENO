import { INSTALL_SH_SCRIPT } from '@/lib/installers';

// Served from Vercel's CDN: no function runs per request (docs/27 §7).
export const dynamic = 'force-static';

/** `curl -fsSL <site>/install.sh | bash` (macOS, Linux). */
export function GET() {
  return new Response(INSTALL_SH_SCRIPT, { headers: { 'Content-Type': 'text/x-shellscript; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
}
