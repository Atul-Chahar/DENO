import type { NextConfig } from 'next';
import { buildCsp } from './lib/csp';

const backendUrl = process.env.BACKEND_URL ?? 'http://127.0.0.1:8000';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  ...(process.env.NODE_ENV === 'production'
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]
    : []),
];

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  // Next's gzip/brotli buffers proxied text/event-stream responses (run progress never arrives).
  // Caddy compresses everything else in production.
  compress: false,
  // The FastAPI backend stays the source of truth for /api/*; Next.js is the BFF
  // in front of it (replaces the Deno gateway).
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${backendUrl}/api/:path*` }];
  },
  // The homepage is the new site (app/(v2)/page.tsx); pricing lives on it now.
  async redirects() {
    return [
      { source: '/new', destination: '/', permanent: false },
      { source: '/pricing', destination: '/#pricing', permanent: false },
    ];
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // Logos and other files in public/assets: browsers keep them a week instead of asking again on every visit
      // (each re-check is a CDN request on the free plan, docs/27 §7). Rename a file to change it.
      { source: '/assets/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }] },
      // Static pages get a fixed CSP here; the proxy sets a per-request nonce CSP on the pages it runs for.
      { source: '/((?!app|auth|oauth|checkout|_next).*)', headers: [{ key: 'Content-Security-Policy', value: buildCsp(null) }] },
    ];
  },
};

export default nextConfig;
