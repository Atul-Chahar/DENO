'use client';

import { useRef, useState } from 'react';
import { PERSONAS, REELS, type PersonaId } from '@/lib/v2/content';
import { Icon } from './icons';
import { Reel } from './Reel';

/** "Who it's for": one tab per persona, each with what the tool does for them and three example videos. */
export function PersonaTabs() {
  const [active, setActive] = useState<PersonaId>(PERSONAS[0].id);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKey(e: React.KeyboardEvent, i: number) {
    const last = PERSONAS.length - 1;
    const next = e.key === 'ArrowRight' ? (i === last ? 0 : i + 1)
      : e.key === 'ArrowLeft' ? (i === 0 ? last : i - 1)
      : e.key === 'Home' ? 0
      : e.key === 'End' ? last
      : -1;
    if (next < 0) return;
    e.preventDefault();
    setActive(PERSONAS[next].id);
    tabs.current[next]?.focus();
  }

  return (
    <div>
      <div className="v-tabs-wrap">
        <div className="v-tabs" role="tablist" aria-label="Who it's for">
          {PERSONAS.map((p, i) => (
            <button
              key={p.id}
              ref={(el) => { tabs.current[i] = el; }}
              id={`tab-${p.id}`}
              className="v-tab"
              role="tab"
              type="button"
              aria-selected={active === p.id}
              aria-controls={`panel-${p.id}`}
              tabIndex={active === p.id ? 0 : -1}
              onClick={() => setActive(p.id)}
              onKeyDown={(e) => onKey(e, i)}
            >
              {p.tab}
            </button>
          ))}
        </div>
      </div>

      {PERSONAS.map((p) => {
        const reels = REELS.filter((r) => r.persona === p.id);
        const wide = reels.every((r) => r.ratio === '16:9');
        return (
          <div
            key={p.id}
            id={`panel-${p.id}`}
            role="tabpanel"
            aria-labelledby={`tab-${p.id}`}
            hidden={active !== p.id}
            tabIndex={0}
            className="v-panel"
          >
            {active === p.id && (
              <>
                <div className="v-persona">
                  <h3 className="v-h2">{p.title}</h3>
                  <div className="v-persona__side">
                    <ul className="v-checks">
                      {p.lines.map((l) => (
                        <li key={l}><span className="v-checks__ico"><Icon name="check" size={14} stroke={2.5} /></span>{l}</li>
                      ))}
                    </ul>
                    <p className="v-prompt"><small>Say it like this</small>{p.prompt}</p>
                  </div>
                </div>
                <div className={`v-persona__media${wide ? ' is-wide' : ''}`} style={{ ['--n' as string]: reels.length }}>
                  {reels.map((r) => <Reel key={r.id} reel={r} />)}
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
