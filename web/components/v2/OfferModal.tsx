'use client';

import { useEffect, useRef } from 'react';
import { BRAND, CHECKOUT_URL, money, type Offer } from '@/lib/v2/content';
import { IndiaFlag } from './Chrome';
import { Icon, type IconName } from './icons';

const SEEN = 'kinora-offer-v1';
const ICONS: IconName[] = ['script', 'footage', 'voice', 'captions', 'sound'];

/**
 * First-visit offer (after OrionEdits' pop-up): opens once, a few seconds in, and never again after it is
 * closed. Real seat counts only; no countdown. A native <dialog>, so Esc closes it and focus stays inside.
 */
export function OfferModal({ offer }: { offer: Offer }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let seen = false;
    try { seen = localStorage.getItem(SEEN) === '1'; } catch { /* private mode: show it */ }
    if (seen) return;
    const t = window.setTimeout(() => ref.current?.showModal(), 6000);
    return () => window.clearTimeout(t);
  }, []);

  function close() {
    try { localStorage.setItem(SEEN, '1'); } catch { /* ignore */ }
    ref.current?.close();
  }

  const pct = offer.seats ? Math.round((offer.sold / offer.seats) * 100) : 100;
  return (
    <dialog ref={ref} className="v-offer" aria-labelledby="offer-title" onClose={close} onClick={(e) => { if (e.target === ref.current) close(); }}>
      <div className="v-offer__top">
        <button type="button" className="v-offer__x" onClick={close} aria-label="Close"><Icon name="x" size={18} /></button>
        <div className="v-offer__tiles" aria-hidden="true">
          {ICONS.map((n, i) => <span key={n} className={`t${i}`}><Icon name={n} size={22} stroke={1.75} /></span>)}
        </div>
      </div>
      <div className="v-offer__body">
        <span className="v-offer__badge">{offer.india && <IndiaFlag size={16} />}{offer.label}</span>
        <h2 id="offer-title">{BRAND} Lifetime</h2>
        <p className="v-offer__price"><b>{money(offer, offer.price)}</b><s>{money(offer, offer.was)}</s></p>
        <p className="v-offer__once">one payment, yours forever</p>
        {offer.india && (
          <p className="v-offer__note"><IndiaFlag size={16} />You&apos;re in India, so you get Lifetime for {money(offer, offer.price)} instead of {money(offer, offer.was)}.</p>
        )}
        {offer.left !== null && (
          <div className="v-offer__slots">
            <p><b>{offer.left} licences left</b> at {money(offer, offer.price)}</p>
            <div className="v-offer__row"><span>{offer.sold} of {offer.seats} taken</span><span>Then the price goes up</span></div>
            <span className="v-offer__bar" role="img" aria-label={`${offer.sold} of ${offer.seats} taken`}><i style={{ width: `${pct}%` }} /></span>
          </div>
        )}
        <a className="v-btn v-btn--primary v-btn--lg v-btn--block" href={CHECKOUT_URL.lifetime} onClick={close}>Claim Lifetime for {money(offer, offer.price)}</a>
        <button type="button" className="v-offer__later" onClick={close}>Maybe later</button>
      </div>
    </dialog>
  );
}
