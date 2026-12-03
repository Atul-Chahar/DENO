'use client';

import { useRef } from 'react';
import { Icon, Logo } from './icons';
import { useScrollDim } from './scrollDim';
import { Doodle } from './Doodle';

/**
 * Big statement lines that light up as they cross the middle of the screen, the same scroll-driven
 * effect as slideshow.sh (styles in v2.css under "Pitch", JS fallback in scrollDim.ts).
 */
export function Pitch() {
  const root = useRef<HTMLDivElement>(null);
  useScrollDim(root);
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

/** The founder's note (after slideshow.sh's "I built slideshow because…"), same scroll-lit lines. */
export function Letter({ brand }: { brand: string }) {
  const root = useRef<HTMLDivElement>(null);
  useScrollDim(root);
  return (
    <div ref={root} className="v-letter v-reveal">
      <p className="v-dim-out">I built {brand} because one short still takes hours to edit, and every AI editor wants a monthly fee plus credits that run out halfway through the edit.</p>
      <p className="v-dim">Your Claude already writes the script. Now it finds what works in your niche, cuts your clips, and makes the whole video on your own computer.</p>
      <p className="v-dim">You pay once and get every update. No credits, no uploads, and your footage never leaves your machine.</p>
      <p className="v-letter__end">Let <span className="v-pitch__logo" aria-hidden="true"><Logo name="claude" size={40} /></span> Claude<br />make your videos.</p>
      <div className="v-letter__sig">
        <span className="v-letter__avatar" aria-hidden="true">AC</span>
        <span><b>Atul Chahar <Doodle name="heart" size={16} className="v-doodle--inline" /></b><em>Founder, {brand}</em></span>
      </div>
    </div>
  );
}
