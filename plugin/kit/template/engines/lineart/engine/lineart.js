// Line-art engine: a faceless, voice-led short in the minimal "line art" look. Pure black, thick white line art,
// ONE hero shape that morphs between beats (never cuts), one glowing dot that is always on screen and grows, a
// cartoon line hand (point / grab / open), hard-cut lowercase captions (sentence start on top, the beats below),
// small static real images that hard-cut in. A story (engine/story.js) supplies the beats, keyed to word times.
//
// Everything is drawn in a 1080×1920 space and scaled to the format, and every frame is a pure function of t
// (the kit's seek(t) contract), so `studio render`, `check`, `review` and `mix` work on it.
// Made for Deno Studio from the Ch1 shorts of a real faceless channel (measured against reference reels: 0 cuts,
// holds of ~0.3–0.8 s, captions 36 px at 1080 wide, top caption at 26 % of the height, hero ~55–60 % of the width).
export const W = 1080, H = 1920, CX = 540, CY = 960, N = 240, WHITE = '#f4f4f2';
// The drawing context. mountLineart() points it at the film's canvas; stories draw through it.
export let c = null;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const eout = (x) => 1 - Math.pow(1 - clamp(x), 3);
export const P = (t, a, d = 0.5) => ease((t - a) / d);
export const on = (t, a, b) => t >= a && t < b;
export const lerp = (a, b, k) => a + (b - a) * k;

