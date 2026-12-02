import { BRAND, PRICE, SIGNUP_URL, type Offer } from '@/lib/v2/content';
import { Icon } from './icons';

const Check = () => <span className="v-checks__ico"><Icon name="check" size={14} stroke={2.5} /></span>;

/**
 * Pricing (after slideshow.sh's "No bullshit pricing" licence card and OrionEdits' plan cards).
 * The levers, all honest: a free plan to start, the monthly price as the anchor, the first-year saving,
 * a country price, and a public price ladder with real seat counts. No countdowns.
 */
export function Pricing({ offer }: { offer: Offer }) {
  const yearOne = PRICE.monthlyAnchor * 12 - offer.price;
  const months = Math.ceil(offer.price / PRICE.monthlyAnchor);
  const before = (i: number) => PRICE.ladder.slice(0, i).reduce((n, t) => n + t.seats, 0);
  return (
    <section id="pricing" className="v-section" aria-labelledby="pricing-title">
      <div className="v-wrap">
        <div className="v-head">
          <span className="v-eyebrow">Pricing</span>
          <h2 id="pricing-title" className="v-h2">No bullshit pricing.<br /><span className="v-soft">Pay once.</span></h2>
        </div>

        <div className="v-lic-stage">
          <div className="v-lic" aria-label={`${BRAND} lifetime licence, $${offer.price} once`} role="img">
            <div className="v-lic__top"><span className="v-lic__brand">{BRAND}</span><span className="v-lic__pill">Lifetime</span></div>
            <p className="v-lic__price"><b>${offer.price}</b><span>once</span></p>
            <p className="v-lic__key">KN-7Q2F-9XDA-4TLM-R3VE</p>
            <p className="v-lic__meta">Licence key · never expires</p>
          </div>
          <ul className="v-lic__stats">
            <li><b>${yearOne}</b><span>saved in year one vs ${PRICE.monthlyAnchor}/month</span></li>
            <li><b>{months} months</b><span>and it has paid for itself</span></li>
            <li><b>$0</b><span>in AI credits, ever</span></li>
          </ul>
        </div>

        <div className="v-plans3">
          <div className="v-plan">
            <h3 className="v-h3">Free</h3>
            <p className="v-plan__price"><b>$0</b><span>to start</span></p>
            <p className="v-plan__sub">Try every recipe before you pay.</p>
            <ul className="v-checks">{PRICE.free.map((f) => <li key={f}><Check />{f}</li>)}</ul>
            <a className="v-btn v-btn--secondary v-btn--lg v-btn--block" href={SIGNUP_URL}>Start free</a>
          </div>
          <div className="v-plan">
            <h3 className="v-h3">Monthly</h3>
            <p className="v-plan__price"><b>${PRICE.monthlyAnchor}</b><span>/month</span></p>
            <p className="v-plan__sub">Cancel any time.</p>
            <ul className="v-checks">
              <li><Check />Everything in Free</li>
              <li><Check />No end card on finals</li>
              <li><Check />Voice-over, captions, music, SFX</li>
              <li><Check />Clone a creator&apos;s edit</li>
            </ul>
            <a className="v-btn v-btn--secondary v-btn--lg v-btn--block" href={SIGNUP_URL}>Start monthly</a>
          </div>
          <div className="v-plan v-plan--dark">
            <span className="v-plan__badge">Best deal · save ${yearOne}</span>
            <h3 className="v-h3">Lifetime</h3>
            <p className="v-plan__price"><b>${offer.price}</b><span>once</span><s>${offer.was}</s></p>
            <p className="v-plan__sub">{offer.label}{offer.left !== null && <> · {offer.left} of {offer.seats} left</>}</p>
            <span className="v-bar" role="img" aria-label={`${offer.sold} of ${offer.seats} sold`}><i style={{ width: offer.seats ? `${(offer.sold / offer.seats) * 100}%` : '100%' }} /></span>
            <ul className="v-checks">
              <li><Check />Everything in Monthly, for good</li>
              <li><Check />Every update included</li>
              <li><Check />Price locked at ${offer.price}</li>
            </ul>
            <a className="v-btn v-btn--light v-btn--lg v-btn--block" href={SIGNUP_URL}>Get Lifetime · ${offer.price}</a>
          </div>
        </div>

        <div className="v-ladder2">
          <p className="v-ladder2__title"><b>The price goes up as licences sell.</b> Real counts. No timers.</p>
          <ol>
            {PRICE.ladder.map((t, i) => {
              const sold = t.seats ? Math.max(0, Math.min(t.seats, PRICE.sold - before(i))) : 0;
              const now = !offer.india && t.price === offer.price;
              return (
                <li key={t.label} className={now ? 'is-now' : undefined}>
                  <span className="v-ladder2__price">${t.price}</span>
                  <span className="v-ladder2__label">{t.label}{now && <em>Now</em>}</span>
                  <span className="v-ladder2__seats">{t.seats ? `${sold}/${t.seats}` : 'After'}</span>
                </li>
              );
            })}
          </ol>
        </div>
        <p className="v-small v-center" style={{ marginTop: 'var(--space-5)' }}>Checkout opens soon. Prices shown are the launch plan.</p>
      </div>
    </section>
  );
}
