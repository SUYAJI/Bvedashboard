// The photograph every daytime screen sits on. It follows the clock: morning mist, afternoon sun,
// evening dusk.
import { daypart } from './daylight.ts';
import './identity.css';

export function Ground({ soft = false }: { soft?: boolean }) {
  return (
    <div
      className={`cc-ground is-${daypart(new Date().getHours())}${soft ? ' is-soft' : ''}`}
      aria-hidden="true"
    />
  );
}
