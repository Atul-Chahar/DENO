import { INSTALL_PS1_SCRIPT } from '@/lib/installers';

/** `irm <site>/install.ps1 | iex` (Windows PowerShell). */
export function GET() {
  return new Response(INSTALL_PS1_SCRIPT, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
}
