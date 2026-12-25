// The community exchange: what people and places give, lend and do for Community Credits, laid out
// as photographs on a stall, and on the other side of it what people are looking for.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usePage, type Page } from '../../show/live.ts';
import { PortalPage } from '../portals/PortalPage.tsx';
import { PlaceCard } from './PlaceCard.tsx';
import { PostCard } from './PostCard.tsx';
import type { Market as Stall } from './price.ts';
import './market.css';

const SHELVES = {
  all: 'Everything',
  hours: 'Hours',
  things: 'Things',
  places: 'From places',
  wanted: 'Wanted',
} as const;
type Shelf = keyof typeof SHELVES;

/** What is on one shelf: the member's agreements first, then people and places by turns. */
function onShelf(stall: Stall, shelf: Shelf) {
  const posts =
    shelf === 'wanted'
      ? stall.wanted
      : shelf === 'places'
        ? []
        : stall.offers.filter((o) => shelf === 'all' || (shelf === 'hours') === (o.hours !== null));
  const places = shelf === 'all' || shelf === 'places' ? stall.places : [];
  const every = Math.max(1, Math.ceil(posts.length / (places.length + 1)));
  const cards = posts.flatMap((post, i) => {
    const place = (i + 1) % every === 0 ? places[(i + 1) / every - 1] : undefined;
    return [
      <PostCard key={post.id} post={post} named />,
      place && <PlaceCard key={place.id} offer={place} />,
    ];
  });
  const shown = Math.floor(posts.length / every);
  return [...cards, ...places.slice(shown).map((place) => <PlaceCard key={place.id} offer={place} />)];
}

/** What the member can spend, said plainly. */
function Purse({ stall }: { stall: Page<'market'> }) {
  const room = stall.balance + stall.limit;
  return (
    <p className="mk-purse">
      <b>{stall.balance}</b> credits
      <span>
        {room > 0
          ? `Up to ${room} to spend. Giving an hour brings in 10.`
          : 'Giving an hour somewhere brings in 10.'}
      </span>
    </p>
  );
}

export default function Market() {
  const stall = usePage({ name: 'market' });
  const [shelf, setShelf] = useState<Shelf>('all');

  return (
    <PortalPage portal="marketplace" className="mk">
      <section className="mk-counter cc-glass-day" aria-label="Community exchange">
        <div>
          <h1>Marketplace</h1>
          <p>An hour is worth the same, whoever gives it.</p>
        </div>
        {stall && <Purse stall={stall} />}
        <div className="mk-shelves" role="group" aria-label="Show">
          {(Object.keys(SHELVES) as Shelf[]).map((id) => (
            <button key={id} className="cc-pill" aria-pressed={shelf === id} onClick={() => setShelf(id)}>
              {SHELVES[id]}
            </button>
          ))}
          <Link className="cc-pill is-voice" to="/create">
            Put something out
          </Link>
        </div>
      </section>
      <div className="mk-stall" aria-busy={!stall}>
        {stall && onShelf(stall, shelf)}
      </div>
    </PortalPage>
  );
}
