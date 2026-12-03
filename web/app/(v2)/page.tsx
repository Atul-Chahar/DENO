import { Clone } from '@/components/v2/Clone';
import { Editor } from '@/components/v2/Editor';
import { HeroRow } from '@/components/v2/HeroRow';
import { PersonaTabs } from '@/components/v2/PersonaTabs';
import { CompareTable, Tokens } from '@/components/v2/Compare';
import { Letter, Pitch } from '@/components/v2/Pitch';
import { Reel } from '@/components/v2/Reel';
import { Viral } from '@/components/v2/Viral';
import { Icon, Logo } from '@/components/v2/icons';
import { headers } from 'next/headers';
import { BrandMark, Header, TopBar } from '@/components/v2/Chrome';
import { OfferModal } from '@/components/v2/OfferModal';
import { Pricing } from '@/components/v2/Pricing';
import { BRAND, FAQ, FORMATS, REELS, offerFor } from '@/lib/v2/content';

const reel = (id: string) => {
  const r = REELS.find((x) => x.id === id);
  if (!r) throw new Error(`Unknown reel ${id}`);
  return r;
};

const AI_APPS: { name: string; logo?: string }[] = [
  { name: 'Claude Code', logo: 'claude' },
  { name: 'Claude Desktop', logo: 'anthropic' },
  { name: 'ChatGPT' },
  { name: 'Codex' },
  { name: 'Cursor', logo: 'cursor' },
  { name: 'Gemini CLI', logo: 'googlegemini' },
  { name: 'GitHub Copilot', logo: 'githubcopilot' },
];
const PLATFORMS: { name: string; logo?: string }[] = [
  { name: 'Instagram Reels', logo: 'instagram' },
  { name: 'TikTok', logo: 'tiktok' },
  { name: 'YouTube & Shorts', logo: 'youtube' },
  { name: 'X', logo: 'x' },
  { name: 'LinkedIn' },
];

