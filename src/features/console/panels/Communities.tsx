// The network of communities across the country. Portland is the one that is running, and each of
// the others has something it could start from what Portland has already learned.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { COMMUNITIES } from '../communities.ts';
import { openedOn, soFar } from '../figures.ts';
import { At } from '../StageView.tsx';
import { useTime } from '../time.ts';
import type { PanelProps } from './panels.ts';

/** The ones a small window names only when they are chosen. */
const BETWEEN = new Set(['seattle', 'kansas-city', 'minneapolis', 'phoenix']);

export function Communities({ data, weeks }: PanelProps) {
  const { day } = useTime();
  const [chosen, setChosen] = useState('portland');
  const now = COMMUNITIES.find((community) => community.id === chosen)!;
  const place = now.learns && data.places.find((p) => p.id === now.learns!.from);
  const opens = place && openedOn(weeks, place.id);
  const { open } = soFar(weeks, day);

  return (
    <>
      <p className="co-lead">Interconnected cooperations building local resilience.</p>
      <ul className="co-places">
        {COMMUNITIES.map((community) => (
          <li key={community.id}>
            <button
              type="button"
              aria-pressed={community.id === chosen}
              onClick={() => setChosen(community.id)}
            >
              {community.city.split(',')[0]}
            </button>
          </li>
        ))}
      </ul>
      <section className="co-one" aria-live="polite">
        <h2>{now.name}</h2>
        <p className="co-quiet">
          {now.city}, since {now.since}
        </p>
        <p>{now.line}</p>
        <ul className="co-tags" aria-label="Focus">
          {now.focus.map((focus) => (
            <li key={focus}>{focus}</li>
          ))}
        </ul>
        {place ? (
          <p>
            Its <b>{now.learns!.pod}</b> can start from what{' '}
            <Link to={`/projects/${place.id}`}>{place.name}</Link> worked out
            {opens !== null && opens! <= day ? `, open since day ${opens}.` : ', once it opens.'}
          </p>
        ) : (
          <p>
            <Link to="/networks">{data.pods.length} pods</Link>, {data.people.length} people and {open}{' '}
            {open === 1 ? 'place' : 'places'} open on day {day}.
          </p>
        )}
      </section>
      {COMMUNITIES.map((community) => (
        <At
          key={community.id}
          data={data}
          name={`community:${community.id}`}
          className={`is-community ${community.id === chosen ? 'is-on' : ''} ${BETWEEN.has(community.id) ? 'is-between' : ''}`}
        >
          {community.city.split(',')[0]}
        </At>
      ))}
    </>
  );
}
