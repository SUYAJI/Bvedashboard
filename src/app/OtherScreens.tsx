// Once the first screen is up and the browser is idle, fetch the others, so moving between screens
// does not wait on the network. Skipped for anyone who has asked their browser to save data.
// It sits inside Suspense, which holds its effect back until the first screen is showing.
import { useEffect } from 'react';
import { fetchScreens } from './screens.ts';

interface Connection {
  saveData?: boolean;
}

export function OtherScreens() {
  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: Connection };
    if (connection?.saveData) return;
    // Safari has no requestIdleCallback.
    if (!('requestIdleCallback' in window)) {
      const id = setTimeout(fetchScreens, 1500);
      return () => clearTimeout(id);
    }
    const id = requestIdleCallback(fetchScreens, { timeout: 4000 });
    return () => cancelIdleCallback(id);
  }, []);
  return null;
}