export default async function NewHome({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // Country from Vercel's edge header; `?country=IN` previews the India price locally.
  const q = (await searchParams).country;
  const country = (typeof q === 'string' ? q : null) ?? (await headers()).get('x-vercel-ip-country');
  const offer = offerFor(country ? country.toUpperCase() : null);
  return (
    <>
      <a className="v-skip" href="#main">Skip to content</a>

      <TopBar offer={offer} />
      <Header offer={offer} />
      <OfferModal offer={offer} />

      <main id="main">
        {/* ---------- Hero ---------- */}
        <section className="v-hero" aria-labelledby="hero-title">
          <div className="v-wrap">
            <div className="v-hero__top">
              <div className="v-pills">
                <a className="v-pill" href="#how"><span className="v-pill__tag">New</span>The {BRAND} MCP for Claude is here <Icon name="arrowRight" size={12} /></a>
                <span className="v-pill"><span className="v-pill__tag v-pill__tag--dark">Best</span>AI video maker for Reels, Shorts, TikTok and YouTube</span>
              </div>
              <h1 id="hero-title" className="v-h1">
                <span className="v-chip v-chip--l" aria-hidden="true"><Logo name="claude" size={34} /></span> Claude writes the script.
                <br />
                <span className="v-soft">Now it makes the <span className="v-chip v-chip--r" aria-hidden="true"><Icon name="play" size={26} /></span> video.</span>
              </h1>
              <p className="v-lead">
                Add {BRAND} to Claude once. Tell it the video you want and get back a finished one: script,
                footage, voice-over, captions, motion graphics and music, made on your computer.
              </p>
              <ul className="v-feats">
                <li><Logo name="claude" size={16} />Inside Claude, through MCP</li>
                <li><Icon name="sparkles" size={15} />Motion graphics, SFX, captions</li>
                <li><Icon name="grid" size={15} />14 ready video recipes</li>
              </ul>
              <div className="v-hero__ctas">
                <a className="v-btn v-btn--primary v-btn--lg" href="#pricing">Get Lifetime deal <Icon name="arrowRight" size={16} /></a>
                <a className="v-btn v-btn--secondary v-btn--lg" href="#how"><Logo name="claude" size={18} />Add it to Claude</a>
              </div>
            </div>
          </div>

          <div className="v-wrap v-wrap--wide"><HeroRow /></div>
        </section>

        {/* ---------- Logos ---------- */}
        <section className="v-logos" aria-label="Works with">
          <div className="v-wrap v-wrap--wide">
            <div className="v-logos__row">
              <span className="v-logos__label">Works inside</span>
              {AI_APPS.map((a) => (<span key={a.name} className="v-logos__item">{a.logo && <Logo name={a.logo} size={20} />}{a.name}</span>))}
            </div>
            <div className="v-logos__row">
              <span className="v-logos__label">Made for</span>
              {PLATFORMS.map((a) => (<span key={a.name} className="v-logos__item">{a.logo && <Logo name={a.logo} size={20} />}{a.name}</span>))}
            </div>
          </div>
        </section>

        {/* ---------- Pitch (lines light up as you scroll) ---------- */}
        <section className="v-section v-section--pitch" aria-label="Why it is different">
          <div className="v-wrap v-wrap--wide"><Pitch /></div>
        </section>

        {/* ---------- Find viral content (after slideshow.sh) ---------- */}
        <section id="viral" className="v-section" aria-labelledby="viral-title">
          <div className="v-wrap v-wrap--wide">
            <div className="v-head">
              <span className="v-eyebrow">Research</span>
              <h2 id="viral-title" className="v-h2">Find viral content<br /><span className="v-soft">in your niche.</span></h2>
              <p className="v-lead">Your AI searches what is already getting views in your niche, ranks it, and tells you why it works. Then it writes your hooks in the same pattern.</p>
            </div>
            <Viral />
          </div>
        </section>

        {/* ---------- Who it's for ---------- */}
        <section id="who" className="v-section v-section--tint" aria-labelledby="who-title">
          <div className="v-wrap v-wrap--wide">
            <div className="v-head">
              <span className="v-eyebrow">Who it&apos;s for</span>
              <h2 id="who-title" className="v-h2">One tool.<br /><span className="v-soft">Set up for what you make.</span></h2>
              <p className="v-lead">Tell it who you are when you sign up. You get the recipes, hooks and styles for your kind of video.</p>
            </div>
            <PersonaTabs />
          </div>
        </section>

        {/* ---------- Recipes ---------- */}
        <section id="recipes" className="v-section" aria-labelledby="recipes-title">
          <div className="v-wrap v-wrap--wide">
            <div className="v-head v-head--split">
              <div>
                <span className="v-eyebrow">The recipes</span>
                <h2 id="recipes-title" className="v-h2">Make videos like these.<br /><span className="v-soft">14 recipes. 8 styles.</span></h2>
              </div>
              <p className="v-lead">Each card is a real video by another creator, with the {BRAND} recipe that makes that kind of video. Name it in Claude and that is the brief.</p>
            </div>
            <ul className="v-recipes">
              {FORMATS.map((f) => (
                <li key={f.reel} className="v-recipe">
                  <div className="v-recipe__media"><Reel reel={reel(f.reel)} fit="cover" /></div>
                  <div className="v-recipe__body">
                    <h3 className="v-recipe__name">{f.name}</h3>
                    <p>{f.line}</p>
                    <span className="v-recipe__meta"><Icon name="grid" size={12} />Recipe: {f.recipe}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------- How it works: the workspace ---------- */}
        <section id="how" className="v-section v-section--dark" aria-labelledby="how-title">
          <div className="v-wrap v-wrap--wide">
            <div className="v-head">
              <span className="v-eyebrow v-eyebrow--dark">See it work</span>
              <h2 id="how-title" className="v-h2">Type the video.<br /><span className="v-soft">Watch it land on the timeline.</span></h2>
              <p className="v-lead">One sentence becomes a finished explainer: script, archive photos with their licences checked, voice-over, word-by-word captions and music, all on your computer.</p>
            </div>
            <Editor />
            <p className="v-small v-center v-ed__credit">The preview plays a real reel by @{reel('DceFNdVM-NG').handle}, the kind of video this recipe makes.</p>
            <ol className="v-steps3 v-steps3--dark">
              <li><span>01</span><b>Add it to Claude</b><p>Paste one line into Claude Code. It installs the rest.</p><code>Set up {BRAND} for me.</code></li>
              <li><span>02</span><b>Say what you want</b><p>Like you would brief an editor. It asks before it guesses.</p></li>
              <li><span>03</span><b>Review and post</b><p>Watch it on your computer, ask for changes, export in every size.</p></li>
            </ol>
          </div>
        </section>

        {/* ---------- Clone a creator ---------- */}
        <Clone />

        {/* ---------- Fewer Claude tokens (after OrionEdits) ---------- */}
        <section className="v-section" aria-labelledby="tokens-title">
          <div className="v-wrap">
            <div className="v-head">
              <span className="v-eyebrow">Light on your limits</span>
              <h2 id="tokens-title" className="v-h2">More video,<br /><span className="v-soft">fewer Claude tokens.</span></h2>
              <p className="v-lead">{BRAND} does the heavy lifting on your computer, so Claude spends its tokens on decisions, not on watching your video.</p>
            </div>
            <Tokens />
            <p className="v-small v-center v-tok__foot">Your Claude plan lasts longer. Claude does the thinking; {BRAND} does the heavy video work on your computer.</p>
          </div>
        </section>

        {/* ---------- Compare (after OrionEdits) ---------- */}
        <section className="v-section v-section--tint" aria-labelledby="compare-title">
          <div className="v-wrap v-wrap--wide">
            <div className="v-head">
              <span className="v-eyebrow">Compare</span>
              <h2 id="compare-title" className="v-h2">Why not just use CapCut<br /><span className="v-soft">or hire an editor?</span></h2>
              <p className="v-lead">{BRAND} makes the whole video for you like an editor would, keeps every clip editable like an app, and Lifetime is one payment.</p>
            </div>
            <CompareTable offer={offer} />
          </div>
        </section>

        {/* ---------- Pricing ---------- */}
        <Pricing offer={offer} />

        {/* ---------- Founder's note (after slideshow.sh) ---------- */}
        <section className="v-section v-section--letter" aria-label="A note from the founder">
          <div className="v-wrap"><Letter brand={BRAND} /></div>
        </section>

        {/* ---------- FAQ ---------- */}
        <section id="faq" className="v-section v-section--tint" aria-labelledby="faq-title">
          <div className="v-wrap">
            <div className="v-head"><h2 id="faq-title" className="v-h2">Questions, answered.</h2></div>
            <div className="v-faq">
              {FAQ.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}<Icon name="plus" size={20} stroke={1.5} /></summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Final CTA ---------- */}
        <section className="v-final" aria-labelledby="final-title">
          <div className="v-wrap v-final__in">
            <span className="v-final__logos" aria-hidden="true">
              <Logo name="claude" size={22} /><Logo name="instagram" size={22} /><Logo name="tiktok" size={22} /><Logo name="youtube" size={22} /><Logo name="x" size={22} />
            </span>
            <h2 id="final-title" className="v-h2">Raw idea in.<br /><span className="v-soft">Finished video out.</span></h2>
            <p className="v-lead">Inside the Claude you already pay for. Pay once, no credits.</p>
            <div className="v-hero__ctas">
              <a className="v-btn v-btn--light v-btn--lg" href="#pricing">Get Lifetime deal <Icon name="arrowRight" size={16} /></a>
              <a className="v-btn v-btn--ghost v-btn--lg" href="/videos">See more videos</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="v-footer">
        <div className="v-wrap v-footer__in">
          <a className="v-logo" href="/"><BrandMark size={26} id="foot" />{BRAND}</a>
          <nav aria-label="Footer">
            <a href="/videos">Videos</a>
            <a href="/docs">Docs</a>
            <a href="#pricing">Pricing</a>
            <a href="/auth">Log in</a>
          </nav>
          <p className="v-small">Example videos belong to the creators credited on each; tap <b>i</b> on any video for its maker.</p>
        </div>
      </footer>
    </>
  );
}
