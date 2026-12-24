// What the night shell reads from the simulation, and the little it stores for itself.
// The engine is unchanged: the guided run writes the same actions the long intake did.
import { useSyncExternalStore } from 'react';
import type { Action, Category, Match, Posting, World } from '../sim/types.ts';
import { dispatchMany, getState } from '../sim/store.ts';
import { personName } from '../sim/match.ts';
import { ASKS, intakePostings, proposalsFor } from '../app/blueprint.ts';
import { loadChapter } from '../sim/podcast.ts';

export const GIVES: Array<{ id: string; label: string; cares: Category }> = [
  { id: 'carpentry', label: 'Carpentry', cares: 'repair' },
  { id: 'cooking', label: 'Cooking', cares: 'food' },
  { id: 'childcare', label: 'Childcare', cares: 'care' },
  { id: 'music', label: 'Music lessons', cares: 'arts' },
  { id: 'web', label: 'Websites and spreadsheets', cares: 'tech' },
  { id: 'drawing', label: 'Drawing', cares: 'arts' },
  { id: 'photography', label: 'Photography', cares: 'arts' },
  { id: 'bikes', label: 'Bike repair', cares: 'mobility' },
  { id: 'gardening', label: 'Gardening', cares: 'land' },
  { id: 'driving', label: 'Rides', cares: 'mobility' },
  { id: 'teaching', label: 'Tutoring', cares: 'learning' },
  { id: 'organizing', label: 'Organizing', cares: 'organizing' },
];
export const WANTS = ASKS.filter((a) =>
  [
    'wiring',
    'carpentry',
    'tools',
    'bike',
    'lessons',
    'website',
    'ride',
    'childcare',
    'furniture',
    'space',
  ].includes(a.id),
);
export const HOME = 'montavilla';

/** Write the newcomer into the world. Returns false when someone already lives in this save. */
export function arrive(name: string, gives: string[], wants: string[]) {
  if (getState().world.player) return false;
  const skills = gives.length ? gives : ['web', 'drawing', 'photography'];
  const asks = wants.length ? wants : ['tools', 'wiring'];
  const interests = [
    ...new Set(skills.map((s) => GIVES.find((g) => g.id === s)?.cares).filter(Boolean)),
  ] as string[];
  const schedule = ['weekday-day', 'weekend'] as const;
  const actions: Action[] = [
    {
      type: 'arrive',
      name: name.trim() || 'You',
      neighborhoodId: HOME,
      skills,
      interests,
      schedule: [...schedule],
      hoursPerWeek: 4,
      budget: 'modest',
      holdings: {},
      grows: false,
    },
    ...intakePostings(skills, asks, 4, 'modest', [...schedule]),
  ];
  dispatchMany(actions);
  return true;
}

export function me(w: World) {
  return w.player ? w.people.find((p) => p.id === w.player!.personId) : undefined;
}

/** First names of the people in the player's pod, without the player. */
export function podPeople(w: World) {
  const p = me(w);
  const pod = w.pods.find(
    (x) => x.id === (p?.podId ?? w.people.find((q) => q.neighborhoodId === HOME)?.podId),
  );
  return (pod?.memberIds ?? [])
    .map((id) => w.people.find((q) => q.id === id)!)
    .filter((q) => q && !q.isPlayer);
}

/** Pod names for the scene: yours first, then the others in a fixed order. */
export function podNames(w: World) {
  const mine = me(w)?.neighborhoodId ?? HOME;
  const near = ['cully', 'hollywood', 'foster-powell'];
  const rest = w.neighborhoods.map((n) => n.id).filter((id) => id !== mine && !near.includes(id));
  return [mine, ...near.filter((id) => id !== mine), ...rest].map(
    (id) => w.neighborhoods.find((n) => n.id === id)?.name ?? id,
  );
}

export interface Pairing {
  match: Match;
  side: 'need' | 'offer';
  mine: Posting;
  theirs: Posting;
  who: string;
  first: string;
  near: boolean;
  hood: string;
}

