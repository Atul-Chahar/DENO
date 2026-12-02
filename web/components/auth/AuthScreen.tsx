'use client';

import { useState, type FormEvent } from 'react';
import { createClient, setRememberPreference } from '@/lib/supabase/client';
import { Geist, Geist_Mono } from 'next/font/google';
import { BrandMark } from '@/components/v2/Chrome';
import { Icon } from '@/components/v2/icons';
import { BRAND } from '@/lib/v2/content';
import { ErrorNotice } from './ErrorNotice';

const sans = Geist({ subsets: ['latin'], variable: '--font-geist-sans', display: 'swap' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' });

export type AuthMode = 'login' | 'signup';

interface Pending {
  label: string;
  title: string;
  body: string;
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function computeStrength(pw: string): { pct: string; label: string; color: string } {
  let s = 0;
  if (pw.length >= 10) s++;
  if (pw.length >= 14) s++;
  if (/[^a-zA-Z0-9]/.test(pw)) s++;
  if (/[0-9]/.test(pw) && /[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (!pw) return { pct: '0%', label: 'EMPTY', color: 'var(--line-strong)' };
  if (s <= 1) return { pct: '28%', label: 'WEAK', color: 'var(--danger)' };
  if (s === 2) return { pct: '56%', label: 'OK', color: 'var(--warning)' };
  if (s === 3) return { pct: '80%', label: 'STRONG', color: 'var(--success)' };
  return { pct: '100%', label: 'EXCELLENT', color: 'var(--success)' };
}

function siteOrigin(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
}

function callbackUrl(next: string): string {
  return `${siteOrigin()}/auth/callback?next=${encodeURIComponent(next)}`;
}

interface Props {
  initialMode: AuthMode;
  next: string;
  initialError: string | null;
  /** False when no Supabase project is configured (local dev without keys). */
  authEnabled: boolean;
}

/**
 * Supabase Auth errors in plain words. Many people signing up from one network (a classroom, an event) share
 * one IP address, so Supabase's per-IP limits and its email-sending limit are the likely failures: say what
 * happened and offer the path that avoids it (Google sign-in sends no email).
 */
export function friendlyAuthError(err: { message: string; code?: string; status?: number }): string {
  const code = err.code ?? '';
  const text = err.message.toLowerCase();
  if (code === 'over_email_send_rate_limit' || text.includes('email rate limit') || text.includes('error sending')) {
    return "We can't send more confirmation emails right now (too many sign-ups at once). Use Continue with Google: it needs no email. Or try again in an hour.";
  }
  if (code === 'over_request_rate_limit' || err.status === 429 || text.includes('rate limit') || text.includes('too many')) {
    return 'Too many sign-ins from this network right now (everyone here shares one internet address). Wait a minute and try again, or use Continue with Google.';
  }
  if (code === 'email_not_confirmed') return 'Confirm your email first: open the link we sent you. No email? Use Continue with Google.';
  if (code === 'user_already_exists' || text.includes('already registered')) return 'That email already has an account. Switch to Log in.';
  if (code === 'invalid_credentials') return 'Wrong email or password.';
  if (err.status !== undefined && err.status >= 500) return 'Sign-in is having trouble right now. Try again in a minute, or use Continue with Google.';
  return err.message;
}

export function AuthScreen({ initialMode, next, initialError, authEnabled }: Props) {
  const [mode, setModeState] = useState<AuthMode>(initialMode);
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [agree, setAgree] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState<string | null>(initialError);
  const [errorNonce, setErrorNonce] = useState(0);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const isLogin = mode === 'login';
  // The meter only tracks typing while in sign-up mode, like the original.
  const [strength, setStrength] = useState(() => computeStrength(''));

  function showError(message: string) {
    setError(message);
    setErrorNonce((n) => n + 1);
  }

  function setMode(nextMode: AuthMode) {
    setModeState(nextMode);
    setPending(null);
    setError(null);
  }

  function onPasswordChange(value: string) {
    setPassword(value);
    if (mode === 'signup') setStrength(computeStrength(value));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (!trimmedEmail || !EMAIL_RE.test(trimmedEmail)) return showError('Enter a valid email address.');
    if (isLogin ? password.length < 1 : password.length < 10) {
      return showError(isLogin ? 'Enter your password.' : 'Passwords need at least 10 characters.');
    }
    if (!isLogin && !trimmedName) return showError('Add your name.');
    if (!isLogin && !agree) return showError('Accept the terms to continue.');

    const supabase = createClient();
    if (!supabase) return showError('Sign-in is not configured yet. Use the skip link above for now.');

    setBusy(true);
    try {
      if (isLogin) {
        setRememberPreference(remember);
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: trimmedEmail, password });
        if (signInError) return showError(friendlyAuthError(signInError));
        setPending({
          label: 'AUTHENTICATING',
          title: 'Opening your workspace…',
          body: 'Loading your videos and notes.',
        });
        window.location.assign(next);
        return;
      }

      setRememberPreference(true);
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: { data: { full_name: trimmedName }, emailRedirectTo: callbackUrl(next) },
      });
      if (signUpError) return showError(friendlyAuthError(signUpError));
      if (data.session) {
        // Email confirmation is off for this project: already signed in.
        window.location.assign(next);
        return;
      }
      setPending({
        label: 'CHECK YOUR INBOX',
        title: "One link to confirm, then you're in.",
        body: `We sent a confirmation link to ${trimmedEmail || 'your email'}. Open it on this device and you land in your studio.`,
      });
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle() {
    setError(null);
    const supabase = createClient();
    if (!supabase) return showError('Sign-in is not configured yet. Use the skip link above for now.');
    setRememberPreference(isLogin ? remember : true);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: callbackUrl(next) },
    });
    if (oauthError) showError(friendlyAuthError(oauthError));
  }

  return (
    <div className={`v2 v2-auth ${sans.variable} ${mono.variable}`}>
      <header className="a-top">
        <a className="v-logo" href="/"><BrandMark size={26} id="auth" />{BRAND}</a>
        <button type="button" className="a-switch" onClick={() => setMode(isLogin ? 'signup' : 'login')}>
          {isLogin ? 'New here? Create an account' : 'Have an account? Log in'}
        </button>
      </header>

      {!authEnabled && (
        <p className="a-devskip"><a href="/app/home">Sign-in is not configured on this server. Continue without it</a></p>
      )}

      <main className="a-grid">
        <section className="a-card" aria-labelledby="auth-title">
          <span className="v-eyebrow">{isLogin ? 'Welcome back' : 'Free to start · no card'}</span>
          <h1 id="auth-title" className="v-h2">{isLogin ? 'Log in to your studio.' : 'Make your first video tonight.'}</h1>
          <p className="a-sub">{isLogin ? 'Your videos, notes and recipes are where you left them.' : 'Every recipe and unlimited drafts on the free plan. Your AI does the editing; it renders on your computer.'}</p>

          {pending ? (
            <div className="a-pending" role="status">
              <span className="a-pending__label"><span className="a-dot" />{pending.label}</span>
              <b>{pending.title}</b>
              <p>{pending.body}</p>
              <button type="button" className="v-btn v-btn--secondary" onClick={() => { setPending(null); setError(null); }}>Use a different email</button>
            </div>
          ) : (
            <form id="auth-form" noValidate onSubmit={onSubmit} className="a-form">
              <button type="button" className="v-btn v-btn--secondary v-btn--lg v-btn--block a-google" onClick={onGoogle}>
                <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
                Continue with Google
              </button>
              <div className="a-or"><span />or with email<span /></div>

              <label className="a-field" hidden={isLogin}>
                <span>Your name</span>
                <input className="a-input" id="f-name" name="name" type="text" placeholder="First and last" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <label className="a-field">
                <span>Email</span>
                <input className="a-input" id="f-email" name="email" type="email" placeholder="you@example.com" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <div className="a-field">
                <span className="a-field__row"><label htmlFor="f-pw">Password</label><button type="button" className="a-mini" onClick={() => setShowPw((v) => !v)}>{showPw ? 'Hide' : 'Show'}</button></span>
                <input className="a-input" id="f-pw" name="password" type={showPw ? 'text' : 'password'} placeholder="At least 10 characters" autoComplete={isLogin ? 'current-password' : 'new-password'} value={password} onChange={(e) => onPasswordChange(e.target.value)} />
              </div>
              {!isLogin && password && (
                <div className="a-strength" aria-live="polite"><span className="a-strength__track"><i style={{ width: strength.pct, background: strength.color }} /></span><span>{strength.label.toLowerCase()}</span></div>
              )}

              {isLogin ? (
                <div className="a-row">
                  <label className="a-check"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />Keep me signed in</label>
                  <a href="/forgot" className="a-mini">Forgot password?</a>
                </div>
              ) : (
                <label className="a-check"><input type="checkbox" checked={agree} onChange={(e) => { setAgree(e.target.checked); setError(null); }} />
                  <span>I agree to the <a href="/legal/terms">terms</a> and <a href="/legal/privacy">privacy policy</a>. {BRAND} never posts for me.</span>
                </label>
              )}

              <ErrorNotice message={error} nonce={errorNonce} />

              <button type="submit" className="v-btn v-btn--primary v-btn--lg v-btn--block" id="submit-btn" disabled={busy}>{busy ? 'One moment…' : isLogin ? 'Log in' : 'Create free account'}</button>
            </form>
          )}
        </section>

        <aside className="a-side" aria-hidden="true">
          <div className="a-side__card">
            <p className="a-side__ask">Make a 40-second explainer for Reels. Paper collage look, captions, calm music.</p>
            <ul>
              <li><Icon name="checkCircle" />Wrote the script and a 3-second hook</li>
              <li><Icon name="checkCircle" />Found 12 archive photos, licences checked</li>
              <li><Icon name="checkCircle" />Recorded the voice-over, timed the captions</li>
              <li><Icon name="checkCircle" />Rendered and checked it on a phone screen</li>
            </ul>
          </div>
          <ul className="a-side__facts">
            <li><b>0</b><span>AI credits to top up</span></li>
            <li><b>14</b><span>ready video recipes</span></li>
            <li><b>100%</b><span>rendered on your computer</span></li>
          </ul>
        </aside>
      </main>
    </div>
  );
}
