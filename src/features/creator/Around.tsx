// Beside the wheel: before anything is said, what other people are after. Once there is something,
// who it fits, how far it will be shared and what it moves. Once it is minted, what happens next.
import { Link } from 'react-router-dom';
import type { Page } from '../../show/live.ts';
import { Face } from '../../ui/Face.tsx';
import { Under } from '../trace/Under.tsx';
import { KINDS } from './kinds.ts';

type Reading = Page<'creator'>;

interface AroundProps {
  reading: Reading | undefined;
  minted: boolean;
  /** Begins from something somebody else has said. */
  onStart: (text: string) => void;
}

function People({ list }: { list: Reading['fits'] }) {
  return (
    <ul className="cr-people">
      {list.map(({ who, line }) => (
        <li key={`${who.id} ${line}`}>
          <Face who={who} small />
          <p>
            <b>{who.first}</b> {line}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function Around({ reading, minted, onStart }: AroundProps) {
  if (!reading) return <section className="cr-around cc-glass-day" aria-busy="true" />;
  const words = KINDS[reading.kind];
  const event = reading.kind === 'event';

  if (!reading.sector)
    return (
      <section className="cr-around cc-glass-day" aria-label={words.around}>
        <h2>{words.around}</h2>
        {event ? (
          <People list={reading.around} />
        ) : (
          <ul className="cr-starts">
            {reading.around.map(({ who, line }) => (
              <li key={`${who.id} ${line}`}>
                <button type="button" onClick={() => onStart(line)}>
                  <Face who={who} small />
                  <span>{line}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    );

  const latest = reading.fits.length;
  return (
    <section className="cr-around cc-glass-day" aria-live="polite">
      <h2>
        {minted
          ? words.made
          : event
            ? latest
              ? 'Who would come first'
              : 'Word would go round'
            : latest
              ? 'Who it fits right now'
              : 'Nobody just yet'}
      </h2>
      {latest > 0 ? (
        <People list={reading.fits.map((fit) => (minted && event ? { ...fit, line: 'Is coming' } : fit))} />
      ) : (
        <p>
          {event
            ? 'Nobody in your pod is free then. Word goes round the cohort, and more sign up each week.'
            : 'It stays open, and Blue watches for someone it fits.'}
        </p>
      )}
      <dl>
        <div>
          <dt>Shared with</dt>
          <dd>
            {reading.shared}
            {!minted && !event && <Link to="/me">Change</Link>}
          </dd>
        </div>
        {event ? (
          <div>
            <dt>Room for</dt>
            <dd>{reading.room?.capacity ?? 0} people</dd>
          </div>
        ) : (
          <div>
            <dt>{reading.kind === 'offer' ? 'Brings you' : 'Costs you'}</dt>
            <dd>{reading.credits} credits for two hours</dd>
          </div>
        )}
      </dl>
      {minted && (
        <div className="cr-next">
          <Link className="cc-pill is-voice" to="/">
            See what Blue has
          </Link>
          <Under subject="me" about="what you have just said" compact />
        </div>
      )}
    </section>
  );
}
