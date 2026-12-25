// The console: the whole system at night, for the people who look after it. Seven areas share one
// living map of the city and one line of time.
import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { TopBar } from '../../identity/TopBar.tsx';
import { usePage } from '../../show/live.ts';
import { LiveBar } from '../studio/LiveBar.tsx';
import { AREAS, type AreaId } from './areas.ts';
import { Academy } from './panels/Academy.tsx';
import { Analytics } from './panels/Analytics.tsx';
import { Communities } from './panels/Communities.tsx';
import { Economics } from './panels/Economics.tsx';
import { Layers } from './panels/Layers.tsx';
import { Overview } from './panels/Overview.tsx';
import type { PanelProps, Part } from './panels/panels.ts';
import { Settings } from './panels/Settings.tsx';
import { StageView } from './StageView.tsx';
import { time } from './time.ts';
import { Timeline } from './Timeline.tsx';
import '../portals/portal-page.css';
import './console.css';

const PANELS: Record<AreaId, ComponentType<PanelProps>> = {
  overview: Overview,
  layers: Layers,
  communities: Communities,
  economics: Economics,
  academy: Academy,
  analytics: Analytics,
  settings: Settings,
};

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Console() {
  const { pathname, search } = useLocation();
  const area = AREAS.find(({ to }) => to === pathname.replace(/\/$/, ''));
  const [away, setAway] = useState<Part[]>([]);
  // Taking something away belongs to Economics. The other areas show the cycle as it is.
  const without = useMemo(() => (area?.id === 'economics' ? away : []), [area?.id, away]);
  const data = usePage({ name: 'console', without });
  const weeks = data?.without?.weeks ?? data?.weeks;
  const panel = useRef<HTMLElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLElement>(null);
  const begun = useRef(false);

  useEffect(() => {
    if (area) document.title = `${area.label} · Console · CACOON`;
  }, [area]);

  // On a narrow window the areas are a strip that scrolls, and the one being shown stays in sight.
  useEffect(() => {
    const strip = side.current;
    const on = strip?.querySelector('[aria-current]')?.getBoundingClientRect();
    if (!strip || !on) return;
    const box = strip.getBoundingClientRect();
    strip.scrollLeft += on.left + on.width / 2 - box.left - box.width / 2;
  }, [area?.id]);

  // The first time it opens, the cycle plays from today. Without motion it opens on the last day.
  const ready = Boolean(data);
  useEffect(() => {
    if (!ready || begun.current) return;
    begun.current = true;
    if (reduced() || new URLSearchParams(search).has('hold')) time.go(90);
    else {
      time.go(data!.today);
      time.play();
    }
    return () => undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only once, when there is something to play
  }, [ready]);
  useEffect(() => time.pause, []);

  if (!area) return <Navigate to="/console" replace />;
  const Panel = PANELS[area.id];

  return (
    <div className={`cc cc-night po co is-${area.id}`}>
      <StageView area={area.id} data={data} weeks={weeks} panel={panel} foot={foot} side={side}>
        <TopBar tone="night" current="console" />
        <LiveBar tone="night" />
        <main className="po-body co-body" id="main-content">
          <nav ref={side} className="co-areas cc-glass" aria-label="Console">
            {AREAS.map(({ id, label, to }) => (
              <Link key={id} to={to} aria-current={id === area.id ? 'page' : undefined}>
                {label}
              </Link>
            ))}
          </nav>
          <article ref={panel} className="co-panel" key={area.id}>
            <h1>{area.title}</h1>
            {data && weeks && <Panel data={data} weeks={weeks} without={away} setWithout={setAway} />}
          </article>
          {area.id !== 'settings' && (
            <div ref={foot} className="co-foot cc-glass">
              {data && weeks && <Timeline data={data} weeks={weeks} />}
            </div>
          )}
        </main>
      </StageView>
    </div>
  );
}
