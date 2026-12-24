// A wall clock for staged timelines. It counts seconds while running, stops when the tab is hidden
// or the caller pauses it, and never jumps: time away from the tab is not counted.
import { useCallback, useEffect, useRef, useState } from 'react';

export interface Clock {
  /** Seconds elapsed while running. */
  t: number;
  running: boolean;
  /** The time right now, to the millisecond, for stamping something the member just did. */
  now(): number;
  pause(): void;
  resume(): void;
  seek(to: number): void;
}

export function useClock({ startAt = 0, tick = 250 }: { startAt?: number; tick?: number } = {}): Clock {
  const [t, setT] = useState(startAt);
  const [running, setRunning] = useState(true);
  const base = useRef({ at: 0, t: startAt });

  useEffect(() => {
    if (!running) return;
    base.current = { at: performance.now(), t: base.current.t };
    const step = () => {
      if (document.hidden) {
        base.current.at = performance.now();
        return;
      }
      const now = performance.now();
      base.current = { at: now, t: base.current.t + (now - base.current.at) / 1000 };
      setT(base.current.t);
    };
    const id = window.setInterval(step, tick);
    return () => window.clearInterval(id);
  }, [running, tick]);

  const now = useCallback(
    () => (running ? base.current.t + (performance.now() - base.current.at) / 1000 : base.current.t),
    [running],
  );
  const pause = useCallback(() => setRunning(false), []);
  const resume = useCallback(() => setRunning(true), []);
  const seek = useCallback((to: number) => {
    base.current = { at: performance.now(), t: to };
    setT(to);
  }, []);

  return { t, running, now, pause, resume, seek };
}
