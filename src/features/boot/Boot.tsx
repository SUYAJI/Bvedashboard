// The first thing a member sees: Blue's sphere over the day's photograph while their agent,
// perspective, neighbourhood and Blue come up one after another. A member who has only just
// arrived is then asked the three questions their Blueprint starts from. It plays once per session
// and can be skipped at any point.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { LAYERS } from '../adam/agent.ts';
import { Ground } from '../../identity/Ground.tsx';
import { OnPhoto } from '../../identity/OnPhoto.tsx';
import { Lockup } from '../../identity/Marks.tsx';
import { Orb } from '../../identity/orb/Orb.tsx';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import { pauseDays, resumeDays, take, useLive } from '../../show/live.ts';
import { BOOT_QUESTIONS } from './questions.ts';
import { BOOT_LENGTH, bootSteps } from './sequence.ts';
import '../../identity/identity.css';
import './boot.css';

const LEAVE = 650;
/** How long the answers stay up once the last one is given. */
const KEPT = 1500;

interface Kept {
  label: string;
  text: string;
}

export function Boot({ onDone }: { onDone: () => void }) {
  const reduced = useReducedMotion();
  const [ticked, setTicked] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const [asked, setAsked] = useState(0);
  const [kept, setKept] = useState<Kept[]>([]);
  const [draft, setDraft] = useState('');
  const [closing, setClosing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { view, failed } = useLive();
  // Whether to ask is settled when the world first arrives, so a day going by does not change it.
  const [newcomer, setNewcomer] = useState<boolean | null>(null);
  if (newcomer === null && (view || failed)) setNewcomer(view?.fresh ?? false);

  const steps = bootSteps(view);
  // The sequence reports what the engine says, so it waits at the start until the engine has started.
  const held = view || failed ? ticked : Math.min(ticked, steps[0].at - 1);
  const elapsed = reduced ? BOOT_LENGTH : held;
  const finished = elapsed >= BOOT_LENGTH;
  const question = BOOT_QUESTIONS[asked];
  const asking = finished && !skipped && newcomer === true && Boolean(question);
  const showing = finished && !skipped && newcomer === true && !question && kept.length > 0 && !closing;
  const leaving = skipped || (finished && newcomer !== null && !asking && !showing);

  useEffect(() => {
    void import('../home/Home.tsx');
  }, []);

  useEffect(() => {
    if (reduced) return;
    const started = performance.now();
    const id = window.setInterval(() => setTicked(performance.now() - started), 80);
    return () => window.clearInterval(id);
  }, [reduced]);

  // The days wait while the member is answering.
  useEffect(() => {
    if (!asking) return;
    pauseDays();
    return resumeDays;
  }, [asking]);

  useEffect(() => {
    if (asking) input.current?.focus();
  }, [asking, asked]);

  useEffect(() => {
    if (!showing) return;
    const id = window.setTimeout(() => setClosing(true), KEPT);
    return () => window.clearTimeout(id);
  }, [showing]);

  useEffect(() => {
    if (!leaving) return;
    const id = window.setTimeout(onDone, reduced ? 900 : LEAVE);
    return () => window.clearTimeout(id);
  }, [leaving, onDone, reduced]);

  const answer = (said: string) => {
    const text = said.trim();
    if (!question) return;
    if (text) {
      void take({ type: 'declare', what: question.what, text });
      setKept((rows) => [...rows, { label: question.kept, text }]);
    }
    setDraft('');
    setAsked((n) => n + 1);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (draft.trim()) answer(draft);
  };

  const shown = steps.filter((s) => elapsed >= s.at);
  const current = shown[shown.length - 1];
  const progress = Math.min(1, elapsed / BOOT_LENGTH);
  const lit = new Set(shown.map((s) => s.layer));
  const talking = asking || showing;

  return (
    <div
      className={`cc boot${leaving ? ' is-leaving' : ''}${talking ? ' is-asking' : ''}`}
      aria-busy={!finished}
    >
      <Ground soft />
      <div className="boot-stage">
        <Orb
          state={asking ? 'listening' : finished ? 'speaking' : 'thinking'}
          className="boot-orb"
          label="Blue"
        />
        <OnPhoto className="boot-words">
          <h1 className="boot-mark">
            <Lockup size={64} />
          </h1>
          <p>A cooperation network, presented by Blue Voice · Portland, Oregon</p>
        </OnPhoto>
      </div>

      {talking ? (
        <form className="boot-ask cc-glass" onSubmit={submit} aria-label="Your Blueprint">
          {kept.length > 0 && (
            <ol className="boot-kept">
              {kept.map((row) => (
                <li key={row.label}>
                  <span>{row.label}</span>
                  <span>{row.text}</span>
                </li>
              ))}
            </ol>
          )}
          {question ? (
            <>
              <p className="boot-count">
                Blue · {asked + 1} of {BOOT_QUESTIONS.length}
              </p>
              <h2 aria-live="polite">
                <label htmlFor="boot-answer">{question.ask}</label>
              </h2>
              <p className="boot-hint">{question.hint}</p>
              <div className="boot-quick">
                {question.quick.map((text) => (
                  <button key={text} type="button" className="cc-pill" onClick={() => answer(text)}>
                    {text}
                  </button>
                ))}
              </div>
              <div className="boot-field">
                <input
                  ref={input}
                  id="boot-answer"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="In your own words"
                  maxLength={120}
                  autoComplete="off"
                />
                <button type="submit" className="cc-pill is-action" disabled={!draft.trim()}>
                  Add
                </button>
              </div>
              <button type="button" className="boot-pass" onClick={() => answer('')}>
                Skip this one
              </button>
            </>
          ) : (
            <p className="boot-minted" role="status">
              {kept.length === 1 ? 'One DDAT is' : `${kept.length} DDATs are`} in your Resource Tree. They are
              yours.
            </p>
          )}
        </form>
      ) : (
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
      )}
      <button className="cc-pill boot-skip" onClick={() => setSkipped(true)}>
        {talking ? 'Skip to Home' : 'Skip'}
      </button>
    </div>
  );
}
