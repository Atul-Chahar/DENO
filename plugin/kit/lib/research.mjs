// Research before making: find what already went viral in a niche, take a creator's edit apart, and cut the
// dead air out of a talking clip. Everything runs on this machine with yt-dlp and ffmpeg: no API keys.
//
//   studio viral <niche> [--shorts] [--limit 30] [--min-views 10000]
//   studio study <link or file>… [--creator <channel link> --latest 5] [--browser chrome]
//   studio trim <video> [--min 0.35] [--threshold -32] [--keep 0.12]
import fs from 'node:fs';
import path from 'node:path';
import { missing } from './deps.mjs';
import { formatSelector } from './sources.mjs';
import { measure, notes as statNotes, pool } from './stats.mjs';
import { parseSilence } from './listen.mjs';
import { die, ffprobeDuration, info, num, projectDir, run, safeName, warn, which, writeJSON } from './util.mjs';

// ---------- pure helpers (unit-tested in test/research.test.mjs) ----------

/** yt-dlp `-j` output (one JSON object per line) → objects; bad lines are skipped. */
export function parseJsonLines(out) {
  return String(out || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      try {
        return JSON.parse(l);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

/** A flat yt-dlp search entry → the few fields we rank and show. */
export function videoRow(e) {
  const id = e.id || '';
  return {
    id,
    title: String(e.title || '').trim(),
    channel: String(e.channel || e.uploader || '').trim(),
    views: Number(e.view_count) || 0,
    duration: Number(e.duration) || 0,
    url: e.webpage_url || (e.url && /^https?:/.test(e.url) ? e.url : `https://www.youtube.com/watch?v=${id}`),
  };
}

/** Rank by views, drop duplicates and anything under `minViews` (and, for short videos, anything over 4 minutes). */
export function rankVideos(rows, { minViews = 0, shorts = false } = {}) {
  const seen = new Set();
  return rows
    .filter((r) => r.id && !seen.has(r.id) && seen.add(r.id))
    .filter((r) => r.views >= minViews && (!shorts || !r.duration || r.duration <= 240))
    .sort((a, b) => b.views - a.views);
}

/** What the winning titles have in common: the hook patterns an agent should write to. */
export function titlePatterns(titles) {
  const t = titles.filter(Boolean);
  if (!t.length) return null;
  const share = (re) => Math.round((t.filter((x) => re.test(x)).length / t.length) * 100);
  const words = t.map((x) => x.split(/\s+/).filter(Boolean).length).sort((a, b) => a - b);
  const openers = {};
  for (const x of t) {
    const w = (x.split(/\s+/)[0] || '').toLowerCase().replace(/[^a-z0-9']/g, '');
    if (w) openers[w] = (openers[w] || 0) + 1;
  }
  return {
    count: t.length,
    medianWords: words[Math.floor(words.length / 2)],
    withNumber: share(/\d/),
    question: share(/\?/),
    howOrWhy: share(/^(how|why|what)\b/i),
    you: share(/\byou(r)?\b/i),
    i: share(/\b(i|i'm|i've|my)\b/i),
    allCaps: share(/\b[A-Z]{4,}\b/),
    topOpeners: Object.entries(openers).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([w, n]) => `${w} (${n})`),
  };
}

/** Scene-change times from ffmpeg `select='gt(scene,x)',showinfo` stderr. */
export function parseSceneTimes(stderr) {
  const times = [];
  for (const line of String(stderr).split('\n')) {
    const m = line.match(/pts_time:([\d.]+)/);
    if (m && /showinfo/.test(line)) times.push(Number(m[1]));
  }
  return times.sort((a, b) => a - b);
}

/** Cut pace from cut times: cuts per minute, shot lengths and when the first cut lands. */
export function cutStats(cuts, duration) {
  // A flash or a fast wipe trips the detector on several frames in a row: count it as one cut.
  const merged = [];
  for (const t of [...cuts].sort((a, b) => a - b)) if (t > 0.05 && t < duration - 0.05 && (!merged.length || t - merged[merged.length - 1] >= 0.25)) merged.push(t);
  const edges = [0, ...merged, duration];
  const shots = [];
  for (let i = 1; i < edges.length; i++) shots.push(edges[i] - edges[i - 1]);
  const sorted = [...shots].sort((a, b) => a - b);
  const r1 = (x) => Math.round(x * 10) / 10;
  return {
    cuts: edges.length - 2,
    perMinute: duration ? r1(((edges.length - 2) / duration) * 60) : 0,
    medianShot: r1(sorted[Math.floor(sorted.length / 2)] || duration),
    longestShot: r1(sorted[sorted.length - 1] || duration),
    firstCut: edges.length > 2 ? r1(edges[1]) : null,
  };
}

/**
 * The parts of a clip to keep once its silences are cut: everything between silences, with `keep` seconds of
 * each silence left on both sides so words don't clip. Parts shorter than `minPart` are dropped.
 */
export function keepSegments(silences, duration, { keep = 0.12, minPart = 0.15 } = {}) {
  const parts = [];
  let from = 0;
  for (const s of [...silences].sort((a, b) => a.start - b.start)) {
    if (s.end - s.start <= 2 * keep) continue; // too short to cut once both sides keep their padding
    const end = Math.min(duration, s.start + keep);
    if (end - from >= minPart) parts.push({ start: Math.max(0, from), end });
    from = Math.max(from, s.end - keep);
  }
  if (duration - from >= minPart) parts.push({ start: Math.max(0, from), end: duration });
  return parts.map((p) => ({ start: Math.round(p.start * 1000) / 1000, end: Math.round(p.end * 1000) / 1000 }));
}

/** Words per minute and the hook (what is said in the first `secs` seconds) from a word-timed transcript. */
export function speechStats(words, duration, secs = 3) {
  if (!words?.length) return null;
  const spoken = words.reduce((s, w) => s + Math.max(0, w.end - w.start), 0);
  return {
    words: words.length,
    perMinute: duration ? Math.round((words.length / duration) * 60) : 0,
    talkingShare: duration ? Math.round((spoken / duration) * 100) : 0,
    hook: words.filter((w) => w.start < secs).map((w) => w.text).join(' ').trim(),
  };
}

// ---------- commands ----------

function ytdlp() {
  const p = process.env.DENO_STUDIO_YT_DLP || which('yt-dlp');
  if (!p) die(`yt-dlp is not installed: ${process.platform === 'darwin' ? 'brew install yt-dlp' : 'pipx install yt-dlp (or winget install yt-dlp)'}`);
  return p;
}

/** Where research goes: research/ in the project, or in the current folder outside one. */
function researchDir(...parts) {
  const base = projectDir(false) || process.cwd();
  const d = path.join(base, 'research', ...parts);
  fs.mkdirSync(d, { recursive: true });
  return d;
}

const short = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n));

/** `studio viral <niche>`: the most-watched videos in a niche right now, and what their hooks have in common. */
export async function viral(opts) {
  const niche = opts._.slice(1).join(' ').trim();
  if (!niche) die('usage: studio viral <niche> [--shorts] [--limit 30] [--min-views 10000]');
  const shorts = Boolean(opts.shorts);
  const limit = Math.max(5, Math.min(60, num(opts.limit, 30)));
  // Shorts: YouTube's own "under 4 minutes" search filter (its Shorts-only filter returns nothing to yt-dlp).
  const target = shorts ? `https://www.youtube.com/results?search_query=${encodeURIComponent(niche)}&sp=EgIYAQ%253D%253D` : `ytsearch${limit}:${niche}`;
  info(`Searching YouTube${shorts ? ' (short videos)' : ''} for "${niche}" (${limit} results, no API key)…`);
  const out = await run(ytdlp(), ['--flat-playlist', '--no-warnings', '--playlist-end', String(limit), '-j', target]).catch((e) => die(`yt-dlp search failed: ${e.message.slice(-300)}`));
  const rows = rankVideos(parseJsonLines(out).map(videoRow), { minViews: num(opts['min-views'], 0), shorts });
  if (!rows.length) return info('Nothing found. Try a broader niche, or drop --min-views.');
  for (const [i, r] of rows.entries()) {
    info(`${String(i + 1).padStart(2)}. ${short(r.views).padStart(6)} views  ${r.duration ? `${Math.round(r.duration)}s`.padEnd(6) : '      '}${r.channel.slice(0, 22).padEnd(23)}${r.title}`);
    info(`    ${r.url}`);
  }
  const p = titlePatterns(rows.slice(0, 15).map((r) => r.title));
  if (p) {
    info(`\nWhat the top ${p.count} titles share: median ${p.medianWords} words · ${p.withNumber}% have a number · ${p.howOrWhy}% open with how/why/what · ${p.question}% are questions · ${p.you}% say "you" · ${p.i}% say "I/my" · ${p.allCaps}% shout a word.`);
    info(`Common first words: ${p.topOpeners.join(', ')}`);
  }
  const file = path.join(researchDir(), `viral-${safeName(niche).toLowerCase()}.json`);
  writeJSON(file, { niche, shorts, at: new Date().toISOString(), videos: rows, patterns: p });
  info(`\nSaved ${path.relative(process.cwd(), file)}. Next: studio study "<link>" on the 2–3 that fit, then write hooks in the same pattern.`);
}

/** Download a video small (720p is plenty to measure) into research/study/<id>/. */
async function fetchForStudy(url, folder, opts) {
  const args = ['--no-playlist', '--no-progress', '--restrict-filenames', '-f', formatSelector(720, false), '--merge-output-format', 'mp4', '-o', path.join(folder, 'video.%(ext)s'), '-O', '%(title)s\t%(uploader)s\t%(view_count)s\t%(like_count)s\t%(webpage_url)s', '-O', 'after_move:filepath', '--no-simulate'];
  if (opts.browser && opts.browser !== true) args.push('--cookies-from-browser', String(opts.browser));
  if (opts.cookies && opts.cookies !== true) args.push('--cookies', path.resolve(String(opts.cookies)));
  const out = await run(ytdlp(), [...args, url]);
  const lines = String(out).split('\n').map((l) => l.trim()).filter(Boolean);
  const file = lines.reverse().find((l) => fs.existsSync(l));
  if (!file) throw new Error('yt-dlp finished but no file came down');
  const meta = (lines.find((l) => l.includes('\t')) || '').split('\t');
  return { file, title: meta[0] || '', uploader: meta[1] || '', views: Number(meta[2]) || null, likes: Number(meta[3]) || null, url: meta[4] || url };
}

/** Measure one video file: cut pace, pauses, loudness, colour, speech (if the captions engine is installed). */
export async function analyse(file) {
  const duration = await ffprobeDuration(file);
  const scene = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-an', '-vf', "select='gt(scene,0.27)',showinfo", '-f', 'null', '-'], { stderr: true });
  const cut = cutStats(parseSceneTimes(scene), duration);
  const sil = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', 'silencedetect=noise=-32dB:d=0.35', '-f', 'null', '-'], { stderr: true }).catch(() => '');
  const gaps = parseSilence(sil, duration);
  const quiet = gaps.reduce((s, g) => s + g.length, 0);
  let loud = null;
  try {
    const err = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], { stderr: true });
    loud = Number(JSON.parse(err.slice(err.lastIndexOf('{'), err.lastIndexOf('}') + 1)).input_i);
  } catch {
    loud = null;
  }
  const looks = [];
  for (const f of [0.15, 0.35, 0.55, 0.75, 0.9]) looks.push(await measure(file, Math.max(0, duration * f)).catch(() => null));
  const look = pool(looks.filter(Boolean));
  let speech = null;
  if (!missing('captions').length) {
    const { transcribe } = await import('./captions.mjs');
    speech = speechStats(await transcribe(file, {}).catch(() => []), duration);
  }
  return {
    duration: Math.round(duration * 10) / 10,
    cut,
    pauses: { count: gaps.length, silentShare: duration ? Math.round((quiet / duration) * 100) : 0, longest: gaps.length ? Math.max(...gaps.map((g) => g.length)) : 0 },
    loudness: Number.isFinite(loud) ? Math.round(loud * 10) / 10 : null,
    look,
    lookNotes: look ? statNotes(look) : [],
    speech,
  };
}

