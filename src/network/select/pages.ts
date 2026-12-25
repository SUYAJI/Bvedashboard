// The portals and the console, each read from the engine only while somebody is looking at it. The
// view every screen shares stays small, and a page's own reading comes with it.
import type { Engine } from '../engine.ts';
import type { Part } from '../forecast.ts';
import { selectConnections } from './connections.ts';
import { selectConsole } from './console.ts';
import { selectCreator, type CreatorDraft } from './creator.ts';
import { selectFocus } from './focus.ts';
import { selectMarket } from './market.ts';
import { selectNetworks } from './networks.ts';
import { selectPerson } from './person.ts';
import { selectProject, selectProjects } from './projects.ts';
import { selectResources } from './resources.ts';

/** What each portal has to be told to be read, besides its name. */
interface Asks {
  connections: object;
  person: { id: string };
  networks: object;
  creator: { draft: CreatorDraft };
  resources: object;
  projects: object;
  project: { id: string };
  market: object;
  focus: object;
  console: { without: Part[] };
}

const PAGES = {
  connections: selectConnections,
  person: (engine: Engine, { id }: Asks['person']) => selectPerson(engine, id),
  networks: selectNetworks,
  creator: (engine: Engine, { draft }: Asks['creator']) => selectCreator(engine, draft),
  resources: selectResources,
  projects: selectProjects,
  project: (engine: Engine, { id }: Asks['project']) => selectProject(engine, id),
  market: selectMarket,
  focus: selectFocus,
  console: (engine: Engine, { without }: Asks['console']) => selectConsole(engine, without),
};

export type PageName = keyof Asks;
export type PageAsk = { [Name in PageName]: { name: Name } & Asks[Name] }[PageName];
export type Page<Name extends PageName> = ReturnType<(typeof PAGES)[Name]>;
export type AnyPage = Page<PageName>;

/** What one portal shows right now. */
export const selectPage = (engine: Engine, ask: PageAsk): AnyPage =>
  (PAGES[ask.name] as (engine: Engine, ask: PageAsk) => AnyPage)(engine, ask);
