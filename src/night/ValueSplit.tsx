// "Splitting a surplus", the first learning game from the 2025 prototype, in the night identity.
// Same rules as the original: $10,000, four groups, each with a floor, and the split must add to 100.
import { useEffect, useState } from 'react';
import { Orb } from './parts.tsx';
import { sound } from './sound.ts';

export const SPLIT = [
  {
    id: 'workers',
    name: 'Workers',
    what: 'Fair pay for the people doing the work',
    min: 20,
    color: '#8ea8ff',
    does: 'paid hours kept',
  },
  {
    id: 'community',
    name: 'Community fund',
    what: 'Shared tools, rooms and the commons',
    min: 15,
    color: '#f2b866',
    does: 'shared resources',
  },
  {
    id: 'regeneration',
    name: 'Regeneration',
    what: 'Repairing land and neighborhood',
    min: 15,
    color: '#86dcae',
    does: 'restoration work',
  },
  {
    id: 'reinvestment',
    name: 'Reinvestment',
    what: 'Keeping the cooperative able to grow',
    min: 10,
    color: '#b9a2ff',
    does: 'future capacity',
  },
] as const;
const TOTAL = 10000;
const USUAL = [35, 10, 5, 50];
const EVEN = [25, 25, 25, 25];

export function SplitRing({ values, size }: { values: number[]; size?: number }) {
  const r = 42;
  const len = 2 * Math.PI * r;
  let at = 0;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="6" />
      {values.map((v, i) => {
        const dash = (Math.max(0, v) / 100) * len;
        const el = (
          <circle
            key={i}
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={SPLIT[i].color}
            strokeWidth="6"
            strokeDasharray={`${Math.max(0, dash - 1.2)} ${len}`}
            strokeDashoffset={-at}
            style={{ transition: 'stroke-dasharray 0.5s, stroke-dashoffset 0.5s' }}
          />
        );
        at += dash;
        return el;
      })}
    </svg>
  );
}

/** The game in miniature for its row in the Academy: the ring moving between the two splits. */
export function SplitPreview() {
  const [usual, setUsual] = useState(true);
  useEffect(() => {
    const t = window.setInterval(() => setUsual((u) => !u), 2200);
    return () => window.clearInterval(t);
  }, []);
  return <SplitRing values={usual ? USUAL : EVEN} size={44} />;
}

export function ValueSplit({ onClose, onComplete }: { onClose: () => void; onComplete: () => void }) {
  const [beat, setBeat] = useState<0 | 1 | 2>(0);
  const [vals, setVals] = useState<number[]>(USUAL);
  const sum = vals.reduce((a, b) => a + b, 0);
  const low = SPLIT.filter((s, i) => vals[i] < s.min);
  const ok = sum === 100 && !low.length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const line =
    beat === 0
      ? 'A neighborhood business cleared $10,000 this year. This is how a conventional company would split it: half is held back for its own growth, and repairing the place it runs in gets five percent.'
      : beat === 1
        ? ok
          ? 'That adds up, and every group is above its floor. Have a look at what it pays for.'
          : sum !== 100
            ? `Now you split it. Every group has a floor, marked on its line. You have ${sum < 100 ? `${100 - sum}% left to place` : `${sum - 100}% too much`}.`
            : `It adds up, but ${low.map((l) => l.name.toLowerCase()).join(' and ')} ${low.length > 1 ? 'are' : 'is'} under the floor.`
        : 'This is your split. Nobody is left under their floor, which is the whole difference from the first one: a cooperative decides this in the open.';
  useEffect(() => {
    if (beat !== 1) sound.say(line);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beat]);

  return (
    <div className="nv-game" role="dialog" aria-modal="true" aria-label="Splitting a surplus">
      <div className="nv-game-in">
        <div className="nv-sheet-head" style={{ marginBottom: 0 }}>
          <Orb size={44} />
          <div>
            <p className="nv-mono">Learning game 1 of 9 · Splitting a surplus</p>
            <p className="nv-say" style={{ marginTop: 6 }}>
              {line}
            </p>
          </div>
          <button className="nv-x" onClick={onClose} aria-label="Close the game">
            ×
          </button>
        </div>

        <div className="nv-game-grid">
          <div className="nv-ring">
            <SplitRing values={vals} />
            <div className="mid">
              <b>{sum}%</b>
              <span className="nv-mono">of ${TOTAL.toLocaleString()}</span>
            </div>
          </div>
          <div>
            {SPLIT.map((s, i) => (
              <div className="nv-slider" key={s.id} style={{ ['--c' as string]: s.color }}>
                <div className="nv-slider-top">
                  <i />
                  <span>{s.name}</span>
                  <b>
                    {vals[i]}% · ${((TOTAL * vals[i]) / 100).toLocaleString()}
                  </b>
                </div>
                <small className={vals[i] < s.min && beat === 1 ? 'is-low' : ''}>
                  {vals[i] < s.min && beat === 1 ? `Under the floor of ${s.min}%` : s.what}
                </small>
                <div className="nv-range">
                  <input
                    type="range"
                    min={0}
                    max={70}
                    step={1}
                    value={vals[i]}
                    disabled={beat !== 1}
                    aria-label={`${s.name}, percent`}
                    style={{ ['--v' as string]: `${(vals[i] / 70) * 100}%` }}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setVals((old) => old.map((x, k) => (k === i ? v : x)));
                    }}
                    onPointerUp={() => sound.tone(i * 2)}
                  />
                  <u style={{ left: `calc(${(s.min / 70) * 100}% + ${9 - (s.min / 70) * 18}px)` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {beat === 2 && (
          <div className="nv-impact">
            {SPLIT.map((s, i) => (
              <div key={s.id} style={{ animationDelay: `${i * 0.1}s` }}>
                <b style={{ color: s.color }}>${((TOTAL * vals[i]) / 100).toLocaleString()}</b>
                <span>
                  {s.name}: {s.does}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="nv-acts">
          {beat === 0 && (
            <button
              className="nv-btn is-main"
              onClick={() => (setBeat(1), setVals([20, 15, 15, 10]), sound.tone(2))}
            >
              Let me split it
            </button>
          )}
          {beat === 1 && (
            <>
              <button
                className="nv-btn is-main"
                disabled={!ok}
                onClick={() => (setBeat(2), sound.chord([0, 2, 4, 7]), onComplete())}
              >
                See what it pays for
              </button>
              <button className="nv-btn" onClick={() => setVals(EVEN)}>
                Split it evenly
              </button>
            </>
          )}
          {beat === 2 && (
            <>
              <button className="nv-btn is-main" onClick={onClose}>
                Back to the Academy
              </button>
              <button className="nv-btn" onClick={() => setBeat(1)}>
                Try another split
              </button>
            </>
          )}
          <span className="nv-mono">From the 2025 prototype</span>
        </div>
      </div>
    </div>
  );
}
