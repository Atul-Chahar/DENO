import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Geist, Geist_Mono } from 'next/font/google';
import { FontLinks } from '@/components/FontLinks';
import { BRAND } from '@/lib/v2/content';
import '@/styles/base.css';
import '@/styles/app.css';
import '@/styles/dv.css';
import '@/styles/bridge.css';

const sans = Geist({ subsets: ['latin'], variable: '--font-geist-sans', display: 'swap' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' });

export const metadata: Metadata = {
  title: `${BRAND}`,
  description: 'Your video studio.',
};

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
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
