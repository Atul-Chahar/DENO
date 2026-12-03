/**
 * Content for the new homepage at /new (DESIGN.md). Everything that is not decided yet is marked
 * PLACEHOLDER: the brand name, the prices and the ladder. Change it here, nowhere else.
 */

/** PLACEHOLDER: working name until the new name and .space domain are picked. */
export const BRAND = 'Kinora';

/**
 * PLACEHOLDER prices. The API is the source of truth (packages/core/src/deno_core/pricing.py, served at
 * GET /api/v1/billing/offer with the real number of licences sold); these same numbers are only the fallback when
 * the API can't be reached. Change both together.
 */
export const PRICE = {
  now: 49,
  monthlyAnchor: 19,
  ladder: [
    { seats: 25, price: 49, label: 'Founding' },
    { seats: 50, price: 79, label: 'Early' },
    { seats: 100, price: 119, label: 'Launch' },
    { seats: 0, price: 149, label: 'Standard' },
  ],
  /** Fallback sold count. The live count comes from paid orders through the API; never invent it. */
  sold: 0,
  /** PLACEHOLDER: India's Lifetime price, charged in rupees (country from Vercel's x-vercel-ip-country header). */
  indiaInr: 1599,
  indiaWasInr: 3999,
  /** PLACEHOLDER: the free plan, so people can try it before paying. */
  free: ['Every recipe and style', 'Unlimited draft renders', 'Free licensed footage and music', `"Made with ${BRAND}" end card on finals`],
};

export interface Offer {
  india: boolean;
  label: string;
  price: number;
  was: number;
  currency: 'USD' | 'INR';
  symbol: string;
  /** Seats in the current ladder step (0 = no limit), sold in it, and left. */
  seats: number;
  sold: number;
  left: number | null;
  /** Index into PRICE.ladder, and Lifetime licences sold in total. */
  tier: number;
  soldTotal: number;
  monthly: number;
  /** False until Razorpay keys are set on the API: buy buttons then explain that checkout opens soon. */
  checkoutEnabled: boolean;
}

/** The offer from local numbers, the same rules as deno_core/pricing.py. Used when the API can't be reached. */
export function offerFor(country: string | null, soldTotal: number = PRICE.sold): Offer {
  const before = (i: number) => PRICE.ladder.slice(0, i).reduce((n, t) => n + t.seats, 0);
  const i = PRICE.ladder.findIndex((t, k) => !t.seats || soldTotal - before(k) < t.seats);
  const tier = PRICE.ladder[i];
  const sold = tier.seats ? Math.max(0, soldTotal - before(i)) : 0;
  const india = country === 'IN';
  return {
    india,
    label: india ? 'India price' : tier.label + ' price',
    price: india ? PRICE.indiaInr : tier.price,
    was: india ? PRICE.indiaWasInr : PRICE.ladder[PRICE.ladder.length - 1].price,
    currency: india ? 'INR' : 'USD',
    symbol: india ? '₹' : '$',
    seats: tier.seats,
    sold,
    left: tier.seats ? tier.seats - sold : null,
    tier: i,
    soldTotal,
    monthly: PRICE.monthlyAnchor,
    checkoutEnabled: false,
  };
}

/** "$49" or "₹1,599". */
export function money(offer: Pick<Offer, 'symbol' | 'currency'>, amount: number): string {
  return offer.symbol + amount.toLocaleString(offer.currency === 'INR' ? 'en-IN' : 'en-US');
}

export const SIGNUP_URL = '/auth?mode=signup';
/** Buy buttons go here; /checkout asks to sign in first if needed, then opens Razorpay. */
export const CHECKOUT_URL = { lifetime: '/checkout?plan=lifetime', monthly: '/checkout?plan=monthly' };

export type PersonaId = 'youtube' | 'marketing' | 'founders' | 'personal';
/** 'blocked': Instagram shows a "View more on Instagram" bar instead of playing it on other sites. Kept for reference, never shown. */
type Placement = PersonaId | 'blocked';

export interface Reel {
  /** Instagram shortcode: instagram.com/reel/<id>/ */
  id: string;
  /** The maker's Instagram handle, shown as credit. */
  handle: string;
  /** What kind of video it is, in our words. */
  kind: string;
  persona: Placement;
  /** How Instagram's player shows it: vertical reels as 4:5, wide ones as 16:9. */
  ratio: '4:5' | '16:9';
  /** Public counts from Instagram's embed, read 2026-12-03 (STATS_DATE). Refresh before launch. */
  views: number;
  likes: number;
  comments: number;
}

export const STATS_DATE = '3 Dec 2026';

