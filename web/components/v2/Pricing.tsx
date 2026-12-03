import { BRAND, CHECKOUT_URL, PRICE, SIGNUP_URL, money, type Offer } from '@/lib/v2/content';
import { Doodle } from './Doodle';
import { Icon, type IconName } from './icons';
import { YearCost } from './YearCost';

const Item = ({ icon, children }: { icon: IconName; children: React.ReactNode }) => (
  <li><span className="v-plan__ico"><Icon name={icon} size={14} stroke={1.9} /></span>{children}</li>
);

/**
 * Pricing (after slideshow.sh's licence card and OrionEdits' plans). The levers, all honest: a free plan to start,
 * the monthly price as the anchor, what subscriptions cost over 1–3 years, a country price, and a public price
 * ladder with real seat counts. No countdowns.
 */
export function Pricing({ offer }: { offer: Offer }) {
  const before = (i: number) => PRICE.ladder.slice(0, i).reduce((n, t) => n + t.seats, 0);
  const nowIndex = offer.tier;
  const usd = PRICE.ladder[offer.tier].price;
  return (
    <section id="pricing" className="v-section" aria-labelledby="pricing-title">
      <div className="v-wrap">
        <div className="v-head">
          <span className="v-eyebrow">Pricing</span>
          <h2 id="pricing-title" className="v-h2">No bullshit pricing.<br /><span className="v-soft">Pay once.</span></h2>
        </div>

        <div className="v-lic-stage">
          <div className="v-lic" aria-label={`${BRAND} lifetime licence, ${money(offer, offer.price)} once`} role="img">
            <div className="v-lic__top"><span className="v-lic__brand">{BRAND}</span><span className="v-lic__pill">Lifetime</span></div>
            <p className="v-lic__price"><b>{money(offer, offer.price)}</b><span>once</span></p>
            <p className="v-lic__key">KN-7Q2F-9XDA-4TLM-R3VE</p>
            <p className="v-lic__meta">Licence key · never expires</p>
          </div>
          <YearCost price={usd} />
        </div>

        <div className="v-plans3">
          <div className="v-plan">
            <span className="v-plan__kicker">Try it</span>
            <h3 className="v-h3">Free</h3>
            <p className="v-plan__price"><b>$0</b><span>forever</span></p>
            <p className="v-plan__sub">Make as many drafts as you like.</p>
            <ul className="v-plan__list">
              {PRICE.free.map((f, i) => <Item key={f} icon={(['grid', 'footage', 'sound', 'play'] as IconName[])[i % 4]}>{f}</Item>)}
            </ul>
            <a className="v-btn v-btn--secondary v-btn--lg v-btn--block" href={SIGNUP_URL}>Start free</a>
          </div>

          <div className="v-plan v-plan--hero">
            <Doodle name="spark3" size={46} className="v-plan__doodle" />
            <span className="v-plan__ribbon">Best deal · pays for itself in {Math.ceil(usd / offer.monthly)} months</span>
            <span className="v-plan__kicker">{offer.label}</span>
            <h3 className="v-h3">Lifetime</h3>
            <p className="v-plan__price"><b>{money(offer, offer.price)}</b><span>once</span><s>{money(offer, offer.was)}</s></p>
            <p className="v-plan__sub">{offer.left !== null ? `${offer.left} of ${offer.seats} licences left at this price.` : 'Every update included.'}</p>
            <span className="v-bar" role="img" aria-label={`${offer.sold} of ${offer.seats} sold`}><i style={{ width: offer.seats ? `${(offer.sold / offer.seats) * 100}%` : '100%' }} /></span>
            <ul className="v-plan__list">
              <Item icon="sparkles">Everything in Monthly, for good</Item>
              <Item icon="check">No end card on finals</Item>
              <Item icon="footage">Clone a creator&apos;s edit</Item>
              <Item icon="search">Viral research in your niche</Item>
              <Item icon="badgeCheck">Every update included, price locked</Item>
            </ul>
            <a className="v-btn v-btn--light v-btn--lg v-btn--block" href={CHECKOUT_URL.lifetime}>Get Lifetime · {money(offer, offer.price)} <Icon name="arrowRight" size={16} /></a>
            <p className="v-plan__fine">One payment. Your licence key works on your computers.</p>
          </div>

          <div className="v-plan">
            <span className="v-plan__kicker">Flexible</span>
            <h3 className="v-h3">Monthly</h3>
            <p className="v-plan__price"><b>${offer.monthly}</b><span>/month</span></p>
            <p className="v-plan__sub">${offer.monthly * 12} a year. Cancel any time.</p>
            <ul className="v-plan__list">
              <Item icon="grid">Everything in Free</Item>
              <Item icon="check">No end card on finals</Item>
              <Item icon="voice">Voice-over, captions, music, SFX</Item>
              <Item icon="footage">Clone a creator&apos;s edit</Item>
            </ul>
            <a className="v-btn v-btn--secondary v-btn--lg v-btn--block" href={CHECKOUT_URL.monthly}>Start monthly</a>
          </div>
        </div>

        <div className="v-track">
          <p className="v-track__title"><b>The price goes up as licences sell.</b> Real counts, no timers.</p>
          <ol>
            {PRICE.ladder.map((t, i) => {
              const sold = t.seats ? Math.max(0, Math.min(t.seats, offer.soldTotal - before(i))) : 0;
              const state = i < nowIndex ? 'is-done' : i === nowIndex ? 'is-now' : '';
              return (
                <li key={t.label} className={state}>
                  <span className="v-track__dot" aria-hidden="true">{i < nowIndex ? <Icon name="check" size={10} stroke={3} /> : null}</span>
                  <b>${t.price}</b>
                  <span>{t.label}{i === nowIndex && <em>Now</em>}</span>
                  <small>{t.seats ? `${sold}/${t.seats} sold` : 'After that'}</small>
                </li>
              );
            })}
          </ol>
        </div>
        <p className="v-small v-center" style={{ marginTop: 'var(--space-5)' }}>{offer.checkoutEnabled ? 'Secure checkout by Razorpay: cards, UPI and wallets. Card details never reach us.' : 'Checkout opens soon. Until then, start free: nothing to pay.'}</p>
      </div>
    </section>
  );
}
