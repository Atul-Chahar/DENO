import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { FontLinks } from '@/components/FontLinks';
import { BRAND } from '@/lib/v2/content';
import '@/styles/base.css';
import '@/styles/landing.css';
import '@/styles/site.css';
import '@/styles/bridge.css';

const sans = Geist({ subsets: ['latin'], variable: '--font-geist-sans', display: 'swap' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' });

export const metadata: Metadata = {
  title: `${BRAND}: your AI makes the video`,
  description: 'Videos made by the AI you already pay for: script, footage, voice-over, captions, motion graphics and music, rendered on your computer.',
};

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <head>
        <FontLinks />
      </head>
      <body>{children}</body>
    </html>
  );
}
