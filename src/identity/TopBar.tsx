// The bar across the top of every area on the new identity: the mark, where you can go, the
// member's own Blueprint and their credit balance. Portals opens all eight over the screen, and the
// console shows the whole system.
import { lazy, Suspense, useLayoutEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { arrived } from '../features/portals/arrival.ts';
import { openTrace } from '../features/trace/store.ts';
import { useView } from '../show/live.ts';
import { Icon, type IconName } from './Icon.tsx';
import { Lockup } from './Marks.tsx';
import './identity.css';

const AREAS: Array<{ id: 'home' | 'learn'; label: string; to: string; icon: IconName }> = [
  { id: 'home', label: 'Home', to: '/', icon: 'home' },
  { id: 'learn', label: 'Learn', to: '/learn', icon: 'learn' },
];

type Area = 'home' | 'learn' | 'portals' | 'console' | 'me';

const PortalsPanel = lazy(() => import('../features/portals/PortalsPanel.tsx'));

export function TopBar({ tone, current }: { tone: 'day' | 'night'; current: Area | null }) {
  const view = useView();
  const [choosing, setChoosing] = useState(false);
  const glass = tone === 'day' ? 'cc-glass-thin' : 'cc-glass';
  useLayoutEffect(arrived, []);

  return (
    <header className="cc-top">
      <Link to="/" className={`cc-top-brand ${glass}`} aria-label="CACOON, home">
        <Lockup />
      </Link>
      <nav className={`cc-top-nav ${glass}`} aria-label="Main">
        {AREAS.map((area) => (
          <Link
            key={area.id}
            className={`cc-pill ${area.id === current ? 'is-on' : 'is-bare'}`}
            to={area.to}
            aria-current={area.id === current ? 'true' : undefined}
          >
            <Icon name={area.icon} />
            {area.label}
          </Link>
        ))}
        <button
          type="button"
          className={`cc-pill ${current === 'portals' ? 'is-on' : 'is-bare'}`}
          aria-haspopup="dialog"
          aria-expanded={choosing}
          onClick={() => setChoosing(true)}
        >
          <Icon name="portals" />
          Portals
        </button>
        <Link
          className={`cc-pill ${current === 'console' ? 'is-on' : 'is-bare'}`}
          to="/console"
          aria-current={current === 'console' ? 'true' : undefined}
        >
          <Icon name="console" />
          Console
        </Link>
      </nav>
      <div className="cc-top-you">
        <Link
          to="/me"
          className={`cc-top-me ${glass}`}
          aria-current={current === 'me' ? 'true' : undefined}
          aria-label="Your Blueprint DNA"
        >
          <Icon name="blueprint" />
          <span>Blueprint</span>
        </Link>
        <button
          type="button"
          className={`cc-top-credits ${glass}`}
          onClick={() => openTrace('credits')}
          aria-haspopup="dialog"
          title="Under the surface of your credits"
        >
          <span aria-live="polite">
            {view ? (
              <b>{view.member.credits}</b>
            ) : (
              <span className="cc-wait" role="img" aria-label="Counting your" />
            )}{' '}
            credits
          </span>
        </button>
      </div>
      {choosing && (
        <Suspense fallback={null}>
          <PortalsPanel onClose={() => setChoosing(false)} />
        </Suspense>
      )}
    </header>
  );
}
