// Where the 90-day cycle stands and what is coming up in it, as one strip along the foot of Home.
// Days go by on their own, and the member can hold them still.
import { useEffect, useState } from 'react';
import { pauseDays, resumeDays, startOver, useLive } from '../../show/live.ts';
import { Under } from '../trace/Under.tsx';
import './lineup.css';

const SHOWN = 3;

/** Letters only, so “Repair café” and “Repair Cafe” read as the same words. */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[^a-z]/gi, '')
    .toLowerCase();

/** Going back to day 34 undoes everything the member did, so it asks once before it does. */
function StartOver() {
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    if (!asking) return;
    const id = window.setTimeout(() => setAsking(false), 6000);
    return () => window.clearTimeout(id);
  }, [asking]);

  return (
    <button
      className={`cc-pill${asking ? ' is-action' : ''}`}
      onClick={() => {
        if (asking) startOver();
        setAsking(!asking);
      }}
    >
      {asking ? 'Back to day 34?' : 'Start over'}
    </button>
  );
}

export function Lineup() {
  const { view, running } = useLive();
  if (!view) {
    return (
      <section className="hu cc-glass-thin" aria-label="The cycle">
        <span className="cc-wait is-line" aria-label="Reading the cycle" />
      </section>
    );
  }
  const { cycle, gatherings, ecosystem } = view;
  const over = cycle.day >= cycle.length;
  return (
    <section className="hu cc-glass-thin" aria-labelledby="hu-title">
      <div className="hu-day">
        <h2 id="hu-title" aria-live="polite">
          <b>Day {cycle.day}</b> of {cycle.length} · {cycle.phase}
        </h2>
        {!over && (
          <button
            className="cc-pill"
            aria-pressed={!running}
            onClick={running ? pauseDays : resumeDays}
            title={running ? 'A day goes by every twenty seconds' : 'The cycle is held on this day'}
          >
            {running ? 'Hold the day' : 'Let days pass'}
          </button>
        )}
        <StartOver />
      </div>
      <ul>
        {gatherings.slice(0, SHOWN).map((g) => (
          <li key={g.id}>
            <span>
              {g.kind} · {g.when}
            </span>
            <b>{plain(g.name) === plain(g.kind) ? g.where : g.name}</b>
          </li>
        ))}
      </ul>
      <p>
        <b>{ecosystem.inStep}</b> of {ecosystem.members} in the Portland cohort
        <Under subject="cohort" about="the Portland cohort" compact />
      </p>
    </section>
  );
}
