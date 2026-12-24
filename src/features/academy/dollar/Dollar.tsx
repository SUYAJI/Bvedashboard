// Where a dollar goes. The member spends $100 at a chain and watches it leave, links three local
// places, then spends the same $100 and watches it get spent again at each stop.
import { useEffect, useState } from 'react';
import { Glyph } from '../../../ui/glyphs.tsx';
import { Lesson } from '../Lesson.tsx';
import { CHAIN_STAYS, circulate } from './dollar.ts';

type Point = [x: number, y: number];
const YOU: Point = [10, 56];
const CHAIN: Point = [46, 16];
const OUT: Point = [93, 16];
const LOCALS: Array<{ id: string; name: string; at: Point }> = [
  { id: 'grocer', name: 'Corner grocer', at: [36, 66] },
  { id: 'library', name: 'Tool library', at: [58, 44] },
  { id: 'bakery', name: 'Bakery', at: [62, 86] },
  { id: 'cafe', name: 'Café', at: [84, 62] },
];
const LINKS = 3;
const HOP = 750;

const at = ([x, y]: Point) => ({ left: `${x}%`, top: `${y}%` });
const line = (points: Point[]) => points.map(([x, y]) => `${x},${y}`).join(' ');

export default function Dollar() {
  const [linked, setLinked] = useState<string[]>([]);
  const [chainDone, setChainDone] = useState(false);
  const [localDone, setLocalDone] = useState(false);
  /** The trip in progress, and how many of its stops the coin has reached. */
  const [trip, setTrip] = useState<{ route: 'chain' | 'local'; reached: number } | null>(null);

  const stops = linked.map((id) => LOCALS.find((l) => l.id === id)!.at);
  const route: Point[] = trip?.route === 'chain' ? [YOU, CHAIN, OUT] : [YOU, ...stops, OUT];
  const totals = circulate(100, LINKS);

  useEffect(() => {
    if (!trip) return;
    const last = trip.reached === route.length - 1;
    const id = window.setTimeout(() => {
      if (!last) return setTrip({ ...trip, reached: trip.reached + 1 });
      if (trip.route === 'chain') setChainDone(true);
      else setLocalDone(true);
      setTrip(null);
    }, HOP);
    return () => window.clearTimeout(id);
  }, [trip, route.length]);

  const step = !chainDone ? 0 : linked.length < LINKS ? 1 : 2;
  const localStops = trip?.route === 'local' ? Math.min(trip.reached, LINKS) : localDone ? LINKS : 0;
  const worked = localStops ? totals[localStops - 1] : 0;
  const stayed = chainDone || (trip?.route === 'chain' && trip.reached >= 1) ? CHAIN_STAYS : 0;
  const coin = trip ? route[trip.reached] : YOU;

  const replay = () => {
    setLinked([]);
    setChainDone(false);
    setLocalDone(false);
    setTrip(null);
  };

  return (
    <Lesson
      id="dollar"
      step={step}
      done={localDone}
      caption={
        [
          'You have $100 to spend on groceries this week.',
          'Now pick three places nearby that could buy from each other.',
          'Same $100. This time it starts at a neighbor’s till.',
        ][step]
      }
      action={
        step === 0
          ? {
              label: 'Spend $100 at the chain',
              onClick: () => setTrip({ route: 'chain', reached: 0 }),
              disabled: !!trip,
            }
          : step === 2
            ? {
                label: 'Spend the same $100',
                onClick: () => setTrip({ route: 'local', reached: 0 }),
                disabled: !!trip,
              }
            : undefined
      }
      onReplay={replay}
    >
      <div className="dollar">
        <div className="dollar-map">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polyline className="dollar-road is-out" points={line([YOU, CHAIN, OUT])} />
            {stops.length > 0 && (
              <polyline
                className="dollar-road is-local"
                points={line([YOU, ...stops, ...(stops.length === LINKS ? [OUT] : [])])}
              />
            )}
          </svg>

          <span className="dollar-node is-you" style={at(YOU)}>
            <i>
              <Glyph name="you" size={20} />
            </i>
            You
          </span>
          <span className="dollar-node is-chain" style={at(CHAIN)}>
            <i>
              <Glyph name="marketplace" size={20} />
            </i>
            Chain store
          </span>
          <span className="dollar-node is-exit" style={at(OUT)}>
            <i>
              <Glyph name="arrow" size={20} />
            </i>
            Out of town
          </span>
          {LOCALS.map((place) => {
            const order = linked.indexOf(place.id);
            return (
              <button
                key={place.id}
                className={`dollar-node is-local${order >= 0 ? ' is-linked' : ''}`}
                style={at(place.at)}
                onClick={() => setLinked((prev) => (prev.includes(place.id) ? prev : [...prev, place.id]))}
                disabled={step !== 1 || order >= 0}
                aria-pressed={order >= 0}
              >
                <i>{order >= 0 && <b className="bv-num">{order + 1}</b>}</i>
                {place.name}
              </button>
            );
          })}

          {(trip || step !== 1) && !localDone && (
            <span className={`dollar-coin${trip ? ' is-moving' : ''}`} style={at(coin)} aria-hidden="true">
              $
            </span>
          )}
        </div>

        <dl className="dollar-meters">
          <div className={stayed ? 'is-on' : ''}>
            <dt>Stayed here, at the chain</dt>
            <dd>
              <b className="bv-num">${stayed}</b>
              <i style={{ transform: `scaleX(${stayed / totals[LINKS - 1]})` }} />
            </dd>
          </div>
          <div className={worked ? 'is-on is-local' : 'is-local'}>
            <dt>Work done here, between neighbors</dt>
            <dd>
              <b className="bv-num">${worked}</b>
              <i style={{ transform: `scaleX(${worked / totals[LINKS - 1]})` }} />
            </dd>
          </div>
        </dl>
      </div>
    </Lesson>
  );
}
