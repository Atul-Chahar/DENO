// `studio study <reference.mp4> [--against out/9x16/silent.mp4]`: measure a reference short the way a viewer feels
// it, then measure ours the same way. Cuts, still frames, how long the picture holds, how much it moves, loudness.
// Measuring beat guessing: on a real channel the gap that mattered most (32 % still frames vs the reference's 1 %)
// was invisible in stills and obvious in these numbers. ffmpeg only; nothing leaves the machine.
import fs from 'node:fs';
import path from 'node:path';
import { info, run, writeJSON } from './util.mjs';

const SW = 90; // frames are compared at 90×160 grey, 10 fps: enough to see motion, cheap to compute
const SH = 160;
const FPS = 10;
const STILL = 0.35; // mean absolute change per pixel (0–255) below which a frame counts as still
const CUT = 28; // above which a frame counts as a cut, when it also jumps far above its neighbours

/** Per-frame change: mean absolute difference between consecutive grey frames. */
export function frameDiffs(buf, w = SW, h = SH) {
  const n = Math.floor(buf.length / (w * h));
  const out = [];
  for (let f = 1; f < n; f++) {
    let s = 0;
    const a = (f - 1) * w * h;
    const b = f * w * h;
    for (let i = 0; i < w * h; i++) s += Math.abs(buf[b + i] - buf[a + i]);
    out.push(s / (w * h));
  }
  return out;
}

const median = (xs) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const r2 = (x) => Math.round(x * 100) / 100;

/** Numbers from frame changes: cuts, still share, holds (runs of still frames), motion. */
export function motionStats(diffs, fps = FPS) {
  const cuts = [];
  diffs.forEach((d, i) => {
    const around = Math.max(diffs[i - 1] ?? 0, diffs[i + 1] ?? 0);
    if (d > CUT && d > 3 * around) cuts.push(r2((i + 1) / fps));
  });
  const holds = [];
  let run = 0;
  for (const d of [...diffs, Infinity]) {
    if (d < STILL) run++;
    else if (run) {
      holds.push(run / fps);
      run = 0;
    }
  }
  const still = diffs.filter((d) => d < STILL).length;
  return {
    seconds: r2(diffs.length / fps),
    cuts: cuts.length,
    cutsPerMin: diffs.length ? r2((cuts.length * 60 * fps) / diffs.length) : 0,
    cutTimes: cuts.slice(0, 40),
    stillPct: diffs.length ? r2((100 * still) / diffs.length) : 0,
    holdMedian: r2(median(holds)),
    holdLongest: r2(holds.length ? Math.max(...holds) : 0),
    motion: r2(diffs.reduce((s, d) => s + d, 0) / Math.max(1, diffs.length)),
  };
}

export async function measure(file) {
  const buf = await run('ffmpeg', ['-v', 'error', '-i', file, '-vf', `fps=${FPS},scale=${SW}:${SH}:flags=area,format=gray`, '-f', 'rawvideo', '-'], { buffer: true });
  const stats = motionStats(frameDiffs(buf));
  try {
    const err = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], { stderr: true });
    const m = JSON.parse(err.slice(err.lastIndexOf('{'), err.lastIndexOf('}') + 1));
    stats.lufs = r2(Number(m.input_i));
    stats.lra = r2(Number(m.input_lra));
  } catch {
    stats.lufs = null; // no audio stream (a silent render)
    stats.lra = null;
  }
  return stats;
}

const ROWS = [
  ['seconds', 'length (s)'],
  ['cuts', 'hard cuts'],
  ['cutsPerMin', 'cuts per minute'],
  ['stillPct', 'still frames %'],
  ['holdMedian', 'hold median (s)'],
  ['holdLongest', 'longest hold (s)'],
  ['motion', 'motion (mean change)'],
  ['lufs', 'loudness (LUFS)'],
  ['lra', 'loudness range (LU)'],
];

export async function study(dir, opts) {
  const ref = opts._[1];
  if (!ref) throw new Error('usage: studio study <reference.mp4> [--against out/9x16/silent.mp4]');
  const abs = (p) => (path.isAbsolute(p) ? p : path.resolve(dir || process.cwd(), p));
  if (!fs.existsSync(abs(ref))) throw new Error(`no file ${ref}`);
  const a = await measure(abs(ref));
  const ours = opts.against && opts.against !== true ? String(opts.against) : null;
  if (ours && !fs.existsSync(abs(ours))) throw new Error(`no file ${ours}`);
  const b = ours ? await measure(abs(ours)) : null;
  const pad = (s, n) => String(s ?? '-').padEnd(n);
  info(`${pad('', 22)}${pad(path.basename(ref).slice(0, 24), 26)}${b ? path.basename(ours).slice(0, 24) : ''}`);
  for (const [k, label] of ROWS) info(`${pad(label, 22)}${pad(a[k], 26)}${b ? (b[k] ?? '-') : ''}`);
  if (b) {
    const gaps = [];
    if (b.stillPct > a.stillPct + 5) gaps.push(`more still frames than the reference (${b.stillPct} % vs ${a.stillPct} %): keep something moving in every beat`);
    if (b.holdMedian > a.holdMedian * 1.5 + 0.1) gaps.push(`the picture holds longer (${b.holdMedian} s vs ${a.holdMedian} s median): change something on more of the stressed words`);
    if (a.cuts === 0 && b.cuts > 0) gaps.push(`the reference never cuts; ours cuts ${b.cuts} times: morph or move instead`);
    if (b.cutsPerMin > a.cutsPerMin * 1.5 + 2) gaps.push(`more cuts per minute (${b.cutsPerMin} vs ${a.cutsPerMin})`);
    if (a.lufs != null && b.lufs != null && Math.abs(a.lufs - b.lufs) > 2) gaps.push(`loudness differs (${b.lufs} vs ${a.lufs} LUFS): set film.json audio.master.lufs`);
    info(gaps.length ? `\nGaps to close:\n- ${gaps.join('\n- ')}` : '\nNo big gaps in these numbers. Compare stills at the same moments next (`studio sheet --reference`).');
  }
  if (dir) {
    const out = path.join(dir, 'study', `${path.basename(ref).replace(/\.[^.]+$/, '')}.json`);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    writeJSON(out, { reference: ref, measured: a, ...(b ? { against: ours, ours: b } : {}) });
    info(`saved ${path.relative(dir, out)}`);
  }
}
