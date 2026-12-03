'use client';

import { useState, useSyncExternalStore } from 'react';

/** A dark code line with a Copy button (after OrionEdits' install card). */
export function CopyCode({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      window.setTimeout(() => setDone(false), 1600);
    } catch {
      /* clipboard blocked: the text is selectable */
    }
  }
  return (
    <div className="v-code">
      <code aria-label={label}>{text}</code>
      <button type="button" className="v-code__btn" onClick={copy} aria-label={`Copy: ${label}`}>
        {done ? 'Copied' : 'Copy'}
      </button>
      <span className="v-sr" aria-live="polite">{done ? 'Copied to the clipboard' : ''}</span>
    </div>
  );
}

const isWindows = () => /win/i.test(navigator.platform || navigator.userAgent);
const noop = () => () => {};

/** Mac / Linux vs Windows one-liner. Starts on the visitor's own system; the server renders Mac. */
export function OsInstall({ sh, ps1 }: { sh: string; ps1: string }) {
  const detected = useSyncExternalStore(noop, () => (isWindows() ? 'win' : 'mac'), () => 'mac');
  const [picked, setPicked] = useState<'mac' | 'win' | null>(null);
  const os = picked ?? detected;
  return (
    <div className="v-os">
      <div className="v-os__tabs" role="tablist" aria-label="Your computer">
        <button type="button" role="tab" aria-selected={os === 'mac'} className={os === 'mac' ? 'is-on' : ''} onClick={() => setPicked('mac')}>Mac or Linux</button>
        <button type="button" role="tab" aria-selected={os === 'win'} className={os === 'win' ? 'is-on' : ''} onClick={() => setPicked('win')}>Windows</button>
      </div>
      <p className="v-inst__hint">{os === 'win' ? 'Or run it yourself in PowerShell:' : 'Or run it yourself in Terminal:'}</p>
      {os === 'win' ? <CopyCode text={ps1} label="PowerShell install command" /> : <CopyCode text={sh} label="Terminal install command" />}
    </div>
  );
}
