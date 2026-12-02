// Pure-logic tests for `studio viral`, `studio study` and `studio trim` (lib/research.mjs).
import assert from 'node:assert/strict';
import test from 'node:test';
import { cutStats, keepSegments, parseJsonLines, parseSceneTimes, profileOf, rankVideos, speechStats, titlePatterns, videoRow } from '../lib/research.mjs';

test('parseJsonLines skips junk lines', () => {
  const rows = parseJsonLines('{"id":"a"}\nWARNING: x\n\n{"id":"b"}\n');
  assert.deepEqual(rows.map((r) => r.id), ['a', 'b']);
});

test('videoRow builds a watch link from a bare id and keeps the counts', () => {
  const r = videoRow({ id: 'abc123', title: ' Hi ', channel: 'Chan', view_count: 1200, duration: 42 });
  assert.equal(r.url, 'https://www.youtube.com/watch?v=abc123');
  assert.equal(r.title, 'Hi');
  assert.equal(r.views, 1200);
  assert.equal(videoRow({ id: 'x', url: 'https://www.youtube.com/shorts/x' }).url, 'https://www.youtube.com/shorts/x');
});

test('rankVideos sorts by views, drops duplicates, low counts and long videos for Shorts', () => {
  const rows = [
    { id: 'a', views: 10, duration: 30 },
    { id: 'b', views: 500, duration: 30 },
    { id: 'b', views: 500, duration: 30 },
    { id: 'c', views: 900, duration: 600 },
  ];
  assert.deepEqual(rankVideos(rows).map((r) => r.id), ['c', 'b', 'a']);
  assert.deepEqual(rankVideos(rows, { minViews: 100 }).map((r) => r.id), ['c', 'b']);
  assert.deepEqual(rankVideos(rows, { shorts: true }).map((r) => r.id), ['b', 'a']);
});

test('titlePatterns counts hooks', () => {
  const p = titlePatterns(['How I made $10k', 'Why you fail', 'Stop doing THIS', 'how to edit?']);
  assert.equal(p.count, 4);
  assert.equal(p.withNumber, 25);
  assert.equal(p.howOrWhy, 75);
  assert.equal(p.question, 25);
  assert.equal(p.allCaps, 25);
  assert.equal(p.topOpeners[0], 'how (2)');
  assert.equal(titlePatterns([]), null);
});

test('parseSceneTimes reads showinfo pts_time and ignores other lines', () => {
  const err = [
    '[Parsed_showinfo_1 @ 0x1] n:   0 pts:  1 pts_time:2.5 duration:1',
    'frame=  10 fps=0.0 q=-0.0 size=N/A time=00:00:01.00',
    '[Parsed_showinfo_1 @ 0x1] n:   1 pts:  2 pts_time:1.25 duration:1',
  ].join('\n');
  assert.deepEqual(parseSceneTimes(err), [1.25, 2.5]);
});

test('cutStats gives pace, shots and first cut', () => {
  const s = cutStats([2, 4, 6], 12);
  assert.equal(s.cuts, 3);
  assert.equal(s.perMinute, 15);
  assert.equal(s.firstCut, 2);
  assert.equal(s.longestShot, 6);
  // Detections a frame apart are one cut.
  assert.equal(cutStats([2, 2.04, 2.08, 6], 12).cuts, 2);
  assert.deepEqual(cutStats([], 10), { cuts: 0, perMinute: 0, medianShot: 10, longestShot: 10, firstCut: null });
});

test('keepSegments keeps speech with padding and drops tiny parts', () => {
  const parts = keepSegments([{ start: 2, end: 3 }, { start: 5, end: 5.1 }], 8, { keep: 0.1, minPart: 0.15 });
  // The 0.1 s pause is shorter than both paddings together, so it stays in.
  assert.deepEqual(parts, [{ start: 0, end: 2.1 }, { start: 2.9, end: 8 }]);
  // A clip that ends in silence keeps nothing past it.
  assert.deepEqual(keepSegments([{ start: 4, end: 6 }], 6, { keep: 0.1 }), [{ start: 0, end: 4.1 }]);
});

test('speechStats gives words per minute and the spoken hook', () => {
  const words = [{ text: 'stop', start: 0.2, end: 0.5 }, { text: 'scrolling', start: 0.6, end: 1.1 }, { text: 'now', start: 3.5, end: 3.8 }];
  const s = speechStats(words, 6);
  assert.equal(s.words, 3);
  assert.equal(s.perMinute, 30);
  assert.equal(s.hook, 'stop scrolling');
  assert.equal(speechStats([], 6), null);
});

test('profileOf averages several breakdowns and skips missing numbers', () => {
  const a = { duration: 30, cut: { perMinute: 20, medianShot: 2, firstCut: 1 }, pauses: { silentShare: 4 }, loudness: -14, speech: { perMinute: 180 }, look: { saturation: 0.4, contrast: 0.8 } };
  const b = { duration: 40, cut: { perMinute: 30, medianShot: 3, firstCut: null }, pauses: { silentShare: 6 }, loudness: null, speech: null, look: null };
  const p = profileOf([a, b]);
  assert.equal(p.videos, 2);
  assert.equal(p.cutsPerMinute, 25);
  assert.equal(p.firstCut, 1);
  assert.equal(p.loudness, -14);
  assert.equal(p.wordsPerMinute, 180);
});
