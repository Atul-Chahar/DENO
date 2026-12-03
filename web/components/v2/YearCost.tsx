'use client';

import { useState } from 'react';
import { BRAND } from '@/lib/v2/content';

/** Public list prices per year (sources in Compare.tsx). */
const OTHERS = [
  { name: 'Descript Hobbyist', perYear: 288 },
  { name: 'Opus Clip Starter', perYear: 180 },
  { name: 'CapCut Pro', perYear: 179.99 },
];

/** "What it costs": our one-time price next to what subscriptions add up to, over 1 or 3 years. */
export function YearCost({ price }: { price: number }) {
  const [years, setYears] = useState<1 | 3>(1);
  const rows = [...OTHERS.map((o) => ({ name: o.name, total: Math.round(o.perYear * years) })), { name: `${BRAND} Lifetime`, total: price, us: true }];
  const max = Math.max(...rows.map((r) => r.total));
  return (
    <div className="v-yc">
      <div className="v-yc__head">
        <b>What it costs</b>
        <div className="v-yc__seg" role="group" aria-label="Time span">
          {([1, 3] as const).map((y) => (
            <button key={y} type="button" aria-pressed={years === y} onClick={() => setYears(y)}>{y === 1 ? '1 year' : '3 years'}</button>
          ))}
        </div>
      </div>
      <ul className="v-yc__bars">
        {rows.map((r) => (
          <li key={r.name} className={'us' in r ? 'is-us' : undefined}>
            <span className="v-yc__name">{r.name}</span>
            <span className="v-yc__track"><i style={{ width: `${Math.max(4, (r.total / max) * 100)}%` }} /></span>
            <span className="v-yc__val">${r.total.toLocaleString('en-US')}{'us' in r ? ' once' : ''}</span>
          </li>
        ))}
      </ul>
      <p className="v-yc__save">You keep <b>${(Math.round(OTHERS[2].perYear * years) - price).toLocaleString('en-US')}</b> compared with the cheapest subscription{years === 3 ? ' over three years' : ' in the first year'}.</p>
    </div>
  );
}
