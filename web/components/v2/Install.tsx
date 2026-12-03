import { BRAND } from '@/lib/v2/content';
import { INSTALL_LINE, INSTALL_PS1, INSTALL_SH, MCP_ADD, MCP_URL } from '@/lib/site';
import { CopyCode, OsInstall } from './CopyCode';
import { Doodle } from './Doodle';
import { Icon, Logo } from './icons';

/** Skills the deno-studio plugin adds (plugin/skills), one command each in Claude Code. */
const SKILLS = ['video', 'research', 'clone', 'captions', 'footage', 'voice', 'sound', 'stills', 'posts', 'review'];

/**
 * "Add it to Claude" (after OrionEdits' install steps). Free to install for everyone, no card: the commands are
 * public so a visitor can be making a draft in two minutes. Paying only removes the end card on finals.
 */
export function Install() {
  return (
    <section id="install" className="v-section v-section--tint" aria-labelledby="install-title">
      <div className="v-wrap">
        <div className="v-head">
          <span className="v-inst__badge"><Logo name="claude" size={22} />Add it to Claude</span>
          <h2 id="install-title" className="v-h2">Paste one line.<br /><span className="v-soft">Claude sets up the rest.</span></h2>
          <p className="v-lead">Free to install, no card. {BRAND} adds itself to Claude Code: the MCP server, ten video skills and a small studio command that renders on your computer.</p>
        </div>

        <div className="v-inst">
          <Doodle name="arrow" size={120} className="v-inst__arrow" />
          <ol className="v-inst__steps">
            <li className="v-inst__step">
              <span className="v-inst__n">1</span>
              <div>
                <h3 className="v-inst__title">Paste this into Claude Code</h3>
                <p>Claude reads the steps and runs them for you. It asks before every command.</p>
                <CopyCode text={INSTALL_LINE} label="Install line for Claude Code" />
                <OsInstall sh={INSTALL_SH} ps1={INSTALL_PS1} />
              </div>
            </li>

            <li className="v-inst__step">
              <span className="v-inst__n">2</span>
              <div>
                <h3 className="v-inst__title">It connects itself</h3>
                <p>Start a new chat in Claude Code, or quit and reopen it. Type <code className="v-kbd">/deno-studio</code> to see every skill.</p>
                <details className="v-inst__more">
                  <summary>Using Claude Desktop, Cursor or another app?</summary>
                  <p>In Claude Desktop: Settings, then Connectors, then Add custom connector. Name it {BRAND} and paste <code className="v-kbd">{MCP_URL}</code>. Every other app: <a href="/docs">step by step in the docs</a>.</p>
                  <p>Plugin didn&apos;t load in Claude Code? Paste this in your terminal, then start a new chat:</p>
                  <CopyCode text={MCP_ADD} label="Add the MCP server by hand" />
                </details>
              </div>
            </li>

            <li className="v-inst__step">
              <span className="v-inst__n">3</span>
              <div>
                <h3 className="v-inst__title">Sign in once, from Claude</h3>
                <p>The first time you ask for a video, Claude opens your browser. Continue with Google or email. A free account makes unlimited drafts.</p>
              </div>
            </li>

            <li className="v-inst__step">
              <span className="v-inst__n">4</span>
              <div>
                <h3 className="v-inst__title">Ask for a video</h3>
                <p>Give Claude your raw clip, a creator you like or just an idea, the way you would brief an editor.</p>
                <p className="v-inst__bubble">Find what is going viral in fitness, then turn ~/Desktop/take1.mov into one like it</p>
                <p className="v-inst__hint">The skills, one command each in Claude Code:</p>
                <ul className="v-inst__skills">
                  {SKILLS.map((s) => <li key={s}><code>/deno-studio:{s}</code></li>)}
                </ul>
              </div>
            </li>
          </ol>
        </div>

        <ul className="v-inst__checks">
          <li><Icon name="check" size={14} stroke={2.4} />Free to start, no card</li>
          <li><Icon name="check" size={14} stroke={2.4} />Renders on your computer</li>
          <li><Icon name="check" size={14} stroke={2.4} />Claude Code, Desktop or Cursor</li>
          <li><Icon name="check" size={14} stroke={2.4} />Mac, Windows and Linux</li>
        </ul>
      </div>
    </section>
  );
}
