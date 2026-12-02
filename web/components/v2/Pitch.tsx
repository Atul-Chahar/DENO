'use client';

import { useEffect, useRef } from 'react';
import { Icon, Logo } from './icons';

/** The keyframes in v2.css as a function: progress p (0..1 through the line's view timeline) → opacity, grey. */
function dim(p: number, out: boolean): [number, number] {
  const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
  if (!out && p < 0.44) return p < 0.32 ? [0.3, 1] : [lerp(0.3, 1, (p - 0.32) / 0.12), lerp(1, 0, (p - 0.32) / 0.12)];
  if (p <= 0.62) return [1, 0];
  return p < 0.74 ? [lerp(1, 0.3, (p - 0.62) / 0.12), lerp(0, 1, (p - 0.62) / 0.12)] : [0.3, 1];
}

/**
 * Big statement lines that light up as they cross the middle of the screen, the same scroll-driven
 * effect as slideshow.sh: CSS animation-timeline: view() (styles in v2.css under "Pitch"). Browsers without
 * scroll timelines get the same curve from a scroll listener.
 */
export function Pitch() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || CSS.supports('animation-timeline: view()')) return;
    const lines = Array.from(el.querySelectorAll<HTMLElement>('.v-dim, .v-dim-out'));
    let raf = 0;
    const paint = () => {
      raf = 0;
      const vh = window.innerHeight;
      for (const line of lines) {
        const r = line.getBoundingClientRect();
        const p = (vh - r.top) / (vh + r.height); // 0 when it enters at the bottom, 1 when it leaves at the top
        const [o, g] = dim(p, line.classList.contains('v-dim-out'));
        line.style.setProperty('--o', String(o));
        line.style.setProperty('--g', String(g));
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(paint); };
    el.classList.add('is-js');
    paint();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div ref={root} className="v-pitch v-reveal">
      <p className="v-dim-out">
        Bro, stop <span className="v-word" data-tone="red"><Icon name="ban" size={24} stroke={2} />renting</span> a video editor and paying for credits that run out.
      </p>
      <p className="v-dim">
        Use the <span className="v-pitch__logo" aria-hidden="true"><Logo name="claude" size={40} /></span> subscription you already pay for.
      </p>
      <p className="v-dim">
        Lifetime <span className="v-word" data-tone="orange"><Icon name="footage" size={24} stroke={2} />studio</span>, <span className="v-word" data-tone="green"><Icon name="badgeCheck" size={24} stroke={2} />one time</span> fee.
      </p>
      <p className="v-dim">
        Free <span className="v-word" data-tone="blue"><Icon name="sound" size={24} stroke={2} />footage and music</span>. No API keys needed.
      </p>
      <p className="v-dim">
        Rendered on <span className="v-word" data-tone="violet"><Icon name="monitor" size={24} stroke={2} />your computer</span>. Your videos never leave it.
      </p>
    </div>
  );
}