/**
 * Public reels by other creators, shown through Instagram's own embed (never downloaded or re-hosted),
 * credited to their makers, as examples of the kinds of video people make. None was made with our tool,
 * and the page says so.
 *
 * Left out on purpose (2026-12-03): ads for competing video tools (MotionSmith DgQwe2jR6y7, DfMlvoEzPUI,
 * DePX9XMgDXx; invideo DePG8Iquotn, Deb92wnISDm; Higgsfield DezTC68MC-O; LTX Dcb4oFBBSFH; Manychat
 * Dc3mgNJO73W), a Claude-plan promo (Df1qd1bzKuM), a news reel with claims about a named person
 * (DfpiReJKFLO), and two that don't embed (DgIQO-WBa3x, DdHguJfhYSU: private or embedding off).
 * Marked 'blocked' (2026-12-03): DfnpMzdP3nC, DgMjii2qHc9, DgHuO9lzo1s. Instagram covers them with a
 * 'View more on Instagram' bar and won't play them on other sites.
 */
export const REELS: Reel[] = [
  { id: 'DgZpVNzTPHj', handle: 'next_creatives', kind: 'Story documentary', persona: 'youtube', ratio: '16:9', views: 4029, likes: 949, comments: 5 },
  { id: 'DfrunI_RXz9', handle: 'next_creatives', kind: 'Story documentary', persona: 'youtube', ratio: '16:9', views: 12831, likes: 2956, comments: 19 },
  { id: 'DfnpMzdP3nC', handle: 'theacademy.sf', kind: 'Founder story', persona: 'blocked', ratio: '4:5', views: 46449, likes: 9859, comments: 41 },
  { id: 'DceFNdVM-NG', handle: 'sanji.chien', kind: 'Vox-style motion explainer', persona: 'marketing', ratio: '4:5', views: 138228, likes: 15663, comments: 10978 },
  { id: 'DgH4GAaqd91', handle: 'ryan_bro0ks', kind: 'Animated explainer', persona: 'marketing', ratio: '4:5', views: 39937, likes: 2102, comments: 4738 },
  { id: 'Df2jR9dD5RR', handle: 'growithalex', kind: 'Marketing breakdown', persona: 'marketing', ratio: '4:5', views: 3394, likes: 248, comments: 164 },
  { id: 'DgMjii2qHc9', handle: 'indianschoolofmotion', kind: 'SaaS launch film', persona: 'blocked', ratio: '4:5', views: 7601, likes: 1146, comments: 78 },
  { id: 'DdZPXX6tQgH', handle: 'addxstudio', kind: 'Product explainer', persona: 'founders', ratio: '16:9', views: 35859, likes: 4871, comments: 57 },
  { id: 'DfPYWBoxTFJ', handle: 'longevitypenguin', kind: 'Founder content', persona: 'founders', ratio: '16:9', views: 12027, likes: 2062, comments: 6 },
  { id: 'Dfc59rPsETD', handle: 'kallawaymarketing', kind: 'Talking head with captions', persona: 'personal', ratio: '4:5', views: 116991, likes: 12713, comments: 5058 },
  { id: 'DgAcVKdPa5U', handle: 'nick_saraev', kind: 'Talking head tutorial', persona: 'personal', ratio: '4:5', views: 63622, likes: 4328, comments: 6228 },
  { id: 'DgHuO9lzo1s', handle: 'rabinn.fx', kind: 'Editing tutorial', persona: 'blocked', ratio: '4:5', views: 36567, likes: 4096, comments: 2061 },
];

export interface Persona {
  id: PersonaId;
  tab: string;
  title: string;
  lines: string[];
  prompt: string;
}

export const PERSONAS: Persona[] = [
  {
    id: 'youtube',
    tab: 'YouTubers',
    title: 'Story videos without a camera.',
    lines: [
      'Your AI writes the script and the first-three-seconds hook with you.',
      'It finds footage, photos and music you are allowed to use.',
      'Voice-over, captions and sound are mixed for you.',
    ],
    prompt: 'Make a 60-second story about how WeWork fell, for Shorts. Strong hook, captions, calm music.',
  },
  {
    id: 'marketing',
    tab: 'Marketers',
    title: 'Ads and explainers on brand, every time.',
    lines: [
      'Cut one idea into 9:16, 1:1 and 16:9 versions.',
      'Your colours, fonts and logo come from your brand kit.',
      'Captions, b-roll and sound effects on every beat.',
    ],
    prompt: 'Turn our pricing change into a 20-second ad in three sizes. Use our brand kit.',
  },
  {
    id: 'founders',
    tab: 'Founders',
    title: 'Launch films from your product.',
    lines: [
      'Give it your website or repo. It writes the story.',
      'Product screens, charts, terminal and stat scenes, animated.',
      'Changelog and feature videos in minutes, not days.',
    ],
    prompt: 'Make a 30-second launch film for my app from github.com/me/app. End on the signup link.',
  },
  {
    id: 'personal',
    tab: 'Personal brand',
    title: 'Post every day, in your own voice.',
    lines: [
      'Reels and carousels from one idea.',
      'It learns your style and keeps it in every video.',
      'Hooks and captions written for each platform.',
    ],
    prompt: 'Turn my notes on morning routines into a Reel and an 8-page carousel.',
  },
];

