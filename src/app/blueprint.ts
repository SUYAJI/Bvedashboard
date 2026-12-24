// Blueprint DNA: the profile every match starts from. The nine roles are the ones printed on the
// 2015 Blueprint DNA card; core, second and third follow the 2013 description of three "sectors".
// Nothing here changes the simulation's rules: it reads a person and writes ordinary postings.
import type {
  Category,
  Person,
  PostAction,
  ResourceKind,
  Schedule,
  Unit,
  World,
  BudgetBand,
} from '../sim/types.ts';
import { matchesFor } from '../sim/match.ts';

export const ROLES = [
  { id: 'Builder', line: 'You make and fix real things with your hands.' },
  { id: 'Developer', line: 'You make systems work: code, numbers, paperwork.' },
  { id: 'Designer', line: 'You give things a shape people want to use.' },
  { id: 'Storyteller', line: 'You make people feel it, in music, pictures or words.' },
  { id: 'Communicator', line: 'You teach, translate and explain until people understand each other.' },
  { id: 'Connector', line: 'You know who should meet, and you get them there.' },
  { id: 'Creative Orchestrator', line: 'You bring the people and the plan into the same room.' },
  { id: 'Visionary', line: 'You see what a place could become before it exists.' },
  { id: 'Perfector', line: 'You look after the details and the people until it is right.' },
] as const;
export type RoleId = (typeof ROLES)[number]['id'];
export const isRole = (s: string | undefined): s is RoleId => ROLES.some((r) => r.id === s);

const SKILL_ROLE: Record<string, RoleId[]> = {
  carpentry: ['Builder'],
  painting: ['Builder', 'Designer'],
  electrical: ['Builder'],
  plumbing: ['Builder'],
  mechanic: ['Builder', 'Perfector'],
  bikes: ['Builder'],
  sewing: ['Designer', 'Perfector'],
  gardening: ['Visionary', 'Perfector'],
  cooking: ['Perfector', 'Connector'],
  childcare: ['Perfector'],
  'first-aid': ['Perfector'],
  nursing: ['Perfector'],
  hosting: ['Connector', 'Creative Orchestrator'],
  music: ['Storyteller'],
  guitar: ['Storyteller'],
  piano: ['Storyteller'],
  drums: ['Storyteller'],
  production: ['Storyteller', 'Creative Orchestrator'],
  audio: ['Storyteller', 'Developer'],
  drawing: ['Designer'],
  photography: ['Designer', 'Storyteller'],
  organizing: ['Creative Orchestrator', 'Connector'],
  facilitation: ['Creative Orchestrator', 'Communicator'],
  teaching: ['Communicator'],
  translation: ['Communicator'],
  legal: ['Developer', 'Perfector'],
  accounting: ['Developer', 'Perfector'],
  data: ['Developer'],
  web: ['Developer', 'Designer'],
  driving: ['Connector'],
  cycling: ['Connector'],
  truck: ['Connector', 'Builder'],
  hauling: ['Builder'],
};
const INTEREST_ROLE: Partial<Record<Category, RoleId[]>> = {
  housing: ['Builder', 'Visionary'],
  repair: ['Builder'],
  food: ['Perfector', 'Connector'],
  care: ['Perfector'],
  wellness: ['Perfector'],
  learning: ['Communicator', 'Visionary'],
  arts: ['Storyteller', 'Designer'],
  land: ['Visionary'],
  tech: ['Developer'],
  mobility: ['Connector'],
  organizing: ['Creative Orchestrator', 'Connector'],
};

/** Core, second and third role. A role the person chose themselves is always the core. */
export function rolesFor(
  skills: string[],
  interests: string[],
  chosen?: string,
  nudges: string[] = [],
): RoleId[] {
  const score = new Map<RoleId, number>(ROLES.map((r) => [r.id, 0]));
  const add = (ids: RoleId[] | undefined, n: number) =>
    ids?.forEach((id, i) => score.set(id, score.get(id)! + n / (i + 1)));
  skills.forEach((s) => add(SKILL_ROLE[s], 2));
  interests.forEach((c) => add(INTEREST_ROLE[c as Category], 1));
  nudges.forEach((n) => isRole(n) && score.set(n, score.get(n)! + 1.5));
  const ranked = ROLES.map((r) => r.id).sort((a, b) => score.get(b)! - score.get(a)!);
  const out = isRole(chosen) ? [chosen, ...ranked.filter((r) => r !== chosen)] : ranked;
  return out.slice(0, 3);
}

