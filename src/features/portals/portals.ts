// The eight portals: what each is called, where it leads, the place seen through its lens and the
// photograph it opens onto.
import type { PortalId } from '../../network/select/portals.ts';
import portland from '../networks/media/portland.webp';
import connections from './media/connections.webp';
import connectionsLens from './media/connections-lens.webp';
import creator from './media/creator.webp';
import creatorLens from './media/creator-lens.webp';
import focus from './media/focus.webp';
import focusLens from './media/focus-lens.webp';
import learnLens from './media/learn-lens.webp';
import marketplace from './media/marketplace.webp';
import marketplaceLens from './media/marketplace-lens.webp';
import networksLens from './media/networks-lens.webp';
import projects from './media/projects.webp';
import projectsLens from './media/projects-lens.webp';
import resources from './media/resources.webp';
import resourcesLens from './media/resources-lens.webp';

export type { PortalId };

export interface Portal {
  id: PortalId;
  label: string;
  to: string;
  lens: string;
  /** Learn keeps the photograph every daytime screen follows the clock with. */
  ground?: string;
}

export const PORTALS: readonly Portal[] = [
  { id: 'learn', label: 'Learn', to: '/learn', lens: learnLens },
  { id: 'connections', label: 'Connections', to: '/connections', lens: connectionsLens, ground: connections },
  { id: 'networks', label: 'Networks', to: '/networks', lens: networksLens, ground: portland },
  { id: 'creator', label: 'Creator', to: '/create', lens: creatorLens, ground: creator },
  { id: 'resources', label: 'Resources', to: '/resources', lens: resourcesLens, ground: resources },
  { id: 'projects', label: 'Projects', to: '/projects', lens: projectsLens, ground: projects },
  { id: 'marketplace', label: 'Marketplace', to: '/market', lens: marketplaceLens, ground: marketplace },
  { id: 'focus', label: 'Focus', to: '/focus', lens: focusLens, ground: focus },
];

export const portalOf = (id: PortalId): Portal => PORTALS.find((portal) => portal.id === id)!;
