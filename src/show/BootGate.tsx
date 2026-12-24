// Plays the boot sequence on the first visit of a browser session, then shows what it wraps.
import { useCallback, useState, type ReactNode } from 'react';
import { Boot } from '../features/boot/Boot.tsx';
import './show.css';

const BOOTED = 'bluevoice.booted';

function hasBooted() {
  try {
    return sessionStorage.getItem(BOOTED) === '1';
  } catch {
    return false;
  }
}

export function BootGate({ children }: { children: ReactNode }) {
  const [booted, setBooted] = useState(hasBooted);
  const finish = useCallback(() => {
    try {
      sessionStorage.setItem(BOOTED, '1');
    } catch {
      /* storage unavailable: the boot plays again next load */
    }
    setBooted(true);
  }, []);

  if (booted) return children;
  return (
    <div className="bv">
      <Boot onDone={finish} />
    </div>
  );
}
