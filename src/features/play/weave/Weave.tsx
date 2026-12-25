// People or places on the ground, and the threads between them. A thread is drawn by dragging from
// one to another, or by choosing one and then the other, which is also how it works from a
// keyboard.
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { useReducedMotion } from '../../../lib/useReducedMotion.ts';
import { Loom, MARGIN } from './Loom.ts';
import type { Point } from './thread.ts';
import './weave.css';

export interface Place {
  id: string;
  /** Where its disc sits on the field, from 0 to 1 across and down. */
  at: Point;
  /** What is drawn there. Its words are also its name to a screen reader. */
  face: ReactNode;
  className?: string;
  /** Whether it has been picked. */
  on?: boolean;
  /** Holds its own controls, so it is only put in its place. */
  plain?: boolean;
}

export interface Tie {
  id: string;
  from: string;
  to: string;
  tone: string;
  flow?: number;
  lost?: boolean;
}

interface WeaveProps {
  places: readonly Place[];
  ties: readonly Tie[];
  /** Set while the member may draw threads. */
  onTie?: (from: string, to: string) => void;
  /** Set when pressing a place does something by itself, in place of choosing it as an end. */
  onPick?: (id: string) => void;
  /** The colour of the thread in the member's hand. */
  tone: string;
  /** What a chosen place is waiting for, said to a screen reader. */
  hint?: string;
  children?: ReactNode;
}

const DRAG_FROM = 8;

export function Weave({ places, ties, onTie, onPick, tone, hint, children }: WeaveProps) {
  const field = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const loom = useRef<Loom | null>(null);
  const still = useReducedMotion();
  const [size, setSize] = useState<Point>([0, 0]);
  const [held, setHeld] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const press = useRef<{ from: string; at: Point; dragging: boolean } | null>(null);

  useLayoutEffect(() => {
    const el = field.current!;
    const measure = () => setSize([el.clientWidth, el.clientHeight]);
    const seen = new ResizeObserver(measure);
    seen.observe(el);
    measure();
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    loom.current = new Loom(canvas.current!, still);
    return () => loom.current?.destroy();
  }, [still]);

  useEffect(() => {
    loom.current?.resize();
  }, [size, still]);

  useEffect(() => {
    const em = parseFloat(getComputedStyle(field.current!).fontSize);
    const spot = (id: string): Point => {
      const [x, y] = places.find((p) => p.id === id)!.at;
      return [x * size[0], y * size[1]];
    };
    loom.current?.set(
      ties.map(({ from, to, ...tie }) => {
        const others = places.filter(({ id }) => id !== from && id !== to).map(({ id }) => spot(id));
        const cards = others.flatMap(([x, y]): Point[] => [
          [x - 2.4 * em, y + 3.4 * em],
          [x + 2.4 * em, y + 3.4 * em],
        ]);
        return {
          ...tie,
          from: spot(from),
          to: spot(to),
          around: { others, cards, clear: 3.2 * em, field: size },
        };
      }),
    );
  }, [ties, places, size, still]);

  const pointAt = (event: PointerEvent): Point => {
    const box = field.current!.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  const nearest = ([x, y]: Point, not: string): string | null => {
    let best: string | null = null;
    let least = Math.max(64, size[0] * 0.055);
    for (const place of places) {
      if (place.id === not) continue;
      const far = Math.hypot(place.at[0] * size[0] - x, place.at[1] * size[1] - y);
      if (far < least) [best, least] = [place.id, far];
    }
    return best;
  };

  const down = (event: PointerEvent, id: string) => {
    if ((!onTie && !onPick) || event.button !== 0) return;
    press.current = { from: id, at: pointAt(event), dragging: false };
    // Released anywhere, the thread should hear about it.
    field.current!.setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent) => {
    const now = press.current;
    if (!now || !onTie) return;
    const at = pointAt(event);
    if (!now.dragging && Math.hypot(at[0] - now.at[0], at[1] - now.at[1]) < DRAG_FROM) return;
    now.dragging = true;
    const from = places.find((p) => p.id === now.from)!;
    const target = nearest(at, now.from);
    setHeld(now.from);
    setOver(target);
    loom.current?.hold({ from: [from.at[0] * size[0], from.at[1] * size[1]], to: at, tone });
  };
  const up = (event: PointerEvent) => {
    const now = press.current;
    press.current = null;
    if (!now) return;
    if (!now.dragging) return choose(now.from);
    const target = event.type === 'pointerup' ? nearest(pointAt(event), now.from) : null;
    loom.current?.hold(null);
    setHeld(null);
    setOver(null);
    if (target) onTie?.(now.from, target);
  };
  const choose = (id: string) => {
    if (onPick) return onPick(id);
    if (!onTie) return;
    if (held && held !== id) onTie(held, id);
    setHeld(held ? null : id);
  };

  return (
    <div
      className={`wv${onTie || onPick ? ' is-open' : ''}`}
      ref={field}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <canvas
        ref={canvas}
        aria-hidden="true"
        style={{ inset: -MARGIN, width: size[0] + 2 * MARGIN, height: size[1] + 2 * MARGIN }}
      />
      {size[0] > 0 &&
        places.map((place) =>
          place.plain ? (
            <div
              key={place.id}
              className={`wv-place is-plain ${place.className ?? ''}`}
              style={{ left: `${place.at[0] * 100}%`, top: `${place.at[1] * 100}%` }}
            >
              {place.face}
            </div>
          ) : (
            <button
              key={place.id}
              type="button"
              className={`wv-place ${place.className ?? ''}${held === place.id ? ' is-held' : ''}${over === place.id ? ' is-over' : ''}`}
              style={{ left: `${place.at[0] * 100}%`, top: `${place.at[1] * 100}%` }}
              aria-pressed={onPick ? place.on : onTie ? held === place.id : undefined}
              aria-disabled={!onTie && !onPick}
              onPointerDown={(event) => down(event, place.id)}
              // A pointer has already been dealt with on the way up. This is the keyboard.
              onClick={(event) => event.detail === 0 && choose(place.id)}
              onKeyDown={(event) => event.key === 'Escape' && setHeld(null)}
            >
              {place.face}
            </button>
          ),
        )}
      {hint && held && (
        <p className="cc-sr" aria-live="polite">
          {hint}
        </p>
      )}
      {children}
    </div>
  );
}
