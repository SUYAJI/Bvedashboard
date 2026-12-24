// The first thing a member sees: Blue's sphere over the day's photograph while their agent,
// perspective, neighbourhood and Blue come up one after another. It plays once per session and can be skipped at any point.
import { useEffect, useState } from 'react';
import { LAYERS } from '../adam/agent.ts';
import { Ground } from '../../identity/Ground.tsx';
import { OnPhoto } from '../../identity/OnPhoto.tsx';
import { Lockup } from '../../identity/Marks.tsx';
import { Orb } from '../../identity/orb/Orb.tsx';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import { useLive } from '../../show/live.ts';
import { BOOT_LENGTH, bootSteps } from './sequence.ts';
import '../../identity/identity.css';
import './boot.css';

const LEAVE = 650;

export function Boot({ onDone }: { onDone: () => void }) {
  const reduced = useReducedMotion();
  const [ticked, setTicked] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const { view, failed } = useLive();
  const steps = bootSteps(view);
  // The sequence reports what the engine says, so it waits at the start until the engine has started.
  const held = view || failed ? ticked : Math.min(ticked, steps[0].at - 1);
  const elapsed = reduced ? BOOT_LENGTH : held;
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

  const shown = steps.filter((s) => elapsed >= s.at);
  const current = shown[shown.length - 1];
  const progress = Math.min(1, elapsed / BOOT_LENGTH);
  const lit = new Set(shown.map((s) => s.layer));

  return (
    <div className={`cc boot${leaving ? ' is-leaving' : ''}`} aria-busy={!finished}>
      <Ground soft />
      <div className="boot-stage">
        <Orb state={finished ? 'speaking' : 'thinking'} className="boot-orb" label="Blue" />
        <OnPhoto className="boot-words">
          <h1 className="boot-mark">
            <Lockup size={64} />
          </h1>
          <p>A cooperation network, presented by Blue Voice · Portland, Oregon</p>
        </OnPhoto>
      </div>
      <div className="boot-console cc-glass">
        <ol className="boot-log" aria-hidden="true">
          {shown.map((step, i) => (
            <li key={step.label} className={i === shown.length - 1 && !finished ? 'is-current' : ''}>
              <span>{step.label}</span>
              <span>{step.detail}</span>
            </li>
          ))}
        </ol>
        <p className="cc-sr" role="status">
          {current ? current.label : 'Starting CACOON'}
        </p>
        <div
          className="boot-bar"
          role="progressbar"
          aria-label="Starting CACOON"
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
      <button className="cc-pill boot-skip" onClick={() => setSkipped(true)}>
        Skip
      </button>
    </div>
  );
}
