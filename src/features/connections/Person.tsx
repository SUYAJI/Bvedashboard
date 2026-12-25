// One person's page: who they are, how the member is joined to them, what they hold, what they are
// offering and asking for, and where they put their hours.
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '../../identity/Icon.tsx';
import { take, usePage, type Page } from '../../show/live.ts';
import { Face } from '../../ui/Face.tsx';
import { PostCard } from '../market/PostCard.tsx';
import { PortalPage } from '../portals/PortalPage.tsx';
import { photosOf } from '../projects/photos.ts';
import { Under } from '../trace/Under.tsx';
import { skillWords, TIED, whoTheyAre } from './ties.ts';
import './person.css';

type Someone = NonNullable<Page<'person'>>;

const TRUST: Record<Someone['trust'], string> = {
  new: 'New here',
  known: 'Known in their pod',
  trusted: 'Trusted across the cohort',
  steward: 'Looks after others’ trust',
};

function Way({ person }: { person: Someone }) {
  if (person.isYou) return null;
  if (person.way.length < 2) return <p className="ps-none">Nobody you know leads to {person.first} yet.</p>;
  return (
    <ol className="ps-way" aria-label={`How you are joined to ${person.first}`}>
      {person.way.map((step) => (
        <li key={step.id}>
          {step.tie && <span className="ps-tie">{TIED[step.tie].replace(/^have /, '')}</span>}
          {step.first === 'You' || step.id === person.id ? (
            <span className={`ps-step${step.first === 'You' ? ' is-you' : ''}`}>
              {step.first !== 'You' && <Face who={step} small />}
              {step.first}
            </span>
          ) : (
            <Link className="ps-step" to={`/people/${step.id}`}>
              <Face who={step} small />
              {step.first}
            </Link>
          )}
        </li>
      ))}
    </ol>
  );
}

function Give({ person }: { person: Someone }) {
  const [given, setGiven] = useState<number | null>(null);
  const open = person.gifts.filter((gift) => gift.step);
  if (person.isYou || (!open.length && given === null)) return null;
  return (
    <section className="ps-give">
      <h2>Thank {person.first}</h2>
      <p aria-live="polite">
        {given === null
          ? 'Credits, for nothing asked back.'
          : `${given} credits are ${person.first}’s now. Thank you.`}
      </p>
      <div>
        {open.map(({ credits, step }) => (
          <button
            key={credits}
            className="cc-pill"
            onClick={() => void take(step!).then((ok) => ok && setGiven(credits))}
          >
            {credits}
          </button>
        ))}
      </div>
    </section>
  );
}

export default function Person() {
  const { id = '' } = useParams();
  const read = usePage({ name: 'person', id });
  // The page of the person before stands until this one has been read.
  const person = read?.id === id ? read : undefined;

  return (
    <PortalPage portal="connections" title={person?.name ?? 'Somebody'} tone="night" className="ps">
      <Link to="/connections" className="po-back ps-back">
        <Icon name="back" size={18} /> Connections
      </Link>
      {read === null && <h1 className="ps-missing">Nobody here goes by that name.</h1>}
      {person && (
        <div className="ps-page">
          <section className="ps-who cc-glass" aria-label={person.name}>
            <Face who={person} />
            <h1>{person.name}</h1>
            <p className="ps-role">{whoTheyAre(person)}</p>
            {(person.bio || person.steward) && (
              <p className="ps-bio">{person.bio || `Steward of the ${person.pod}.`}</p>
            )}
            <Way person={person} />
            <div className="ps-do">
              {person.hello && (
                <button className="cc-pill is-voice" onClick={() => void take(person.hello!)}>
                  {person.samePod
                    ? `Say hello to ${person.first}`
                    : `Ask ${person.way[1].first} to introduce you`}
                </button>
              )}
              {person.known && !person.isYou && (
                <span className="ps-met">
                  <Icon name="check" size={18} /> You have met
                </span>
              )}
              {person.vouch.step && (
                <button className="cc-pill is-action" onClick={() => void take(person.vouch.step!)}>
                  Vouch for {person.first}
                </button>
              )}
              <Under subject={person.trace} about={person.name} />
            </div>
          </section>

          <div className="ps-more">
            <section className="ps-holds cc-glass">
              <h2>What {person.first} holds</h2>
              <ul>
                {person.holds.map((skill) => (
                  <li key={skill}>{skillWords(skill)}</li>
                ))}
                <li className="is-time">{person.hours} hours a week</li>
              </ul>
              <div className="ps-trust">
                <p>
                  <b>{TRUST[person.trust]}</b>
                  {person.vouch.count > 0
                    ? `Vouched for by ${person.vouch.count === 1 ? 'one person' : `${person.vouch.count} people`}${person.vouch.given ? ', you among them' : ''}`
                    : 'Nobody has vouched for them yet'}
                </p>
                <ul aria-label="Vouched for by">
                  {person.vouch.people.map((from) => (
                    <li key={from.id}>
                      <Link to={`/people/${from.id}`} title={from.name}>
                        <Face who={from} small />
                        <span className="cc-sr">{from.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {person.places.length > 0 && (
              <section className="ps-places">
                <h2 className="cc-sr">Where {person.first} gives time</h2>
                <ul>
                  {person.places.map((place) => (
                    <li key={place.id}>
                      <Link to={`/projects/${place.id}`}>
                        <img src={photosOf(place.id).tall} alt="" />
                        <span>
                          <b>{place.name}</b>
                          {place.hours === 1 ? 'An hour' : `${place.hours} hours`} a week
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {person.posts.length > 0 && (
              <section className="ps-posts">
                <h2 className="cc-sr">What {person.first} is offering and asking for</h2>
                <ul>
                  {person.posts.map((post) => (
                    <li key={post.id}>
                      <PostCard post={post} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <Give key={person.id} person={person} />
          </div>
        </div>
      )}
    </PortalPage>
  );
}