export const FAQ: { q: string; a: string }[] = [
  {
    q: 'What is ' + BRAND + '?',
    a: 'A video studio you add to Claude. Give it an idea, a raw clip of you talking or a creator you like, and it makes a finished video: script, footage, voice-over, captions, motion graphics and music. You add it once, and every video is made on your computer.',
  },
  {
    q: 'What is an MCP, and why does Claude need one?',
    a: 'MCP is the standard way to give Claude new tools. On its own Claude can write a script, but it cannot cut your clip, find footage you are allowed to use or render a video. ' + BRAND + ' gives it those tools, plus ten video skills that tell it how to use them well.',
  },
  {
    q: 'How do I add it to Claude?',
    a: 'Paste one line into Claude Code and it sets everything up, or run the one-line installer in your terminal. Both are in the "Add it to Claude" section above. In Claude Desktop, add it as a custom connector.',
  },
  {
    q: 'Is it really free to start?',
    a: 'Yes. A free account needs no card and gets every recipe, every style and unlimited drafts. Finished videos on the free plan end with a short "Made with ' + BRAND + '" card. Lifetime or Monthly removes it.',
  },
  {
    q: 'What do I give it?',
    a: 'Whatever you have: one sentence about the video, a raw clip of you talking, your niche so it can research what is working, or the handle of a creator whose editing you like. Add your logo and colours once and it uses them every time.',
  },
  {
    q: 'What do I get back?',
    a: 'An MP4 ready to post, in 9:16, 1:1 or 16:9, with captions, music and sound effects. You watch it on a review page on your computer, leave notes on any moment, and Claude fixes them.',
  },
  {
    q: 'Which Claude plan do I need?',
    a: 'Any plan that includes Claude Code (Pro or Max), or Claude Code with an API key. Video work is light on tokens, because the heavy lifting runs on your computer, not inside Claude.',
  },
  {
    q: 'Does it work on Windows?',
    a: 'Yes. It runs on Windows, macOS and Linux. You need Node.js 22 or newer; the first render installs everything else by itself.',
  },
  {
    q: 'Do my videos get uploaded anywhere?',
    a: 'No. Rendering and review happen on your computer. If you save a version to your dashboard, only a small poster and a contact sheet are stored, never the video file.',
  },
  {
    q: 'Can I use the footage and music in my videos?',
    a: 'It uses free sources such as Wikimedia Commons, the Internet Archive and Openverse, and tracks the licence of every clip. Non-commercial or no-derivatives media never goes into a final video.',
  },
  {
    q: 'Are the videos on this page made with ' + BRAND + '?',
    a: 'No. They are public posts by the creators named on each one, shown through Instagram. They show the kinds of video you can make with ' + BRAND + '. It studies a creator\'s style; it never reuses their footage, music or script.',
  },
];

/**
 * Video formats, each shown with a public reference reel of that kind (made by someone else) and the
 * Studio recipe and style that make that kind of video (lib/gallery/formats.json).
 */
export const FORMATS: { reel: string; name: string; line: string; recipe: string }[] = [
  { reel: 'DceFNdVM-NG', name: 'Vox-style explainer', line: 'Paper collage, archive photos and a calm voice that makes one idea obvious.', recipe: 'Explainer · Paper cut-out style' },
  { reel: 'DgZpVNzTPHj', name: 'Story documentary', line: 'A true story told with footage, photos, voice and a slow build.', recipe: 'Essay film · 3 min' },
  { reel: 'Dfc59rPsETD', name: 'Captioned talking head', line: 'Your face, a strong hook and word-by-word captions on every line.', recipe: 'Vertical feature · Vertical captions style' },
  { reel: 'DgH4GAaqd91', name: 'Minimal motion', line: 'One shape, one idea, moving on the beat. Calm and premium.', recipe: 'One-shape UI loop · 30 s' },
  { reel: 'DdZPXX6tQgH', name: 'Product explainer', line: 'Flat shapes and clean motion that show how your product works.', recipe: 'Explainer · Flat vector style' },
  { reel: 'DfrunI_RXz9', name: 'Company story', line: 'How a company rose or fell, told in under a minute with a strong hook.', recipe: 'Story · 9:16 · 44 s' },
  { reel: 'DgAcVKdPa5U', name: 'Talking head with graphics', line: 'You on camera, with logos, screens and titles popping in on the key words.', recipe: 'Vertical feature · 9:16 · 15 s' },
  { reel: 'Df2jR9dD5RR', name: 'Breakdown reel', line: 'Take a post that worked apart, piece by piece, on screen.', recipe: 'Carousel · 8 pages, 4:5' },
];

