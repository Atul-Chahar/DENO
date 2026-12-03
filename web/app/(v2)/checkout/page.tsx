import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { BrandMark } from '@/components/v2/Chrome';
import { CheckoutButton } from '@/components/v2/Checkout';
import { Kino } from '@/components/v2/Doodle';
import { Icon } from '@/components/v2/icons';
import { BRAND, PRICE, money } from '@/lib/v2/content';
import { liveOffer } from '@/lib/v2/offer';

export const metadata: Metadata = {
  title: `Checkout · ${BRAND}`,
  robots: { index: false, follow: false },
  alternates: { canonical: '/checkout' },
};

const LIFETIME = [
  'Every recipe, style and skill, for good',
  'No end card on finished videos',
  "Clone a creator's edit, viral research in your niche",
  'Every update included, price locked',
];
const MONTHLY = ['Every recipe, style and skill', 'No end card on finished videos', 'Voice-over, captions, music and SFX', 'Cancel any time'];

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const plan = params.plan === 'monthly' ? 'monthly' : 'lifetime';
  const q = typeof params.country === 'string' ? params.country : null;
  const country = (q ?? (await headers()).get('x-vercel-ip-country'))?.toUpperCase() ?? null;
  const offer = await liveOffer(country);
  const lifetime = plan === 'lifetime';
  return (
    <main className="v-co">
      <a className="v-logo v-co__logo" href="/"><BrandMark size={26} id="co" />{BRAND}</a>
      <div className="v-co__card">
        <Kino size={52} className="v-co__kino" />
        <span className="v-co__kicker">{lifetime ? offer.label : 'Monthly'}</span>
        <h1 className="v-co__title">{BRAND} {lifetime ? 'Lifetime' : 'Monthly'}</h1>
        {lifetime ? (
          <p className="v-co__price"><b>{money(offer, offer.price)}</b><span>once</span><s>{money(offer, offer.was)}</s></p>
        ) : (
          <p className="v-co__price"><b>${offer.monthly}</b><span>/month</span></p>
        )}
        {lifetime && offer.left !== null && (
          <p className="v-co__seats">{offer.left} of {offer.seats} licences left at this price.{offer.india ? '' : ` Then it goes up to $${PRICE.ladder[Math.min(offer.tier + 1, PRICE.ladder.length - 1)].price}.`}</p>
        )}
        <ul className="v-co__list">
          {(lifetime ? LIFETIME : MONTHLY).map((t) => (
            <li key={t}><span><Icon name="check" size={12} stroke={3} /></span>{t}</li>
          ))}
        </ul>
        <CheckoutButton plan={plan} offer={offer} country={country} />
        <p className="v-co__fine">
          Paid securely through Razorpay: cards, UPI and wallets. Your card details go to Razorpay, never to us.
          {lifetime ? ' One payment, no renewals.' : ' Cancel from your account any time.'}
        </p>
        <a className="v-co__switch" href={lifetime ? '/checkout?plan=monthly' : '/checkout?plan=lifetime'}>
          {lifetime ? `Prefer monthly? $${offer.monthly}/month` : `Or pay once: Lifetime for ${money(offer, offer.price)}`}
        </a>
      </div>
      <p className="v-small v-center">Not sure yet? <a href="/#install">Install it free</a> and make drafts first. <a href="/legal/terms">Terms</a> · <a href="/legal/privacy">Privacy</a></p>
    </main>
  );
}
