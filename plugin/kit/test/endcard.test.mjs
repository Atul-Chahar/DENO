import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

// Keep the cached plan out of the real ~/.deno-studio.
process.env.DENO_STUDIO_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-endcard-'));
const { BRAND, cardHtml, concatArgs, currentPlan, needsEndCard, resolvePlan } = await import('../lib/endcard.mjs');

test('only paid and team plans skip the end card', () => {
  assert.equal(needsEndCard('free'), true);
  assert.equal(needsEndCard(undefined), true);
  assert.equal(needsEndCard('pro'), false);
  assert.equal(needsEndCard('internal'), false);
});

test('the plan falls back to the cached answer, then to Free', () => {
  assert.equal(resolvePlan('pro', 'free'), 'pro');
  assert.equal(resolvePlan(null, 'pro'), 'pro');
  assert.equal(resolvePlan(null, undefined), 'free');
});

test('currentPlan caches what the API says and uses it when offline', async () => {
  assert.equal(await currentPlan(async () => { throw new Error('offline'); }), 'free');
  assert.equal(await currentPlan(async () => ({ plan: 'pro' })), 'pro');
  assert.equal(await currentPlan(async () => { throw new Error('offline'); }), 'pro');
  assert.equal(await currentPlan(async () => ({ plan: 'free' })), 'free');
});

test('the card names the product and fills the frame', () => {
  const html = cardHtml(1080, 1920);
  assert.match(html, new RegExp(`>${BRAND}<`));
  assert.match(html, /width:1080px;height:1920px/);
});

test('film and card are joined at the same size, rate and audio layout', () => {
  const args = concatArgs('m.mp4', 'c.mp4', 'o.mp4', { w: 1080, h: 1920, fps: 30 });
  const graph = args[args.indexOf('-filter_complex') + 1];
  assert.match(graph, /\[0:v\]scale=1080:1920.*fps=30/);
  assert.match(graph, /\[1:v\]scale=1080:1920.*fps=30/);
  assert.match(graph, /concat=n=2:v=1:a=1\[v\]\[a\]/);
  assert.equal(args.at(-1), 'o.mp4');
});
