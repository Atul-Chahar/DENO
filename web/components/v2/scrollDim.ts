'use client';

import { useEffect, type RefObject } from 'react';

/** The `v-dim` / `v-dim-out` keyframes in v2.css as a function: progress p (0..1 through the view) → opacity, grey. */
function dim(p: number, out: boolean): [number, number] {
  const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
  if (!out && p < 0.44) return p < 0.32 ? [0.3, 1] : [lerp(0.3, 1, (p - 0.32) / 0.12), lerp(1, 0, (p - 0.32) / 0.12)];
  if (p <= 0.62) return [1, 0];
  return p < 0.74 ? [lerp(1, 0.3, (p - 0.62) / 0.12), lerp(0, 1, (p - 0.62) / 0.12)] : [0.3, 1];
}

/**
 * Lines marked `.v-dim` / `.v-dim-out` light up as they cross the middle of the screen (slideshow.sh's effect).
 * Browsers with CSS scroll timelines do it in CSS; this hook gives the others the same curve from a scroll listener.
 */
export function useScrollDim(root: RefObject<HTMLElement | null>) {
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
        const [o, g] = dim((vh - r.top) / (vh + r.height), line.classList.contains('v-dim-out'));
        line.style.setProperty('--o', String(o));
        line.style.setProperty('--g', String(g));
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(paint); };
    el.classList.add('is-js');
    paint();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [root]);
}
