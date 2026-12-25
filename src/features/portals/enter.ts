// Going through a lens. The place behind it is fetched first. Then the lens grows from where it is
// until it is the whole window. Browsers without view transitions, and people who prefer no motion,
// simply arrive.
import type { MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetched } from '../../identity/photograph.ts';
import { nextArrival } from './arrival.ts';
import type { Portal } from './portals.ts';
import { portalScreens } from './screens.ts';
import './enter.css';

/** How long the lens waits for the place behind it before opening anyway. */
const PATIENCE = 1200;

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Fetch what is behind a lens. Called as soon as somebody reaches for one, and again as it opens. */
export const approach = (portal: Portal) =>
  Promise.allSettled([portalScreens[portal.id](), portal.ground && fetched(portal.ground)]);

/** Where the lens is, how wide it is, and how far it has to grow to reach the furthest corner. */
function measure(lens: Element) {
  const { left, top, width, height } = lens.getBoundingClientRect();
  const [x, y] = [left + width / 2, top + height / 2];
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const { style } = document.documentElement;
  style.setProperty('--lens-x', `${x}px`);
  style.setProperty('--lens-y', `${y}px`);
  style.setProperty('--lens-r', `${width / 2}px`);
  style.setProperty('--lens-far', `${far}px`);
}

const plain = (event: MouseEvent) =>
  event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/** A click handler for a link that holds a lens. A click that asks for a new tab is left alone. */
export function useEnter() {
  const navigate = useNavigate();
  return (event: MouseEvent<HTMLAnchorElement>, portal: Portal) => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (plain(event) || still || !document.startViewTransition) return;
    const lens = event.currentTarget.querySelector('.lens');
    if (!lens) return;
    event.preventDefault();
    const { dataset } = document.documentElement;
    if ('entering' in dataset) return;
    dataset.entering = '';
    void Promise.race([approach(portal), pause(PATIENCE)]).then(async () => {
      measure(lens);
      const opening = document.startViewTransition(async () => {
        const there = nextArrival();
        void navigate(portal.to);
        await there;
        window.scrollTo(0, 0);
      });
      await opening.finished.catch(() => undefined);
      delete dataset.entering;
    });
  };
}
