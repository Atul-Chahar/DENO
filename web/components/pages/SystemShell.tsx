import type { ReactNode } from 'react';
import { BrandMark } from '@/components/v2/Chrome';
import { BRAND } from '@/lib/v2/content';

/** Frame for the system pages (reset, confirmed, takedown, 404): brand left, one way back right. */
export function SystemShell({ children, back = { href: '/', label: '← BACK TO SITE' } }: { children: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="dv-shell">
      <div className="dv-frame">
        <div className="dv-top">
          <a href="/" className="dv-brand">
            <BrandMark size={22} id="b6" />
            <span className="dv-brand-word" style={{ fontFamily: "inherit", fontStyle: "normal", fontWeight: 600, letterSpacing: "-0.02em" }}>{BRAND}</span>
          </a>
          <a href={back.href} className="dv-back">{back.label}</a>
        </div>
        {children}
      </div>
    </div>
  );
}
