import { notFound } from 'next/navigation';

// No path is pre-built and no other is rendered on demand: unknown URLs (bots scan thousands) get the static
// 404 from the CDN instead of running a function each (docs/27 §7).
export const dynamicParams = false;
export function generateStaticParams(): { missing: string[] }[] {
  return [];
}

/** Any unknown path renders the 404 verdict (with a real 404 status). */
export default function Missing() {
  notFound();
}