const SKILL_CATEGORY: Record<string, Category> = {
  carpentry: 'repair',
  painting: 'repair',
  electrical: 'repair',
  plumbing: 'repair',
  mechanic: 'repair',
  bikes: 'repair',
  sewing: 'repair',
  gardening: 'land',
  cooking: 'food',
  childcare: 'care',
  'first-aid': 'care',
  nursing: 'care',
  hosting: 'food',
  music: 'learning',
  guitar: 'learning',
  piano: 'learning',
  drums: 'learning',
  production: 'arts',
  audio: 'arts',
  drawing: 'arts',
  photography: 'arts',
  organizing: 'organizing',
  facilitation: 'organizing',
  teaching: 'learning',
  translation: 'organizing',
  legal: 'organizing',
  accounting: 'organizing',
  data: 'learning',
  web: 'learning',
  driving: 'mobility',
  cycling: 'mobility',
  truck: 'mobility',
  hauling: 'mobility',
};
// Tags the simulated neighbors use for the same work, so offers and needs can find each other.
const SKILL_TAGS: Record<string, string[]> = {
  carpentry: ['carpentry', 'building'],
  electrical: ['electrical', 'trades'],
  plumbing: ['plumbing', 'trades', 'repair'],
  bikes: ['bikes', 'repair'],
  sewing: ['sewing', 'repair', 'textiles'],
  childcare: ['childcare', 'care'],
  'first-aid': ['first-aid', 'nursing', 'care'],
  nursing: ['first-aid', 'nursing', 'care'],
  music: ['music', 'teaching'],
  guitar: ['music', 'guitar', 'teaching'],
  piano: ['music', 'piano', 'teaching'],
  web: ['web', 'data', 'tech'],
  data: ['web', 'data', 'tech'],
  translation: ['translation', 'languages'],
  driving: ['driving'],
  truck: ['driving', 'truck', 'hauling'],
  hauling: ['driving', 'truck', 'hauling'],
};
const SKILL_TITLE: Record<string, string> = {
  carpentry: 'Carpentry, a few hours',
  electrical: 'Small electrical jobs',
  plumbing: 'Plumbing fixes',
  bikes: 'Bike tune-ups',
  sewing: 'Mending and alterations',
  childcare: 'A few hours of childcare',
  'first-aid': 'Check-ins and first aid',
  nursing: 'Check-ins for older neighbors',
  music: 'Music lessons',
  guitar: 'Guitar lessons',
  piano: 'Piano lessons',
  web: 'A simple website or spreadsheet',
  data: 'Spreadsheets and data help',
  translation: 'Interpreting and translation',
  driving: 'Rides, now and then',
  truck: 'A truck for moving day',
  hauling: 'Hauling and moving help',
  cooking: 'Cooking for a crowd',
  teaching: 'Tutoring',
  drawing: 'Drawing and posters',
  photography: 'Photos for your project',
  gardening: 'Garden help',
  organizing: 'Help organizing',
  facilitation: 'Running a meeting well',
};

