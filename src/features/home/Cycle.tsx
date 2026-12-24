// Where the 90-day cycle stands, and the next Session, Town Hall and Event.
import { CYCLE, GATHERINGS } from './data.ts';

const R = 44;
const LENGTH = 2 * Math.PI * R;

export function Cycle() {
  const share = CYCLE.day / CYCLE.length;
  const phaseIndex = CYCLE.phases.indexOf(CYCLE.phase);
  return (
    <section className="cycle bv-panel" aria-labelledby="cycle-title">
      <header>
        <h2 id="cycle-title">This cycle</h2>
        <span className="bv-mono">
          Day {CYCLE.day} of {CYCLE.length}
        </span>
      </header>
      <div className="cycle-body">
        <svg
          viewBox="0 0 100 100"
          className="cycle-ring"
          role="img"
          aria-label={`${CYCLE.phase} phase, day ${CYCLE.day} of ${CYCLE.length}`}
        >
          <circle cx="50" cy="50" r={R} className="cycle-track" pathLength={100} strokeDasharray="24 1" />
          <circle
            cx="50"
            cy="50"
            r={R}
            className="cycle-done"
            strokeDasharray={`${share * LENGTH} ${LENGTH}`}
            transform="rotate(-90 50 50)"
          />
          <text x="50" y="52" className="cycle-day">
            {CYCLE.day}
          </text>
          <text x="50" y="66" className="cycle-phase">
            {CYCLE.phase}
          </text>
        </svg>
        <ol className="cycle-phases">
          {CYCLE.phases.map((phase, i) => (
            <li key={phase} className={i < phaseIndex ? 'is-done' : i === phaseIndex ? 'is-now' : ''}>
              {phase}
            </li>
          ))}
        </ol>
      </div>
      <ul className="cycle-next">
        {GATHERINGS.map((g) => (
          <li key={g.kind}>
            <span className="bv-mono">{g.kind}</span>
            <b>{g.what}</b>
            <span>
              {g.when} · {g.where}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
