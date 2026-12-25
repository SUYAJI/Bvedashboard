// One part of the place, and how much has been poured into it. Pressing and holding pours. The ring
// is marked where its floor is. From a keyboard it is a slider: the arrows pour and take back.
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { money } from '../../../lib/words.ts';
import { PARTS, SHARE, SHARES, type PartId } from './value.ts';

const FIRST_MS = 320;
const EVERY_MS = 130;
const R = 43;
const AROUND = 2 * Math.PI * R;
/** The ring shows up to this many shares, so a floor sits where the eye can judge it. */
const FULL = SHARES / 2;

interface DialProps {
  id: PartId;
  shares: number;
  /** Shares that can still be poured. */
  left: number;
  /** Left out while the member may not pour. */
  onPour?: (by: 1 | -1) => void;
  /** What it turned into, once it is agreed. */
  became?: string;
}

/** Calls again and again while something is held down. */
function useHold(act: (() => void) | undefined) {
  const latest = useRef(act);
  const timer = useRef(0);
  useEffect(() => {
    latest.current = act;
  }, [act]);
  const stop = () => window.clearTimeout(timer.current);
  useEffect(() => stop, []);
  return {
    onPointerDown: (event: PointerEvent) => {
      if (event.button !== 0 || !latest.current) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const again = (wait: number) => {
        latest.current?.();
        timer.current = window.setTimeout(() => again(EVERY_MS), wait);
      };
      stop();
      again(FIRST_MS);
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    onLostPointerCapture: stop,
  };
}

export function Dial({ id, shares, left, onPour, became }: DialProps) {
  const part = PARTS[id];
  const pouring = useHold(onPour && (() => onPour(1)));
  const taking = useHold(onPour && (() => onPour(-1)));
  const under = shares < part.floor;
  const mark = (part.floor / FULL) * 360 - 90;

  const press = (event: KeyboardEvent) => {
    const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[event.key] as 1 | -1 | undefined;
    if (!by || !onPour) return;
    event.preventDefault();
    onPour(by);
  };

  return (
    <div
      className={`vl-part${under ? ' is-under' : ''}${onPour ? ' is-open' : ''}`}
      style={{ ['--tone' as string]: part.tone }}
    >
      <div
        className="vl-dial"
        role="slider"
        tabIndex={0}
        aria-label={part.name}
        aria-valuemin={0}
        aria-valuemax={shares + left}
        aria-valuenow={shares}
        aria-valuetext={`${money(shares * SHARE)}. ${under ? `Needs ${money(part.floor * SHARE)}.` : 'Has what it needs.'}`}
        aria-disabled={!onPour}
        onKeyDown={press}
        {...pouring}
      >
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle className="vl-track" cx="50" cy="50" r={R} />
          <circle
            className="vl-need"
            cx="50"
            cy="50"
            r={R}
            strokeDasharray={`${(part.floor / FULL) * AROUND} ${AROUND}`}
          />
          <circle
            className="vl-has"
            cx="50"
            cy="50"
            r={R}
            strokeDasharray={`${Math.min(1, shares / FULL) * AROUND} ${AROUND}`}
          />
          <line
            className="vl-mark"
            x1="86"
            x2="99"
            y1="50"
            y2="50"
            transform={`rotate(${mark + 90 - 90} 50 50)`}
          />
        </svg>
        <b>{money(shares * SHARE)}</b>
      </div>
      <div className="vl-name">
        <b>{part.name}</b>
        <span>{became ?? (under ? `Needs ${money(part.floor * SHARE)}` : 'Has what it needs')}</span>
      </div>
      {onPour && (
        <button
          type="button"
          className="vl-back"
          disabled={shares === 0}
          aria-label={`Take some back from ${part.name}`}
          onClick={(event) => event.detail === 0 && onPour(-1)}
          {...taking}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 12h12" />
          </svg>
        </button>
      )}
    </div>
  );
}
