// The frame every portal shares: its photograph, the bars across the top, and the page's name.
import { useEffect, type ReactNode } from 'react';
import { Ground } from '../../identity/Ground.tsx';
import { TopBar } from '../../identity/TopBar.tsx';
import { LiveBar } from '../studio/LiveBar.tsx';
import { portalOf, type PortalId } from './portals.ts';
import '../../identity/identity.css';
import './portal-page.css';

interface PortalPageProps {
  portal: PortalId;
  /** The name in the window's title, when it is not the portal's own. */
  title?: string;
  tone?: 'day' | 'night';
  className: string;
  /** What the page stands on, when it is not the portal's photograph. */
  ground?: ReactNode;
  children: ReactNode;
}

export function PortalPage({ portal, title, tone = 'day', className, ground, children }: PortalPageProps) {
  const { label, lens, ground: photo } = portalOf(portal);
  const name = title ?? label;

  useEffect(() => {
    document.title = `${name} · CACOON`;
  }, [name]);

  return (
    <div className={`cc cc-${tone} po ${className}`}>
      {ground ?? <Ground src={photo} first={lens} />}
      <TopBar tone={tone} current="portals" />
      <LiveBar tone={tone} />
      <main className="po-body" id="main-content">
        {children}
      </main>
    </div>
  );
}
