'use client';

import { useEffect } from 'react';

const KEY = 'kinora-theme';

const apply = (dark: boolean) => {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
};

/**
 * Light / dark switch (after slideshow.sh's moon). Remembers the choice and follows the system until then.
 * The icon is picked in CSS from <html data-theme>, so no React state has to mirror the page.
 */
export function ThemeToggle() {
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(KEY); } catch { /* private mode */ }
    apply(saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches);
  }, []);

  function flip() {
    const dark = document.documentElement.dataset.theme !== 'dark';
    apply(dark);
    try { localStorage.setItem(KEY, dark ? 'dark' : 'light'); } catch { /* ignore */ }
  }

  return (
    <button type="button" className="v-theme" onClick={flip} aria-label="Switch between light and dark">
      <svg className="v-theme__moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" /></svg>
      <svg className="v-theme__sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></svg>
    </button>
  );
}
