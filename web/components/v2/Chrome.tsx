import { BRAND, money, type Offer } from '@/lib/v2/content';
import { Icon } from './icons';
import { ThemeToggle } from './ThemeToggle';

/** The brand mark: a play button sliced into frames (same drawing as app/icon.svg). */
export function BrandMark({ size = 24, id = 'm' }: { size?: number; id?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="v-mark">
      <defs><clipPath id={`bm-${id}`}><path d="M10.6 6.4c-.9-.55-2.1.1-2.1 1.15v16.9c0 1.05 1.2 1.7 2.1 1.15l14.2-8.45c.9-.53.9-1.77 0-2.3Z" /></clipPath></defs>
      <rect width="32" height="32" rx="8" fill="#121211" />
      <g clipPath={`url(#bm-${id})`}>
        <rect x="6" y="6" width="22" height="3.4" fill="#fff" />
        <rect x="6" y="10.65" width="22" height="3.4" fill="#fff" />
        <rect x="6" y="14.3" width="22" height="3.4" fill="#A9ACFF" />
        <rect x="6" y="17.95" width="22" height="3.4" fill="#fff" />
        <rect x="6" y="22.6" width="22" height="3.4" fill="#fff" />
      </g>
    </svg>
  );
}

/** India's flag, drawn (Windows shows flag emoji as letters). */
export function IndiaFlag({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={(size * 2) / 3} viewBox="0 0 30 20" aria-hidden="true" className="v-flag">
      <rect width="30" height="20" fill="#fff" />
      <rect width="30" height="6.67" fill="#FF9933" />
      <rect y="13.33" width="30" height="6.67" fill="#138808" />
      <circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" strokeWidth=".8" />
      <circle cx="15" cy="10" r=".6" fill="#000080" />
    </svg>
  );
}

/** Black offer bar above the header (after OrionEdits): price, the struck-out price and real seat counts. */
export function TopBar({ offer }: { offer: Offer }) {
  return (
    <a className="v-topbar" href="#pricing">
      {offer.india ? <IndiaFlag /> : <span className="v-topbar__dot" aria-hidden="true" />}
      <span>
        {offer.label}: Lifetime for <b>{money(offer, offer.price)}</b> <s>{money(offer, offer.was)}</s>
        {offer.left !== null && <>, {offer.left} licences left ({offer.sold}/{offer.seats} claimed)</>}
      </span>
      <u>Claim <Icon name="arrowRight" size={12} /></u>
    </a>
  );
}

/** Header after slideshow.sh: wordmark, centred links, and a black buy pill with a soft colour glow. */
export function Header({ offer }: { offer: Offer }) {
  return (
    <header className="v-header">
      <div className="v-wrap v-wrap--wide v-header__in">
        <a className="v-logo" href="/"><BrandMark size={26} id="head" />{BRAND}</a>
        <nav className="v-nav" aria-label="Main">
          <a href="#who">Who it&apos;s for</a>
          <a href="#recipes">Recipes</a>
          <a href="#how">How it works</a>
          <a href="#install">Install</a>
          <a href="#pricing">Pricing</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="v-header__end">
          <a className="v-header__link" href="/auth">Log in</a>
          <ThemeToggle />
          <a className="v-buy" href="#pricing">Buy · {money(offer, offer.price)}</a>
        </div>
      </div>
    </header>
  );
}
