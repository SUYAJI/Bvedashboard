import { useEffect, useState } from 'react';
import { BlueOrb } from '../stage/BlueOrb.tsx';

const KEY = 'bluevoice.splash';

export function useSplash() {
  const [show, setShow] = useState(() => {
    try {
      return sessionStorage.getItem(KEY) !== '1';
    } catch {
      return true;
    }
  });
  const dismiss = () => {
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {
      /* ignore */
    }
    setShow(false);
  };
  return { show, dismiss };
}

export function Splash({ onDone }: { onDone: () => void }) {
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    const t = setTimeout(onDone, reduced ? 1200 : 3200);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') onDone();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [onDone, reduced]);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Blue Voice"
      className="night fixed inset-0 z-[100] flex items-center justify-center"
    >
      <div className="flex max-w-md flex-col items-center px-6 text-center">
        <div className="splash-orb">
          <BlueOrb size={110} speaking={!reduced} />
        </div>
        <h1 className="splash-in mt-8 text-white" style={{ animationDelay: '350ms' }}>
          Blue Voice
        </h1>
        <p
          className="splash-in mt-3 text-[1.1rem]"
          style={{ animationDelay: '600ms', color: 'rgba(232,235,241,0.75)' }}
        >
          A cooperative community network, simulated in an invented Portland.
        </p>
        <button
          className="btn-light splash-in"
          style={{ animationDelay: '900ms', marginTop: 28 }}
          onClick={onDone}
          autoFocus
        >
          Begin
        </button>
      </div>
    </div>
  );
}
