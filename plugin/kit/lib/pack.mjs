// `studio pack`: publish.json + CREDITS.json → UPLOAD-PACK.md, paste-ready blocks for YouTube Shorts and Instagram
// Reels: title, description with sources and credits, tags, the pinned comment and the Reel caption. It checks the
// limits the platforms enforce (and the ones that cost reach) before the founder finds out in the upload form.
import fs from 'node:fs';
import path from 'node:path';
import { info, loadFilm, readJSON, warn } from './util.mjs';

const tagOf = (h) => (String(h).startsWith('#') ? String(h) : `#${h}`).replace(/\s+/g, '');

/** Build the pack text and the list of problems. Pure: tested without files. */
export function buildPack(pub, credits = [], film = {}) {
  const problems = [];
  const title = String(pub.title || '').trim();
  if (!title) problems.push('publish.json has no title');
  if (title.length > 100) problems.push(`title is ${title.length} characters; YouTube allows 100`);
  else if (title.length > 60) problems.push(`title is ${title.length} characters; under 60 shows whole on phones`);
  const sources = (pub.sources || []).map((s) => (typeof s === 'string' ? `- ${s}` : `- ${s.label}: ${s.url}`));
  const people = (pub.credits || []).map((c) => `- ${c}`);
  const media = credits
    .filter((c) => c.credit || c.license)
    .map((c) => `- ${path.basename(c.file || c.id)}: ${c.credit || 'unknown author'} (${String(c.license || 'licence unknown').toUpperCase()})${c.source_url ? `, ${c.source_url}` : ''}`);
  const unclear = credits.filter((c) => !c.license || /unknown|nc|nd/i.test(c.license));
  if (unclear.length) problems.push(`licence not clear for a final: ${unclear.map((c) => c.id).join(', ')}`);
  const extra = [pub.voice && `- Voice: ${pub.voice}.`, pub.fonts && `- Fonts: ${pub.fonts}.`].filter(Boolean);
  const credLines = [...people, ...media, ...extra];
  const hashtags = (pub.hashtags || []).map(tagOf);
  if (!hashtags.includes('#shorts') && (film.formats || []).some((f) => f.ratio === '9:16')) hashtags.unshift('#shorts');
  const description = [
    String(pub.description || '').trim(),
    sources.length ? `\nSources:\n${sources.join('\n')}` : '',
    credLines.length ? `\nCredits:\n${credLines.join('\n')}` : '',
    hashtags.length ? `\n${hashtags.join(' ')}` : '',
  ].filter(Boolean).join('\n');
  if (description.length > 5000) problems.push(`description is ${description.length} characters; YouTube allows 5000`);
  if (/[<>]/.test(description) || /[<>]/.test(title)) problems.push('YouTube rejects < and > in titles and descriptions');
  const tags = (pub.tags || []).join(', ');
  if (tags.length > 500) problems.push(`tags are ${tags.length} characters; YouTube allows 500`);
  const ig = pub.instagram || {};
  const igTags = (ig.hashtags || []).map(tagOf);
  if (igTags.length > 5) problems.push(`Instagram caption has ${igTags.length} hashtags; Instagram allows 5`);
  const igCredits = [...people, ...media].length ? `\n\nCredits: ${[...(pub.credits || []), ...credits.filter((c) => c.credit).map((c) => c.credit)].join('; ')}.${pub.voice ? ' AI voice.' : ''}` : '';
  const igCaption = `${String(ig.caption || pub.description || '').trim()}${igCredits}${igTags.length ? `\n\n${igTags.slice(0, 5).join(' ')}` : ''}`;
  if (igCaption.length > 2200) problems.push(`Instagram caption is ${igCaption.length} characters; Instagram allows 2200`);
  if (film.duration > 60) problems.push(`the film is ${Math.round(film.duration)} s; faceless shorts that hold viewers here run 53-60 s`);
  const block = (s) => `\`\`\`\n${s}\n\`\`\``;
  const md = `# Upload pack: ${title}

## YouTube Shorts
**Title**
${block(title)}
**Description**
${block(description)}
${tags ? `**Tags** (YouTube Studio > Show more > Tags)\n${block(tags)}\n` : ''}${pub.pinned ? `**Pinned comment** (post and pin it right after it goes live)\n${block(pub.pinned)}\n` : ''}
Settings: Audience **No, it's not made for kids** · Category ${pub.category || 'Science & Technology'} · Altered content: **No** unless the video shows a realistic event that didn't happen · Comments on.

## Instagram Reel
${block(igCaption)}
`;
  return { md, problems };
}

export async function pack(dir) {
  const file = path.join(dir, 'publish.json');
  if (!fs.existsSync(file)) throw new Error('write publish.json first: { title, description, sources: [{label, url}], credits: ["people, logos"], hashtags, tags, pinned, instagram: { caption, hashtags } }');
  const { md, problems } = buildPack(readJSON(file, {}), readJSON(path.join(dir, 'CREDITS.json'), []), loadFilm(dir) || {});
  fs.writeFileSync(path.join(dir, 'UPLOAD-PACK.md'), md);
  for (const p of problems) warn(p);
  info(`UPLOAD-PACK.md written${problems.length ? ` with ${problems.length} thing(s) to fix above` : ''}. Paste each block as it is.`);
}
