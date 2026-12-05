// Pure-logic tests for the Deno Studio kit. Run: node --test plugin/kit/test
import assert from 'node:assert/strict';
import test from 'node:test';
import { analyse } from '../lib/beats.mjs';
import { align, group, scriptWords, srt, vtt } from '../lib/captions.mjs';
import { bed, sfx, SFX_KINDS, SR } from '../lib/synth.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseSilence } from '../lib/listen.mjs';
import { modelSize } from '../lib/matte.mjs';
import { formatSelector, generateSfx, licenceFromSite, pairDownloads, synthKindFor } from '../lib/sources.mjs';
import { addNote, formatNotes, hasReview, loadReview, pickVideo, replyNote, saveReview, whereIn } from '../lib/review.mjs';
import { distance, frameStats, notes, pool } from '../lib/stats.mjs';
import { runnableRecipes } from '../lib/project.mjs';
import { chaptersOf, chunkKeys, pendingItems, readiness, sourceHash } from '../lib/timeline.mjs';
import { SHUTTER, subFrameTimes } from '../lib/render.mjs';
import { TEXT_SAMPLES_PER_S } from '../lib/verify.mjs';
import { formats, logTiming, parseArgs, safeName, tc, timingSummary } from '../lib/util.mjs';

function clickTrack(bpm, seconds, start = 0.3, rate = 22050) {
  const pcm = new Float32Array(Math.round(seconds * rate));
  const beat = 60 / bpm;
  for (let t = start; t < seconds; t += beat) {
    const i0 = Math.round(t * rate);
    for (let i = 0; i < 800 && i0 + i < pcm.length; i++) pcm[i0 + i] += Math.sin((2 * Math.PI * 80 * i) / rate) * Math.exp(-i / 300);
  }
  return pcm;
}

test('beats: tempo and phase of a click track', () => {
  const r = analyse(clickTrack(120, 20));
  assert.ok(Math.abs(r.bpm - 120) < 1, `bpm ${r.bpm}`);
  const err = r.beats.map((b) => Math.abs(((b - 0.3 + 0.25) % 0.5) - 0.25));
  assert.ok(Math.max(...err) < 0.03, `beat error ${Math.max(...err)}`);
  assert.ok(r.beats[0] >= 0.25, 'no beats in the leading silence');
  assert.equal(r.downbeats.length, Math.ceil(r.beats.length / 4) - (r.beats.length % 4 === 0 ? 0 : 0) || r.downbeats.length);
});

test('captions: script words keep cue markers', () => {
  const words = scriptWords('# Title\nWe cut it to {one} afternoon.');
  assert.deepEqual(words.map((w) => w.text), ['We', 'cut', 'it', 'to', 'one', 'afternoon.']);
  assert.equal(words.find((w) => w.text === 'one').cue, true);
});

test('captions: script words carry their line, so engines can key pictures to "word i of line n"', () => {
  const words = scriptWords('# Title\n\nFirst line here.\n\nSecond, line.\nThird');
  assert.deepEqual(words.map((w) => w.line), [0, 0, 0, 1, 1, 2]);
  const out = align(words, [{ text: 'First', start: 0, end: 0.2 }]);
  assert.equal(out.at(-1).line, 2);
});

test('captions: alignment transfers times and fills misheard words', () => {
  const script = scriptWords('Your PRs wait three days');
  const heard = [
    { text: 'Your', start: 0.1, end: 0.3 },
    { text: 'peers', start: 0.3, end: 0.6 },
    { text: 'wait', start: 0.6, end: 0.9 },
    { text: 'three', start: 0.9, end: 1.2 },
    { text: 'days', start: 1.2, end: 1.5 },
  ];
  const out = align(script, heard);
  assert.deepEqual(out.map((w) => w.text), ['Your', 'PRs', 'wait', 'three', 'days']);
  assert.equal(out[2].start, 0.6);
  assert.ok(out[1].start >= 0.3 && out[1].end <= 0.6);
});

