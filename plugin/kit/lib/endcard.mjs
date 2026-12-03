// Free plan: finished videos end with a short "Made with Kinora" card (docs/21 §5, the site's pricing).
// Lifetime and Monthly (plan "pro") and team accounts ("internal") get none. Drafts never get one.
// The plan comes from the API (`GET /me`) and is cached in ~/.deno-studio/config.json for offline renders.
import fs from 'node:fs';
import path from 'node:path';
import { call, config, setConfig } from './api.mjs';
import { launch } from './browser.mjs';
import { info, run } from './util.mjs';

/** PLACEHOLDER: the product name, same as BRAND in web/lib/v2/content.ts. */
export const BRAND = 'Kinora';
export const CARD_SECONDS = 1.6;
const PAID = new Set(['pro', 'internal']);

/** The plan to use: what the API said now, else the last answer we saw, else Free. */
export const resolvePlan = (fetched, cached) => fetched || cached || 'free';
export const needsEndCard = (plan) => !PAID.has(String(plan || 'free'));

export async function currentPlan(fetchMe = () => call('GET', '/me')) {
  let fetched = null;
  try {
    const me = await fetchMe();
    fetched = me && me.plan ? String(me.plan) : null;
    if (fetched) setConfig('plan', fetched);
  } catch {
    // Offline or signed out: fall back to the cached plan (Free if there is none).
  }
  return resolvePlan(fetched, config().plan);
}

const MARK = `<svg viewBox="0 0 32 32" width="100%" height="100%"><defs><clipPath id="c"><path d="M10.6 6.4c-.9-.55-2.1.1-2.1 1.15v16.9c0 1.05 1.2 1.7 2.1 1.15l14.2-8.45c.9-.53.9-1.77 0-2.3Z"/></clipPath></defs><rect width="32" height="32" rx="8" fill="#2A2A27"/><g clip-path="url(#c)"><rect x="6" y="6" width="22" height="3.4" fill="#fff"/><rect x="6" y="10.65" width="22" height="3.4" fill="#fff"/><rect x="6" y="14.3" width="22" height="3.4" fill="#A9ACFF"/><rect x="6" y="17.95" width="22" height="3.4" fill="#fff"/><rect x="6" y="22.6" width="22" height="3.4" fill="#fff"/></g></svg>`;

export function cardHtml(w, h) {
  const u = Math.min(w, h) / 100; // 1% of the short side
  return `<!doctype html><html><body style="margin:0;width:${w}px;height:${h}px;background:#121211;display:grid;place-items:center;font-family:'Segoe UI',-apple-system,'Helvetica Neue',Arial,sans-serif">
<div style="display:grid;justify-items:center;gap:${(3 * u).toFixed(1)}px">
<div style="width:${(14 * u).toFixed(1)}px;height:${(14 * u).toFixed(1)}px">${MARK}</div>
<div style="color:#8F8E89;font-size:${(3.6 * u).toFixed(1)}px;letter-spacing:.02em">Made with</div>
<div style="color:#F3F2EE;font-size:${(7 * u).toFixed(1)}px;font-weight:600;letter-spacing:-.03em;margin-top:-${(2 * u).toFixed(1)}px">${BRAND}</div>
</div></body></html>`;
}

/** ffmpeg arguments that join the film and the card into one file (both re-encoded to the same size and rate). */
export function concatArgs(master, card, out, { w, h, fps }) {
  const v = (i) => `[${i}:v]scale=${w}:${h}:out_color_matrix=bt709:out_range=tv,setsar=1,fps=${fps},format=yuv420p[v${i}]`;
  const a = (i) => `[${i}:a]aformat=sample_rates=48000:channel_layouts=stereo[a${i}]`;
  const graph = [v(0), a(0), v(1), a(1), '[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]'].join(';');
  return [
    '-v', 'error', '-y', '-i', master, '-i', card, '-filter_complex', graph, '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-x264-params', 'colorprim=bt709:transfer=bt709:colormatrix=bt709', '-preset', 'medium', '-crf', '16',
    '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out,
  ];
}

/** Draw the card, then append it to `master` in place. Returns the new duration. */
export async function appendEndCard(master, outDir, { w, h, fps }, duration) {
  const png = path.join(outDir, 'endcard.png');
  const card = path.join(outDir, 'endcard.mp4');
  const browser = await launch({ gpu: false });
  try {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.setContent(cardHtml(w, h));
    await page.screenshot({ path: png });
  } finally {
    await browser.close();
  }
  const t = CARD_SECONDS.toFixed(2);
  await run('ffmpeg', [
    '-v', 'error', '-y', '-loop', '1', '-framerate', String(fps), '-t', t, '-i', png,
    '-f', 'lavfi', '-t', t, '-i', 'anullsrc=r=48000:cl=stereo',
    '-vf', `scale=${w}:${h},setsar=1,format=yuv420p,fade=t=in:st=0:d=0.3`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '16',
    '-c:a', 'aac', '-b:a', '192k', '-shortest', card,
  ]);
  const joined = path.join(outDir, 'master.endcard.mp4');
  await run('ffmpeg', concatArgs(master, card, joined, { w, h, fps }));
  fs.renameSync(joined, master);
  fs.rmSync(card, { force: true });
  fs.rmSync(png, { force: true });
  info(`  + ${CARD_SECONDS} s "Made with ${BRAND}" end card (Free plan; Lifetime or Monthly removes it)`);
  return duration + CARD_SECONDS;
}
