import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Toaster, toast } from 'sonner';
import { useSim, getState } from '../sim/store.ts';
import { BluePanel } from './BluePanel.tsx';
import { Splash, useSplash } from './Splash.tsx';
import { Orb } from './ui.tsx';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/portland', label: 'Portland' },
  { to: '/projects', label: 'Projects' },
  { to: '/exchange', label: 'Exchange' },
  { to: '/learn', label: 'Learn' },
  { to: '/you', label: 'You' },
];

export function Shell() {
  const { world, dispatch } = useSim();
  const { show, dismiss } = useSplash();
  const [blueOpen, setBlueOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setBlueOpen(false);
  }, [location.pathname]);

  const advance = useCallback(() => {
    const before = world.week;
    dispatch({ type: 'advance-week' });
    // The store has already replaced the world; read the fresh log through a microtask.
    queueMicrotask(() => {
      const w = getState().world;
      const started = w.log.filter((l) => l.week === before + 1 && l.kind === 'project' && /started|complete/.test(l.text)).map((l) => l.text);
      toast(`Week ${before + 2}`, {
        description: started.length ? started.join(' ') : 'A week passed. Your home page shows what moved.',
        action: { label: 'See what changed', onClick: () => navigate('/') },
      });
    });
  }, [dispatch, navigate, world.week]);

  return (
    <div className="min-h-dvh">
      {show && <Splash onDone={dismiss} />}
      <header className="sticky top-0 z-40 border-b border-rule bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-2 md:px-6">
          <NavLink to="/" className="flex items-center gap-2 font-display text-[1.15rem] font-bold tracking-tight">
            <Orb size={22} live={false} />
            Blue Voice
          </NavLink>
          <nav aria-label="Main" className="ml-4 hidden items-center gap-0.5 md:flex">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className="nav-link">
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden font-display text-[0.95rem] text-ink-2 sm:inline">Week {world.week + 1}</span>
            <button className="btn-secondary" onClick={advance} disabled={!world.player} title={world.player ? 'Let a week pass in the simulation' : 'Arrive first'}>
              Advance a week
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-8 px-4 py-6 md:px-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:py-8">
        <div className="hidden lg:block">
          <div className="sticky top-[72px] max-h-[calc(100dvh-90px)] overflow-y-auto pr-2">
            <BluePanel />
          </div>
        </div>
        <main id="main-content" className="min-w-0 pb-24 lg:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile: Blue button and bottom navigation */}
      <button
        className="fixed bottom-[72px] right-4 z-40 flex items-center gap-2 rounded-full bg-card py-1.5 pl-1.5 pr-3 font-display text-[0.95rem] font-semibold shadow-lg ring-1 ring-rule lg:hidden"
        onClick={() => setBlueOpen(true)}
        aria-haspopup="dialog"
      >
        <Orb size={30} /> Blue
      </button>
      {blueOpen && (
        <div role="dialog" aria-modal="true" aria-label="Blue" className="fixed inset-0 z-50 flex items-end bg-ink/30 lg:hidden" onClick={() => setBlueOpen(false)}>
          <div className="max-h-[85dvh] w-full overflow-y-auto rounded-t-[20px] bg-paper p-5 pb-8" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex justify-end">
              <button className="btn-quiet" onClick={() => setBlueOpen(false)}>
                Close
              </button>
            </div>
            <BluePanel compact onNavigate={() => setBlueOpen(false)} />
          </div>
        </div>
      )}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-rule bg-paper/95 backdrop-blur md:hidden">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `py-2.5 text-center font-display text-[0.78rem] ${isActive ? 'font-semibold text-ink' : 'text-ink-3'}`}>
            {n.label}
          </NavLink>
        ))}
      </nav>
      <Toaster position="top-center" toastOptions={{ className: 'font-body', style: { background: '#fff', color: '#1f2b29', border: '1px solid #cfd7d5' } }} />
    </div>
  );
}
