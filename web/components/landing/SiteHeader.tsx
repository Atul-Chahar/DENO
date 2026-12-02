'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { BrandMark } from '@/components/v2/Chrome';
import { BRAND } from '@/lib/v2/content';

type Section = 'home' | 'pricing' | 'docs' | 'videos';

export function SiteHeader({ active = 'home' }: { active?: Section }) {
  const [signedIn, setSignedIn] = useState(false);

  // Read the local session (no network call) so a signed-in visitor gets a way back to the workspace.
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session))).catch(() => undefined);
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session)));
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <header className="site-header" id="top">
      <div className="site-header__row">
        <a href="/" className="brand" aria-label="Home">
          <BrandMark size={22} id="b3" />
          <span className="brand__word" style={{ fontFamily: "inherit", fontStyle: "normal", fontWeight: 600, letterSpacing: "-0.02em" }}>{BRAND}</span>
        </a>

        <nav className="site-nav" aria-label="Main">
          <a href="/#how" className="site-nav__link">How it works</a>
          <a href="/#recipes" className="site-nav__link">What you can make</a>
          <a href="/videos" className="site-nav__link" aria-current={active === 'videos' ? 'page' : undefined}>Videos</a>
          <a href="/#pricing" className="site-nav__link" aria-current={active === 'pricing' ? 'page' : undefined}>Pricing</a>
          <a href="/docs" className="site-nav__link" aria-current={active === 'docs' ? 'page' : undefined}>Docs</a>
        </nav>

        <div className="site-header__actions">
          {signedIn ? (
            <>
              <a href="/app/account" className="site-header__login">Account</a>
              <a href="/app/home" className="btn btn--lime btn--raised">Open dashboard</a>
            </>
          ) : (
            <>
              <a href="/auth" className="site-header__login">Log in</a>
              <a href="/auth?mode=signup" className="btn btn--lime btn--raised">Connect your AI</a>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
