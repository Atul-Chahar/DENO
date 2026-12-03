import { BRAND, money, type Offer } from '@/lib/v2/content';
import { BrandMark } from './Chrome';
import { Doodle } from './Doodle';
import { Icon } from './icons';

/** "More video, fewer Claude tokens" (after OrionEdits' "Light on your limits"). Only what the kit really does. */
export function Tokens() {
  return (
    <div className="v-tok">
      <div className="v-tok__card">
        <div className="v-tok__head"><b>Claude on its own</b><span className="v-tok__tag">Heavy</span></div>
        <span className="v-tok__bar v-tok__bar--full" aria-hidden="true"><i /></span>
        <ul>
          <li><span className="v-tok__x"><Icon name="x" size={10} stroke={3} /></span>Watches your video frame after frame</li>
          <li><span className="v-tok__x"><Icon name="x" size={10} stroke={3} /></span>Writes ffmpeg commands by trial and error</li>
          <li><span className="v-tok__x"><Icon name="x" size={10} stroke={3} /></span>Renders the whole video again to check one change</li>
          <li><span className="v-tok__x"><Icon name="x" size={10} stroke={3} /></span>Times captions and cuts by hand</li>
        </ul>
      </div>
      <div className="v-tok__card v-tok__card--light">
        <span className="v-tok__mark" aria-hidden="true"><BrandMark size={52} id="tok" /></span>
        <div className="v-tok__head"><b>Claude with {BRAND}</b><span className="v-tok__tag v-tok__tag--on">Light</span></div>
        <span className="v-tok__bar" aria-hidden="true"><i /></span>
        <ul>
          <li><span className="v-tok__ok"><Icon name="check" size={11} stroke={3} /></span>Reads your video as a word-timed transcript</li>
          <li><span className="v-tok__ok"><Icon name="check" size={11} stroke={3} /></span>Looks at one contact sheet per check, not every frame</li>
          <li><span className="v-tok__ok"><Icon name="check" size={11} stroke={3} /></span>One short command per job: trim, captions, check, mix</li>
          <li><span className="v-tok__ok"><Icon name="check" size={11} stroke={3} /></span>Re-renders only the two seconds that changed</li>
        </ul>
      </div>
    </div>
  );
}

type Mark = 'yes' | 'part' | 'no' | 'na';
const Cell = ({ m, children }: { m: Mark; children: React.ReactNode }) => (
  <span className={`v-cmp__cell v-cmp__cell--${m}`}>
    <span className="v-cmp__ico" aria-label={m === 'yes' ? 'Yes' : m === 'part' ? 'Partly' : m === 'no' ? 'No' : 'Not applicable'}>
      {m === 'yes' ? <Icon name="check" size={11} stroke={3} /> : m === 'no' ? <Icon name="x" size={10} stroke={3} /> : m === 'part' ? '~' : '–'}
    </span>
    <span>{children}</span>
  </span>
);

const OTHERS = [
  { name: 'CapCut', price: '$179.99/yr', note: 'Pro plan' },
  { name: 'Descript', price: '$24/mo', note: 'Hobbyist, monthly' },
  { name: 'Opus Clip', price: '$15/mo', note: 'Starter plan' },
  { name: 'Freelance editor', price: 'Per video', note: 'No fixed price' },
];

const ROWS: { label: string; icon: 'grid' | 'sparkles' | 'footage' | 'search' | 'monitor' | 'check'; us: string; others: [Mark, string][] }[] = [
  { label: 'What you pay', icon: 'grid', us: 'Once, every update included', others: [['no', '$179.99 every year'], ['no', '$288 every year'], ['no', '$180 every year'], ['no', 'For every video']] },
  { label: 'A whole video from one request', icon: 'sparkles', us: 'Script, footage, voice, captions, music', others: [['part', 'Some auto tools'], ['part', 'Some AI tools'], ['part', 'Clips and captions'], ['part', 'Yes, in days']] },
  { label: "Copies a creator's style", icon: 'footage', us: 'Studies their latest videos', others: [['part', 'Templates'], ['no', 'No'], ['no', 'No'], ['part', 'If you brief them well']] },
  { label: 'Finds what is viral in your niche', icon: 'search', us: 'Ranked by views, with why', others: [['part', 'Trending templates'], ['no', 'No'], ['no', 'No'], ['no', 'No']] },
  { label: 'AI credits that run out', icon: 'check', us: 'None', others: [['part', 'On AI features'], ['no', 'Credits, no rollover'], ['no', 'Credits per minute'], ['na', '–']] },
  { label: 'Where your footage goes', icon: 'monitor', us: 'Stays on your computer', others: [['part', 'App and cloud'], ['no', 'Their cloud'], ['no', 'Their cloud'], ['no', 'Sent to them']] },
];

/** "Why not CapCut, or an editor?" (after OrionEdits' table): our column highlighted, list prices with a date. */
export function CompareTable({ offer }: { offer: Offer }) {
  return (
    <div className="v-cmp-wrap" role="region" aria-label="Comparison with CapCut, Descript, Opus Clip and a freelance editor" tabIndex={0}>
      <div className="v-cmp" role="table">
        <div className="v-cmp__row v-cmp__row--head" role="row">
          <div className="v-cmp__label" role="columnheader">
            <span className="v-cmp__legend"><span className="v-cmp__ico v-cmp__ico--yes"><Icon name="check" size={10} stroke={3} /></span>Yes <span className="v-cmp__ico v-cmp__ico--part">~</span>Partly <span className="v-cmp__ico v-cmp__ico--no"><Icon name="x" size={9} stroke={3} /></span>No</span>
          </div>
          <div className="v-cmp__us" role="columnheader">
            <span className="v-cmp__badge">Best value</span>
            <span className="v-cmp__brand"><BrandMark size={24} id="cmph" />{BRAND}</span>
            <span className="v-cmp__price"><s>{money(offer, offer.was)}</s><b>{money(offer, offer.price)}</b><em>once</em><Doodle name="ring" stretch className="v-cmp__ring" /></span>
          </div>
          {OTHERS.map((o) => (
            <div key={o.name} className="v-cmp__other" role="columnheader">
              <span className="v-cmp__name">{o.name}</span>
              <b>{o.price}</b>
              <em>{o.note}</em>
            </div>
          ))}
        </div>
        {ROWS.map((r) => (
          <div key={r.label} className="v-cmp__row" role="row">
            <div className="v-cmp__label" role="rowheader"><span className="v-cmp__ricon"><Icon name={r.icon} size={14} stroke={1.75} /></span>{r.label}</div>
            <div className="v-cmp__us" role="cell"><Cell m="yes"><b>{r.us}</b></Cell></div>
            {r.others.map(([m, t], i) => (
              <div key={OTHERS[i].name} className="v-cmp__other" role="cell"><Cell m={m}>{t}</Cell></div>
            ))}
          </div>
        ))}
        <div className="v-cmp__row v-cmp__row--foot" role="row">
          <div className="v-cmp__label" role="cell" />
          <div className="v-cmp__us" role="cell"><a className="v-btn v-btn--primary v-btn--block" href="#pricing">Get it for {money(offer, offer.price)}</a></div>
          <div className="v-cmp__note" role="cell">
            Lifetime is one payment. No AI credits: it runs inside the Claude Code you already have. Competitor prices are public list prices
            (CapCut Feb 2026, Descript Oct 2026, Opus Clip 2026) and may have changed; check their sites.
          </div>
        </div>
      </div>
    </div>
  );
}
