// The bar across the top of every area on the new identity: the mark, where you can go, and the
// member's credit balance.
import { Link } from 'react-router-dom';
import { openTrace } from '../features/trace/store.ts';
import { useView } from '../show/live.ts';
import { Icon, type IconName } from './Icon.tsx';
import { Lockup } from './Marks.tsx';
import './identity.css';

const AREAS: Array<{ id: 'home' | 'academy'; label: string; to: string; icon: IconName }> = [
  { id: 'home', label: 'Home', to: '/', icon: 'home' },
  { id: 'academy', label: 'Academy', to: '/academy', icon: 'academy' },
];

export function TopBar({ tone, current }: { tone: 'day' | 'night'; current: 'home' | 'academy' | null }) {
  const view = useView();
  const glass = tone === 'day' ? 'cc-glass-thin' : 'cc-glass';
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
      </nav>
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
    </header>
  );
}