export interface Ask {
  id: string;
  label: string;
  title: string;
  category: Category;
  tags: string[];
  resource: ResourceKind;
  unit: Unit;
  quantity: number;
}
/** What a newcomer can ask for. Each one is something a simulated neighbor actually offers. */
export const ASKS: Ask[] = [
  {
    id: 'wiring',
    label: 'Someone to fix wiring',
    title: 'Help with an outlet or a light',
    category: 'repair',
    tags: ['electrical', 'trades'],
    resource: 'skill',
    unit: 'hours',
    quantity: 2,
  },
  {
    id: 'carpentry',
    label: 'Carpentry help',
    title: 'A hand with a small carpentry job',
    category: 'repair',
    tags: ['carpentry', 'building'],
    resource: 'skill',
    unit: 'hours',
    quantity: 3,
  },
  {
    id: 'tools',
    label: 'Tools to borrow',
    title: 'Borrow a saw and a drill',
    category: 'repair',
    tags: ['tools'],
    resource: 'item',
    unit: 'items',
    quantity: 1,
  },
  {
    id: 'bike',
    label: 'A bike tune-up',
    title: 'A bike that needs tuning',
    category: 'repair',
    tags: ['bikes', 'repair'],
    resource: 'skill',
    unit: 'hours',
    quantity: 1,
  },
  {
    id: 'mending',
    label: 'Mending or alterations',
    title: 'Clothes that need mending',
    category: 'repair',
    tags: ['sewing', 'repair', 'textiles'],
    resource: 'skill',
    unit: 'hours',
    quantity: 1,
  },
  {
    id: 'lessons',
    label: 'Music lessons',
    title: 'Music lessons',
    category: 'learning',
    tags: ['music', 'guitar', 'teaching'],
    resource: 'skill',
    unit: 'hours/week',
    quantity: 1,
  },
  {
    id: 'website',
    label: 'A website or spreadsheet',
    title: 'A simple website for my project',
    category: 'learning',
    tags: ['web', 'data', 'tech'],
    resource: 'skill',
    unit: 'hours',
    quantity: 3,
  },
  {
    id: 'ride',
    label: 'A ride now and then',
    title: 'A ride on weekday mornings',
    category: 'mobility',
    tags: ['driving'],
    resource: 'skill',
    unit: 'hours/week',
    quantity: 1,
  },
  {
    id: 'moving',
    label: 'Help moving something',
    title: 'Moving a few heavy things',
    category: 'mobility',
    tags: ['driving', 'truck', 'hauling'],
    resource: 'skill',
    unit: 'hours',
    quantity: 2,
  },
  {
    id: 'childcare',
    label: 'A childcare swap',
    title: 'An afternoon of childcare',
    category: 'care',
    tags: ['childcare', 'care'],
    resource: 'time',
    unit: 'hours/week',
    quantity: 2,
  },
  {
    id: 'massage',
    label: 'Massage',
    title: 'Massage for a sore back',
    category: 'wellness',
    tags: ['massage', 'wellness'],
    resource: 'skill',
    unit: 'hours',
    quantity: 1,
  },
  {
    id: 'interpret',
    label: 'Someone to interpret',
    title: 'Interpreting at a meeting',
    category: 'organizing',
    tags: ['translation', 'languages'],
    resource: 'skill',
    unit: 'hours',
    quantity: 1,
  },
  {
    id: 'furniture',
    label: 'Furniture',
    title: 'A table or a couple of chairs',
    category: 'housing',
    tags: ['furniture'],
    resource: 'item',
    unit: 'items',
    quantity: 1,
  },
  {
    id: 'instrument',
    label: 'An instrument to play',
    title: 'An instrument to borrow',
    category: 'arts',
    tags: ['instruments', 'music'],
    resource: 'item',
    unit: 'items',
    quantity: 1,
  },
  {
    id: 'space',
    label: 'A hall or kitchen to use',
    title: 'A kitchen or hall for an evening',
    category: 'food',
    tags: ['kitchen', 'hall', 'space'],
    resource: 'space',
    unit: 'hours',
    quantity: 2,
  },
];

const BUDGET_CEILING: Record<BudgetBand, number> = { tight: 0, modest: 30, comfortable: 60 };

