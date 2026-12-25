// The Ecosystem Simulator's eight experiences, named and grouped as the 2025 console had them.
// Four can be played.
import type { GroundPhoto } from './ground/Ground.tsx';
import canopy from './media/canopy.webp';
import canopyCard from './media/canopy-card.webp';
import delta from './media/delta.webp';
import deltaCard from './media/delta-card.webp';
import ferns from './media/ferns.webp';
import fernsCard from './media/ferns-card.webp';
import town from './media/town.webp';
import townCard from './media/town-card.webp';

export const PLAYABLE = [
  'cooperation-builder',
  'local-economy',
  'blueprint-dna',
  'value-distribution',
] as const;
export type PlayId = (typeof PLAYABLE)[number];

interface Experience {
  id: PlayId;
  title: string;
  /** The part of the ecosystem it is about. */
  about: string;
  /** What someone does in it, in one line. */
  line: string;
  /** Moments Blue walks through, for the marks at the top. */
  parts: number;
  /** The ground it is played on. */
  photo: GroundPhoto;
  card: string;
}

export const EXPERIENCES: Record<PlayId, Experience> = {
  'cooperation-builder': {
    id: 'cooperation-builder',
    title: 'Cooperation Builder',
    about: 'Community',
    line: 'Introduce three pairs, then step back.',
    parts: 4,
    photo: { src: canopy, aspect: 2400 / 1599, focus: [0.5, 0.46], gain: [1.06, 1.02, 0.98], rich: 1.02 },
    card: canopyCard,
  },
  'local-economy': {
    id: 'local-economy',
    title: 'Local Economy',
    about: 'Economics',
    line: 'Spend $100 twice, see where it goes.',
    parts: 4,
    photo: { src: town, aspect: 2400 / 1439, focus: [0.5, 0.62], gain: [1.08, 1.02, 0.96], rich: 1.08 },
    card: townCard,
  },
  'blueprint-dna': {
    id: 'blueprint-dna',
    title: 'Blueprint DNA',
    about: 'Foundation',
    line: 'Find what you bring, and who it is for.',
    parts: 4,
    photo: { src: ferns, aspect: 2400 / 1590, focus: [0.58, 0.56], gain: [2.1, 1.5, 1.35], rich: 0.86 },
    card: fernsCard,
  },
  'value-distribution': {
    id: 'value-distribution',
    title: 'Value Distribution',
    about: 'Economics',
    line: 'Share $10,000 so twelve will sign it.',
    parts: 4,
    photo: { src: delta, aspect: 2400 / 1896, focus: [0.5, 0.46], gain: [1.02, 0.98, 0.96], rich: 0.86 },
    card: deltaCard,
  },
};

/** The four that are not open yet. */
export const LOCKED: Array<{ id: string; title: string; about: string; line: string }> = [
  {
    id: 'resource-flow',
    title: 'Resource Flow',
    about: 'Foundation',
    line: 'Follow one resource through all four layers.',
  },
  {
    id: 'collective-governance',
    title: 'Collective Governance',
    about: 'Governance',
    line: 'Take one decision by vote, by consent and by trust.',
  },
  {
    id: 'orchestrator-path',
    title: 'Orchestrator Path',
    about: 'Leadership',
    line: 'Run a pod’s first meeting without running it.',
  },
  {
    id: 'community-scaling',
    title: 'Community Scaling',
    about: 'Community',
    line: 'Grow from one pod to twelve without losing anyone.',
  },
];

export const isPlayable = (id: string | undefined): id is PlayId =>
  (PLAYABLE as readonly string[]).includes(id ?? '');

export const playPath = (id: PlayId) => `/learn/play/${id}`;

/** The key an experience is paid under, once. */
export const keyOf = (id: PlayId) => `lesson:${id}`;

/** The one after this, round to the first. */
export const nextAfter = (id: PlayId): PlayId => PLAYABLE[(PLAYABLE.indexOf(id) + 1) % PLAYABLE.length];
