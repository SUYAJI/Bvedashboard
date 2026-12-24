import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Toaster, toast } from 'sonner';
import { useSim, getState, dispatchMany } from '../sim/store.ts';
import type { Action } from '../sim/types.ts';
import { BluePanel } from './BluePanel.tsx';
import { Splash, useSplash } from './Splash.tsx';
import { Home, GraduationCap, ArrowLeftRight, Map as MapIcon, User } from 'lucide-react';
import { BlueOrb } from '../stage/BlueOrb.tsx';
import { weekLabel } from '../sim/calendar.ts';

const NAV = [
  { to: '/', label: 'Network', icon: Home, on: (p: string) => p === '/' },
  {
    to: '/learn',
    label: 'Academy',
    icon: GraduationCap,
    on: (p: string) => /^\/(learn|listen|journey)/.test(p),
  },
  {
    to: '/exchange',
    label: 'Marketplace',
    icon: ArrowLeftRight,
    on: (p: string) => /^\/(exchange|places|people|match)/.test(p),
  },
  {
    to: '/portland',
    label: 'Explore',
    icon: MapIcon,
    on: (p: string) => /^\/(portland|economy|sim)/.test(p),
  },
  { to: '/you', label: 'Me', icon: User, on: (p: string) => /^\/(you|inside|arrive)/.test(p) },
];
// The five tabs are the 2023 CACOON MVP's: Home, Academy, Marketplace, Explore, Me.
const SUBNAV: Array<{
  on: (p: string) => boolean;
  links: Array<{ to: string; label: string; end?: boolean; player?: boolean }>;
}> = [
  {
    on: NAV[1].on,
    links: [
      { to: '/learn', label: 'Lessons and games', end: true },
      { to: '/listen', label: 'Episode' },
      { to: '/journey', label: 'Guided round' },
      { to: '/learn/model', label: 'The model' },
    ],
  },
  {
    on: NAV[2].on,
    links: [
      { to: '/match', label: 'Blue\u2019s matches', player: true },
      { to: '/exchange', label: 'Asks and offers' },
      { to: '/places', label: 'Places' },
    ],
  },
  {
    on: NAV[3].on,
    links: [
      { to: '/portland', label: 'Portland' },
      { to: '/sim', label: 'This week' },
      { to: '/economy', label: 'Economy' },
    ],
  },
  {
    on: NAV[4].on,
    links: [
      { to: '/you', label: 'Blueprint DNA' },
      { to: '/inside', label: 'How it works' },
    ],
  },
];
// Pages where Blue already leads the page, so the side panel would repeat it.
const BLUE_LED = /^\/(sim$|arrive|match|listen|journey|welcome|portland|inside)/;

