// How to load the screen behind each portal, so a lens can fetch it before it opens.
import type { PortalId } from './portals.ts';

export const portalScreens = {
  learn: () => import('../learn/Learn.tsx'),
  connections: () => import('../connections/Connections.tsx'),
  networks: () => import('../networks/Networks.tsx'),
  creator: () => import('../creator/Creator.tsx'),
  resources: () => import('../resources/Resources.tsx'),
  projects: () => import('../projects/Projects.tsx'),
  marketplace: () => import('../market/Market.tsx'),
  focus: () => import('../focus/Focus.tsx'),
} satisfies Record<PortalId, () => Promise<unknown>>;
