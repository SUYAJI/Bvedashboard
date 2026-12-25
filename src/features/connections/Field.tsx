// The network drawn as people standing around the member, joined by threads. A thread is bright once
// the two have met, and faint until then.
import { useRef } from 'react';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import { useSize } from '../../lib/useSize.ts';
import { Face } from '../../ui/Face.tsx';
import { constellation, threadPath } from './constellation.ts';
import type { Connections } from './ties.ts';

interface FieldProps {
  network: Connections | undefined;
  chosen: string | null;
  /** The people a search has found, or null when nobody is being looked for. */
  lit: Set<string> | null;
  onChoose: (id: string) => void;
}

export function Field({ network, chosen, lit, onChoose }: FieldProps) {
  const frame = useRef<HTMLElement>(null);
  const size = useSize(frame);
  const still = useReducedMotion();
  const placed = network && size && constellation(network.near, network.far, size);

  const spot = new Map(placed ? [...placed.near, ...placed.far].map((star) => [star.id, star]) : []);
  const youId = network?.you.id ?? '';
  const at = (id: string) => (id === youId ? placed!.you : spot.get(id));

  // The way to whoever is chosen, or the way the newest question went.
  const via = network?.far.find((p) => p.id === chosen)?.via;
  const way = chosen
    ? [youId, ...(via ? [via] : []), chosen]
    : !lit && network?.asked
      ? network.asked.way
      : [];
  const onWay = (a: string, b: string) => way.some((id, i) => id === a && way[i + 1] === b);
  const standing = (id: string) =>
    way.includes(id)
      ? ' is-way'
      : lit
        ? lit.has(id)
          ? ' is-lit'
          : ' is-dim'
        : way.length > 1
          ? ' is-dim'
          : '';

  const threads =
    network && placed
      ? [
          ...network.near.map((p) => ({ from: youId, to: p.id, met: p.met })),
          ...network.far.map((p) => ({ from: p.via, to: p.id, met: false })),
        ]
      : [];

  return (
    <section
      ref={frame}
      className="cn-field"
      aria-label="Your network"
      aria-busy={!network}
      data-close={size && size.width < 520 ? '' : undefined}
    >
      {placed && network && (
        <>
          <svg width={size.width} height={size.height} aria-hidden="true">
            {threads.map(({ from, to, met }) => {
              const [a, b] = [at(from), at(to)];
              if (!a || !b) return null;
              const lead = onWay(from, to);
              const d = threadPath(a, b);
              return (
                <g key={`${from} ${to}`} className={`cn-thread${lead ? ' is-way' : met ? ' is-met' : ''}`}>
                  <path d={d} />
                  {lead && !still && (
                    <circle r="4.5">
                      <animateMotion dur="1.5s" repeatCount="indefinite" path={d} />
                    </circle>
                  )}
                </g>
              );
            })}
          </svg>
          <span className="cn-you" style={{ left: placed.you.x, top: placed.you.y }}>
            You
          </span>
          <ul>
            {[...network.near, ...network.far].map((p, i) => {
              const star = spot.get(p.id)!;
              const far = 'via' in p;
              return (
                <li key={p.id} style={{ left: star.x, top: star.y, ['--turn' as string]: i }}>
                  <button
                    type="button"
                    className={`cn-star${far ? ' is-far' : ''}${!far && p.met ? ' is-met' : ''}${standing(p.id)}`}
                    aria-pressed={p.id === chosen}
                    onClick={() => onChoose(p.id)}
                  >
                    <Face who={p} />
                    <span>{p.first}</span>
                    <span className="cc-sr">
                      {p.role}, {p.hood}
                      {far ? `, through ${network.near.find((n) => n.id === p.via)?.first ?? 'someone'}` : ''}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
