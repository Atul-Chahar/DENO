import { NextResponse, type NextRequest } from 'next/server';
import { buildCsp, newNonce } from '@/lib/csp';
import { updateSession } from '@/lib/supabase/proxy';

/**
 * Runs only where it is needed (docs/27 §7: the free Vercel plan counts every proxy run):
 * - `/`: picks the static homepage for the visitor's price region. India gets `/in` (rewrite, same URL).
 *   No Supabase call, no nonce: the homepage is static and its CSP comes from next.config.ts.
 * - sign-in, consent, checkout and the dashboard: refreshes the Supabase session and sets a per-request
 *   CSP nonce (those pages render per request).
 * Everything else (docs, videos, legal, install scripts, assets) is static and never reaches this function.
 */
export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === '/') {
    // `?country=IN` previews the India price.
    const country = (searchParams.get('country') ?? request.headers.get('x-vercel-ip-country') ?? '').toUpperCase();
    if (country !== 'IN') return NextResponse.next();
    const url = request.nextUrl.clone();
    url.pathname = '/in';
    url.search = '';
    return NextResponse.rewrite(url);
  }

  const nonce = newNonce();
  const csp = buildCsp(nonce);
  // Request headers let Next.js stamp the nonce on the scripts it renders.
  request.headers.set('x-nonce', nonce);
  request.headers.set('Content-Security-Policy', csp);
  const response = await updateSession(request);
  response.headers.set('Content-Security-Policy', csp);
  return response;
}

// Literal values only: Next.js reads this config at build time.
export const config = {
  matcher: [
    {
      source: '/',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
    {
      source: '/app/:path*',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
    {
      source: '/auth/:path*',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
    {
      source: '/oauth/:path*',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
    {
      source: '/checkout',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