test('captions: vertical groups are short and never end on a weak word', () => {
  const words = 'Your pull requests wait three days for a review.'.split(' ').map((text, i) => ({ text, start: i * 0.3, end: i * 0.3 + 0.25 }));
  const groups = group(words, { vertical: true });
  assert.ok(groups.every((g) => g.words.length <= 4));
  assert.ok(groups.slice(0, -1).every((g) => !['a', 'for', 'to', 'the'].includes(g.words.at(-1).text.toLowerCase())));
  assert.equal(groups.map((g) => g.text).join(' '), words.map((w) => w.text).join(' '));
});

test('captions: SRT and VTT formats', () => {
  const groups = [{ start: 0.5, end: 1.75, text: 'Hello there' }];
  assert.equal(srt(groups), '1\n00:00:00,500 --> 00:00:01,750\nHello there\n');
  assert.ok(vtt(groups).startsWith('WEBVTT\n\n00:00:00.500 --> 00:00:01.750\nHello there'));
});

test('synth: every SFX is finite, bounded and deterministic', () => {
  for (const k of SFX_KINDS) {
    const a = sfx(k);
    const b = sfx(k);
    assert.ok(a.length > 0 && a.every(Number.isFinite), k);
    assert.ok(Math.max(...a.map(Math.abs)) < 2, k);
    assert.deepEqual(a, b, `${k} is deterministic`);
  }
  const [L, R] = bed(2, 120);
  assert.equal(L.length, 2 * SR);
  assert.equal(R.length, 2 * SR);
});

test('util: formats, args, names, timecodes', () => {
  assert.deepEqual(formats({ formats: [{ ratio: '9:16' }] }).map((f) => [f.w, f.h, f.slug]), [[1080, 1920, '9x16']]);
  assert.deepEqual(formats({ formats: [{ ratio: '16:9' }] }, '1:1').map((f) => f.ratio), ['1:1']);
  assert.deepEqual(parseArgs(['render', '--from', '2', '--draft', '--formats=9:16']), { _: ['render'], from: '2', draft: true, formats: '9:16' });
  assert.equal(safeName('pexels:v:123'), 'pexels-v-123');
  assert.equal(tc(61.5, 30), '01:01:15');
});

const solid = (n, r, g, b) => Uint8Array.from({ length: n * 3 }, (_, i) => [r, g, b][i % 3]);

test('stats: exposure, clipping, contrast and casts', () => {
  const half = new Uint8Array([...solid(50, 0, 0, 0), ...solid(50, 255, 255, 255)]);
  const s = frameStats(half);
  assert.equal(s.crushed, 0.5);
  assert.equal(s.blown, 0.5);
  assert.ok(s.contrast > 0.95);
  assert.ok(notes(s).some((n) => n.includes('pure black')));
  const warm = frameStats(solid(100, 200, 120, 60));
  assert.ok(warm.cast.mids.warm > 0.4 && warm.saturation > 0.6);
  assert.ok(notes(warm).some((n) => n.includes('warm')));
  const grey = frameStats(solid(100, 128, 128, 128));
  assert.equal(distance(grey, grey), 0);
  assert.ok(distance(grey, warm) > 0.15);
  assert.deepEqual(pool([grey, grey]).median, grey.median);
});

test('listen: silence parsing closes an open stretch at the end', () => {
  const err = '[silencedetect] silence_start: 1.5\n[silencedetect] silence_end: 2.25 | silence_duration: 0.75\n[silencedetect] silence_start: 9.1\n';
  assert.deepEqual(parseSilence(err, 10), [{ start: 1.5, end: 2.25, length: 0.75 }, { start: 9.1, end: 10, length: 0.9 }]);
  assert.deepEqual(parseSilence('nothing here'), []);
});

