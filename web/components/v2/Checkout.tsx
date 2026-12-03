'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError, api, type PaymentProof } from '@/lib/api';
import { createClient } from '@/lib/supabase/client';
import { BRAND, money, type Offer } from '@/lib/v2/content';
import { Icon } from './icons';

type Plan = 'lifetime' | 'monthly';

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (response: unknown) => void) => void;
}
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

const SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';

function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('script'));
    document.head.appendChild(s);
  });
}

type State =
  | { kind: 'idle' }
  | { kind: 'working' }
  | { kind: 'soon' }
  | { kind: 'owned' }
  | { kind: 'cancelled' }
  | { kind: 'error'; message: string };

/**
 * Pay button for /checkout. Signs in first if needed (and comes back here), asks the API for an order at the
 * server's price, opens Razorpay's own payment window, then has the API check the payment signature.
 */
export function CheckoutButton({ plan, offer, country }: { plan: Plan; offer: Offer; country: string | null }) {
  const router = useRouter();
  const [state, setState] = useState<State>(offer.checkoutEnabled ? { kind: 'idle' } : { kind: 'soon' });
  const label = plan === 'lifetime' ? `Pay ${money(offer, offer.price)}` : `Start Monthly · $${offer.monthly}/month`;

  async function pay() {
    setState({ kind: 'working' });
    const supabase = createClient();
    const session = supabase ? (await supabase.auth.getSession()).data.session : null;
    if (!session) {
      router.push(`/auth?mode=signup&next=${encodeURIComponent(`/checkout?plan=${plan}`)}`);
      return;
    }
    let order;
    try {
      order = await api.startCheckout(plan, country);
    } catch (e) {
      if (e instanceof ApiError && e.status === 503) return setState({ kind: 'soon' });
      if (e instanceof ApiError && e.status === 409) return setState({ kind: 'owned' });
      return setState({ kind: 'error', message: e instanceof Error ? e.message : 'Checkout could not start.' });
    }
    try {
      await loadRazorpay();
    } catch {
      return setState({ kind: 'error', message: 'Razorpay did not load. Check your connection or turn off an ad blocker for this page, then try again.' });
    }
    const Razorpay = window.Razorpay;
    if (!Razorpay) return setState({ kind: 'error', message: 'Razorpay did not load. Try again.' });
    const rzp = new Razorpay({
      key: order.key_id,
      amount: order.amount,
      currency: order.currency,
      name: BRAND,
      description: plan === 'lifetime' ? `${BRAND} Lifetime` : `${BRAND} Monthly`,
      ...(order.order_id ? { order_id: order.order_id } : { subscription_id: order.subscription_id }),
      prefill: order.email ? { email: order.email } : {},
      theme: { color: '#161615' },
      modal: { ondismiss: () => setState({ kind: 'cancelled' }) },
      handler: async (proof: PaymentProof) => {
        setState({ kind: 'working' });
        try {
          await api.verifyPayment(proof);
          router.push('/app/home?welcome=pro');
        } catch {
          setState({
            kind: 'error',
            message: `Your payment went through, but we could not confirm it yet. It usually appears within a minute. If it doesn't, send us this payment id: ${proof.razorpay_payment_id}`,
          });
        }
      },
    });
    rzp.on('payment.failed', () => setState({ kind: 'error', message: "The payment didn't go through. Try again, or pick another way to pay." }));
    rzp.open();
  }

  if (state.kind === 'soon') {
    return (
      <div className="v-co__note" role="status">
        <p><b>Checkout opens soon.</b> Until then everything is free to try: install it and make drafts today.</p>
        <a className="v-btn v-btn--primary v-btn--lg v-btn--block" href="/#install">Start free</a>
      </div>
    );
  }
  if (state.kind === 'owned') {
    return (
      <div className="v-co__note" role="status">
        <p><b>You already own Lifetime.</b> Nothing to pay.</p>
        <a className="v-btn v-btn--primary v-btn--lg v-btn--block" href="/app/home">Go to your dashboard</a>
      </div>
    );
  }
  return (
    <div className="v-co__pay">
      <button type="button" className="v-btn v-btn--primary v-btn--lg v-btn--block" onClick={pay} disabled={state.kind === 'working'}>
        {state.kind === 'working' ? 'One moment…' : label}
        {state.kind !== 'working' && <Icon name="arrowRight" size={16} />}
      </button>
      {state.kind === 'cancelled' && <p className="v-co__msg" role="status">Payment window closed. You can try again whenever you like.</p>}
      {state.kind === 'error' && <p className="v-co__msg v-co__msg--err" role="alert">{state.message}</p>}
    </div>
  );
}
