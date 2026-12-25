// The photograph a daytime screen sits on. Unless the screen brings its own it follows the clock:
// morning mist, afternoon sun, evening dusk.
import { useLayoutEffect, useRef, useState } from 'react';
import { daypart, type Daypart } from './daylight.ts';
import afternoon from './media/afternoon.webp';
import evening from './media/evening.webp';
import morning from './media/morning.webp';
import { onShow } from './photograph.ts';
import './identity.css';

const PHOTOGRAPHS: Record<Daypart, string> = { morning, afternoon, evening };

interface GroundProps {
  soft?: boolean;
  src?: string;
  /** A small picture of the same place, to stand on while the photograph is on its way. */
  first?: string;
}

export function Ground({ soft = false, src, first }: GroundProps) {
  const photo = useRef<HTMLImageElement>(null);
  const small = useRef<HTMLImageElement>(null);
  /** Null once it is known that the photograph was already here when the screen opened. */
  const [late, setLate] = useState<'waiting' | 'here' | null>(null);

  useLayoutEffect(() => {
    if (photo.current) setLate(photo.current.complete ? null : 'waiting');
  }, [src]);

  // Words are fitted to whichever of the two is in sight, never to both.
  useLayoutEffect(() => {
    const inSight = (late === 'waiting' && small.current) || photo.current;
    if (inSight) return onShow(inSight);
  }, [late, src]);

  return (
    <div className={`cc-ground${soft ? ' is-soft' : ''}`} aria-hidden="true">
      {late && first && <img ref={small} className="is-first" src={first} alt="" />}
      <img
        ref={photo}
        className={late === 'waiting' ? 'is-late' : undefined}
        src={src ?? PHOTOGRAPHS[daypart(new Date().getHours())]}
        alt=""
        onLoad={() => setLate((now) => now && 'here')}
      />
    </div>
  );
}
