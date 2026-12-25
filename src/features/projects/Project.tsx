// One place, standing in its own photograph. The mist lifts as it is built. What it is waiting for
// is here, and each kind of it can be given: hours, things and credits.
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '../../identity/Icon.tsx';
import { take, usePage, useView, type Page } from '../../show/live.ts';
import { Face } from '../../ui/Face.tsx';
import { Hours } from '../../ui/Hours.tsx';
import { BucketOf } from '../fund/Bucket.tsx';
import { Ground } from '../play/ground/Ground.tsx';
import { PortalPage } from '../portals/PortalPage.tsx';
import { Under } from '../trace/Under.tsx';
import { photosOf } from './photos.ts';
import './project.css';

type Place = NonNullable<Page<'project'>>;
type Seat = Place['seats'][number];

const PLAIN = { gain: [1, 1, 1], rich: 1 } as const;

function Standing({ place }: { place: Place }) {
  const { wide, focus } = photosOf(place.id);
  const photo = useMemo(() => ({ src: wide, aspect: 1.5, focus, ...PLAIN }), [wide, focus]);
  const spots = useMemo(
    () => [{ x: 0.5, y: 0.52, reach: 0.4 + place.built * 1.3, life: 0.35 + place.built * 0.65 }],
    [place.built],
  );
  return (
    <div className="pr-ground">
      <Ground photo={photo} spots={spots} mist={Math.max(0, 0.92 - place.built)} />
    </div>
  );
}

/** One job as a row of seats, an hour a week in each. */
function Seats({ seat, place }: { seat: Seat; place: Place }) {
  const [hours, setHours] = useState(1);
  const taking = Math.min(hours, seat.most);
  const open = seat.needed - seat.committed;
  const taken = seat.committed - seat.yours;
  return (
    <li>
      <header>
        <h3>{seat.label}</h3>
        <p>
          {open > 0 ? `${open} of ${seat.needed} hours a week open` : 'Every hour is covered'}
          {seat.ahead && ', for when it opens'}
        </p>
      </header>
      <div className="pr-seats" aria-hidden="true">
        {Array.from({ length: seat.needed }, (_, i) => {
          const face = seat.people[i];
          const yours = i >= taken && i < seat.committed;
          if (i < seat.people.length && !yours && i < taken) return <Face key={i} who={face} small />;
          return (
            <i
              key={i}
              className={
                yours ? 'is-yours' : i < taken ? 'is-taken' : i < seat.committed + taking ? 'is-next' : ''
              }
            />
          );
        })}
      </div>
      {seat.why && open > 0 && seat.yours === 0 && <p className="pr-why">{seat.why}.</p>}
      <div className="pr-do">
        {seat.yours > 0 && (
          <span className="pr-yours">
            <Icon name="check" size={18} /> {seat.yours === 1 ? 'One hour is' : `${seat.yours} hours are`}{' '}
            yours
          </span>
        )}
        {seat.most >= 1 && (
          <>
            {seat.most > 1 && (
              <Hours value={taking} most={seat.most} onChange={setHours} about={seat.label} />
            )}
            <button
              className="cc-pill is-voice"
              onClick={() =>
                void take({ type: 'commit', projectId: place.id, requirementId: seat.id, amount: taking })
              }
            >
              Take {seat.most > 1 ? (taking === 1 ? 'one seat' : `${taking} seats`) : 'a seat'} · +
              {taking * place.pays} a week<span className="cc-sr">: {seat.label}</span>
            </button>
          </>
        )}
        {seat.most < 1 && open > 0 && seat.yours === 0 && (
          <p>All of your hours are promised. Handing some back in Focus frees them.</p>
        )}
      </div>
    </li>
  );
}

export default function Project() {
  const { id = '' } = useParams();
  const read = usePage({ name: 'project', id });
  const pays = useView()?.pays;
  const place = read?.id === id ? read : undefined;

  return (
    <PortalPage
      portal="projects"
      title={place?.name ?? 'A place'}
      className="pr"
      ground={place ? <Standing key={place.id} place={place} /> : <div className="pr-ground" />}
    >
      {read === null && (
        <section className="po-panel cc-glass-day">
          <h1>There is no place by that name.</h1>
          <Link to="/projects">See every place</Link>
        </section>
      )}
      {place && (
        <div className="pr-page">
          <section className="pr-head cc-glass-day">
            <Link to="/projects" className="po-back">
              <Icon name="back" size={18} /> Projects
            </Link>
            <h1>{place.name}</h1>
            <p className="pr-lede">{place.summary}</p>
            <ol className="pr-stages" aria-label="How far it has come">
              {place.phases.map((phase) => (
                <li key={phase.id} className={`is-${phase.state}`}>
                  <span
                    className="pr-stage"
                    aria-hidden="true"
                    style={{ ['--done' as string]: phase.progress }}
                  >
                    {phase.state === 'done' && <Icon name="check" size={16} />}
                  </span>
                  <span>
                    {phase.label}
                    <span className="cc-sr">, {Math.round(phase.progress * 100)}% done</span>
                  </span>
                </li>
              ))}
              <li className={place.running ? 'is-done' : 'is-locked'}>
                <span
                  className="pr-stage"
                  aria-hidden="true"
                  style={{ ['--done' as string]: Number(place.running) }}
                >
                  {place.running && <Icon name="check" size={16} />}
                </span>
                <span>
                  {place.running ? 'Open' : 'Opens'}: {place.makes}
                </span>
              </li>
            </ol>
            <p className="pr-story">{place.story}</p>
            {place.org && (
              <p className="pr-org">
                Kept by <b>{place.org.name}</b> in {place.hood}.
              </p>
            )}
            <p>
              <Under subject={place.trace} about={place.name} />
            </p>
          </section>

          <div className="pr-needs">
            {place.seats.length > 0 && (
              <section className="pr-crew cc-glass-day" aria-labelledby="pr-crew">
                <h2 id="pr-crew">Seats at the table</h2>
                <ul>
                  {place.seats.map((seat) => (
                    <Seats key={seat.id} seat={seat} place={place} />
                  ))}
                </ul>
              </section>
            )}
            {place.items.length > 0 && (
              <section className="pr-items cc-glass-day" aria-labelledby="pr-items">
                <h2 id="pr-items">Things it is waiting for</h2>
                <ul>
                  {place.items.map((item) => (
                    <li key={item.id}>
                      <p>
                        <b>{item.label}</b>
                        {item.committed} of {item.needed} so far
                      </p>
                      <span className="pr-bar" aria-hidden="true">
                        <i style={{ transform: `scaleX(${item.committed / item.needed})` }} />
                      </span>
                      {item.give && (
                        <button className="cc-pill" onClick={() => void take(item.give!.step)}>
                          Give {item.give.label}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {place.bucket && pays && (
              <div className="pr-bucket cc-glass-day">
                <BucketOf bucket={place.bucket} pays={pays} title={place.bucket.purpose} />
              </div>
            )}
            {place.offers.length > 0 && (
              <section className="pr-offers cc-glass-day" aria-labelledby="pr-offers">
                <h2 id="pr-offers">For your credits</h2>
                <ul>
                  {place.offers.map((offer) => (
                    <li key={offer.key}>
                      <p>
                        <b>{offer.label}</b>
                        {offer.detail}
                      </p>
                      <button
                        className="cc-pill"
                        disabled={!offer.step}
                        onClick={() => offer.step && void take(offer.step)}
                      >
                        {offer.blocked ?? `${offer.credits} credits`}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      )}
    </PortalPage>
  );
}
