// Every screen, loaded on its own.
import { lazy } from 'react';

const load = {
  home: () => import('../features/home/Home.tsx'),
  learn: () => import('../features/learn/Learn.tsx'),
  series: () => import('../features/learn/SeriesPage.tsx'),
  episode: () => import('../features/learn/EpisodeRoute.tsx'),
  play: () => import('../features/play/Play.tsx'),
  experience: () => import('../features/play/PlayRoute.tsx'),
  blue: () => import('../features/blue/Blue.tsx'),
  me: () => import('../features/me/Me.tsx'),
};

export const Home = lazy(load.home);
export const Learn = lazy(load.learn);
export const SeriesPage = lazy(load.series);
export const EpisodeRoute = lazy(load.episode);
export const Play = lazy(load.play);
export const PlayRoute = lazy(load.experience);
export const Blue = lazy(load.blue);
export const Me = lazy(load.me);

/** Loaded by the screens themselves : what Blue says on Home, the panel that opens over any screen, and
    the four experiences. */
const within: (() => Promise<unknown>)[] = [
  () => import('../features/home/talk.ts'),
  () => import('../features/trace/TracePanel.tsx'),
  () => load.experience().then(({ fetchExperiences }) => fetchExperiences()),
];

/** Fetch whatever is not here yet. One that fails is asked for again when it is opened. */
export function fetchScreens() {
  for (const fetch of [...Object.values(load), ...within]) fetch().catch(() => undefined);
}
