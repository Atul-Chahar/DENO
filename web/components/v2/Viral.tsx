'use client';

import { useState } from 'react';
import { VIRAL, VIRAL_DATE } from '@/lib/v2/viral';
import { Icon } from './icons';
import { compact } from './Reel';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/**
 * "Find viral content in your niche" (after slideshow.sh): real search results from `studio viral`, a niche
 * picker, and what the winning titles have in common.
 */
export function Viral() {
  const [i, setI] = useState(0);
  const n = VIRAL[i];
  return (
    <div className="v-viral">
      <div className="v-viral__bar">
        <span className="v-viral__search"><Icon name="search" size={16} /><b>{n.niche}</b><span className="v-viral__caret" aria-hidden="true" /></span>
        <div className="v-viral__chips" role="tablist" aria-label="Niche">
          {VIRAL.map((v, k) => (
            <button key={v.niche} type="button" role="tab" aria-selected={k === i} className="v-chipbtn" onClick={() => setI(k)}>{v.label}</button>
          ))}
        </div>
      </div>

      <ul className="v-viral__grid" role="tabpanel" aria-label={`Most-watched short videos for ${n.niche}`}>
        {n.videos.map((v, k) => (
          <li key={v.id}>
            <a className="v-vcard" href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer">
              <span className="v-vcard__thumb">
                <img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" loading="lazy" width={320} height={180} />
                <span className="v-vcard__rank">#{k + 1}</span>
                <span className="v-vcard__dur">{mmss(v.duration)}</span>
              </span>
              <span className="v-vcard__views"><Icon name="play" size={10} />{compact(v.views)} views</span>
              <span className="v-vcard__title">{v.title}</span>
              <span className="v-vcard__chan">{v.channel}</span>
            </a>
          </li>
        ))}
      </ul>

      <div className="v-viral__why">
        <p className="v-viral__whyhead"><Icon name="sparkles" size={14} />Why the top titles work</p>
        <ul>
          <li><b>{n.patterns.medianWords}</b><span>words, median</span></li>
          <li><b>{n.patterns.withNumber}%</b><span>have a number</span></li>
          <li><b>{n.patterns.you}%</b><span>say &ldquo;you&rdquo;</span></li>
          <li><b>{n.patterns.openers.join(', ')}</b><span>most common first words</span></li>
        </ul>
        <p className="v-small">Real results from <code>studio viral &quot;{n.niche}&quot; --shorts</code>, YouTube, {VIRAL_DATE}. No API key.</p>
      </div>
    </div>
  );
}
