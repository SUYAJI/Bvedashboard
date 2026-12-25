// Every pod's ninety days side by side, what the engine measures, and what Blue reads in them.
import { Orb } from '../../../identity/orb/Orb.tsx';
import { weekOn, type ConsoleData, type Week } from '../figures.ts';
import { At } from '../StageView.tsx';
import { useTime } from '../time.ts';
import type { PanelProps } from './panels.ts';

type Measure = keyof Week['indicators'];
const MEASURES: ReadonlyArray<{ id: Measure; label: string }> = [
  { id: 'coop', label: 'Cooperation' },
  { id: 'participation', label: 'Participation' },
  { id: 'trust', label: 'Trust' },
  { id: 'food', label: 'Food' },
  { id: 'repair', label: 'Repair and tools' },
  { id: 'care', label: 'Care' },
  { id: 'housing', label: 'Housing' },
];
const NEEDS: readonly Measure[] = ['food', 'repair', 'care', 'housing'];

/** The pod that gives the most to the others over the whole cycle. */
function mostGiving(data: ConsoleData, weeks: Week[]) {
  const given = data.pods.map((_, pod) =>
    weeks
      .flatMap((week) => week.moves)
      .reduce((sum, move) => sum + (move.from === pod && move.to !== pod ? move.worth : 0), 0),
  );
  return data.pods[given.indexOf(Math.max(...given))];
}

/** Three things worth knowing about the whole cycle, each from the engine's own record of it. */
function insights(data: ConsoleData, weeks: Week[]): string[] {
  const last = weeks.at(-1)!;
  const busiest = weeks.reduce((top, week) => (week.moves.length > top.moves.length ? week : top));
  const thin = MEASURES.filter((m) => NEEDS.includes(m.id)).reduce((low, m) =>
    last.indicators[m.id] < last.indicators[low.id] ? m : low,
  );
  return [
    `${mostGiving(data, weeks).hood} gives the most to other pods.`,
    `${thin.label} is what the city is shortest of by day ${data.length}. It is where the next place should go.`,
    `The busiest stretch starts on day ${busiest.week * 7 + 1}, with ${busiest.hours.filter((n) => n > 0).length} people giving time.`,
  ];
}

export function Analytics({ data, weeks }: PanelProps) {
  const { day } = useTime();
  const [first, now] = [weeks[0].indicators, weekOn(weeks, day).indicators];
  const most = mostGiving(data, weeks);
  return (
    <>
      <p className="co-lead">
        Each ridge is one pod, and how much its people gave on each of the ninety days.
      </p>
      <div className="co-blue">
        <Orb />
        <ul>
          {insights(data, weeks).map((insight) => (
            <li key={insight}>{insight}</li>
          ))}
        </ul>
      </div>
      <dl className="co-measures">
        {MEASURES.map(({ id, label }) => (
          <div key={id}>
            <dt>{label}</dt>
            <dd>
              <i style={{ width: `${now[id] * 100}%` }} />
              <i className="is-first" style={{ left: `${first[id] * 100}%` }} />
              <span>{Math.round(now[id] * 100)}</span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="co-quiet">The white mark on each is day 1.</p>
      {data.pods.map((pod) => (
        <At
          key={pod.id}
          data={data}
          name={`ridge:${pod.id}`}
          className={`is-ridge ${pod === most ? '' : 'is-between'}`}
        >
          {pod.hood}
        </At>
      ))}
    </>
  );
}
