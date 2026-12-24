// Where the 90-day cycle stands and what is coming up in it, as one strip along the foot of Home.
import { NEIGHBOURHOODS } from '../adam/agent.ts';
import { useMember } from '../../show/member.ts';
import { CYCLE, GATHERINGS } from './data.ts';
import './lineup.css';

export function Lineup() {
  const me = useMember();
  const cohort = NEIGHBOURHOODS.find((n) => n.id === 'portland')!;
  const joined = me.session.committed ? cohort.of : cohort.peers;
  return (
    <section className="hu cc-glass-thin" aria-labelledby="hu-title">
      <h2 id="hu-title">
        <b>Day {CYCLE.day}</b> of {CYCLE.length} · {CYCLE.phase}
      </h2>
      <ul>
        {GATHERINGS.map((g) => (
          <li key={g.kind}>
            <span>
              {g.kind} · {g.when}
            </span>
            <b>{g.what}</b>
          </li>
        ))}
      </ul>
      <p>
        <b>{joined}</b> of {cohort.of} in the Portland cohort
      </p>
    </section>
  );
}
