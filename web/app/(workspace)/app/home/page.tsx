import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { DashHome } from '@/components/v2/DashHome';
import { isAuthEnabled } from '@/lib/supabase/config';
import { getUserId } from '@/lib/supabase/server';
import { BRAND } from '@/lib/v2/content';
import '@/styles/tokens.css';
import '@/styles/v2.css';
import '@/styles/dash.css';

export const metadata: Metadata = { title: `Home · ${BRAND}` };

// Depends on the request's auth cookies; never prerender.
export const dynamic = 'force-dynamic';

export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // proxy.ts already redirects signed-out users; this is the authoritative check.
  if (isAuthEnabled() && !(await getUserId())) redirect('/auth?next=/app/home');
  return <DashHome welcome={(await searchParams).welcome === 'pro'} />;
}
