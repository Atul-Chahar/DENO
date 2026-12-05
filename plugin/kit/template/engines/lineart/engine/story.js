// The story: what the viewer sees, keyed to the words of the voice. Wt(line, i) = the start of word i (from 0) of
// script line `line` (rows of SCRIPT.md, from 0); Et(line, i) = its end. Every change lands ON its word.
//   HERO   [time, shape, dashed?]: the one shape on screen; it morphs into the next in 0.45 s, never cuts.
//          Shapes: {k:'circle',x,y,r} {k:'rect'|'tri'|'diamond',x,y,w,h}. Keep them ~55-60 % of the width.
//   DOT    [time, x, y, radius, glide s?]: the glowing dot ("you"); always on screen, grows through the film.
//   HAND   [time, x, y, 'point'|'grab'|'open', visible 0..1, glide s?]: the line hand that pushes the story along.
//   RIDES  [from, to]: the dot rides the hero's outline in calm beats (so nothing is ever still).
//   SFX    [kind, time, volume 0..1]: 4-8 soft real sounds, under the voice. `studio fetch <openverse id> --as <kind>`.
//   images {name: 'real/<file>.jpg'}: real photos / captures; draw with image(name, x, y, width). Missing → line art.
//   details(ctx) draws what belongs to each beat: ctx.is(shape, index) is true while HERO[index] is on screen.
//   overlay(ctx) draws outside the slow camera drift (the hook title); dotOverride / hideHero are optional.
// The sample: "Why CAPTCHAs used to show you two words" (53 s, 9 lines). Replace it with your story.
import { CX, CY, W, P, on, lerp, ease, eout, clamp, line, circ, box, text, check, cross, warped, st, c, dot } from './lineart.js';

const R = {
  widget: { k: 'rect', x: CX, y: CY, w: 680, h: 180 }, paper: { k: 'rect', x: CX, y: CY, w: 460, h: 600 }, ring: { k: 'circle', x: CX, y: CY, r: 200 },
  box: { k: 'rect', x: CX, y: CY, w: 640, h: 260 }, wide: { k: 'rect', x: CX, y: CY, w: 820, h: 240 }, grid: { k: 'rect', x: CX, y: CY, w: 860, h: 700 },
  book: { k: 'tri', x: CX, y: CY + 40, w: 620, h: 300 }, word: { k: 'rect', x: CX, y: CY - 40, w: 640, h: 220 }, two: { k: 'rect', x: CX, y: CY, w: 840, h: 300 },
  person: { k: 'rect', x: CX, y: CY, w: 420, h: 520 },
};
function columns(x, y, w, h, a, crisp = 1) {
  text('the new york times', x, y - h / 2 + 46, 30, a, 500); line(x - w / 2 + 24, y - h / 2 + 78, x + w / 2 - 24, y - h / 2 + 78, 1, a, 2);
  const cw = (w - 88) / 3; for (let k = 0; k < 3; k++) for (let j = 0; j < 14; j++) { const lx = x - w / 2 + 24 + k * (cw + 20), ly = y - h / 2 + 108 + j * ((h - 140) / 14); line(lx, ly, lx + cw * (j % 5 === 4 ? 0.6 : 1), ly, 1, a * ((k * 14 + j) / 42 < crisp ? 0.9 : 0.25), 2); }
}