export function st(a = 1, lw = 4) { c.globalAlpha = a; c.strokeStyle = WHITE; c.lineWidth = lw * 1.25; c.lineCap = 'round'; c.lineJoin = 'round'; }
export function line(x1, y1, x2, y2, p = 1, a = 1, lw = 4) { if (a <= 0 || p <= 0) return; st(a, lw); c.beginPath(); c.moveTo(x1, y1); c.lineTo(lerp(x1, x2, p), lerp(y1, y2, p)); c.stroke(); }
export function circ(x, y, r, p = 1, a = 1, lw = 4, dash = null, rot = 0) { if (a <= 0 || p <= 0) return; st(a, lw); c.beginPath(); c.arc(x, y, r, -Math.PI / 2 + rot, -Math.PI / 2 + rot + Math.PI * 2 * p); if (dash) c.setLineDash(dash); c.stroke(); c.setLineDash([]); }
export function box(x, y, w, h, a = 1, r = 10, lw = 4, dash = null) { if (a <= 0) return; st(a, lw); if (dash) c.setLineDash(dash); c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, r); c.stroke(); c.setLineDash([]); }
export function poly(pts, p = 1, a = 1, lw = 4) {
  if (a <= 0 || p <= 0 || pts.length < 2) return; let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  st(a, lw); c.beginPath(); c.moveTo(...pts[0]); for (const q of pts.slice(1)) c.lineTo(...q); if (p < 1) c.setLineDash([len * p, len + 10]); c.stroke(); c.setLineDash([]);
}
export function dot(x, y, r = 12, a = 1, glow = 40) { if (a <= 0) return; c.globalAlpha = a; c.fillStyle = '#fff'; c.shadowColor = 'rgba(255,255,255,0.95)'; c.shadowBlur = glow; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.fill(); c.shadowBlur = 0; }
export function text(s, x, y, size = 40, a = 1, weight = 400, align = 'center', font = 'Poppins', color = WHITE) {
  if (a <= 0) return; c.globalAlpha = a; c.fillStyle = color; c.font = `${weight} ${size}px ${font}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
}
export function check(x, y, s, p, a = 1, lw = 5) { poly([[x - s, y], [x - s * 0.3, y + s * 0.7], [x + s, y - s * 0.8]], p, a, lw); }
export function cross(x, y, s, p, a = 1) { line(x - s, y - s, x + s, y + s, clamp(p * 2), a); line(x + s, y - s, x - s, y + s, clamp(p * 2 - 1), a); }
export function star(x, y, r, a = 1, fill = false) { const pts = []; for (let i = 0; i <= 10; i++) { const ang = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r * 0.45 : r; pts.push([x + Math.cos(ang) * rr, y + Math.sin(ang) * rr]); }
  if (fill) { c.globalAlpha = a; c.fillStyle = WHITE; c.beginPath(); c.moveTo(...pts[0]); for (const q of pts) c.lineTo(...q); c.fill(); } else poly(pts, 1, a, 3.5); }
export function file(x, y, w, h, a = 1, nLines = 5, p = 1) { // a document: folded corner + text lines
  if (a <= 0) return; const f = w * 0.22; st(a, 4); c.beginPath(); c.moveTo(x - w / 2, y - h / 2); c.lineTo(x + w / 2 - f, y - h / 2); c.lineTo(x + w / 2, y - h / 2 + f); c.lineTo(x + w / 2, y + h / 2); c.lineTo(x - w / 2, y + h / 2); c.closePath(); c.stroke();
  line(x + w / 2 - f, y - h / 2, x + w / 2 - f, y - h / 2 + f, 1, a, 3); line(x + w / 2 - f, y - h / 2 + f, x + w / 2, y - h / 2 + f, 1, a, 3);
  for (let i = 0; i < nLines; i++) line(x - w / 2 + w * 0.16, y - h / 2 + h * (0.3 + i * 0.6 / nLines), x + w / 2 - w * (i % 3 === 2 ? 0.4 : 0.16), y - h / 2 + h * (0.3 + i * 0.6 / nLines), P(p, i * 0.1, 0.4), a * 0.6, 2.5);
}
export function folder(x, y, w, h, a = 1) { if (a <= 0) return; st(a, 4); c.beginPath(); c.moveTo(x - w / 2, y - h / 2 + 22); c.lineTo(x - w / 2, y - h / 2); c.lineTo(x - w / 2 + w * 0.35, y - h / 2); c.lineTo(x - w / 2 + w * 0.42, y - h / 2 + 22); c.lineTo(x + w / 2, y - h / 2 + 22); c.lineTo(x + w / 2, y + h / 2); c.lineTo(x - w / 2, y + h / 2); c.closePath(); c.stroke(); }
export function code(lines, x, y, size = 30, a = 1, reveal = 1, lh = 1.45, hl = -1) { // real code, monospace, left aligned at x
  const n = Math.ceil(lines.length * reveal);
  lines.slice(0, n).forEach((l, i) => { if (i === hl) { c.globalAlpha = a * 0.18; c.fillStyle = WHITE; c.fillRect(x - 14, y + i * size * lh - size * 0.75, 920, size * 1.5); } text(l, x, y + i * size * lh, size, a * (hl >= 0 && i !== hl ? 0.55 : 1), 400, 'left', 'Mono'); });
}
export function warped(word, x, y, size, a = 1, seed = 1, faded = 0, reveal = 1) {
  if (a <= 0) return; c.font = `300 ${size}px Poppins`; c.textBaseline = 'middle';
  const ws = [...word].map((ch) => c.measureText(ch).width * 0.92); const tw = ws.reduce((s, v) => s + v, 0);
  let px = x - tw / 2; let r = seed * 9301; const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  const n = Math.ceil(word.length * reveal);
  for (let i = 0; i < word.length; i++) {
    const rot = (rnd() - 0.5) * 0.5, dy = (rnd() - 0.5) * size * 0.25;
    if (i < n) { c.save(); c.translate(px + ws[i] / 2, y + dy); c.rotate(rot); c.globalAlpha = a * (faded ? 0.42 : 1); c.fillStyle = WHITE; if (faded) { c.shadowColor = 'rgba(255,255,255,0.8)'; c.shadowBlur = 14 * faded; } c.textAlign = 'center'; c.fillText(word[i], 0, 0); c.restore(); }
    px += ws[i];
  }
  if (faded) { for (let k = 0; k < 40; k++) { c.globalAlpha = a * 0.5 * rnd(); c.fillStyle = '#000'; c.fillRect(x - tw / 2 + rnd() * tw, y - size * 0.4 + rnd() * size * 0.8, 3 + rnd() * 6, 2 + rnd() * 5); } }
  else if (reveal >= 1) { st(a * 0.9, 2.5); c.beginPath(); for (let k = 0; k <= 30; k++) { const xx = x - tw / 2 - 10 + (tw + 20) * k / 30; const yy = y + Math.sin(k / 30 * Math.PI * 2 + seed) * size * 0.16; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); }
  c.shadowBlur = 0;
}
export const IMG = {};
// a real image: small, static, hard cut (reference style); optional crop [sx, sy, sw, sh] and grey (0..1)
export function image(name, x, y, w, a = 1, crop = null, round = 0) {
  const im = IMG[name]; if (!im || a <= 0) return false; const [sx, sy, sw, sh] = crop || [0, 0, im.width, im.height]; const h = w * sh / sw;
  c.save(); c.globalAlpha = a; if (round) { c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, round); c.clip(); }
  c.drawImage(im, sx, sy, sw, sh, x - w / 2, y - h / 2, w, h); c.restore(); return true;
}
export function hand(x, y, pose = 'point', a = 1, s = 1.7) {
  if (a <= 0) return; c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = a;
  c.lineWidth = 3.2 / s * 1.6; c.strokeStyle = WHITE; c.fillStyle = '#000'; c.lineJoin = 'round'; c.lineCap = 'round';
  const cap = (x0, y0, w, h, rot = 0) => { c.save(); c.translate(x0, y0); c.rotate(rot); c.beginPath(); c.roundRect(-w / 2, -h, w, h, w / 2); c.fill(); c.stroke(); c.restore(); };
  const palm = (w, h, r) => { c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, r); c.fill(); c.stroke(); };
  const cuff = () => { c.beginPath(); c.roundRect(-16, 19, 32, 12, 4); c.fill(); c.stroke(); };
  if (pose === 'open') { [[-15, -0.18, 30], [-5, -0.06, 36], [6, 0.06, 35], [16, 0.18, 29]].forEach(([fx, r, h]) => cap(fx, -6, 11, h, r)); cap(-24, 8, 11, 24, -0.9); palm(46, 40, 13); cuff(); c.beginPath(); c.moveTo(-6, 10); c.quadraticCurveTo(0, 15, 8, 10); c.stroke(); }
  else if (pose === 'grab') { palm(48, 42, 15); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-15 + i * 10, -18, 6.5, Math.PI, 0); c.fill(); c.stroke(); } c.beginPath(); c.moveTo(-22, 4); c.quadraticCurveTo(-4, 0, 6, 8); c.stroke(); cuff(); }
  else { cap(-8, -10, 12, 42, 0); palm(44, 40, 13); for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(9, -12 + i * 10, 11, 5.5, 0, -Math.PI / 2, Math.PI / 2); c.stroke(); } c.beginPath(); c.moveTo(-22, 2); c.quadraticCurveTo(-10, 10, 0, 4); c.stroke(); cuff(); }
  c.restore();
}

// ---- shapes as N-point outlines so any shape morphs into any other
export function outline(s) {
  const pts = [];
  if (s.k === 'circle') { for (let i = 0; i < N; i++) { const a = -Math.PI / 2 + i / N * Math.PI * 2; pts.push([s.x + Math.cos(a) * s.r, s.y + Math.sin(a) * s.r]); } return pts; }
  let corners;
  if (s.k === 'rect') { const { x, y, w, h } = s; corners = [[x, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2], [x - w / 2, y - h / 2]]; }
  if (s.k === 'tri') { const { x, y, w, h } = s; corners = [[x, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]]; }
  if (s.k === 'diamond') { const { x, y, w, h } = s; corners = [[x, y - h / 2], [x + w / 2, y], [x, y + h / 2], [x - w / 2, y]]; }
  const segs = []; let tot = 0; for (let i = 0; i < corners.length; i++) { const a = corners[i], b = corners[(i + 1) % corners.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push([a, b, l]); tot += l; }
  for (let i = 0; i < N; i++) { let d = i / N * tot; for (const [a, b, l] of segs) { if (d <= l) { pts.push([lerp(a[0], b[0], d / l), lerp(a[1], b[1], d / l)]); break; } d -= l; } }
  return pts;
}
function heroAt(HERO, t) {
  let i = 0; while (i + 1 < HERO.length && HERO[i + 1][0] <= t) i++;
  const [t0, s0, d0] = HERO[i]; const prev = HERO[i - 1];
  const A = outline(s0); let k = 1, B = null;
  if (prev && t - t0 < 0.45) { B = outline(prev[1]); k = ease((t - t0) / 0.45); }
  const pts = B ? A.map((p, j) => [lerp(B[j][0], p[0], k), lerp(B[j][1], p[1], k)]) : A;
  return { pts, dashed: d0, s: s0, k, born: t0, idx: i, landed: k >= 0.8 };
}
function track(keys, t, nv) {
  let i = 0; while (i + 1 < keys.length && keys[i + 1][0] <= t) i++;
  const a = keys[i], b = keys[i + 1]; if (!b || t <= a[0]) return a.slice(1, nv + 1);
  const mt = Math.min(b[0] - a[0], b[nv + 1] ?? 0.7); const k = ease((t - (b[0] - mt)) / mt);
  return a.slice(1, nv + 1).map((v, j) => (typeof v === 'number' ? lerp(v, b[j + 1], k) : (k < 0.5 ? v : b[j + 1])));
}

// ---- word times: captions.json words carry `line` (the row of SCRIPT.md they were spoken in)
export function wordIndex(words) {
  const hasLines = words.some((w) => Number.isInteger(w.line));
  let line = 0;
  const out = words.map((w) => {
    if (hasLines) return { ...w, line: w.line ?? line };
    const r = { ...w, line }; // without lines (an older captions.json), each sentence counts as a line
    if (/[.!?]$/.test(w.text)) line++;
    return r;
  });
  const byLine = [];
  for (const w of out) (byLine[w.line] ||= []).push(w);
  const pick = (l, i) => {
    const row = byLine[Math.max(0, Math.min(l, byLine.length - 1))] || [{ start: 0, end: 0 }];
    return row[Math.max(0, Math.min(i, row.length - 1))];
  };
  return { words: out, Wt: (l, i) => pick(l, i).start, Et: (l, i) => pick(l, i).end };
}

// ---- captions: the first chunk of each sentence stays on top for the whole sentence, later chunks hard-cut below
export function captionChunks(words) {
  const caps = [];
  const sents = [];
  let cur = [];
  for (const w of words) {
    if (cur.length && w.line !== cur[0].line) { sents.push(cur); cur = []; }
    cur.push(w);
    if (/[.!?:]$/.test(w.text)) { sents.push(cur); cur = []; }
  }
  if (cur.length) sents.push(cur);
  const str = (ch) => ch.map((w) => w.text).join(' ').toLowerCase().replace(/\.\.\.$/, '').replace(/[.,!?:;]+$/, '');
  sents.forEach((s, si) => {
    const nextStart = sents[si + 1]?.[0].start ?? 1e9;
    const chunks = [];
    let ch = [];
    s.forEach((w, wi) => {
      ch.push(w);
      const nx = s[wi + 1];
      const nxEnds = nx && /[,.!?:]$/.test(nx.text) && ch.length === 4;
      if (/[,.!?:]$/.test(w.text) || (ch.length >= 4 && !nxEnds) || ch.length >= 5) { chunks.push(ch); ch = []; }
    });
    if (ch.length) chunks.push(ch);
    const end = Math.min(s.at(-1).end + 0.35, nextStart - 0.04);
    caps.push({ s: str(chunks[0]), a: chunks[0][0].start, b: end, y: 493 });
    chunks.slice(1).forEach((c2, i) => caps.push({ s: str(c2), a: c2[0].start, b: (chunks[i + 2]?.[0].start ?? end + 0.04) - 0.04, y: 1440 }));
  });
  return caps;
}

const loadImage = (src) => new Promise((ok) => {
  const im = new Image();
  im.onload = () => ok(im);
  im.onerror = () => ok(null); // a missing image falls back to the story's line art
  im.src = src;
});

/** Mount the film: a canvas sized to the format, the story built from the word times. */
export async function mountLineart(box, { w, h, words, makeStory, captions = true }) {
  const dpr = window.devicePixelRatio || 1;
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  cv.style.cssText = `position:absolute;inset:0;width:${w}px;height:${h}px`;
  box.prepend(cv);
  c = cv.getContext('2d');
  const k = Math.min((w * dpr) / W, (h * dpr) / H);
  const base = [k, 0, 0, k, (w * dpr - W * k) / 2, (h * dpr - H * k) / 2];

  const { words: ws, Wt, Et } = wordIndex(words.length ? words : [{ text: '…', start: 0, end: 3, line: 0 }]);
  const DUR = Math.round((ws.at(-1).end + 0.8) * 1000) / 1000;
  const S = makeStory({ Wt, Et, DUR });
  for (const [n, src] of Object.entries(S.images || {})) {
    const im = await loadImage(src);
    if (im) IMG[n] = im;
    else console.warn(`line art: image "${n}" (${src}) is missing; the line art shows instead`);
  }
  const caps = captions ? captionChunks(ws) : [];
  // SFX in the story: [kind, t, linear volume] → kit cues {t, kind, gain dB}; `studio mix` plays film.sfx[kind]
  const cues = (S.SFX || []).map(([kind, t, vol = 0.3]) => ({ t: Math.round(t * 1000) / 1000, kind, gain: Math.round(20 * Math.log10(Math.max(0.01, vol)) * 10) / 10 }));

  function frame(t) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height);
    c.setTransform(...base);
    c.save(); const z = 1.22 * (1 + 0.03 * Math.sin(t * 0.9)) * (1 + 0.12 * (1 - eout(t / 0.6)));
    c.translate(CX, CY); c.rotate(0.02 * Math.sin(t * 0.6)); c.scale(z, z); c.translate(-CX, -CY);
    const hh = heroAt(S.HERO, t);
    if (!(S.hideHero && S.hideHero(t, hh))) { st(1, 4); c.beginPath(); c.moveTo(...hh.pts[0]); for (const q of hh.pts) c.lineTo(...q); c.closePath(); if (hh.dashed) { c.setLineDash([7, 13]); c.lineDashOffset = -t * 20; } c.stroke(); c.setLineDash([]); c.lineDashOffset = 0; }
    const ctx = { t, h: hh, Wt, Et, is: (shape, idx) => hh.s === shape && (idx === undefined || hh.idx === idx), landed: hh.landed };
    if (S.details) S.details(ctx);
    let [dx, dy, dr] = track(S.DOT, t, 3);
    for (const [ra, rb] of S.RIDES || []) if (t > ra && t < rb) { const j = Math.floor(((t - ra) * 34) % N); const [ox, oy] = hh.pts[j]; const kk = Math.min(eout((t - ra) / 0.4), eout((rb - t) / 0.4)); dx = lerp(dx, ox, kk); dy = lerp(dy, oy, kk); }
    const o = S.dotOverride && S.dotOverride(ctx, dx, dy, dr);
    if (o !== null) { const [x2, y2, r2] = o || [dx + 26 * Math.cos(t * 1.4), dy + 22 * Math.sin(t * 1.4), dr]; dot(x2, y2, r2 * (1 + 0.06 * Math.sin(t * 3)), 1, 26 + r2 * 2); }
    if (S.HAND) { const [hx, hy, pose, hv] = track(S.HAND, t, 4); if (hv > 0.02) hand(hx, hy, pose, clamp(hv * 1.5)); }
    c.restore();
    if (S.overlay) S.overlay(ctx);
    for (const cap of caps) if (on(t, cap.a - 0.04, cap.b)) text(cap.s, CX, cap.y, 36, 1, 400);
  }
  return { duration: DUR, cues, seek: (t) => frame(t) };
}
// a small line robot = "an AI agent"
export function bot(x, y, s = 1, a = 1) { if (a <= 0) return; box(x, y, 120 * s, 100 * s, a, 22 * s, 4); line(x, y - 50 * s, x, y - 78 * s, 1, a, 4); circ(x, y - 86 * s, 8 * s, 1, a, 4); dot(x - 26 * s, y - 4 * s, 8 * s, a, 10); dot(x + 26 * s, y - 4 * s, 8 * s, a, 10); line(x - 18 * s, y + 26 * s, x + 18 * s, y + 26 * s, 1, a, 3); }
// a speech bubble with an optional label
export function bubble(x, y, w, h, a = 1, side = 'left', label = '', size = 34) { if (a <= 0) return; box(x, y, w, h, a, h / 2, 4); const sx = side === 'left' ? x - w / 2 + 30 : x + w / 2 - 30; poly([[sx, y + h / 2 - 2], [sx + (side === 'left' ? -18 : 18), y + h / 2 + 22], [sx + (side === 'left' ? 16 : -16), y + h / 2 - 2]], 1, a, 4); if (label) text(label, x, y, size, a, 400); }
