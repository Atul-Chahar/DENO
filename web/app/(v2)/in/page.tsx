import type { Metadata } from 'next';
import { Home } from '../home';

// The India-price homepage. Visitors reach it at `/` (the proxy rewrites by country); `/in` is not indexed.
export const revalidate = 300;
export const metadata: Metadata = { alternates: { canonical: '/' }, robots: { index: false } };

export default function IndiaHome() {
  return <Home country="IN" />;
}
