// The first thing a member sees: Blue's orb while their agent, perspective, neighbourhood and Blue
// come up one after another. It plays once per session and can be skipped at any point.
import { useEffect, useState } from 'react';
import { LAYERS } from '../adam/agent.ts';
import { Orb } from '../orb/Orb.tsx';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import { BOOT_LENGTH, BOOT_STEPS } from './sequence.ts';
import './boot.css';

const LEAVE = 650;

export function Boot({ onDone }: { onDone: () => void }) {
  const reduced = useReducedMotion();
  const [ticked, setTicked] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const elapsed = reduced ? BOOT_LENGTH : ticked;
  const finished = elapsed >= BOOT_LENGTH;
  const leaving = skipped || finished;

  useEffect(() => {
    void import('../home/Home.tsx');
  }, []);

  useEffect(() => {
    if (reduced) return;
    const started = performance.now();
    const id = window.setInterval(() => setTicked(performance.now() - started), 80);
    return () => window.clearInterval(id);
  }, [reduced]);

  useEffect(() => {
    if (!leaving) return;
    const id = window.setTimeout(onDone, reduced ? 900 : LEAVE);
    return () => window.clearTimeout(id);
  }, [leaving, onDone, reduced]);

  const shown = BOOT_STEPS.filter((s) => elapsed >= s.at);
  const current = shown[shown.length - 1];
  const progress = Math.min(1, elapsed / BOOT_LENGTH);
  const lit = new Set(shown.map((s) => s.layer));

  return (
    <div className={`boot${leaving ? ' is-leaving' : ''}`} aria-busy={!finished}>
      <div className="boot-stage">
        <Orb energy={0.15 + progress * 0.85} className="boot-orb" />
        <h1 className="boot-mark">Blue Voice</h1>
        <p className="bv-mono">A cooperation network · Portland, Oregon</p>
      </div>

      <div className="boot-console">
        <ol className="boot-log" aria-hidden="true">
          {shown.map((step, i) => (
            <li key={step.label} className={i === shown.length - 1 && !finished ? 'is-current' : ''}>
              <span>{step.label}</span>
              <span>{step.detail}</span>
            </li>
          ))}
        </ol>
        <p className="bv-sr" role="status">
          {current ? current.label : 'Starting Blue Voice'}
        </p>
        <div
          className="boot-bar"
          role="progressbar"
          aria-label="Starting Blue Voice"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          <i style={{ transform: `scaleX(${progress})` }} />
        </div>
        <ul className="boot-lights" aria-hidden="true">
          {LAYERS.map((layer) => (
            <li key={layer} className={lit.has(layer) ? 'is-on' : ''}>
              <i />
              {layer}
            </li>
          ))}
        </ul>
      </div>

      <button className="bv-btn is-quiet boot-skip" onClick={() => setSkipped(true)}>
        Skip
      </button>
    </div>
  );
}
