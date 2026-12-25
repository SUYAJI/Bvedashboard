// The cohort across the city: twelve pods where their neighborhoods are, and what is behind each.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { capital, inWords } from '../../lib/words.ts';
import { usePage, type Page } from '../../show/live.ts';
import { Face } from '../../ui/Face.tsx';
import { skillWords } from '../connections/ties.ts';
import { PortalPage } from '../portals/PortalPage.tsx';
import { photosOf } from '../projects/photos.ts';
import { Under } from '../trace/Under.tsx';
import { CityMap } from './CityMap.tsx';
import './networks.css';

type Networks = Page<'networks'>;
type Pod = Networks['pods'][number];

/** How well this pod and the member's own already know each other. */
function between(networks: Networks, pod: Pod): string | null {
  const mine = networks.pods.find((p) => p.yours);
  if (!mine || pod.yours) return null;
  const tie = networks.ties.find((t) => [t.from, t.to].includes(pod.id) && [t.from, t.to].includes(mine.id));
  if (!tie) return 'Nobody here knows your pod yet.';
  return tie.people === 1
    ? 'One friendship joins this pod to yours.'
    : `${capital(inWords(tie.people))} friendships join this pod to yours.`;
}

function PodPanel({ networks, pod }: { networks: Networks; pod: Pod }) {
  const joined = between(networks, pod);
  return (
    <div className="nw-pod-panel" key={pod.id}>
      <header>
        <h2>{pod.hood}</h2>
        <p>{pod.character}</p>
      </header>
      <ul className="nw-people" aria-label={`People of the ${pod.hood} pod`}>
        {pod.people.map((person) => (
          <li key={person.id}>
            <Link
              to={person.isYou ? '/me' : `/people/${person.id}`}
              title={person.isYou ? 'You' : person.name}
              className={person.isYou ? 'is-you' : person.known ? 'is-known' : ''}
            >
              <Face who={person}>{person.isYou ? 'You' : undefined}</Face>
              <span className="cc-sr">{person.isYou ? 'You' : `${person.name}, ${person.role}`}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="nw-meets">
        Meets {pod.meets}.{pod.steward && ` ${pod.steward.first} looks after it.`}
        {joined && ` ${joined}`}
      </p>
      <div>
        <h3>Known for</h3>
        <ul className="nw-strong">
          {pod.strong.map((skill) => (
            <li key={skill}>{skillWords(skill)}</li>
          ))}
        </ul>
      </div>
      {pod.asking.length > 0 && (
        <div>
          <h3>Asking for</h3>
          <ul className="nw-asking">
            {pod.asking.map((ask) => (
              <li key={ask.id}>
                <Link to={`/people/${ask.who.id}`}>
                  <Face who={ask.who} small />
                  {ask.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      {pod.places.length > 0 && (
        <div>
          <h3>{pod.places.length === 1 ? 'The place they keep' : 'The places they keep'}</h3>
          <ul className="nw-places">
            {pod.places.map((place) => (
              <li key={place.id}>
                <Link to={`/projects/${place.id}`}>
                  <img src={photosOf(place.id).tall} alt="" />
                  <span>{place.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function Networks() {
  const networks = usePage({ name: 'networks' });
  const [chosen, setChosen] = useState<string | null>(null);
  const pod = networks?.pods.find((p) => (chosen ? p.id === chosen : p.yours));

  return (
    <PortalPage portal="networks" tone="night" className="nw" ground={null}>
      <section className="nw-side cc-glass" aria-live="polite">
        <header className="nw-head">
          <h1>Networks</h1>
          <p>
            {networks
              ? `${capital(inWords(networks.pods.length))} pods, ${networks.people} people, one city.`
              : 'One city, pod by pod.'}
          </p>
          <Under subject="cohort" about="the Portland cohort" compact />
        </header>
        {networks && pod && <PodPanel networks={networks} pod={pod} />}
      </section>
      <CityMap networks={networks} chosen={pod?.id ?? null} onChoose={setChosen} />
    </PortalPage>
  );
}
