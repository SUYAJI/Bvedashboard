// The photograph a daytime screen sits on. Unless the screen brings its own it follows the clock:
// morning mist, afternoon sun, evening dusk.
import { useLayoutEffect, useRef } from 'react';
import { daypart, type Daypart } from './daylight.ts';
import afternoon from './media/afternoon.webp';
import evening from './media/evening.webp';
import morning from './media/morning.webp';
import { onShow } from './photograph.ts';
import './identity.css';

const PHOTOGRAPHS: Record<Daypart, string> = { morning, afternoon, evening };

export function Ground({ soft = false, src }: { soft?: boolean; src?: string }) {
  const photo = useRef<HTMLImageElement>(null);

  useLayoutEffect(() => {
    if (photo.current) return onShow(photo.current);
  }, [src]);

  return (
    <div className={`cc-ground${soft ? ' is-soft' : ''}`} aria-hidden="true">
      <img ref={photo} src={src ?? PHOTOGRAPHS[daypart(new Date().getHours())]} alt="" />
    </div>
  );
}
