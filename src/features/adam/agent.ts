// The member's staged AD4M agent. In a real build these values come from the member's own AD4M
// node; here they are fixed so every screen can show the same identity and the same shared spaces.
export const AGENT = {
  did: 'did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK',
  devices: 2,
  languages: 3,
  baseLinks: 1284,
} as const;

export const shortDid = (did: string = AGENT.did) => `${did.slice(0, 14)}\u2026${did.slice(-4)}`;

export interface Neighbourhood {
  id: string;
  name: string;
  /** The 144 pattern: core circle, neighborhood pod, community cohort. */
  scale: 'Core circle' | 'Neighborhood pod' | 'Community cohort';
  peers: number;
  of: number;
}

export const NEIGHBOURHOODS: Neighbourhood[] = [
  { id: 'montavilla', name: 'Montavilla pod', scale: 'Neighborhood pod', peers: 8, of: 8 },
  { id: 'open-kitchen', name: 'Open Kitchen', scale: 'Neighborhood pod', peers: 31, of: 48 },
  { id: 'portland', name: 'Portland cohort', scale: 'Community cohort', peers: 121, of: 144 },
];

export const SOCIAL_DNA = {
  name: 'Restore the Village',
  version: 3,
  signals: ['Have', 'Want', 'Agree'],
} as const;

/** The four layers the boot sequence brings up, in order. */
export const LAYERS = ['Agent', 'Perspective', 'Neighbourhood', 'Blue'] as const;
export type Layer = (typeof LAYERS)[number];