export function pairings(w: World): Pairing[] {
  return proposalsFor(w).flatMap((p) => {
    const mine = w.postings.find((x) => x.id === p.match.sourceId);
    const theirs = w.postings.find((x) => x.id === p.match.targetId);
    if (!mine || !theirs) return [];
    const who = personName(w, theirs.ownerId);
    return [
      {
        match: p.match,
        side: p.side,
        mine,
        theirs,
        who,
        first: who.split(' ')[0],
        near: theirs.neighborhoodId === mine.neighborhoodId,
        hood: w.neighborhoods.find((n) => n.id === theirs.neighborhoodId)?.name ?? '',
      },
    ];
  });
}

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export function pairingLine(p: Pairing) {
  const where = p.near ? 'in your own pod' : `one pod over, in ${p.hood}`;
  const time = p.match.factors.find((f) => f.label === 'Schedule')?.note ?? '';
  const same = /same/i.test(time);
  const when = same
    ? `You and ${p.first} are free at the same times.`
    : `You and ${p.first} are free at different times, so that part you would work out together.`;
  return p.side === 'need'
    ? `${p.who} is ${where} and offers \u201c${lower(p.theirs.title)}\u201d. You asked for \u201c${lower(p.mine.title)}\u201d. ${when}`
    : `${p.who} is ${where} and needs \u201c${lower(p.theirs.title)}\u201d. You offered \u201c${lower(p.mine.title)}\u201d. ${when}`;
}

export function agree(p: Pairing) {
  const offerId = p.side === 'need' ? p.theirs.id : p.mine.id;
  const needId = p.side === 'need' ? p.mine.id : p.theirs.id;
  return dispatchMany([{ type: 'exchange', offerId, needId } as Action]) > 0;
}

export function kitchen(w: World) {
  const k =
    w.projects.find((p) => p.id === 'pj-open-kitchen-montavilla') ??
    w.projects.find((p) => p.category === 'food');
  if (!k) return null;
  const crew = k.operation.crew.map((c) => ({ label: c.label, needed: c.needed, committed: c.committed }));
  return {
    id: k.id,
    name: k.name,
    summary: k.summary,
    stage: k.stage,
    capacity: k.operation.capacity,
    unit: k.operation.unit,
    crew,
    offer: k.operation.offers?.[0]?.label,
  };
}

/** The opening of episode 1 and its one question, taken from the generated script. */
export function episode() {
  const loaded = loadChapter('winter-round');
  if (!loaded) return null;
  const { chapter } = loaded;
  const at = chapter.segments.findIndex((s) => s.moment?.kind === 'choice');
  const ask = chapter.segments[at];
  if (!ask || ask.moment?.kind !== 'choice') return null;
  const lines = [1, 2, 4, 3]
    .slice(0, 3)
    .map((i) => chapter.segments[i])
    .filter(Boolean)
    .map((s) => {
      const v = chapter.voices.find((x) => x.id === s.speaker);
      return { speaker: s.speaker, name: v?.name ?? 'Blue', role: v?.role ?? '', text: s.text };
    });
  return {
    id: chapter.id,
    title: chapter.title,
    number: chapter.number,
    lines,
    lead: ask.text,
    ask: ask.moment,
  };
}

// ---- What the shell remembers between visits -------------------------------------------------
const KEY = 'bluevoice.night.v1';
export interface NightSave {
  guide: 'new' | 'done' | 'skipped';
  stops: string[];
  games: string[];
}
const blank: NightSave = { guide: 'new', stops: [], games: [] };
let save: NightSave = blank;
try {
  save = { ...blank, ...(JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<NightSave> | null) };
} catch {
  save = blank;
}
const subs = new Set<() => void>();
export function setNight(f: (s: NightSave) => NightSave) {
  save = f(save);
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* storage unavailable: lasts for this visit */
  }
  subs.forEach((l) => l());
}
export function useNight() {
  return useSyncExternalStore(
    (l) => {
      subs.add(l);
      return () => void subs.delete(l);
    },
    () => save,
    () => save,
  );
}
export const markStop = (id: string) =>
  setNight((s) => (s.stops.includes(id) ? s : { ...s, stops: [...s.stops, id] }));
export const markGame = (id: string) =>
  setNight((s) => (s.games.includes(id) ? s : { ...s, games: [...s.games, id] }));
