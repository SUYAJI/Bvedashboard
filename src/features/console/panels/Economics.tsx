// What moves between the pods, and what the cohort would be without the things that carry it. Taking
// one away runs the same ninety days again from the first, and the city shows the difference.
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { count, dollars, KINDS, soFar } from '../figures.ts';
import { useTime } from '../time.ts';
import type { PanelProps, Part } from './panels.ts';

const PARTS: ReadonlyArray<{ id: Part; label: string; does: string }> = [
  {
    id: 'store',
    label: 'The Storehouse',
    does: 'Pools what people can spare.',
  },
  { id: 'fund', label: 'The Cooperation Fund', does: 'Turns dues into money to open places.' },
  { id: 'credits', label: 'Community Credits', does: 'Keeps count of the hours people give.' },
  { id: 'you', label: 'You', does: 'Everything you have given and agreed to.' },
];

/** What the ninety days come to, and by how much less than with everything in place. */
const OUTCOMES = [
  { id: 'meals', label: 'Meals by day 90', less: (n: number) => (n === 1 ? 'fewer meal' : 'fewer meals') },
  { id: 'open', label: 'Places open', less: (n: number) => (n === 1 ? 'fewer place' : 'fewer places') },
  { id: 'hours', label: 'Hours given', less: (n: number) => (n === 1 ? 'fewer hour' : 'fewer hours') },
] as const;

export function Economics({ data, weeks, without, setWithout }: PanelProps) {
  const { day } = useTime();
  const so = soFar(weeks, day);
  const most = Math.max(1, ...KINDS.map(({ id }) => so.byKind[id]));
  const now = data.without?.totals ?? data.totals;
  const toggle = (part: Part) =>
    setWithout(without.includes(part) ? without.filter((p) => p !== part) : [...without, part]);
  return (
    <>
      <p className="co-lead">What people give each other, as it moves across the city.</p>
      <dl className="co-kinds">
        {KINDS.map(({ id, label }) => (
          <div key={id} className={`is-${id}`}>
            <dt>{label}</dt>
            <dd>
              <i style={{ '--share': so.byKind[id] / most } as CSSProperties} />
              <span>{dollars(so.byKind[id])}</span>
            </dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="co-without">
        <h2 id="co-without">Take something away</h2>
        <dl className="co-figures" aria-live="polite">
          {OUTCOMES.map(({ id, label, less }) => {
            const lost = data.totals[id] - now[id];
            return (
              <div key={id}>
                <dt className={lost > 0 ? 'is-less' : undefined}>
                  {lost > 0 ? `${count(lost)} ${less(lost)}` : label}
                </dt>
                <dd>{count(now[id])}</dd>
              </div>
            );
          })}
        </dl>
        <ul className="co-parts">
          {PARTS.map(({ id, label, does }) => {
            const idle = id === 'you' && !data.you.gave;
            return (
              <li key={id}>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!without.includes(id)}
                  disabled={idle}
                  onClick={() => toggle(id)}
                >
                  <b>{label}</b>
                  <span>{idle ? 'You have not given anything yet.' : does}</span>
                </button>
                {idle && <Link to="/projects">Take a seat</Link>}
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
