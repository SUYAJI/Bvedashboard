// The city from the air with the twelve pods on it. Each pod is a ring of its people, and a thread
// between two pods is as strong as the number of people who know each other across it.
import { useLayoutEffect, useRef, useState } from 'react';
import type { Page } from '../../show/live.ts';
import { threadPath } from '../connections/constellation.ts';
import { NAMED_ABOVE, placePhoto, spotOf, type Placed } from './city.ts';
import portland from './media/portland.webp';

type Networks = Page<'networks'>;

const DOTS = 12;

/** Measures the field against the page round it, and again whenever either changes. */
function usePhoto() {
  const field = useRef<HTMLElement>(null);
  const [photo, setPhoto] = useState<Placed | null>(null);
  useLayoutEffect(() => {
    const el = field.current;
    const page = el?.closest<HTMLElement>('.po');
    if (!el || !page) return;
    const place = () => {
      const [inner, outer] = [el.getBoundingClientRect(), page.getBoundingClientRect()];
      // On a large screen the page is drawn larger than its own pixels.
      const drawn = inner.width / el.offsetWidth || 1;
      setPhoto(
        placePhoto(
          { width: el.offsetWidth, height: el.offsetHeight },
          {
            left: (inner.left - outer.left) / drawn,
            top: (inner.top - outer.top) / drawn,
            right: (outer.right - inner.right) / drawn,
            bottom: (outer.bottom - inner.bottom) / drawn,
          },
        ),
      );
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(el);
    watch.observe(page);
    return () => watch.disconnect();
  }, []);
  return { field, photo };
}

interface CityMapProps {
  networks: Networks | undefined;
  chosen: string | null;
  onChoose: (podId: string) => void;
}

export function CityMap({ networks, chosen, onChoose }: CityMapProps) {
  const { field, photo } = usePhoto();
  const spots = photo && new Map(networks?.pods.map((pod) => [pod.id, spotOf(pod.id, photo)]));
  const most = networks?.ties[0]?.people ?? 1;

  return (
    <section ref={field} className="nw-field" aria-label="Pods across Portland" aria-busy={!networks}>
      {photo && (
        <img
          className={`nw-photo${photo.short.ends ? ' is-short-ends' : ''}${photo.short.sides ? ' is-short-sides' : ''}`}
          src={portland}
          alt=""
          style={{ left: photo.left, top: photo.top, width: photo.width }}
        />
      )}
      {networks && spots && (
        <>
          <svg className="nw-ties" aria-hidden="true">
            {networks.ties.map(({ from, to, people }) => {
              const [a, b] = [spots.get(from)!, spots.get(to)!];
              const lit = from === chosen || to === chosen;
              return (
                <path
                  key={`${from} ${to}`}
                  className={lit ? 'is-lit' : ''}
                  d={threadPath(a, b, 0.16)}
                  strokeWidth={1 + 5 * Math.sqrt(people / most)}
                />
              );
            })}
          </svg>
          <ul>
            {networks.pods.map((pod, i) => {
              const { x, y } = spots.get(pod.id)!;
              return (
                <li key={pod.id} style={{ left: x, top: y, ['--turn' as string]: i }}>
                  <button
                    type="button"
                    className={`nw-pod${pod.yours ? ' is-yours' : ''}${NAMED_ABOVE.has(pod.id) ? ' is-above' : ''}`}
                    aria-pressed={pod.id === chosen}
                    onClick={() => onChoose(pod.id)}
                  >
                    <svg viewBox="0 0 64 64" aria-hidden="true">
                      <circle className="nw-glass" cx="32" cy="32" r="21" />
                      {pod.people.slice(0, DOTS).map((person, n) => {
                        const turn = (n / DOTS) * Math.PI * 2 - Math.PI / 2;
                        return (
                          <circle
                            key={person.id}
                            className={person.isYou ? 'is-you' : person.known ? 'is-known' : ''}
                            cx={32 + Math.cos(turn) * 27}
                            cy={32 + Math.sin(turn) * 27}
                            r="3.4"
                          />
                        );
                      })}
                    </svg>
                    {/* The city centre has two names, and its neighbours are close. */}
                    <span>{pod.hood.split(' / ').at(-1)}</span>
                    {pod.yours && <span className="cc-sr">, your pod</span>}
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
