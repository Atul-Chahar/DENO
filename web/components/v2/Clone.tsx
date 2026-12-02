'use client';

import { useEffect, useRef, useState } from 'react';
import { BRAND, REELS } from '@/lib/v2/content';
import { Icon } from './icons';
import { Reel } from './Reel';

const creator = REELS.find((r) => r.id === 'Dfc59rPsETD')!;

const STEPS = [
  { title: 'Paste a creator', line: `${BRAND} studies their latest reels.` },
  { title: `${BRAND} learns the edit`, line: 'Each part of the edit is studied on its own.' },
  { title: 'Your video, their style', line: 'Your own footage, edited their way. Every clip stays editable.' },
];
const PARTS = [
  { name: 'Cut', line: 'Pace, pauses and where the cuts land' },
  { name: 'Caption', line: 'Font, size, colour and words per line' },
  { name: 'Motion', line: 'Zooms, cards, b-roll and transitions' },
  { name: 'Look', line: 'Colour, contrast and framing' },
  { name: 'Sound', line: 'Music bed and effects on every cut' },
];

/**
 * "Paste a creator" (after OrionEdits' clone section): on wide screens the card sticks while you scroll
 * and the three steps play in turn; on small screens everything is shown at once.
 */
export function Clone() {
  const root = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const travel = r.height - window.innerHeight;
      const p = travel > 0 ? Math.min(1, Math.max(0, -r.top / travel)) : 0;
      setStep(p < 0.34 ? 0 : p < 0.67 ? 1 : 2);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, []);

  return (
    <section ref={root} className="v-clone" aria-labelledby="clone-title" data-step={step}>
      <div className="v-clone__sticky">
        <div className="v-clone__card">
          <div className="v-clone__copy">
            <span className="v-clone__eyebrow"><Icon name="sparkles" size={14} />Clone a creator</span>
            <h2 id="clone-title" className="v-h2">Their reel.<br /><span className="v-clone__soft">Your video,</span><br /><span className="v-clone__accent">their edit.</span></h2>
            <div className="v-clone__prompt">
              <small>Prompt</small>
              <p>Clone <u>@{creator.handle}</u>&apos;s editing and cut <u>my podcast clip</u> their way.</p>
            </div>
            <ol className="v-clone__steps">
              {STEPS.map((s, i) => (
                <li key={s.title} className={i === step ? 'is-on' : i < step ? 'is-done' : undefined}>
                  <span className="v-clone__n">{i < step ? <Icon name="check" size={11} stroke={3} /> : i + 1}</span>
                  <div>
                    <b>{s.title}</b>
                    <p>{s.line}</p>
                    {i === 1 && (
                      <span className="v-clone__chips">{PARTS.map((p) => <em key={p.name}>{p.name}</em>)}</span>
                    )}
                  </div>
                </li>
              ))}
            </ol>
            <a className="v-btn v-btn--light" href="#pricing">Clone your favourite creator</a>
          </div>

          <div className="v-clone__stage">
            <div className="v-clone__track">
              <div className="v-clone__panel">
                <p className="v-clone__label"><b>@{creator.handle}</b> Reel · 4:5</p>
                <div className="v-clone__reel"><Reel reel={creator} fit="cover" /></div>
              </div>

              <div className="v-clone__panel">
                <p className="v-clone__label"><b>Edit breakdown</b> 5 reels studied</p>
                <div className="v-clone__breakdown">
                  {PARTS.map((p, i) => (
                    <div key={p.name} className="v-clone__part" style={{ ['--i' as string]: i }}>
                      <span className="v-clone__ico"><Icon name={(['footage', 'captions', 'sparkles', 'monitor', 'sound'] as const)[i]} size={15} stroke={1.75} /></span>
                      <div><b>{p.name}</b><em>{p.line}</em></div>
                      <span className="v-clone__ok"><Icon name="check" size={11} stroke={3} /></span>
                    </div>
                  ))}
                  <div className="v-clone__wave" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} />)}</div>
                </div>
              </div>

              <div className="v-clone__panel">
                <p className="v-clone__label"><b>Your video</b> their style</p>
                <div className="v-yours">
                  <div className="v-yours__phone" aria-hidden="true">
                    <span className="v-yours__file">my-podcast-clip.mp4</span>
                    <span className="v-yours__word">HOOKS</span>
                    <span className="v-yours__person"><i /><b /></span>
                    <span className="v-yours__mic" />
                    <span className="v-yours__broll"><em>Watch time</em><span><i /><i /><i /><i /></span></span>
                    <span className="v-yours__tag"><b>You</b>Host, your show</span>
                    <span className="v-yours__cap"><em>stop</em> <em className="is-on">scrolling</em></span>
                  </div>
                  <div className="v-yours__side">
                    <p className="v-yours__title">Applied from the breakdown</p>
                    <ul>
                      <li><span><Icon name="footage" size={13} stroke={1.75} /></span>Cuts on the same pace</li>
                      <li><span><Icon name="captions" size={13} stroke={1.75} /></span>Their caption style</li>
                      <li><span><Icon name="sparkles" size={13} stroke={1.75} /></span>Word behind your head</li>
                      <li><span><Icon name="sound" size={13} stroke={1.75} /></span>Music and a sound on every cut</li>
                    </ul>
                    <div className="v-yours__strip" aria-hidden="true">
                      <span><i style={{ flex: 3 }} /><i style={{ flex: 2 }} /><i style={{ flex: 4 }} /><i style={{ flex: 2 }} /><i style={{ flex: 3 }} /></span>
                      <span className="c">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span>
                      <span className="m"><i /></span>
                    </div>
                    <p className="v-yours__ok"><Icon name="check" size={12} stroke={3} />Every clip stays editable</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
