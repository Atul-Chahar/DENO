'use client';

import { useEffect, useRef, useState } from 'react';
import { Geist, Geist_Mono } from 'next/font/google';
import { api, type Billing, type StudioItemCard } from '@/lib/api';
import { INSTALL_LINE, MCP_URL } from '@/lib/site';
import { createClient } from '@/lib/supabase/client';
import { BRAND, CHECKOUT_URL, PERSONAS, type PersonaId } from '@/lib/v2/content';
import { PERSONA_CHOICES, PERSONA_PROMPTS } from '@/lib/v2/dashboard';
import { BrandMark } from './Chrome';
import { Icon } from './icons';

const sans = Geist({ subsets: ['latin'], variable: '--font-geist-sans', display: 'swap' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' });

const isPersona = (v: unknown): v is PersonaId => PERSONA_CHOICES.some((c) => c.id === v);

function Copy({ text, label = 'Copy', done = 'Copied', primary = false }: { text: string; label?: string; done?: string; primary?: boolean }) {
  const [ok, setOk] = useState(false);
  const t = useRef<number | undefined>(undefined);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    setOk(true);
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setOk(false), 2000);
  };
  return (
    <button type="button" className={`v-btn v-btn--sm ${primary ? 'v-btn--primary' : 'v-btn--secondary'}`} onClick={copy} aria-live="polite">
      {ok ? <><Icon name="check" size={14} stroke={2.5} />{done}</> : label}
    </button>
  );
}

