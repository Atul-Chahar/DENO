import { INSTALL_SH_SCRIPT } from '@/lib/installers';

/** `curl -fsSL <site>/install.sh | bash` (macOS, Linux). */
export function GET() {
  return new Response(INSTALL_SH_SCRIPT, { headers: { 'Content-Type': 'text/x-shellscript; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
}
