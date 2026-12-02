import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Geist, Geist_Mono } from 'next/font/google';
import { SITE_URL } from '@/lib/site';
import { BRAND } from '@/lib/v2/content';
import '@/styles/tokens.css';
import '@/styles/v2.css';

const sans = Geist({ subsets: ['latin'], variable: '--font-geist-sans', display: 'swap' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: `${BRAND}: your AI makes the video`,
  description:
    'Tell Claude the video you want. It writes the script, finds licensed footage, records the voice-over, adds captions, motion graphics and music, and renders on your computer. Pay once, no credits.',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: BRAND,
    title: `${BRAND}: Claude writes the script. Now it makes the video.`,
    description: 'Videos made by the AI you already pay for, rendered on your computer. Pay once, no credits.',
    url: '/',
  },
  twitter: { card: 'summary_large_image', title: `${BRAND}: your AI makes the video`, description: 'Videos made by the AI you already pay for. Pay once, no credits.' },
};

export default async function V2Layout({ children }: { children: React.ReactNode }) {
  // Reading the request makes the page dynamic, so every response gets a fresh CSP nonce.
  await headers();
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="v2">{children}</body>
    </html>
  );
}
