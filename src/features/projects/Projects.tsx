// Every place the cohort is building or keeping, standing side by side like doors on a street. The
// photograph of each has its colour as high as it has been built, and mist above that.
import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { OnPhoto } from '../../identity/OnPhoto.tsx';
import { fetched } from '../../identity/photograph.ts';
import { usePage, type Page } from '../../show/live.ts';
import { Face } from '../../ui/Face.tsx';
import { PortalPage } from '../portals/PortalPage.tsx';
import { photosOf } from './photos.ts';
import './projects.css';

type Place = Page<'projects'>['places'][number];

const FACES = 6;

const standing = (place: Place) =>
  place.done ? 'Finished' : place.running ? 'Open' : `${Math.round(place.built * 100)}%`;

interface DoorProps {
  place: Place;
  open: boolean;
  onOpen: () => void;
}

function Door({ place, open, onOpen }: DoorProps) {
  const { tall, wide } = photosOf(place.id);
  const more = `pj-${place.id}`;
  return (
    <li
      className={`pj-door${open ? ' is-open' : ''}`}
      style={{ ['--built']: place.built } as CSSProperties}
      onPointerEnter={(e) => e.pointerType === 'mouse' && onOpen()}
    >
      <img className="pj-mist" src={tall} alt="" loading="lazy" />
      <img className="pj-colour" src={tall} alt="" loading="lazy" />
      <h2>
        <button type="button" aria-expanded={open} aria-controls={more} onClick={onOpen} onFocus={onOpen}>
          <span>{place.name}</span>
          <small>
            {standing(place)}
            {!place.running && !place.done && <span className={open ? '' : 'cc-sr'}> built</span>}
            {open && place.best && ' · Blue’s pick for you'}
          </small>
        </button>
      </h2>
      <div className="pj-inside" id={more}>
        <p>{place.summary}</p>
        <div className="pj-crew">
          <span className="pj-faces">
            {place.crew.slice(0, FACES).map((person) => (
              <Face key={person.id} who={person} small />
            ))}
          </span>
          <span>{place.open > 0 ? `${place.open} hours a week still open` : 'Every seat is taken'}</span>
        </div>
        <Link
          className="cc-pill is-action"
          to={`/projects/${place.id}`}
          aria-label={`Go in: ${place.name}`}
          onPointerEnter={() => void fetched(wide)}
        >
          Go in
        </Link>
      </div>
    </li>
  );
}

export default function Projects() {
  const projects = usePage({ name: 'projects' });
  const [chosen, setChosen] = useState<string | null>(null);
  const places = projects?.places ?? [];
  const open = chosen ?? places.find((place) => place.best)?.id ?? places[0]?.id;

  return (
    <PortalPage portal="projects" className="pj">
      <OnPhoto className="po-head">
        <h1>Projects</h1>
        <p>Places people here are building together. The colour rises as each one is built.</p>
      </OnPhoto>
      <ul className="pj-street" aria-busy={!projects}>
        {places.map((place) => (
          <Door key={place.id} place={place} open={place.id === open} onOpen={() => setChosen(place.id)} />
        ))}
      </ul>
    </PortalPage>
  );
}
