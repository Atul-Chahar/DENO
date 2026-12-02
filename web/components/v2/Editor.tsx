import { BRAND, REELS } from '@/lib/v2/content';
import { BrandMark } from './Chrome';
import { Icon, Logo } from './icons';
import { Reel } from './Reel';

const preview = REELS.find((r) => r.id === 'DceFNdVM-NG')!;

const LIBRARY = [
  { name: 'archive-01.jpg', tone: 'a' },
  { name: 'archive-02.jpg', tone: 'b' },
  { name: 'map-europe.png', tone: 'c' },
  { name: 'paper-texture.jpg', tone: 'd' },
  { name: 'voice-over.wav', tone: 'e' },
  { name: 'calm-piano.mp3', tone: 'f' },
];
const WORDS = ['in', '1931', 'one', 'bank', 'in', 'vienna', 'failed', 'and', 'the', 'world', 'followed', 'it', 'down', 'within', 'weeks'];
const GRAPHICS = [
  { label: 'Title card', at: 2, w: 13 },
  { label: 'Map', at: 24, w: 12 },
  { label: 'Archive photo', at: 46, w: 15 },
  { label: 'Quote', at: 72, w: 12 },
];
const TOOLS: ('footage' | 'sound' | 'captions' | 'sparkles' | 'grid' | 'script')[] = ['footage', 'sound', 'captions', 'sparkles', 'grid', 'script'];

/** A picture of the review workspace: library, preview, chat and timeline in one window (built in HTML). */
export function Editor() {
  return (
    <div className="v-ed" role="img" aria-label={`The ${BRAND} workspace: media library, video preview, chat with Claude and the timeline`}>
      <div className="v-ed__bar">
        <BrandMark size={20} id="ed" />
        <span className="v-ed__crumb"><Icon name="grid" size={12} />Home</span>
        <span className="v-ed__tab">Vox-style explainer<Icon name="x" size={11} /></span>
        <span className="v-ed__plus"><Icon name="plus" size={12} /></span>
        <span className="v-ed__right">
          <span className="v-ed__ratio">9:16</span>
          <span className="v-ed__export">Export <kbd>⌘E</kbd></span>
        </span>
      </div>

      <div className="v-ed__body">
        <div className="v-ed__rail" aria-hidden="true">
          {TOOLS.map((t, i) => <span key={t} className={i === 0 ? 'is-on' : undefined}><Icon name={t} size={15} stroke={1.75} /></span>)}
        </div>

        <div className="v-ed__lib">
          <b>Library</b>
          <div className="v-ed__search"><span>Search project media…</span><em><Icon name="plus" size={11} />Add</em></div>
          <ul className="v-ed__media">
            {LIBRARY.map((m) => (
              <li key={m.name}><i className={`tone-${m.tone}`} /><span>{m.name}</span></li>
            ))}
          </ul>
        </div>

        <div className="v-ed__stage">
          <div className="v-ed__screen"><Reel reel={preview} fit="cover" /></div>
          <span className="v-ed__fit">Fit</span>
        </div>

        <div className="v-ed__chat">
          <div className="v-ed__chathead"><span><Logo name="claude" size={12} />Claude Code</span></div>
          <p className="v-ed__ask">Make a 40-second Vox-style explainer for Reels. Paper collage look, captions, calm music.</p>
          <p className="v-ed__worked">Worked for 3m 40s <Icon name="arrowRight" size={10} /></p>
          <p className="v-ed__answer">Your 40-second explainer is on the timeline: 9 scenes from archive photos, word-by-word captions, 4 graphics and calm piano under the voice.</p>
          <p className="v-ed__next"><Icon name="sparkles" size={11} />Next steps</p>
          <ul className="v-ed__cards">
            <li><span><Icon name="script" size={13} /></span><div><b>Make the hook shorter</b><em>Keep the first 3 seconds tight</em></div><Icon name="arrowUp" size={12} /></li>
            <li><span><Icon name="sound" size={13} /></span><div><b>Change the music</b><em>Try something with more energy</em></div><Icon name="arrowUp" size={12} /></li>
            <li><span><Icon name="footage" size={13} /></span><div><b>Export for TikTok</b><em>9:16 with safe-zone captions</em></div><Icon name="arrowUp" size={12} /></li>
          </ul>
          <div className="v-ed__composer">Ask {BRAND} to cut, caption or change something</div>
        </div>
      </div>

      <div className="v-ed__time">
        <div className="v-ed__transport"><span>0:12 / 0:40</span><span className="v-ed__ctrls"><Icon name="arrowLeft" size={12} /><Icon name="play" size={12} /><Icon name="arrowRight" size={12} /></span><span className="v-ed__zoom"><i /></span></div>
        <div className="v-ed__ruler">{Array.from({ length: 9 }, (_, i) => <span key={i}>{i * 5}s</span>)}</div>
        <div className="v-ed__track"><span>Captions</span><div className="v-ed__lane">{WORDS.map((w, i) => <i key={i} className="cap">{w}</i>)}</div></div>
        <div className="v-ed__track"><span>Graphics</span><div className="v-ed__lane v-ed__lane--abs">{GRAPHICS.map((g) => <i key={g.label} className="gfx" style={{ left: `${g.at}%`, width: `${g.w}%` }}>{g.label}</i>)}</div></div>
        <div className="v-ed__track"><span>Video</span><div className="v-ed__lane">{Array.from({ length: 18 }, (_, i) => <i key={i} className={`vid tone-${'abcdef'[i % 6]}`} />)}</div></div>
        <div className="v-ed__track"><span>Voice</span><div className="v-ed__lane"><i className="voice" /></div></div>
        <div className="v-ed__track"><span>Music</span><div className="v-ed__lane"><i className="music">calm-piano.mp3</i></div></div>
        <span className="v-ed__head" aria-hidden="true" />
      </div>
    </div>
  );
}
