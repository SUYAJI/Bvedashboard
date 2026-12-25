// The six modules of the Blueprint DNA journey, named as the 2025 console named them, and the words
// for the kinds of token and the levels of sharing.
import type { View } from '../../show/live.ts';

export type Me = View['me'];
export type ModuleId = Me['modules'][number]['id'];
export type Token = Me['tree'][number]['kinds'][number]['tokens'][number];
export type Level = Me['privacy']['skills'];
export type Field = keyof Me['privacy'];

export const MODULES: Record<ModuleId, { title: string; line: string }> = {
  resources: { title: 'Personal Resources', line: 'Identify your top 5 resources.' },
  talents: { title: 'Talents & Strengths', line: 'Describe your strengths.' },
  needs: { title: 'Needs & Goals', line: 'What do you need in this season?' },
  identity: {
    title: 'Economic Identity Test',
    line: 'Find your core identity: Helper, Builder, Connector, Creator, Steward.',
  },
  pod: { title: 'Pod Introduction Room', line: 'Meet the eleven other people in your pod.' },
  summary: { title: 'Identity Summary Preview', line: 'See your active identity pattern.' },
};

export const KIND_LABEL: Record<Token['kind'], string> = {
  product: 'Things',
  service: 'Offers',
  time: 'Time',
  skill: 'Talents',
  need: 'Requests',
  gathering: 'Gatherings',
  project: 'Project',
  identity: 'Identity',
  learning: 'Learned',
};

export const LEVELS: Array<{ id: Level; label: string }> = [
  { id: 'me', label: 'Only you' },
  { id: 'pod', label: 'Your pod' },
  { id: 'network', label: 'The cohort' },
];

export const FIELDS: Array<{ id: Field; label: string; holds: string }> = [
  {
    id: 'skills',
    label: 'What you have and can do',
    holds: 'Your talents, time, offers and identity, and what you have learned.',
  },
  { id: 'needs', label: 'What you need', holds: 'Your requests and your project.' },
  { id: 'schedule', label: 'When you are free', holds: 'The days and evenings you can give.' },
  { id: 'location', label: 'Where you live', holds: 'Your neighborhood, for matches close to home.' },
  { id: 'budget', label: 'Your budget', holds: 'What you can put toward dues and shared costs.' },
];

/** Every token of the given kinds, with the ones held inside others. */
export function tokensOf(me: Me, ...kinds: Array<Token['kind']>): Token[] {
  const all = (token: Token): Token[] => [token, ...token.holds.flatMap(all)];
  return me.tree
    .flatMap((sector) => sector.kinds.flatMap((kind) => kind.tokens.flatMap(all)))
    .filter((token) => kinds.includes(token.kind));
}

/** "a, b and c". */
export const listed = (items: string[]) =>
  items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

export const title = (word: string) => word.charAt(0).toUpperCase() + word.slice(1).replaceAll('-', ' ');
