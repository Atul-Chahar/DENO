'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Geist, Geist_Mono } from 'next/font/google';
import { BrandMark } from '@/components/v2/Chrome';
import { Icon } from '@/components/v2/icons';
import { BRAND } from '@/lib/v2/content';
import { ErrorNotice } from './ErrorNotice';

const sans = Geist({ subsets: ['latin'], variable: '--font-geist-sans', display: 'swap' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' });

type Pending = { clientName: string; redirectHost: string; scopes: string[]; email: string | null };

const SCOPE_TEXT: Record<string, string> = {
  openid: 'Confirm it is you',
  email: 'See your email address',
  profile: 'See your name',
};

/** The consent step of Supabase's OAuth server, built from the auth screen's components (docs/16). */
export function OAuthConsent({ authorizationId }: { authorizationId: string }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const [busy, setBusy] = useState(false);

  function showError(message: string) {
    setError(message);
    setNonce((n) => n + 1);
  }

  useEffect(() => {
    void (async () => {
      const supabase = createClient();
      if (!supabase) return showError('Sign-in is not configured yet.');
      const [{ data, error: detailsError }, { data: user }] = await Promise.all([
        supabase.auth.oauth.getAuthorizationDetails(authorizationId),
        supabase.auth.getUser(),
      ]);
      if (detailsError || !data) return showError('This connection request has expired. Start it again from the app.');
      if (!('authorization_id' in data)) {
        window.location.assign(data.redirect_url); // already approved earlier
        return;
      }
      let redirectHost = data.redirect_uri;
      try {
        redirectHost = new URL(data.redirect_uri).host;
      } catch {
        // keep the raw value
      }
      setPending({
        clientName: data.client.name || 'An app',
        redirectHost,
        scopes: (data.scope || '').split(' ').filter(Boolean),
        email: user.user?.email ?? null,
      });
    })();
  }, [authorizationId]);

  async function decide(approve: boolean) {
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    try {
      const result = approve
        ? await supabase.auth.oauth.approveAuthorization(authorizationId)
        : await supabase.auth.oauth.denyAuthorization(authorizationId);
      if (result.error || !result.data) return showError('That didn’t go through. Try again.');
      window.location.assign(result.data.redirect_url);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`v2 v2-auth ${sans.variable} ${mono.variable}`}>
      <header className="a-top">
        <a className="v-logo" href="/"><BrandMark size={26} id="consent" />{BRAND}</a>
        <form action="/auth/signout" method="post">
          <button type="submit" className="a-switch">Use a different account</button>
        </form>
      </header>

      <main className="a-grid a-grid--one">
        <section className="a-card a-consent" aria-labelledby="consent-title">
          <span className="v-eyebrow">Connect your AI</span>
          <h1 id="consent-title" className="v-h2">
            {pending ? `${pending.clientName} wants to use your ${BRAND} account.` : 'Checking the request…'}
          </h1>
          {pending && (
            <p className="a-sub">
              It will be able to read your projects and brand, use the Studio playbooks and media search, and save
              videos, images and drafts to your library{pending.email ? ` as ${pending.email}` : ''}. Everything it
              makes shows up on your dashboard. You can disconnect it any time from {pending.clientName}.
            </p>
          )}
          {pending && pending.scopes.length > 0 && (
            <ul className="a-scopes">
              {pending.scopes.map((s) => (
                <li key={s}><Icon name="check" size={14} stroke={2.5} />{SCOPE_TEXT[s] ?? s}</li>
              ))}
            </ul>
          )}
          {pending && <p className="v-small">You will be sent back to <b>{pending.redirectHost}</b>.</p>}

          <ErrorNotice message={error} nonce={nonce} />

          {pending && (
            <div className="a-actions">
              <button type="button" className="v-btn v-btn--primary v-btn--lg v-btn--block" disabled={busy} onClick={() => void decide(true)}>Allow</button>
              <button type="button" className="v-btn v-btn--secondary v-btn--lg v-btn--block" disabled={busy} onClick={() => void decide(false)}>Deny</button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