/** The postings an intake produces: up to three offers from skills, and one need per ask. */
export function intakePostings(
  skills: string[],
  askIds: string[],
  hours: number,
  budget: BudgetBand,
  schedule: Schedule[],
): PostAction[] {
  const offers: PostAction[] = skills
    .filter((s) => SKILL_TITLE[s])
    .slice(0, 3)
    .map((s) => ({
      type: 'post',
      kind: 'offer',
      resource: 'skill',
      category: SKILL_CATEGORY[s] ?? 'organizing',
      tags: SKILL_TAGS[s] ?? [s],
      title: SKILL_TITLE[s],
      detail: '',
      quantity: Math.max(1, Math.min(3, hours)),
      unit: 'hours',
      price: 0,
      schedule,
    }));
  const needs: PostAction[] = ASKS.filter((a) => askIds.includes(a.id)).map((a) => ({
    type: 'post',
    kind: 'need',
    resource: a.resource,
    category: a.category,
    tags: a.tags,
    title: a.title,
    detail: '',
    quantity: a.quantity,
    unit: a.unit,
    price: BUDGET_CEILING[budget],
    schedule,
  }));
  return [...offers, ...needs];
}

export interface Blueprint {
  person: Person;
  roles: RoleId[];
  have: string[];
  want: string[];
  credits: number;
  podName: string;
  podSize: number;
}

export function blueprintOf(w: World, nudges: string[] = []): Blueprint | null {
  const me = w.player && w.people.find((p) => p.id === w.player!.personId);
  if (!me || !w.player) return null;
  const mine = w.postings.filter((p) => p.ownerId === me.id && p.status === 'open');
  const pod = w.pods.find((p) => p.id === me.podId);
  const hood = w.neighborhoods.find((n) => n.id === me.neighborhoodId);
  return {
    person: me,
    roles: rolesFor(me.skills, me.interests, w.player.archetype, nudges),
    have: mine.filter((p) => p.kind === 'offer').map((p) => p.title),
    want: mine.filter((p) => p.kind === 'need').map((p) => p.title),
    credits: Math.round(w.credits[me.id] ?? 0),
    podName: hood?.name ?? 'Your pod',
    podSize: pod?.memberIds.length ?? 1,
  };
}

/** Every pairing Blue would put in front of the player, best first. */
export function proposalsFor(w: World) {
  const me = w.player?.personId;
  if (!me) return [];
  const m = matchesFor(w, me);
  const all = [
    ...m.forMyNeeds.map((x) => ({ match: x, side: 'need' as const })),
    ...m.forMyOffers.map((x) => ({ match: x, side: 'offer' as const })),
  ].sort((a, b) => b.match.score - a.match.score);
  // One proposal per thing the player posted: the best pairing for it.
  const seen = new Set<string>();
  return all.filter((x) => {
    const mine = x.match.sourceId ?? x.match.id;
    if (x.match.score < 0.55 || seen.has(mine)) return false;
    seen.add(mine);
    return true;
  });
}

/** A portable copy of the profile. The person owns this file; nothing else holds it. */
export function exportBlueprint(w: World, bp: Blueprint) {
  return {
    format: 'blue-voice.blueprint-dna',
    version: 1,
    exported: new Date().toISOString(),
    name: bp.person.name,
    neighborhood: bp.podName,
    roles: { core: bp.roles[0], second: bp.roles[1], third: bp.roles[2] },
    skills: bp.person.skills,
    interests: bp.person.interests,
    schedule: bp.person.schedule,
    hoursPerWeek: bp.person.hoursPerWeek,
    have: bp.have,
    want: bp.want,
    communityCredits: bp.credits,
    visibility: w.player?.permissions,
  };
}

// Episode answers lean the profile: what you would fund first says something about your role.
const ANSWER_ROLE: Record<string, RoleId> = {
  kitchen: 'Connector',
  duplex: 'Perfector',
  bungalow: 'Builder',
  keep: 'Visionary',
};
export const roleForAnswer = (optionId: string): RoleId | undefined => ANSWER_ROLE[optionId];
export function nudgesOf(p: { chapters: Record<string, { answers: Record<string, string> }> }): RoleId[] {
  return Object.values(p.chapters)
    .flatMap((c) => Object.values(c.answers))
    .map((a) => ANSWER_ROLE[a])
    .filter(Boolean);
}
