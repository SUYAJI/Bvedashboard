// The whole pilot at a glance: what it is, what it has come to by the day being shown, and Blue's
// word on it.
import { Orb } from '../../../identity/orb/Orb.tsx';
import { count, dollars, openings, soFar } from '../figures.ts';
import { NAMED_ABOVE } from '../../networks/city.ts';
import { At } from '../StageView.tsx';
import { useTime } from '../time.ts';
import type { PanelProps } from './panels.ts';

/** A small window has room for the names round the edge of the city, and not for those between them. */
const BETWEEN = new Set(
  ['kenton', 'alberta', 'hollywood', 'nw', 'buckman', 'foster-powell'].map((id) => `pod-${id}`),
);
const named = (id: string) =>
  `${NAMED_ABOVE.has(id) ? 'is-above' : ''} ${BETWEEN.has(id) ? 'is-between' : ''}`;

/** What Blue makes of the day being shown. */
function wordOn({ data, weeks }: PanelProps, day: number): string {
  const { open, busy, building } = soFar(weeks, day);
  const latest = openings(data, weeks).findLast((place) => place.day <= day && place.day > 1);
  if (day >= data.length)
    return `Ninety days in, ${open} places are open and ${busy} people are giving time every week.`;
  if (!latest)
    return `Everyone has just met. The Storehouse is open, and ${building} more places are being built.`;
  return `${latest.name} is open. ${busy} people gave time this week, and ${building} places are still being built.`;
}

export function Overview(props: PanelProps) {
  const { data, weeks } = props;
  const { day, playing } = useTime();
  const { worth, open, hours } = soFar(weeks, day);
  return (
    <>
      <p className="co-lead">A cooperation model that any community can use to regenerate itself.</p>
      <p>
        Portland, Oregon : {data.pods.length} pods, {data.people.length} neighbors.
      </p>
      <dl className="co-figures">
        <div>
          <dt>Moved between neighbors</dt>
          <dd>{dollars(worth)}</dd>
        </div>
        <div>
          <dt>Places open</dt>
          <dd>{open}</dd>
        </div>
        <div>
          <dt>Hours given</dt>
          <dd>{count(hours)}</dd>
        </div>
      </dl>
      <div className="co-blue">
        <Orb state={playing ? 'thinking' : 'idle'} />
        <p>{wordOn(props, day)}</p>
      </div>
      {data.pods.map((pod) => (
        <At key={pod.id} data={data} name={`pod:${pod.id}`} className={named(pod.id)}>
          {pod.hood}
        </At>
      ))}
    </>
  );
}
