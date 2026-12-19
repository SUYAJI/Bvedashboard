import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Toaster, toast } from 'sonner';
import { useSim, getState, dispatchMany } from '../sim/store.ts';
import type { Action } from '../sim/types.ts';
import { BluePanel } from './BluePanel.tsx';
import { Splash, useSplash } from './Splash.tsx';
import { Orb } from './ui.tsx';
import { BlueOrb } from '../stage/BlueOrb.tsx';
import { weekLabel } from '../sim/calendar.ts';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/portland', label: 'Portland' },
  { to: '/places', label: 'Places' },
  { to: '/economy', label: 'Economy' },
  { to: '/exchange', label: 'Exchange' },
  { to: '/learn', label: 'Learn' },
  { to: '/inside', label: 'Inside' },
  { to: '/you', label: 'You' },
];
/** The bottom bar on phones has room for six; "You" moves to the header there. */
// The bottom bar holds six: Inside is reached from Home, Learn and the header on phones.
const MOBILE_NAV = NAV.filter((n) => n.to !== '/you' && n.to !== '/inside');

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
          location.pathname === '/' ? undefined : { label: 'What changed', onClick: () => navigate('/') },
      });
    },
    [location.pathname, navigate],
  );

  return (
    <div className={`min-h-dvh ${stage ? 'shell-night' : ''}`}>
      {show && <Splash onDone={dismiss} />}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur ${stage ? 'border-white/10 bg-[#0b0e14]/80' : 'border-rule bg-paper/92'}`}
      >
        <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-2 md:px-6">
          <NavLink
            to="/"
            className="flex items-center gap-2 whitespace-nowrap font-display text-[1.12rem] font-bold tracking-tight"
          >
            {stage ? <BlueOrb size={22} /> : <Orb size={22} live={false} />}
            Blue Voice
          </NavLink>
          <nav aria-label="Main" className="ml-4 hidden items-center gap-0.5 md:flex">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className="nav-link relative">
                {n.label}
                {n.to === '/' && inbox > 0 && (
                  <span
                    className="absolute -right-0.5 top-0.5 h-2 w-2 rounded-full bg-blue"
                    aria-label={`${inbox} waiting`}
                  />
                )}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {world.player && (
              <span className="hidden font-display text-[0.95rem] text-ink-2 sm:inline">
                Week {world.week + 1} &middot; {weekLabel(world.week)}
              </span>
            )}
            <NavLink to="/you" className="nav-link md:hidden" aria-label="You">
              You
            </NavLink>
            {stage && (
              <>
                <button
                  className="stage-blue-btn flex whitespace-nowrap"
                  onClick={() => setBlueOpen(true)}
                  aria-haspopup="dialog"
                  aria-label="Ask Blue"
                >
                  <BlueOrb size={22} /> <span className="hidden sm:max-md:inline lg:inline">Ask Blue</span>
                </button>
                <NavLink to="/arrive" className="stage-arrive hidden whitespace-nowrap lg:inline-flex">
                  Arrive in Portland
                </NavLink>
              </>
            )}
            <div
              className={`flex overflow-hidden rounded-full border border-ink/30 ${world.player ? '' : 'hidden'}`}
            >
              <button
                className="px-3.5 py-2 font-display text-[0.92rem] font-semibold hover:bg-paper-2 disabled:opacity-40"
                onClick={() => advance(1)}
                disabled={!world.player}
                title={world.player ? 'Let a week pass' : 'Arrive first'}
              >
                Next week
              </button>
              <button
                className="border-l border-ink/30 px-3 py-2 font-display text-[0.92rem] font-semibold hover:bg-paper-2 disabled:opacity-40"
                onClick={() => advance(4)}
                disabled={!world.player}
                title="Let four weeks pass"
                aria-label="Advance four weeks"
              >
                +4
              </button>
            </div>
          </div>
        </div>
      </header>

      {bleed ? (
        <main id="main-content" className="min-w-0 pb-24 md:pb-0">
          <Outlet />
        </main>
      ) : (
        <div
          className={`mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-4 py-6 md:px-6 lg:py-9 ${stage ? '' : 'lg:grid-cols-[260px_minmax(0,1fr)]'}`}
        >
          {!stage && (
            <div className="hidden lg:block">
              <div className="sticky top-[76px] max-h-[calc(100dvh-96px)] overflow-y-auto pb-6 pr-1">
                <BluePanel />
              </div>
            </div>
          )}
          <main id="main-content" className="min-w-0 pb-28 lg:pb-12">
            <Outlet />
          </main>
        </div>
      )}

      <button
        className={`fixed bottom-[70px] right-4 z-40 items-center gap-2 rounded-full bg-card py-1.5 pl-1.5 pr-3.5 font-display text-[0.95rem] font-semibold shadow-lg ring-1 ring-rule lg:hidden ${stage ? 'hidden' : 'flex'}`}
        onClick={() => setBlueOpen(true)}
        aria-haspopup="dialog"
      >
        <Orb size={28} /> Ask Blue
      </button>
      {blueOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Blue"
          className={`fixed inset-0 z-50 flex items-end bg-ink/40 lg:items-stretch lg:justify-end ${stage ? '' : 'lg:hidden'}`}
          onClick={() => setBlueOpen(false)}
        >
          <div
            className="blue-sheet max-h-[85dvh] w-full overflow-y-auto rounded-t-[20px] bg-paper p-5 pb-8 lg:max-h-none lg:w-[380px] lg:rounded-none lg:pt-6"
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
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-rule bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {MOBILE_NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) =>
              `relative py-3 text-center font-display text-[0.8rem] ${isActive ? 'font-semibold text-ink' : 'text-ink-3'}`
            }
          >
            {n.label}
            {n.to === '/' && inbox > 0 && (
              <span className="absolute right-[22%] top-2 h-2 w-2 rounded-full bg-blue" />
            )}
          </NavLink>
        ))}
      </nav>
      <Toaster
        position="top-center"
        toastOptions={{
          className: 'font-body',
          style: { background: '#fff', color: '#121416', border: '1px solid #d9dad6' },
        }}
      />
    </div>
  );
}
