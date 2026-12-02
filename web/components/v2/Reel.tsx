'use client';

import { useEffect, useRef, useState } from 'react';
import type { Reel as ReelData } from '@/lib/v2/content';

/**
 * Instagram's player, rendered 360px wide: a 54px header, then the video at 4:5 (vertical reels)
 * or 16:9 (wide ones). We scale it and crop to the video only.
 */
const IG_WIDTH = 360;
const IG_HEADER = 54;

/**
 * A public Instagram reel shown as a clean video tile, with an "i" button that opens the maker's post.
 * fit="natural": the tile takes the video's own shape. fit="cover": the video fills the parent box.
 */
export function Reel({ reel, eager = false, fit = 'natural' }: { reel: ReelData; eager?: boolean; fit?: 'natural' | 'cover' }) {
  const post = `https://www.instagram.com/reel/${reel.id}/`;
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const mediaH = IG_WIDTH * (reel.ratio === '4:5' ? 5 / 4 : 9 / 16);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  let transform = 'scale(0)';
  if (size) {
    const s = fit === 'cover' ? Math.max(size.w / IG_WIDTH, size.h / mediaH) : size.w / IG_WIDTH;
    const tx = (size.w - IG_WIDTH * s) / 2;
    const ty = -IG_HEADER * s + (fit === 'cover' ? (size.h - mediaH * s) / 2 : 0);
    transform = `translate(${tx}px, ${ty}px) scale(${s})`;
  }

  const shape = fit === 'cover' ? 'fill' : reel.ratio === '4:5' ? 'tall' : 'wide';
  return (
    <div ref={box} className={`v-tile v-tile--${shape}`}>
      <iframe
        src={`${post}embed/`}
        title={`${reel.kind} by @${reel.handle} on Instagram`}
        loading={eager ? 'eager' : 'lazy'}
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        scrolling="no"
        tabIndex={-1}
        style={{ width: IG_WIDTH, height: 900, transform }}
      />
      <a className="v-tile__credit" href={post} target="_blank" rel="noopener noreferrer" aria-label={`Made by @${reel.handle}. Open on Instagram`}>
        <span aria-hidden="true">i</span>
        <em>@{reel.handle}</em>
      </a>
    </div>
  );
}

/** 138228 → "138K", 15663 → "15.7K". */
export function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 100_000 ? 0 : 1).replace(/\.0$/, '')}K`;
  return String(n);
}
