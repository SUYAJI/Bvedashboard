// The parts of the member's AD4M agent that are settings, not state: the Social DNA their
// neighbourhoods run and the layers the boot sequence brings up. Everything that changes, the
// identifier, the links and who is in step, comes from the engine.
export const shortDid = (did: string) => `${did.slice(0, 14)}\u2026${did.slice(-4)}`;

export const SOCIAL_DNA = {
  name: 'Restore the Village',
  signals: ['Have', 'Want', 'Agree'],
} as const;

/** The four layers the boot sequence brings up, in order. */
export const LAYERS = ['Agent', 'Perspective', 'Neighbourhood', 'Blue'] as const;
export type Layer = (typeof LAYERS)[number];