test('matte: model size keeps aspect in multiples of 32', () => {
  assert.deepEqual(modelSize(1920, 1080), { mw: 672, mh: 384 });
  assert.deepEqual(modelSize(1080, 1920), { mw: 384, mh: 672 });
  const { mw, mh } = modelSize(1000, 1000, 500);
  assert.equal(mw % 32, 0);
  assert.equal(mw, mh);
});

test('download: format selector prefers H.264/AAC under the height cap', () => {
  assert.match(formatSelector(1080, false), /^bv\*\[vcodec\^=avc1\]\[height<=1080\]\+ba\[acodec\^=mp4a\]/);
  assert.equal(formatSelector(0, true), 'ba[acodec^=mp4a]/ba');
});

test('captions: a preset caps words per caption', () => {
  const words = 'one two three four five six seven'.split(' ').map((text, i) => ({ text, start: i * 0.3, end: i * 0.3 + 0.25 }));
  assert.ok(group(words, { vertical: false, max: 3 }).every((g) => g.words.length <= 3));
  assert.equal(group(words, { vertical: false, max: 7 }).length, 1);
});

test('timeline: placeholders, source fingerprint and the done gate', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-test-'));
  try {
    const film = { kind: 'video', clips: [{ id: 'a', start: 0, end: 1, pending: true }, { id: 'b', start: 1, end: 2 }], chapters: [{ id: 'c', start: 0, end: 2, pending: true }], deno: { item_id: 'x' } };
    fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify(film));
    fs.writeFileSync(path.join(dir, 'index.html'), '<p>hi</p>');
    assert.deepEqual(pendingItems(film).map((p) => p.id), ['c', 'a']);
    const h = sourceHash(dir);
    // Deno ids don't change what's drawn; the page code does.
    fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify({ ...film, deno: { item_id: 'y' } }));
    assert.equal(sourceHash(dir), h);
    fs.writeFileSync(path.join(dir, 'index.html'), '<p>changed</p>');
    assert.notEqual(sourceHash(dir), h);
    const out = path.join(dir, 'out', '9x16');
    const why = readiness(dir, film, out);
    assert.ok(why.some((w) => w.includes('pending')));
    assert.ok(why.some((w) => w.includes('verify')));
    assert.ok(why.some((w) => w.includes('sheet')));
    const done = { kind: 'video', clips: [{ id: 'b', start: 0, end: 2 }] };
    fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify(done));
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, 'master.mp4'), 'x');
    fs.writeFileSync(path.join(dir, 'out', 'verify.json'), JSON.stringify({ source: sourceHash(dir), findings: [] }));
    fs.writeFileSync(path.join(out, 'sheet.json'), JSON.stringify({ from: 'encoded', encoded: 'master.mp4', encodedMtimeMs: fs.statSync(path.join(out, 'master.mp4')).mtimeMs }));
    assert.deepEqual(readiness(dir, done, out), []);
    // A first cut: a sheet of the draft render is enough for --draft, never for a final.
    fs.writeFileSync(path.join(out, 'draft.mp4'), 'd');
    fs.writeFileSync(path.join(out, 'sheet.json'), JSON.stringify({ from: 'encoded', encoded: 'draft.mp4', encodedMtimeMs: fs.statSync(path.join(out, 'draft.mp4')).mtimeMs }));
    assert.deepEqual(readiness(dir, done, out, { draft: true }), []);
    assert.ok(readiness(dir, done, out).some((w) => w.includes('mixed file')));
    fs.writeFileSync(path.join(out, 'sheet.json'), JSON.stringify({ from: 'live' }));
    assert.ok(readiness(dir, done, out, { draft: true }).some((w) => w.includes('draft')));
    // Timings: every command's seconds add up in one line for `studio timeline`.
    assert.equal(timingSummary(dir), '');
    logTiming(dir, { cmd: 'render', s: 100, ok: true });
    logTiming(dir, { cmd: 'sheet', s: 4, ok: true });
    logTiming(dir, { cmd: 'sheet', s: 6, ok: true });
    assert.match(timingSummary(dir), /^tool time so far: 1\.8 min over 3 command\(s\) · most: render 1\.7 min \(1×\), sheet 10 s \(2×\)/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('review: notes pin to frames, map to chapters, and round-trip through replies', () => {
  const film = { title: 'Launch', fps: 30, chapters: [{ id: 'hook', start: 0, end: 2 }, { id: 'proof', start: 2, end: 6 }], clips: [{ id: 'logo', start: 4, end: 6 }] };
  assert.deepEqual(whereIn(film, 4.5), { chapter: 'proof', clip: 'logo' });
  assert.deepEqual(whereIn(film, 9), { chapter: null, clip: null });
  const r = { round: 1, done_round: 0, notes: [] };
  const a = addNote(r, film, { t: 1.35, x: 0.5, y: 2, text: '  too low \n', tags: ['text', 'made-up'] });
  assert.deepEqual([a.id, a.frame, a.chapter, a.x, a.y, a.text, a.tags, a.status], ['n1', 40, 'hook', 0.5, 1, 'too low', ['text'], 'open']);
  assert.throws(() => addNote(r, film, { t: 1, text: '   ' }), /text/);
  const b = addNote(r, film, { t: 4, t_end: 5.5, text: 'drags' });
  assert.equal(b.t_end, 5.5);
  assert.equal(b.x, null);
  // A late note reopens a round the founder had closed.
  r.done_round = 1;
  addNote(r, film, { t: 0, text: 'one more' });
  assert.equal(r.done_round, 0);
  assert.match(formatNotes(r, film), /^Launch · review round 1 · the founder is still reviewing · 3 open note\(s\)/);
  assert.match(formatNotes(r, film), /\[n1\] 00:01:10 \(1\.35 s, F40\) \[chapter hook\] at x=0\.50 y=1\.00: too low #text/);
  assert.match(formatNotes(r, film), /\[n2\] 00:04:00–00:05:15 .*\[chapter proof, clip logo\]: drags/);
  replyNote(r, 'n1', 'fixed', 'Moved it up.');
  assert.throws(() => replyNote(r, 'n9', 'fixed', 'x'), /no note/);
  assert.throws(() => replyNote(r, 'n2', 'done', 'x'), /fixed/);
  assert.doesNotMatch(formatNotes(r, film), /\[n1\]/);
  assert.match(formatNotes(r, film, { all: true }), /\[n1\] r1 fixed .*→ Moved it up\./);
  // Notes are not film code: writing them must not make `studio verify` stale.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-test-'));
  try {
    fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify(film));
    const h = sourceHash(dir);
    assert.equal(hasReview(dir), false);
    saveReview(dir, r);
    assert.equal(hasReview(dir), true);
    assert.equal(loadReview(dir).notes.length, 3);
    assert.equal(sourceHash(dir), h);
    assert.equal(pickVideo(dir, film), null);
    const out = path.join(dir, 'out', '16x9');
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, 'master.mp4'), 'm');
    fs.utimesSync(path.join(out, 'master.mp4'), new Date(1e12), new Date(1e12));
    fs.writeFileSync(path.join(out, 'draft.mp4'), 'd');
    assert.equal(path.basename(pickVideo(dir, film)), 'draft.mp4');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('recipes: every runnable recipe is a well-formed film, and its sample copy counts as pending', () => {
  const blocks = ['hook', 'screen', 'compare', 'terminal', 'chart', 'stat', 'points', 'quote', 'endcard', 'custom'];
  const slugs = runnableRecipes();
  for (const s of ['saas-launch-32', 'vertical-feature-15', 'explainer-30', 'changelog-30', 'repo-promo-20', 'data-story-20']) assert.ok(slugs.includes(s), s);
  for (const slug of slugs) {
    const r = JSON.parse(fs.readFileSync(new URL(`../template/recipes/${slug}.json`, import.meta.url), 'utf8'));
    assert.equal(r.recipe, slug);
    assert.match(r.ratio, /^\d+:\d+$/);
    if (r.engine) {
      // an engine recipe is code (template/engines/<engine>), timed by its chapters
      assert.ok(fs.existsSync(new URL(`../template/engines/${r.engine}/index.html`, import.meta.url)), `${slug}: engine ${r.engine} exists`);
      assert.ok(r.duration > 0 && r.chapters.length >= 3, slug);
      r.chapters.forEach((c, i) => assert.equal(c.start, i === 0 ? 0 : r.chapters[i - 1].end, `${slug}/${c.id}: starts where the last chapter ends`));
      assert.equal(r.chapters.at(-1).end, r.duration, `${slug}: chapters cover the film`);
      continue;
    }
    assert.ok(r.scenes.length >= 3, slug);
    r.scenes.forEach((s, i) => {
      assert.ok(blocks.includes(s.block), `${slug}/${s.id}: block ${s.block}`);
      assert.ok(s.end > s.start, `${slug}/${s.id}: end after start`);
      // Scenes follow each other with no gap and no overlap: a gap is a blank frame.
      assert.equal(s.start, i === 0 ? 0 : r.scenes[i - 1].end, `${slug}/${s.id}: starts where the last scene ends`);
    });
    assert.equal(new Set(r.scenes.map((s) => s.id)).size, r.scenes.length, `${slug}: scene ids are unique`);
    for (const cue of r.cues) assert.ok(cue.t >= 0 && cue.t < r.scenes.at(-1).end, `${slug}: cue inside the film`);
  }
  const film = { scenes: [{ id: 'hook', block: 'hook', start: 0, end: 2, todo: true }, { id: 'name', block: 'endcard', start: 2, end: 4, label: 'Name' }] };
  assert.deepEqual(pendingItems(film).map((p) => [p.id, p.type]), [['hook', 'scene']]);
  assert.deepEqual(chaptersOf(film), [{ id: 'hook', start: 0, end: 2, label: 'hook' }, { id: 'name', start: 2, end: 4, label: 'Name' }]);
  assert.deepEqual(chaptersOf({ chapters: [{ id: 'a', start: 0, end: 1 }], scenes: film.scenes }), [{ id: 'a', start: 0, end: 1 }]);
  assert.deepEqual(whereIn(film, 3), { chapter: 'name', clip: null });
});

test('sfx: free text maps to a synthesized kind', () => {
  assert.equal(synthKindFor('soft paper whoosh'), 'whoosh');
  assert.equal(synthKindFor('UI button click'), 'click');
  assert.equal(synthKindFor('success chime'), 'chime');
  assert.equal(synthKindFor('heavy impact'), 'slam');
  assert.equal(synthKindFor('something odd'), 'pop');
  for (const t of ['whoosh', 'click', 'chime', 'slam', 'pop', 'riser', 'thump', 'tick', 'swoosh out']) assert.ok(SFX_KINDS.includes(synthKindFor(t)), t);
});

test('sfx: with no key (or --synth) the kit synthesizes a free WAV and places it on cues', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-sfx-'));
  try {
    fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify({ kind: 'video', assets: [], cues: [] }));
    await generateSfx(dir, { _: ['sfx', 'soft', 'paper', 'whoosh'], synth: true, at: '1.5,3' });
    const film = JSON.parse(fs.readFileSync(path.join(dir, 'film.json'), 'utf8'));
    assert.equal(film.sfx.whoosh, path.join('assets', 'sfx', 'synth-whoosh.wav'));
    assert.deepEqual(film.cues.map((c) => [c.t, c.kind]), [[1.5, 'whoosh'], [3, 'whoosh']]);
    const asset = film.assets.find((a) => a.id === 'gen:sfx:whoosh');
    assert.equal(asset.license, 'synth');
    const wav = fs.readFileSync(path.join(dir, film.sfx.whoosh));
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
    assert.equal(wav.readUInt32LE(24), SR);
    assert.ok(wav.length > 44 + 1000);
    const credits = JSON.parse(fs.readFileSync(path.join(dir, 'CREDITS.json'), 'utf8'));
    assert.equal(credits[0].license, 'synth');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('download: YouTube Creative Commons is read; several search results pair with their files', () => {
  assert.equal(licenceFromSite('Creative Commons Attribution license (reuse allowed)'), 'cc-by');
  assert.equal(licenceFromSite(''), 'unknown');
  assert.equal(licenceFromSite('NA'), 'unknown');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-dl-'));
  try {
    const a = path.join(dir, 'a.mp4');
    const b = path.join(dir, 'b.mp4');
    fs.writeFileSync(a, '');
    fs.writeFileSync(b, '');
    const out = [
      'Clip A\tAnn\t12\thttps://youtu.be/a\tYoutube\tCreative Commons Attribution license (reuse allowed)',
      '[download] noise',
      a,
      'Clip B\tBo\t9\thttps://youtu.be/b\tYoutube\tNA',
      b,
      '/does/not/exist.mp4',
    ].join('\n');
    const got = pairDownloads(out);
    assert.deepEqual(got.map((d) => [d.title, d.file, d.license]), [['Clip A', a, 'Creative Commons Attribution license (reuse allowed)'], ['Clip B', b, '']]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('render: motion-blur sub-frames are centred on the frame time with a half-frame shutter', () => {
  assert.deepEqual(subFrameTimes(30, 30, 1), [1]);
  for (const sub of [2, 3, 4]) {
    const ts = subFrameTimes(30, 30, sub);
    assert.equal(ts.length, sub);
    const mean = ts.reduce((a, b) => a + b, 0) / sub;
    assert.ok(Math.abs(mean - 1) < 1e-9, `sub ${sub}: centred on the frame`);
    // The samples cover the shutter (half a frame) whatever their count: the blur no longer grows with samples.
    const spread = (ts[sub - 1] - ts[0]) * 30;
    assert.ok(Math.abs(spread - SHUTTER * (1 - 1 / sub)) < 1e-9, `sub ${sub}: spread ${spread}`);
  }
  assert.equal(TEXT_SAMPLES_PER_S, 4);
});

test('render: editing one scene changes only the fingerprints of the chunks it overlaps', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-chunks-'));
  try {
    fs.writeFileSync(path.join(dir, 'index.html'), '<script>/* film */</script>');
    fs.mkdirSync(path.join(dir, 'chapters'));
    fs.writeFileSync(path.join(dir, 'chapters', 'outro.js'), 'export const a = 1;');
    const film = {
      duration: 10,
      scenes: [{ id: 'a', start: 0, end: 3, props: { text: 'one' } }, { id: 'b', start: 3, end: 6, props: { text: 'two' } }],
      chapters: [{ id: 'outro', start: 6, end: 10 }],
    };
    const spans = [0, 2, 4, 6, 8].map((a) => ({ a, b: a + 2 }));
    const before = chunkKeys(dir, film, spans);
    assert.deepEqual(chunkKeys(dir, film, spans), before, 'stable when nothing changed');
    film.scenes[1].props.text = 'changed';
    const afterScene = chunkKeys(dir, film, spans);
    assert.deepEqual(afterScene.map((k, i) => k !== before[i]), [false, true, true, false, false]);
    fs.writeFileSync(path.join(dir, 'chapters', 'outro.js'), 'export const a = 2;');
    const afterChapter = chunkKeys(dir, film, spans);
    assert.deepEqual(afterChapter.map((k, i) => k !== afterScene[i]), [false, false, false, true, true]);
    fs.writeFileSync(path.join(dir, 'index.html'), '<script>/* shared code changed */</script>');
    assert.ok(chunkKeys(dir, film, spans).every((k, i) => k !== afterChapter[i]), 'shared code re-renders every chunk');
    assert.notDeepEqual(chunkKeys(dir, film, spans, { settings: 'fps=15' }), chunkKeys(dir, film, spans, { settings: 'fps=30' }));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('study: cuts, still share and holds come from frame changes', async () => {
  const { motionStats } = await import('../lib/study.mjs');
  // 2 s at 10 fps: moving, a 0.5 s hold, one hard cut, moving
  const diffs = [...Array(8).fill(2), ...Array(5).fill(0.1), 60, ...Array(5).fill(2)];
  const s = motionStats(diffs, 10);
  assert.equal(s.cuts, 1);
  assert.equal(s.cutTimes[0], 1.4);
  assert.equal(s.holdMedian, 0.5);
  assert.equal(s.holdLongest, 0.5);
  assert.ok(Math.abs(s.stillPct - (100 * 5) / 19) < 0.01);
});

test('pack: credits and sources land in the description, platform limits are checked', async () => {
  const { buildPack } = await import('../lib/pack.mjs');
  const pub = {
    title: 'You Were Doing Free Work for Google',
    description: 'Two words, one test.',
    sources: [{ label: 'reCAPTCHA', url: 'https://en.wikipedia.org/wiki/ReCAPTCHA' }],
    credits: ["Photo: Luis von Ahn's public profile photo"],
    voice: 'AI voice',
    hashtags: ['captcha'],
    instagram: { caption: 'Free work.', hashtags: ['#a', '#b', '#c', '#d', '#e', '#f'] },
  };
  const credits = [{ id: 'openverse:1', file: 'assets/sfx/click.mp3', license: 'cc0', credit: 'qubodup via Openverse (CC0)' }];
  const { md, problems } = buildPack(pub, credits, { formats: [{ ratio: '9:16' }], duration: 53 });
  assert.match(md, /Sources:\n- reCAPTCHA: https:\/\/en\.wikipedia\.org/);
  assert.match(md, /Luis von Ahn's public profile photo/);
  assert.match(md, /click\.mp3: qubodup via Openverse \(CC0\) \(CC0\)/);
  assert.match(md, /#shorts #captcha/);
  assert.ok(problems.some((p) => /6 hashtags/.test(p)));
  assert.ok(!problems.some((p) => /title/.test(p)));
  const long = buildPack({ ...pub, title: 'x'.repeat(101) }, [], { duration: 75 }).problems;
  assert.ok(long.some((p) => /YouTube allows 100/.test(p)) && long.some((p) => /53-60 s/.test(p)));
});

test('mix: the master loudness target comes from film.json and stays in range', async () => {
  const { masterTarget } = await import('../lib/mix.mjs');
  assert.deepEqual(masterTarget({}), { lufs: -14, lra: 11, tp: -1.5 });
  assert.deepEqual(masterTarget({ audio: { master: { lufs: -11.5, lra: 4 } } }), { lufs: -11.5, lra: 4, tp: -1.5 });
  assert.equal(masterTarget({ audio: { master: { lufs: 0 } } }).lufs, -9);
});

test('line art: the sample script, word times and chapters agree', () => {
  const caps = JSON.parse(fs.readFileSync(new URL('../template/engines/lineart/captions.json', import.meta.url), 'utf8'));
  const rows = fs.readFileSync(new URL('../template/engines/lineart/SCRIPT.md', import.meta.url), 'utf8').trim().split('\n');
  const words = scriptWords(rows.join('\n'));
  assert.equal(words.length, caps.words.length);
  words.forEach((w, i) => assert.equal(w.line, caps.words[i].line, w.text));
  const r = JSON.parse(fs.readFileSync(new URL('../template/recipes/lineart-short-60.json', import.meta.url), 'utf8'));
  assert.ok(Math.abs(r.duration - (caps.words.at(-1).end + 0.8)) < 0.05, 'duration = last word + 0.8 s');
});
