/**
 * Content-Security-Policy with a per-request script nonce (Next.js applies it to
 * its own scripts when the request carries `x-nonce`).
 *
 * `style-src 'unsafe-inline'` is deliberate: the pixel-perfect port keeps the
 * original markup's inline `style` attributes, which nonces can't cover. Script
 * execution — the real XSS vector — is nonce + strict-dynamic only.
 */
export function buildCsp(nonce: string | null): string {
  const isDev = process.env.NODE_ENV === 'development';
  const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  // The dashboard calls the API server directly (lib/api.ts), not through Vercel (docs/27 §7).
  const apiOrigin = (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/$/, '');
  const connect = ["'self'", apiOrigin, supabase, supabase.replace(/^https:/, 'wss:'), 'https://api.razorpay.com', 'https://lumberjack.razorpay.com']
    .filter(Boolean)
    .join(' ');
  return [
    "default-src 'self'",
    // Static pages (no nonce: they are built once and served from the CDN) allow Next.js's inline bootstrap
    // scripts; pages rendered per request keep the stricter nonce + strict-dynamic.
    nonce
      ? `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`
      : `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    // Studio posters, contact sheets and review copies are signed URLs on Supabase Storage (docs/18).
    // i.ytimg.com: thumbnails of gallery videos that live on YouTube (docs/23).
    // cdn.razorpay.com: logos inside Razorpay's checkout (/checkout).
    `img-src 'self' data: blob: https://i.ytimg.com https://cdn.razorpay.com${supabase ? ` ${supabase}` : ''}`,
    // The MP4s stay on the founder's disk; a review can play their own unlisted link (R2, a tunnel: any https).
    `media-src 'self' blob: https:${supabase ? ` ${supabase}` : ''}`,
    // instagram.com: example reels on the new homepage play in Instagram's own embed (lib/v2/content.ts).
    // razorpay.com: the payment window on /checkout is Razorpay's own iframe (card details never touch this site).
    'frame-src https://www.youtube-nocookie.com https://player.vimeo.com https://www.instagram.com https://api.razorpay.com https://checkout.razorpay.com',
    `connect-src ${connect}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ['upgrade-insecure-requests']),
  ].join('; ');
}

export function newNonce(): string {
  return Buffer.from(crypto.randomUUID()).toString('base64');
}