function breakdownMarkdown(v, a) {
  const L = [];
  L.push(`# Edit breakdown: ${v.title || v.url || 'video'}`, '');
  if (v.url) L.push(`Source: ${v.url}${v.uploader ? ` by ${v.uploader}` : ''}${v.views ? ` · ${short(v.views)} views` : ''}${v.likes ? ` · ${short(v.likes)} likes` : ''}`, '');
  L.push(`Length ${a.duration} s.`, '');
  L.push('## Cut', `${a.cut.cuts} cuts (${a.cut.perMinute}/min). Median shot ${a.cut.medianShot} s, longest ${a.cut.longestShot} s. First cut at ${a.cut.firstCut ?? 'none'} s.`, '');
  L.push('## Pauses', `${a.pauses.count} pauses over 0.35 s, ${a.pauses.silentShare}% of the running time; longest ${a.pauses.longest.toFixed(2)} s. ${a.pauses.silentShare < 6 ? 'Dead air is cut out (jump cuts).' : 'Pauses are left in.'}`, '');
  if (a.speech) L.push('## Speech', `${a.speech.perMinute} words/min, talking ${a.speech.talkingShare}% of the time.`, `Hook (first 3 s): "${a.speech.hook}"`, '');
  else L.push('## Speech', 'Not transcribed (run `studio doctor --install --captions` once to get word counts and the spoken hook).', '');
  L.push('## Sound', a.loudness === null ? 'No audio track.' : `Integrated ${a.loudness} LUFS (social target −14).`, '');
  if (a.look) L.push('## Look', `Median brightness ${a.look.median}, contrast ${a.look.contrast}, saturation ${a.look.saturation}.`, ...a.lookNotes.map((n) => `- ${n}`), '');
  L.push('## Captions, motion and type', 'Look at sheet.jpg: caption font, size, colour, words per line and position; graphics, zooms and b-roll.', '');
  return L.join('\n');
}

