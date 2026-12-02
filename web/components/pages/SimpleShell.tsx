import type { ReactNode } from 'react';
import { BrandMark } from '@/components/v2/Chrome';
import { BRAND } from '@/lib/v2/content';

/** Workspace chrome for standalone pages (account, legal, takedown), same classes as the workspace. */
export function SimpleShell({ children }: { children: ReactNode }) {
  return (
    <div className="workspace-shell">
      <div className="workspace-frame">
        <header className="workspace-topbar">
          <a href="/" className="brand brand--sm">
            <BrandMark size={22} id="b5" />
            <span className="brand__word" style={{ fontFamily: "inherit", fontStyle: "normal", fontWeight: 600, letterSpacing: "-0.02em" }}>{BRAND}</span>
          </a>
          <nav className="nav-tabs">
            <a className="nav-tab" href="/app/home">Home</a>
            <a className="nav-tab" href="/app/account">Account</a>
            <a className="nav-tab" href="/legal/privacy">Privacy</a>
            <a className="nav-tab" href="/legal/terms">Terms</a>
          </nav>
        </header>
        <main className="main-content">
          <section className="tab-pane active">{children}</section>
        </main>
      </div>
    </div>
  );
}
