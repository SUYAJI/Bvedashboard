// Every screen, loaded on its own.
import { lazy } from 'react';
import { portalScreens } from '../features/portals/screens.ts';

const load = {
  home: () => import('../features/home/Home.tsx'),
  ...portalScreens,
  person: () => import('../features/connections/Person.tsx'),
  project: () => import('../features/projects/Project.tsx'),
  series: () => import('../features/learn/SeriesPage.tsx'),
  episode: () => import('../features/learn/EpisodeRoute.tsx'),
  play: () => import('../features/play/Play.tsx'),
  experience: () => import('../features/play/PlayRoute.tsx'),
  blue: () => import('../features/blue/Blue.tsx'),
  me: () => import('../features/me/Me.tsx'),
  console: () => import('../features/console/Console.tsx'),
};

export const Home = lazy(load.home);
export const Learn = lazy(load.learn);
export const SeriesPage = lazy(load.series);
export const EpisodeRoute = lazy(load.episode);
export const Play = lazy(load.play);
export const PlayRoute = lazy(load.experience);
export const Blue = lazy(load.blue);
export const Me = lazy(load.me);
export const Console = lazy(load.console);
export const Connections = lazy(load.connections);
export const Person = lazy(load.person);
export const Networks = lazy(load.networks);
export const Creator = lazy(load.creator);
export const Resources = lazy(load.resources);
export const Projects = lazy(load.projects);
export const Project = lazy(load.project);
export const Market = lazy(load.marketplace);
export const Focus = lazy(load.focus);

/** Loaded by the screens themselves : what Blue says on Home, the panel that opens over any screen, and
    the four experiences. */
const within: (() => Promise<unknown>)[] = [
  () => import('../features/home/talk.ts'),
  () => import('../features/trace/TracePanel.tsx'),
  () => import('../features/portals/PortalsPanel.tsx'),
  () => load.experience().then(({ fetchExperiences }) => fetchExperiences()),
];

/** Fetch whatever is not here yet. One that fails is asked for again when it is opened. */
export function fetchScreens() {
  for (const fetch of [...Object.values(load), ...within]) fetch().catch(() => undefined);
}