/** Average several breakdowns into one style profile ("studies their latest reels"). */
export function profileOf(list) {
  const avg = (f) => {
    const xs = list.map(f).filter((x) => Number.isFinite(x));
    return xs.length ? Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 10) / 10 : null;
  };
  return {
    videos: list.length,
    duration: avg((a) => a.duration),
    cutsPerMinute: avg((a) => a.cut.perMinute),
    medianShot: avg((a) => a.cut.medianShot),
    firstCut: avg((a) => a.cut.firstCut),
    silentShare: avg((a) => a.pauses.silentShare),
    loudness: avg((a) => a.loudness),
    wordsPerMinute: avg((a) => a.speech?.perMinute),
    saturation: avg((a) => a.look?.saturation),
    contrast: avg((a) => a.look?.contrast),
  };
}

async function contactSheet(file, duration, out) {
  const times = [0.2, 1, 2, 3, ...Array.from({ length: 8 }, (_, i) => Math.round(((i + 1) / 9) * duration * 10) / 10)].filter((t) => t < duration);
  const folder = path.dirname(out);
  const shots = [];
  for (const [i, t] of times.entries()) {
    const f = path.join(folder, `f${String(i).padStart(2, '0')}.jpg`);
    await run('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-i', file, '-frames:v', '1', '-vf', 'scale=300:-2', '-q:v', '3', f]);
    if (fs.existsSync(f)) shots.push(f);
  }
  if (!shots.length) return null;
  // A plain ffmpeg tile, so it works before the browser is installed.
  const cols = Math.min(6, shots.length);
  const rows = Math.ceil(shots.length / cols);
  await run('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(folder, 'f%02d.jpg'), '-vf', `scale=300:-2,tile=${cols}x${rows}:padding=6:margin=6:color=white`, '-frames:v', '1', out]);
  for (const s of shots) fs.rmSync(s, { force: true });
  return fs.existsSync(out) ? out : null;
}

