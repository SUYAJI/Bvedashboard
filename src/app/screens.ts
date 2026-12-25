// Every screen, loaded on its own.
import { lazy } from 'react';

const load = {
  home: () => import('../features/home/Home.tsx'),
  learn: () => import('../features/learn/Learn.tsx'),
  series: () => import('../features/learn/SeriesPage.tsx'),
  episode: () => import('../features/learn/EpisodeRoute.tsx'),
  lesson: () => import('../features/academy/LessonRoute.tsx'),
  blue: () => import('../features/blue/Blue.tsx'),
  me: () => import('../features/me/Me.tsx'),
  show: () => import('../show/Show.tsx').then((m) => ({ default: m.Show })),
};

export const Home = lazy(load.home);
export const Learn = lazy(load.learn);
export const SeriesPage = lazy(load.series);
export const EpisodeRoute = lazy(load.episode);
export const LessonRoute = lazy(load.lesson);
export const Blue = lazy(load.blue);
export const Me = lazy(load.me);
export const Show = lazy(load.show);

/** Loaded by the screens themselves : what Blue says on Home, and the panel that opens over any screen. */
const within = [() => import('../features/home/talk.ts'), () => import('../features/trace/TracePanel.tsx')];

/** Fetch whatever is not here yet. One that fails is asked for again when it is opened. */
export function fetchScreens() {
  for (const fetch of [...Object.values(load), ...within]) fetch().catch(() => undefined);
}