/** The dashboard's first screen in the new design: who you are, how to connect your AI, what to say next. */
export function DashHome({ welcome = false }: { welcome?: boolean }) {
  const [persona, setPersona] = useState<PersonaId | null | undefined>(undefined);
  const [items, setItems] = useState<StudioItemCard[] | null>(null);
  const [billing, setBilling] = useState<Billing | null>(null);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let off = false;
    const supabase = createClient();
    void (async () => {
      const [{ data }, me] = await Promise.all([
        supabase ? supabase.auth.getUser() : Promise.resolve({ data: { user: null } }),
        api.me().catch(() => null),
      ]);
      const saved = me?.persona;
      const meta = data.user?.user_metadata?.persona;
      const p = isPersona(saved) ? saved : isPersona(meta) ? meta : null;
      // Chosen before the API kept it: copy it over once, so Claude's get_my_profile sees it too.
      if (me && p && saved !== p) void api.updateMe({ persona: p }).catch(() => undefined);
      if (!off) setPersona(p);
    })();
    void Promise.allSettled([api.studioItems(), api.billing()]).then(([s, b]) => {
      if (off) return;
      setItems(s.status === 'fulfilled' ? s.value : []);
      if (b.status === 'fulfilled') setBilling(b.value);
    });
    return () => {
      off = true;
    };
  }, []);

  async function choose(p: PersonaId) {
    setSaving(true);
    setPersona(p);
    setEditing(false);
    const supabase = createClient();
    // Saved on the profile (what Claude reads through MCP get_my_profile) and in the login's metadata.
    await Promise.allSettled([
      api.updateMe({ persona: p }),
      supabase ? supabase.auth.updateUser({ data: { persona: p } }) : Promise.resolve(),
    ]);
    setSaving(false);
  }

  const asking = persona === null || editing;
  const prompts = persona ? PERSONA_PROMPTS[persona] : [];
  const personaInfo = PERSONAS.find((p) => p.id === persona);
  const waiting = (items ?? []).filter((i) => i.status === 'in_review' || i.open_notes > 0).slice(0, 3);
  const isFree = !billing || billing.plan === 'free';

  return (
    <div className={`v2 v2-app ${sans.variable} ${mono.variable}`}>
      <aside className="d-side">
        <a className="v-logo" href="/"><BrandMark size={26} id="dash" />{BRAND}</a>
        <nav className="d-nav" aria-label="Dashboard">
          <a href="/app/home" aria-current="page"><Icon name="grid" size={16} stroke={1.75} />Home</a>
          <a href="/app/studio"><Icon name="footage" size={16} stroke={1.75} />Your videos</a>
          <a href="/app/studio/rulebook"><Icon name="script" size={16} stroke={1.75} />Rulebook</a>
          <a href="/docs"><Icon name="captions" size={16} stroke={1.75} />Docs</a>
          <a href="/app/account"><Icon name="monitor" size={16} stroke={1.75} />Account</a>
        </nav>
        {isFree && (
          <div className="d-plan">
            <b>Free plan</b>
            <span>Every recipe, unlimited drafts. Lifetime removes the end card on finals.</span>
            <a className="v-btn v-btn--primary v-btn--sm" href={CHECKOUT_URL.lifetime}>Get Lifetime</a>
          </div>
        )}
      </aside>

      <main className="d-main">
        {welcome && (
          <div className="d-card d-welcome" role="status">
            <Icon name="badgeCheck" size={20} />
            <p><b>Thank you. You&apos;re on Pro.</b> Finished videos no longer get the end card.</p>
          </div>
        )}
        {asking ? (
          <section className="d-card d-onboard" aria-labelledby="onboard-title">
            <span className="v-eyebrow">One question</span>
            <h1 id="onboard-title" className="v-h2">What do you make?</h1>
            <p className="v-lead">We set up your recipes, hooks and first prompts for it. You can change this any time.</p>
            <div className="d-choices">
              {PERSONA_CHOICES.map((c) => (
                <button key={c.id} type="button" className={`d-choice${persona === c.id ? ' is-on' : ''}`} onClick={() => choose(c.id)} disabled={saving}>
                  <span className="d-choice__ico"><Icon name={c.icon} size={20} stroke={1.75} /></span>
                  <b>{c.title}</b>
                  <span>{c.line}</span>
                </button>
              ))}
            </div>
            {editing && <button type="button" className="d-link" onClick={() => setEditing(false)}>Keep my current choice</button>}
          </section>
        ) : persona === undefined ? (
          <p className="v-small">Loading your workspace…</p>
        ) : (
          <header className="d-head">
            <div>
              <span className="v-eyebrow">Home</span>
              <h1 className="v-h2">{personaInfo?.title ?? 'Your studio'}</h1>
            </div>
            <button type="button" className="d-pill" onClick={() => setEditing(true)}>
              {PERSONA_CHOICES.find((c) => c.id === persona)?.title}<span>Change</span>
            </button>
          </header>
        )}

        <section className="d-card" aria-labelledby="connect-title">
          <div className="d-card__head">
            <h2 id="connect-title" className="v-h3">Connect your AI</h2>
            <a className="d-link" href="/docs/quickstart">Setup guide <Icon name="arrowRight" size={12} /></a>
          </div>
          <ol className="d-steps">
            <li><span>1</span><div><b>Paste one line into Claude Code</b><p>It installs the plugin and the studio command, then asks you to sign in.</p><code>{INSTALL_LINE}</code></div><Copy text={INSTALL_LINE} label="Copy" done="Copied" primary /></li>
            <li><span>2</span><div><b>Or add the address yourself</b><p>Any app that supports MCP: Claude Desktop, ChatGPT, Cursor.</p><code>{MCP_URL}</code></div><Copy text={MCP_URL} /></li>
          </ol>
        </section>

        {prompts.length > 0 && (
          <section className="d-card" aria-labelledby="say-title">
            <div className="d-card__head"><h2 id="say-title" className="v-h3">Say this to your AI next</h2></div>
            <ul className="d-prompts">
              {prompts.map((p) => (
                <li key={p.text}><span className="d-tag">{p.tag}</span><p>&ldquo;{p.text}&hellip;&rdquo;</p><Copy text={p.text} /></li>
              ))}
            </ul>
          </section>
        )}

        <section className="d-card" aria-labelledby="work-title">
          <div className="d-card__head">
            <h2 id="work-title" className="v-h3">{waiting.length ? 'Waiting for you' : 'Your videos'}</h2>
            <a className="d-link" href="/app/studio">Open all <Icon name="arrowRight" size={12} /></a>
          </div>
          {items === null ? (
            <p className="v-small">Loading…</p>
          ) : items.length === 0 ? (
            <div className="d-empty">
              <Icon name="footage" size={22} stroke={1.5} />
              <p>Nothing yet. When your AI saves a video, a carousel or a draft, it shows up here for review.</p>
            </div>
          ) : (
            <ul className="d-items">
              {(waiting.length ? waiting : items.slice(0, 6)).map((it) => (
                <li key={it.id}>
                  <a href={`/app/studio/${it.id}`}>
                    <span className="d-items__art">{it.poster_url ? <img src={it.poster_url} alt="" /> : <Icon name="play" size={18} />}</span>
                    <span className="d-items__body">
                      <b>{it.title}</b>
                      <span>v{it.current_version}{it.client_name ? ` · via ${it.client_name}` : ''} · {it.open_notes > 0 ? `${it.open_notes} open ${it.open_notes === 1 ? 'note' : 'notes'}` : it.status === 'approved' ? 'Approved' : it.status === 'in_review' ? 'Ready to review' : 'Draft'}</span>
                    </span>
                    <Icon name="arrowRight" size={14} />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
