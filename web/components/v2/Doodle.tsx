/**
 * Hand-drawn doodles for the plainer sections (DESIGN.md §11). Strokes only, one ink colour (--doodle), no text,
 * no gradients. Decorative: always aria-hidden. Colour and size come from CSS (.v-doodle, currentColor).
 */
type Name = 'burst' | 'arrow' | 'squiggle' | 'sparkle' | 'heart' | 'swirl' | 'ring' | 'trend' | 'spark3';

const PATHS: Record<Name, { box: string; d: string[]; fill?: boolean }> = {
  burst: { box: '0 0 40 40', d: ['M20 3.5v9.5', 'M20.5 27v9.5', 'M3.5 20.5h9.5', 'M27 19.5h9.5', 'M8.2 8.6l6.4 6', 'M25.6 25.2l6.2 6.4', 'M31.6 8.4l-6.2 6.4', 'M14.4 25.6l-6.2 6'] },
  arrow: { box: '0 0 120 60', d: ['M5 42c22-30 50-34 58-16 6 14-14 22-17 8-3-15 26-24 63-14', 'M97 10.5l12.5 9.5-13 8'] },
  squiggle: { box: '0 0 160 14', d: ['M3 9c17-7 27 4 43-2s26-5 42 1 30 5 46-2 18-2 23 2'] },
  sparkle: { box: '0 0 28 28', d: ['M14 2.5c1 7.5 4 10.6 11.5 11.5-7.5 1-10.5 4-11.5 11.5-1-7.5-4-10.5-11.5-11.5 7.5-.9 10.5-4 11.5-11.5z'] },
  heart: { box: '0 0 28 26', d: ['M14 23C4.5 16.5 2 10.5 4.8 6.2 7.6 2 12.8 3.6 14 8c1.3-4.4 6.4-6 9.2-1.8C26 10.5 23.6 16.4 14 23z'] },
  swirl: { box: '0 0 60 40', d: ['M4 31c10 0 17-22 28-20 12 2-2 21-8 11-6-10 20-18 32-10'] },
  ring: { box: '0 0 200 80', d: ['M104 6c58-2 92 16 90 37-2 23-54 33-98 31C48 72 6 62 6 40 6 18 54 5 114 8c36 2 58 8 68 16'] },
  trend: { box: '0 0 48 32', d: ['M4 27.5l11.5-11.8 8.4 6.3L42.5 5.5', 'M32.5 5.2l10.2.3-.2 10'] },
  spark3: { box: '0 0 44 40', d: ['M22 3v8', 'M8 10l5 5.5', 'M36 10l-5 5.5', 'M6 24h7', 'M31 24h7'] },
};

export function Doodle({ name, size = 40, className = '', stretch = false }: { name: Name; size?: number; className?: string; stretch?: boolean }) {
  const p = PATHS[name];
  const [, , w, h] = p.box.split(' ').map(Number);
  return (
    <svg
      className={`v-doodle v-doodle--${name} ${className}`}
      width={stretch ? undefined : size}
      height={stretch ? undefined : (size * h) / w}
      viewBox={p.box}
      preserveAspectRatio={stretch ? 'none' : undefined}
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'ring' || name === 'squiggle' ? 2.5 : 2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {p.d.map((d) => <path key={d} d={d} vectorEffect={stretch ? 'non-scaling-stroke' : undefined} />)}
    </svg>
  );
}

/**
 * Kino, the clapperboard mascot (FAQ, empty states). Drawn with the page's ink and surface colours, cheeks in the
 * doodle colour. Bobs gently unless the visitor prefers reduced motion.
 */
export function Kino({ size = 64, className = '' }: { size?: number; className?: string }) {
  return (
    <svg className={`v-kino ${className}`} width={size} height={size} viewBox="0 0 72 72" fill="none" aria-hidden="true" focusable="false">
      <g className="v-kino__body" stroke="var(--text)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path className="v-kino__arm v-kino__arm--l" d="M11 44c-6-2-7.5-8-4.5-11.5" />
        <path d="M62 46c5 2 6.5 6 4.5 9.5" />
        <path d="M26 62v4.5M46 62v4.5" />
        <g className="v-kino__lid">
          <rect x="12" y="13" width="48" height="11" rx="3" fill="var(--surface)" transform="rotate(-12 12 24)" />
          <g transform="rotate(-12 12 24)" fill="var(--text)" stroke="none">
            <polygon points="20,13 26,13 21,24 15,24" />
            <polygon points="31,13 37,13 32,24 26,24" />
            <polygon points="42,13 48,13 43,24 37,24" />
            <polygon points="53,13 59,13 54,24 48,24" />
          </g>
        </g>
        <rect x="10" y="26" width="52" height="36" rx="9" fill="var(--surface)" />
        <circle cx="14" cy="26" r="2.6" fill="var(--text)" stroke="none" />
        <path d="M31 50.5q5 4.6 10 0" />
      </g>
      <ellipse cx="28" cy="42" rx="3" ry="3.8" fill="var(--text)" />
      <ellipse cx="44" cy="42" rx="3" ry="3.8" fill="var(--text)" />
      <circle cx="29.1" cy="40.6" r="1" fill="var(--surface)" />
      <circle cx="45.1" cy="40.6" r="1" fill="var(--surface)" />
      <ellipse cx="20.5" cy="50" rx="4" ry="2.4" fill="var(--doodle)" opacity=".55" />
      <ellipse cx="51.5" cy="50" rx="4" ry="2.4" fill="var(--doodle)" opacity=".55" />
    </svg>
  );
}
