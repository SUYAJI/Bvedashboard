// The seven areas of the console, in the order the member moves through them.
export const AREAS = [
  { id: 'overview', label: 'Overview', title: 'Restore the Village', to: '/console' },
  { id: 'layers', label: 'Layers', title: 'Layers', to: '/console/layers' },
  { id: 'communities', label: 'Communities', title: 'Communities', to: '/console/communities' },
  { id: 'economics', label: 'Economics', title: 'Economics', to: '/console/economics' },
  { id: 'academy', label: 'Academy', title: 'Orchestrator Academy', to: '/console/academy' },
  { id: 'analytics', label: 'Analytics', title: 'Analytics', to: '/console/analytics' },
  { id: 'settings', label: 'Settings', title: 'Settings', to: '/console/settings' },
] as const;

export type AreaId = (typeof AREAS)[number]['id'];

/** The four layers of the ecosystem, from the ground up. */
export const LAYERS = ['restore', 'train', 'reinvest', 'power'] as const;
export type LayerId = (typeof LAYERS)[number];
