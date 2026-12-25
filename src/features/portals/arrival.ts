// Lets whoever sent the member to another screen know when that screen is standing.
let waiting: (() => void) | null = null;

/** Called by the top bar, which every screen has, as soon as its screen is on the page. */
export function arrived() {
  waiting?.();
  waiting = null;
}

/** Settles when the next screen arrives, or after a moment if it never does. */
export const nextArrival = (within = 2500) =>
  new Promise<void>((resolve) => {
    waiting = resolve;
    setTimeout(resolve, within);
  });