export function Shell() {
  const { world } = useSim();
  const { show, dismiss } = useSplash();
  const [blueOpen, setBlueOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const me = world.player?.personId;
  // Stage pages run the night model edge to edge; reading pages keep the paper.
  const stage = location.pathname === '/' && !world.player;
  const bleed = stage;
  const inbox = me ? world.proposals.filter((p) => p.toId === me && p.status === 'pending').length : 0;

  useEffect(() => {
    setBlueOpen(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  const advance = useCallback(
    (n: number) => {
      const before = getState().world.week;
      dispatchMany(Array.from({ length: n }, () => ({ type: 'advance-week' }) as Action));
      const w = getState().world;
      const key = w.log.filter(
        (l) =>
          l.week > before &&
          (l.kind === 'project' || l.kind === 'effect') &&
          /opened|finished|started|proposed|offered|moved into|paused|reached|Cooperation Fund|cannot pay/.test(
            l.text,
          ),
      );
      const mine = w.log.filter(
        (l) => l.week > before && l.kind === 'you' && /vouched|proposal|invited|moved/.test(l.text),
      );
      const lines = [...mine, ...key].slice(0, 3).map((l) => l.text);
      toast(n === 1 ? `Week ${w.week + 1}` : `Weeks ${before + 2} to ${w.week + 1}`, {
        description: lines.length ? lines.join(' ') : 'Your home page shows what moved.',
        action:
          location.pathname === '/sim'
            ? undefined
            : { label: 'What changed', onClick: () => navigate('/sim') },
      });
    },
    [location.pathname, navigate],
  );

  const path = location.pathname;
  const sub = SUBNAV.find((x) => x.on(path));
  const sideBlue = !bleed && !BLUE_LED.test(path);
  const weekCtl = world.player && (
    <div className="flex overflow-hidden rounded-full border border-rule">
      <button
        className="flex-1 whitespace-nowrap px-3.5 py-2 text-[0.9rem] font-semibold hover:bg-paper-2"
        onClick={() => advance(1)}
        title="Let a week pass"
      >
        Next week
      </button>
      <button
        className="border-l border-rule px-3 py-2 text-[0.9rem] font-semibold hover:bg-paper-2"
        onClick={() => advance(4)}
        title="Let four weeks pass"
        aria-label="Advance four weeks"
      >
        +4
      </button>
    </div>
  );

  return (
    <div className="min-h-dvh">
      {show && <Splash onDone={dismiss} />}

      {/* Desktop rail */}
      <aside className="rail fixed inset-y-0 left-0 z-40 hidden w-[232px] flex-col border-r border-rule bg-paper px-4 py-6 lg:flex">
        <NavLink to="/" className="wordmark px-2 text-[1.35rem] font-semibold tracking-tight">
          Blue Voice
        </NavLink>
        <button className="blue-pill mt-6" onClick={() => setBlueOpen(true)} aria-haspopup="dialog">
          <BlueOrb size={34} />
          <span className="text-left leading-tight">
            <span className="block text-[0.95rem] font-semibold text-ink">Blue</span>
            <span className="block text-[0.78rem] text-ink-3">Ask about anything here</span>
          </span>
        </button>
        <nav aria-label="Main" className="mt-6 flex flex-col gap-1">
          {NAV.map((n) => {
            const active = n.on(path);
            return (
              <NavLink
                key={n.to}
                to={n.to}
                aria-current={active ? 'page' : undefined}
                className={`rail-link ${active ? 'is-on' : ''}`}
              >
                <n.icon size={18} strokeWidth={1.75} aria-hidden />
                {n.label}
                {n.to === '/' && inbox > 0 && (
                  <span className="ml-auto h-2 w-2 rounded-full bg-blue" aria-label={`${inbox} waiting`} />
                )}
              </NavLink>
            );
          })}
        </nav>
        <div className="mt-auto flex flex-col gap-3">
          {world.player ? (
            <>
              <div className="px-2 text-[0.85rem] text-ink-3">
                Week {world.week + 1} &middot; {weekLabel(world.week)}
              </div>
              {weekCtl}
            </>
          ) : (
            <NavLink to="/arrive" className="btn-primary">
              Start with Blue
            </NavLink>
          )}
          <p className="px-2 text-[0.75rem] leading-snug text-ink-3">
            Portland here is a simulation. Every neighbor is invented.
          </p>
        </div>
      </aside>

      {/* Phone and tablet header */}
      <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-rule bg-paper/90 px-4 py-2.5 backdrop-blur lg:hidden">
        <NavLink to="/" className="wordmark text-[1.15rem] font-semibold tracking-tight">
          Blue Voice
        </NavLink>
        <div className="ml-auto flex items-center gap-2">
          {world.player ? (
            <button
              className="rounded-full border border-rule px-3 py-1.5 text-[0.85rem] font-semibold"
              onClick={() => advance(1)}
              title="Let a week pass"
            >
              Week {world.week + 1} &rarr;
            </button>
          ) : (
            path !== '/arrive' && (
              <NavLink to="/arrive" className="btn-primary !min-h-[36px] !px-3.5 !py-1.5 !text-[0.85rem]">
                Start
              </NavLink>
            )
          )}
          <button
            className="flex h-10 w-10 items-center justify-center rounded-full"
            onClick={() => setBlueOpen(true)}
            aria-haspopup="dialog"
            aria-label="Ask Blue"
          >
            <BlueOrb size={30} />
          </button>
        </div>
      </header>

      <div className="lg:pl-[232px]">
        {sub && !bleed && path !== '/arrive' && (
          <nav
            aria-label="Section"
            className="subnav sticky top-[57px] z-30 flex gap-1 overflow-x-auto border-b border-rule bg-paper/90 px-4 py-2 backdrop-blur lg:top-0 lg:px-10"
          >
            {sub.links
              .filter((l) => !l.player || world.player)
              .map((l) => (
                <NavLink key={l.to} to={l.to} end={l.end} className="nav-link whitespace-nowrap">
                  {l.label}
                </NavLink>
              ))}
          </nav>
        )}
        {bleed ? (
          <main id="main-content" className="min-w-0 pb-24 lg:pb-0">
            <Outlet />
          </main>
        ) : (
          <div
            className={`mx-auto grid max-w-[1320px] grid-cols-1 gap-10 px-4 py-6 md:px-8 lg:px-10 lg:py-9 ${sideBlue ? 'xl:grid-cols-[minmax(0,1fr)_288px]' : ''}`}
          >
            <main id="main-content" className="min-w-0 pb-28 lg:pb-12">
              <Outlet />
            </main>
            {sideBlue && (
              <div className="hidden xl:block">
                <div className="sticky top-[72px] max-h-[calc(100dvh-96px)] overflow-y-auto rounded-[var(--radius-panel)] border border-rule bg-card p-5">
                  <BluePanel />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {blueOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Blue"
          className="fixed inset-0 z-50 flex items-end bg-black/60 lg:items-stretch lg:justify-end"
          onClick={() => setBlueOpen(false)}
        >
          <div
            className="blue-sheet max-h-[85dvh] w-full overflow-y-auto rounded-t-[20px] border-rule bg-card p-5 pb-8 lg:max-h-none lg:w-[400px] lg:rounded-none lg:border-l lg:pt-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex justify-end">
              <button className="btn-quiet" onClick={() => setBlueOpen(false)}>
                Close
              </button>
            </div>
            <BluePanel onNavigate={() => setBlueOpen(false)} />
          </div>
        </div>
      )}

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-rule bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        {NAV.map((n) => {
          const active = n.on(path);
          return (
            <NavLink
              key={n.to}
              to={n.to}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center gap-1 py-2.5 text-[0.72rem] ${active ? 'font-semibold text-blue' : 'text-ink-3'}`}
            >
              <n.icon size={20} strokeWidth={1.75} aria-hidden />
              {n.label}
              {n.to === '/' && inbox > 0 && (
                <span className="absolute right-[28%] top-2 h-2 w-2 rounded-full bg-blue" />
              )}
            </NavLink>
          );
        })}
      </nav>
      <Toaster
        position="top-center"
        toastOptions={{
          className: 'font-body',
          style: { background: '#161c27', color: '#f4f6fa', border: '1px solid #252d3a' },
        }}
      />
    </div>
  );
}
