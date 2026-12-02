'use client';

import { useRef } from 'react';
import { REELS, STATS_DATE } from '@/lib/v2/content';
import { Icon } from './icons';
import { Reel, compact } from './Reel';

/** Order for the hero row: vertical reels first, then the wide ones (cropped to fill the card). */
const ROW = ['DceFNdVM-NG', 'Dfc59rPsETD', 'DgH4GAaqd91', 'DgAcVKdPa5U', 'DgZpVNzTPHj', 'Df2jR9dD5RR', 'DdZPXX6tQgH', 'DfrunI_RXz9']
  .map((id) => REELS.find((r) => r.id === id))
  .filter((r): r is (typeof REELS)[number] => Boolean(r));

/** A side-scrolling row of real reels with their public views, likes and comments (like slideshow.sh's hero). */
export function HeroRow() {
  const track = useRef<HTMLUListElement>(null);

  function page(dir: 1 | -1) {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  }

  return (
    <div className="v-row">
      <ul ref={track} className="v-row__track" aria-label="Example videos by other creators">
        {ROW.map((r, i) => (
          <li key={r.id} className="v-row__item">
            <div className="v-row__media"><Reel reel={r} fit="cover" eager={i < 4} /></div>
            <p className="v-row__stats">
              <span aria-label={`${r.views.toLocaleString('en-US')} views`}><Icon name="play" size={11} />{compact(r.views)}</span>
              <span className="v-row__right">
                <span aria-label={`${r.likes.toLocaleString('en-US')} likes`}><Icon name="heart" size={13} />{compact(r.likes)}</span>
                <span aria-label={`${r.comments.toLocaleString('en-US')} comments`}><Icon name="comment" size={13} />{compact(r.comments)}</span>
              </span>
            </p>
          </li>
        ))}
      </ul>
      <div className="v-row__foot">
        <p className="v-small">Real videos by other creators, the kind you can make. Views and likes from Instagram, {STATS_DATE}. Tap <b>i</b> for the maker.</p>
        <div className="v-row__nav">
          <button type="button" className="v-round" onClick={() => page(-1)} aria-label="Previous videos"><Icon name="arrowLeft" size={16} /></button>
          <button type="button" className="v-round" onClick={() => page(1)} aria-label="Next videos"><Icon name="arrowRight" size={16} /></button>
        </div>
      </div>
    </div>
  );
}