/** `studio study`: take one or more videos apart (or a creator's latest few) and write the edit breakdown. */
export async function study(opts) {
  let targets = opts._.slice(1);
  if (opts.creator && opts.creator !== true) {
    const n = Math.max(1, Math.min(10, num(opts.latest, 5)));
    info(`Listing the latest ${n} videos from ${opts.creator}…`);
    const args = ['--flat-playlist', '--no-warnings', '--playlist-end', String(n), '-j'];
    if (opts.browser && opts.browser !== true) args.push('--cookies-from-browser', String(opts.browser));
    const out = await run(ytdlp(), [...args, String(opts.creator)]).catch((e) => die(`could not list that creator: ${e.message.split('\n').filter((l) => /ERROR/.test(l)).join(' ') || e.message.slice(-200)}`));
    targets = parseJsonLines(out).map((e) => videoRow(e).url).slice(0, n);
    if (!targets.length) die('no videos found at that link (Instagram and TikTok profiles usually need --browser chrome to sign in).');
  }
  if (!targets.length) die('usage: studio study "<link or file>" [more…] | --creator "<channel or profile link>" [--latest 5] [--browser chrome]');
  const results = [];
  for (const t of targets) {
    const isFile = !/^https?:\/\//.test(t) && fs.existsSync(t);
    const id = safeName(isFile ? path.basename(t, path.extname(t)) : (t.match(/(?:v=|shorts\/|reel\/|video\/|youtu\.be\/)([\w-]{5,})/) || [])[1] || t).slice(0, 40);
    const folder = researchDir('study', id);
    info(`\n— ${t}`);
    let v = { url: isFile ? null : t, title: isFile ? path.basename(t) : '', uploader: '', views: null, likes: null, file: isFile ? path.resolve(t) : null };
    if (!isFile) {
      try {
        v = { ...v, ...(await fetchForStudy(t, folder, opts)) };
      } catch (e) {
        warn(`could not download it (${e.message.split('\n').filter((l) => /ERROR/.test(l)).join(' ') || e.message.slice(-160)}). Private, region-locked, or a sign-in wall: try --browser chrome.`);
        continue;
      }
    }
    const a = await analyse(v.file);
    const sheet = await contactSheet(v.file, a.duration, path.join(folder, 'sheet.jpg')).catch(() => null);
    writeJSON(path.join(folder, 'breakdown.json'), { source: { url: v.url, title: v.title, uploader: v.uploader, views: v.views, likes: v.likes }, ...a });
    fs.writeFileSync(path.join(folder, 'breakdown.md'), breakdownMarkdown(v, a));
    results.push(a);
    info(`${a.duration} s · ${a.cut.perMinute} cuts/min (median shot ${a.cut.medianShot} s) · ${a.pauses.silentShare}% silent · ${a.loudness ?? '—'} LUFS${a.speech ? ` · ${a.speech.perMinute} words/min · hook: "${a.speech.hook}"` : ''}`);
    info(`Wrote ${path.relative(process.cwd(), path.join(folder, 'breakdown.md'))}${sheet ? ` and ${path.relative(process.cwd(), sheet)} (look at it for captions, type and motion)` : ''}.`);
  }
  if (!results.length) die('nothing could be studied.');
  if (results.length > 1) {
    const p = profileOf(results);
    const file = path.join(researchDir('study'), 'profile.json');
    writeJSON(file, p);
    info(`\nStyle profile over ${p.videos} videos: ${p.cutsPerMinute} cuts/min, median shot ${p.medianShot} s, first cut ${p.firstCut ?? '—'} s, ${p.silentShare}% silent, ${p.loudness ?? '—'} LUFS${p.wordsPerMinute ? `, ${p.wordsPerMinute} words/min` : ''}. Saved ${path.relative(process.cwd(), file)}.`);
  }
  info('Next: write these numbers into GUIDE.md as the edit to match (cut pace, caption style from the sheet, pause policy, loudness), then build to it.');
}