export default function story({ Wt, Et }) {
  const HERO = [
    [0, R.widget], [Wt(0, 14), R.paper], [Wt(0, 21), R.ring, true],
    [Wt(1, 2), R.box], [Wt(1, 16), R.person],
    [Wt(2, 0), R.ring, true], [Wt(2, 5), R.wide], [Wt(2, 11), R.ring], [Wt(2, 14), R.grid, true],
    [Wt(3, 0), R.book], [Wt(3, 7), R.word], [Wt(4, 0), R.ring, true], [Wt(4, 10), R.two],
    [Wt(7, 0), R.paper], [Wt(7, 9), R.ring], [Wt(8, 0), R.wide], [Wt(8, 13), R.widget], [Et(8, 19) + 0.15, R.ring],
  ];
  const DOT = [
    [0, CX - 258, CY, 7], [Wt(0, 14), CX + 180, CY - 250, 8], [Wt(0, 21), CX, CY, 9],
    [Wt(1, 2), CX - 300, CY + 120, 10], [Wt(1, 10), CX + 300, CY + 120, 10, 0.9], [Wt(1, 16), CX, CY - 300, 10],
    [Wt(2, 0), CX, CY, 11], [Wt(2, 5), CX - 380, CY, 11], [Wt(2, 11), CX, CY - 200, 12], [Wt(2, 14), CX, CY - 420, 12],
    [Wt(3, 0), CX - 300, CY - 100, 12], [Wt(3, 7), CX + 330, CY + 120, 12], [Wt(4, 0), CX, CY, 13], [Wt(4, 10), CX - 200, CY + 220, 13],
    [Wt(6, 7), CX + 190, CY + 300, 14, 0.6], [Wt(6, 20), CX + 190, CY + 10, 14, 0.4], [Wt(7, 0), CX + 260, CY - 330, 14],
    [Wt(8, 0), CX - 380, CY, 14], [Wt(8, 13), CX + 200, CY + 260, 14], [Wt(8, 16), CX - 258, CY, 15], [Et(8, 19) + 0.15, CX, CY, 16],
  ];
  const HAND = [
    [0, 860, 1230, 'point', 1], [Wt(0, 6), CX - 250, CY + 40, 'point', 1, 0.9], [Wt(0, 9), CX - 250, CY + 40, 'grab', 1, 0.15],
    [Wt(0, 12), CX - 90, CY - 160, 'open', 1], [Wt(0, 21), 1300, 1500, 'open', 0],
    [Wt(1, 14), CX - 380, CY + 160, 'open', 1, 0.5], [Wt(1, 15), CX - 380, CY + 160, 'open', 1], [Wt(1, 16), 1300, 1600, 'open', 0],
    [Wt(4, 12), 1200, 1300, 'point', 1], [Wt(5, 0), CX - 210, CY + 120, 'point', 1], [Wt(5, 9), CX - 210, CY + 120, 'point', 1],
    [Wt(5, 10), 1300, 1500, 'point', 0], [Wt(8, 13), 860, 1230, 'point', 1], [Wt(8, 16), CX - 250, CY + 40, 'point', 1, 0.9],
    [Wt(8, 19), CX - 250, CY + 40, 'grab', 1, 0.12], [Wt(8, 21), CX - 250, CY + 40, 'open', 1], [Et(8, 23), 1300, 1700, 'open', 0],
  ];
  const RIDES = [[Wt(1, 16) + 0.3, Wt(2, 0) - 0.1], [Wt(2, 5) + 0.3, Wt(2, 11) - 0.1], [Wt(3, 7) + 0.3, Wt(4, 0) - 0.1], [Wt(4, 0) + 0.3, Wt(4, 10) - 0.1], [Wt(7, 2), Wt(7, 9) - 0.1], [Wt(7, 9) + 0.3, Wt(8, 0) - 0.1]];
  const SFX = [['click', Wt(0, 9), 0.35], ['pop', Wt(1, 14), 0.12], ['tick', Wt(2, 7), 0.15], ['drop', Wt(2, 20), 0.2], ['ding', Wt(5, 6), 0.15], ['keys', Wt(6, 8), 0.1], ['ding', Wt(6, 20), 0.18], ['click', Wt(8, 19), 0.35]];
  return {
    HERO, DOT, HAND, RIDES, SFX,
    details({ t, h, is, landed }) {
      if (is(R.widget, 0) || is(R.widget, 16)) { const t0 = h.idx === 0 ? Wt(0, 9) : Wt(8, 19); const ck = t > t0 ? P(t, t0, 0.25) : 0;
        box(CX - 258, CY, 64, 64, 1, 6); text("i'm not a robot", CX - 190, CY, 44, 1, 400, 'left'); if (ck > 0) check(CX - 258, CY - 2, 22, ck); }
      if (is(R.paper, 1) && landed) { columns(CX, CY, 460, 600, 1); if (t > Wt(0, 19)) text('+ google', CX, CY + 340, 44, 1, 300); }
      if (is(R.ring, 2)) text('?', CX, CY - 30, 300, P(t, Wt(0, 21) + 0.2, 0.3), 200);
      if (is(R.box, 3) && landed) { warped('ht7mpq', CX, CY, 120, 1, 3, 0, clamp((t - Wt(1, 3)) / 0.5));
        if (t > Wt(1, 10)) { const tb = Wt(1, 10); const k = t < tb + 0.6 ? eout((t - tb) / 0.6) : 1 - eout((t - tb - 0.6) / 0.6); box(lerp(CX + 600, CX + 300, k), CY, 48, 48, 1, 6); cross(CX + 160, CY + 230, 26, P(t, tb + 0.6, 0.35)); }
        if (t > Wt(1, 14)) check(CX - 160, CY + 230, 30, P(t, Wt(1, 14), 0.3)); }
      if (is(R.person, 4) && landed) { circ(CX, CY - 60, 80, P(t, h.born + 0.5, 0.5), 1, 3); st(1, 3); c.beginPath(); c.arc(CX, CY + 230, 170, Math.PI * 1.15, Math.PI * 1.15 + Math.PI * 0.7 * P(t, h.born + 0.8, 0.5)); c.stroke(); text('carnegie mellon', CX, CY + 330, 34, P(t, h.born + 0.9, 0.3), 300); }
      if (is(R.ring, 5) && landed) { for (let i = 0; i < 12; i++) { const ang = i / 12 * Math.PI * 2 + t * 0.15; const p = P(t, h.born + 0.3 + i * 0.04, 0.25); if (p > 0) line(CX + Math.cos(ang) * 200, CY + Math.sin(ang) * 200, CX + Math.cos(ang) * (200 - 28 * p), CY + Math.sin(ang) * (200 - 28 * p), 1, 1, 3); } }
      if (is(R.wide, 6)) text(Math.round(200_000_000 * ease((t - Wt(2, 5)) / 1.2)).toLocaleString('en-US'), CX, CY - 4, 110, 1, 200);
      if (is(R.ring, 7)) { const p = P(t, Wt(2, 11), 1.0); circ(CX, CY, 200, p, 1, 6); text(`${Math.min(10, Math.floor(p * 10.99))}s`, CX, CY, 90, 1, 200); }
      if (is(R.grid, 8)) { const cols = 17, rows = 13, gx = 48, x0 = CX - (cols - 1) * gx / 2, y0 = CY - (rows - 1) * gx / 2; const tg = Wt(2, 20);
        for (let i = 0; i < cols * rows; i++) { const col = i % cols, row = Math.floor(i / cols); const born = h.born + 0.3 + ((row * 7 + col * 3) % 40) / 40 * 0.8; if (t < born) continue;
          const fall = tg + ((col * 11 + row * 5) % 30) / 30 * 0.35; let al = 1, dy = 0; if (t > fall) { const k = clamp((t - fall) / 0.55); al = 1 - k; dy = k * k * 180; }
          c.globalAlpha = al; c.fillStyle = '#f4f4f2'; c.beginPath(); c.arc(x0 + col * gx, y0 + row * gx + dy, 5, 0, Math.PI * 2); c.fill(); } }
      if (is(R.book, 9)) { line(CX, CY - 110, CX, CY + 190, P(t, h.born + 0.4, 0.4), 1, 3);
        for (let j = 0; j < 6; j++) for (const sd of [-1, 1]) line(CX + sd * 30, CY + 20 + j * 26, CX + sd * (60 + j * 40), CY + 20 + j * 26, P(t, h.born + 0.5 + j * 0.05, 0.3), 0.45, 2);
        if (on(t, Wt(3, 3), Wt(3, 7))) { const k = (t - Wt(3, 3)) / (Wt(3, 7) - Wt(3, 3)); line(CX - 340, CY - 120 + k * 330, CX + 340, CY - 120 + k * 330, 1, 1, 3); } }
      if (is(R.word, 10)) { warped('morning', CX, CY - 40, 130, 1, 7, 1); const k = ((t - h.born) * 1.3) % 1; line(CX - 300 + k * 600, CY - 140, CX - 300 + k * 600, CY + 60, 1, 0.7 * Math.sin(k * Math.PI), 3); text('?', CX + 330, CY - 160 - 8 * Math.sin(t * 6), 64, 1, 300); }
      if (is(R.ring, 11)) { text(String(Math.round(lerp(2000, 2007, eout((t - h.born) / 1.0)))), CX, CY - 6, 150, 1, 200); if (t > Wt(4, 8)) text('recaptcha', CX, CY + 110, 40, 1, 300); }
      if (is(R.two, 12)) {
        const solved = t > Wt(6, 20) ? clamp((t - Wt(6, 20)) / 0.4) : 0;
        if (t > Wt(4, 12)) warped('upon', CX - 210, CY, 110, 1, 5, 0, clamp((t - Wt(4, 12)) / 0.3));
        if (t > Wt(4, 13)) { if (solved < 1) warped('morning', CX + 190, CY, 100, 1 - solved, 7, 1); if (solved > 0) warped('morning', CX + 190, CY, 100, solved, 9, 0); }
        if (on(t, Wt(5, 0), Wt(5, 10))) { box(CX - 210, CY, 270, 190, 1, 10); text('known', CX - 210, CY + 130, 32, 1, 300); }
        if (on(t, Wt(5, 6), Wt(5, 10))) check(CX - 210, CY + 220, 32, P(t, Wt(5, 6), 0.3));
        if (on(t, Wt(5, 10), Wt(6, 20))) { st(1, 3); c.setLineDash([6, 12]); c.lineDashOffset = -t * 30; c.beginPath(); c.roundRect(CX + 10, CY - 95, 360, 190, 10); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0; text('?', CX + 190, CY - 220 - 8 * Math.sin(t * 5), 72, 1, 300); }
        const ppl = [[CX + 190, CY + 300, Wt(6, 7)], [CX - 300, CY + 330, Wt(6, 12)], [CX - 60, CY + 350, Wt(6, 13)], [CX + 360, CY + 330, Wt(6, 14)]];
        ppl.forEach(([px, py, t0], i) => { if (t < t0 || i === 0) return; const m = eout((t - t0) / 0.6); const fx = i === 1 ? -80 : i === 3 ? W + 80 : px; dot(lerp(fx, px, m), lerp(py + 300, py, m), 9, 1, 24); });
        ppl.forEach(([px, py, t0], i) => { if (t < t0) return; text('morning'.slice(0, Math.floor(clamp((t - t0 - 0.2) / 0.5) * 7)), px, py - 42, 28, 0.9, 300); if (t > Wt(6, 16)) line(px, py - 22, CX + 190, CY + 100, P(t, Wt(6, 16) + i * 0.07, 0.4), 0.45, 2); });
        if (t > Wt(6, 20)) check(CX + 190, CY + 230, 32, P(t, Wt(6, 20) + 0.2, 0.3));
      }
      if (is(R.paper, 13)) { for (let s = 3; s >= 1; s--) if (t > Wt(7, 6) + (3 - s) * 0.1) box(CX + s * 22, CY - s * 22, 460, 600, 0.45, 0, 2);
        columns(CX, CY, 460, 600, 1, clamp((t - Wt(7, 0)) / (Wt(7, 8) - Wt(7, 0))));
        for (let i = 0; i < 24; i++) { const t0 = Wt(7, 0) + i * 0.1; if (t < t0 || t > t0 + 0.9) continue; const ang = i * 2.39, Rr = 640; const k = ease((t - t0) / 0.9); dot(lerp(CX + Math.cos(ang) * Rr, CX, k), lerp(CY + Math.sin(ang) * Rr * 1.4, CY, k), 6, 1 - k * 0.8, 18); } }
      if (is(R.ring, 14)) { text('google', CX, CY - 30, 96, 1, 300); text(t > Wt(7, 14) ? (t > Wt(7, 17) ? 'books · street view' : 'books') : '2009', CX, CY + 70, 40, 1, 300); }
      if (is(R.wide, 15) && t > Wt(8, 4)) { const n = Math.round(819 * ease((t - Wt(8, 5)) / 1.0)); text(`${n} million hours`, CX, CY - 4, 84, 1, 200); }
      if (is(R.ring, 17)) { for (let i = 0; i < 12; i++) { const ang = i / 12 * Math.PI * 2; line(CX + Math.cos(ang) * 200, CY + Math.sin(ang) * 200, CX + Math.cos(ang) * 174, CY + Math.sin(ang) * 174, 1, P(t, h.born + 0.2 + i * 0.03, 0.2), 3); }
        const ang = -Math.PI / 2 + (t - h.born) * 1.8; const k = P(t, h.born, 0.4); line(CX, CY, CX + Math.cos(ang) * 150 * k, CY + Math.sin(ang) * 150 * k, 1, 1, 3); }
    },
    dotOverride({ t, h, is }) {
      if (is(R.ring, 17)) { const ang = -Math.PI / 2 + (t - h.born) * 1.8; const k = P(t, h.born, 0.4); return [CX + Math.cos(ang) * 150 * k, CY + Math.sin(ang) * 150 * k, 16]; }
      if (is(R.two, 12) && t > Wt(6, 7) && t < Wt(6, 20)) return [CX + 190, CY + 300, 14];
    },
    overlay({ t }) { if (on(t, 0, Wt(0, 6))) { text('what were you really typing?', CX, 300, 60, 1, 500); text(Math.round(200_000_000 * eout(t / 1.4)).toLocaleString('en-US') + ' a day', CX, 1640, 46, 0.95, 300); } },
  };
}
