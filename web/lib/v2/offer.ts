import { offerFor, type Offer } from '@/lib/v2/content';

const API = (process.env.BACKEND_URL ?? 'http://127.0.0.1:8000').replace(/\/$/, '');

interface OfferOut {
  india: boolean;
  label: string;
  price: number;
  was: number;
  currency: 'USD' | 'INR';
  symbol: string;
  seats: number;
  sold: number;
  left: number | null;
  tier: number;
  sold_total: number;
  monthly: number;
  checkout_enabled: boolean;
}

/**
 * The live offer: the API's price and the real number of licences sold, cached for a minute.
 * Falls back to the local numbers (lib/v2/content.ts) if the API is slow or down, so the page always renders.
 */
export async function liveOffer(country: string | null): Promise<Offer> {
  const q = country ? `?country=${encodeURIComponent(country)}` : '';
  try {
    const res = await fetch(`${API}/api/v1/billing/offer${q}`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(2500) });
    if (!res.ok) throw new Error(String(res.status));
    const o = (await res.json()) as OfferOut;
    return {
      india: o.india,
      label: o.label,
      price: o.price,
      was: o.was,
      currency: o.currency,
      symbol: o.symbol,
      seats: o.seats,
      sold: o.sold,
      left: o.left,
      tier: o.tier,
      soldTotal: o.sold_total,
      monthly: o.monthly,
      checkoutEnabled: o.checkout_enabled,
    };
  } catch {
    return offerFor(country);
  }
}