/** `studio trim <video>`: jump-cut the dead air out of a talking clip. */
export async function trim(dir, opts) {
  const src = opts._[1];
  if (!src) die('usage: studio trim <video> [--min 0.35] [--threshold -32] [--keep 0.12] [--name out-name]');
  const base = dir || process.cwd();
  const abs = path.resolve(base, src);
  if (!fs.existsSync(abs)) die(`no file ${src}`);
  const min = num(opts.min, 0.35);
  const db = num(opts.threshold, -32);
  const keep = num(opts.keep, 0.12);
  const duration = await ffprobeDuration(abs);
  const err = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', abs, '-vn', '-af', `silencedetect=noise=${db}dB:d=${min}`, '-f', 'null', '-'], { stderr: true });
  const parts = keepSegments(parseSilence(err, duration), duration, { keep });
  if (parts.length <= 1 && parts[0] && parts[0].end - parts[0].start > duration - 0.2) return info(`No pause longer than ${min} s below ${db} dB: nothing to cut.`);
  if (!parts.length) die('the whole clip is below the silence threshold; raise --threshold (e.g. -40).');
  const hasVideo = /Video:/.test(err);
  const chains = parts.map((p, i) => `${hasVideo ? `[0:v]trim=${p.start}:${p.end},setpts=PTS-STARTPTS[v${i}];` : ''}[0:a]atrim=${p.start}:${p.end},asetpts=PTS-STARTPTS[a${i}]`).join(';');
  const inputs = parts.map((_, i) => `${hasVideo ? `[v${i}]` : ''}[a${i}]`).join('');
  const graph = `${chains};${inputs}concat=n=${parts.length}:v=${hasVideo ? 1 : 0}:a=1${hasVideo ? '[v]' : ''}[a]`;
  const name = opts.name && opts.name !== true ? safeName(opts.name) : `${safeName(path.basename(abs, path.extname(abs)))}-trim`;
  const out = path.join(path.dirname(abs), `${name}${hasVideo ? '.mp4' : '.m4a'}`);
  const enc = hasVideo ? ['-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart'] : ['-map', '[a]', '-c:a', 'aac', '-b:a', '192k'];
  info(`Cutting ${parts.length - 1} pause(s)…`);
  if (graph.length < 20000) {
    // Short enough for the command line on every OS (Windows caps it near 32 K characters).
    await run('ffmpeg', ['-v', 'error', '-y', '-i', abs, '-filter_complex', graph, ...enc, out]);
  } else {
    // Long clips: read the graph from a file. ffmpeg 7.1+ spells it `-/filter_complex`; older builds
    // only know `-filter_complex_script` (removed in ffmpeg 8).
    const graphFile = path.join(path.dirname(abs), `.${name}.filter`);
    fs.writeFileSync(graphFile, graph);
    try {
      await run('ffmpeg', ['-v', 'error', '-y', '-i', abs, '-/filter_complex', graphFile, ...enc, out]).catch(() => run('ffmpeg', ['-v', 'error', '-y', '-i', abs, '-filter_complex_script', graphFile, ...enc, out]));
    } finally {
      fs.rmSync(graphFile, { force: true });
    }
  }
  const after = await ffprobeDuration(out);
  writeJSON(path.join(path.dirname(abs), `${name}.cuts.json`), { source: path.basename(abs), threshold: db, min, keep, kept: parts });
  info(`${path.relative(base, out)}: ${duration.toFixed(1)} s → ${after.toFixed(1)} s (${parts.length - 1} cuts, ${(duration - after).toFixed(1)} s of dead air gone). The kept ranges are in ${name}.cuts.json.`);
  info(`Next: studio transcribe ${path.relative(base, out)}  (word times for captions on the cut version).`);
}
