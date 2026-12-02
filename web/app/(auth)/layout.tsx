import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Geist, Geist_Mono } from 'next/font/google';
import { FontLinks } from '@/components/FontLinks';
import { BRAND } from '@/lib/v2/content';
import '@/styles/base.css';
import '@/styles/auth.css';
import '@/styles/tokens.css';
import '@/styles/v2.css';
import '@/styles/auth2.css';
import '@/styles/bridge.css';

const sans = Geist({ subsets: ['latin'], variable: '--font-geist-sans', display: 'swap' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' });


export const metadata: Metadata = {
  title: `Log in or create a free account · ${BRAND}`,
  description: 'Log in to your video studio, or create a free account: every recipe and unlimited drafts, made by your own AI.',
  robots: { index: false, follow: false },
};

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  // Reading the request makes the page dynamic, so every response gets a fresh CSP nonce.
  await headers();
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <head>
        <FontLinks />
      </head>
      <body>{children}</body>
    </html>
  );
}
