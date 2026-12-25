// The six gifts of the 2025 Blueprint DNA experience, what two of them make together, and which of
// them the people of a pod already bring.
import type { View } from '../../../show/live.ts';
import type { RoleId } from '../../blueprint/roles.ts';

export const GIFT_IDS = ['visionary', 'connector', 'healer', 'catalyst', 'sage', 'creator'] as const;
export type GiftId = (typeof GIFT_IDS)[number];

interface Gift {
  name: string;
  /** What it looks like from outside, in a few words. */
  looks: string;
  /** What Blue says when it is taken. */
  said: string;
  /** What it adds when it comes third. */
  third: string;
  tone: string;
}

export const GIFTS: Record<GiftId, Gift> = {
  visionary: {
    name: 'Visionary',
    looks: 'Sees what this could be',
    said: 'You see it finished before anyone has started.',
    third: 'You also keep an eye on next year, while everyone else is busy with this week.',
    tone: '#7f91d6',
  },
  connector: {
    name: 'Connector',
    looks: 'Knows who to call',
    said: 'You already know who should meet.',
    third: 'You also have everyone’s number, and they pick up.',
    tone: '#5fb4e6',
  },
  healer: {
    name: 'Healer',
    looks: 'Makes room for people',
    said: 'People tell you how they really are.',
    third: 'You also notice who has gone quiet.',
    tone: '#b67fd6',
  },
  catalyst: {
    name: 'Catalyst',
    looks: 'Gets it moving',
    said: 'You are halfway down the road while others are finding their coats.',
    third: 'You also cannot stand waiting, which turns out to be useful.',
    tone: '#ee7d5f',
  },
  sage: {
    name: 'Sage',
    looks: 'Remembers how it went',
    said: 'You have seen this before, and you remember how it ended.',
    third: 'You also remember how it went last time.',
    tone: '#e3c53f',
  },
  creator: {
    name: 'Creator',
    looks: 'Makes the thing',
    said: 'You make it, and then people can talk about it.',
    third: 'You also make the sign, and it is a good sign.',
    tone: '#6ccb74',
  },
};

interface Pairing {
  title: string;
  /** What someone with these two does in a pod. */
  line: string;
  /** The nearest of the nine roles on the 2015 card, which is how Blue words things for them. */
  role: RoleId;
}

/** Six of these are the 2025 console's. The rest are named to sit beside them. */
const PAIRS: Record<string, Pairing> = {
  'connector+healer': {
    title: 'Community Weaver',
    line: 'You build the kind of friendships that a project can later stand on.',
    role: 'Connector',
  },
  'catalyst+visionary': {
    title: 'Change Pioneer',
    line: 'You see where it is going, and you are the first one to set off.',
    role: 'Visionary',
  },
  'creator+sage': {
    title: 'Knowledge Alchemist',
    line: 'You take what a place has learned and make it something people want to read.',
    role: 'Storyteller',
  },
  'connector+visionary': {
    title: 'Network Builder',
    line: 'You see the whole picture and know which three people are missing from it.',
    role: 'Communicator',
  },
  'healer+sage': {
    title: 'Wisdom Keeper',
    line: 'People come to you to think out loud, and they leave knowing what to do.',
    role: 'Communicator',
  },
  'catalyst+creator': {
    title: 'Innovation Spark',
    line: 'You would sooner build a rough one tonight than discuss a good one for a month.',
    role: 'Builder',
  },
  'catalyst+connector': {
    title: 'Room Starter',
    line: 'You get people into a room, and nobody leaves without something to do.',
    role: 'Creative Orchestrator',
  },
  'connector+creator': {
    title: 'Story Carrier',
    line: 'You make the work visible, and then you make sure the right people see it.',
    role: 'Storyteller',
  },
  'connector+sage': {
    title: 'Bridge Keeper',
    line: 'You know who fell out with whom in 2011, and how to seat them at dinner.',
    role: 'Connector',
  },
  'catalyst+healer': {
    title: 'First Through the Door',
    line: 'When something goes wrong on the block, you are there before the call ends.',
    role: 'Builder',
  },
  'catalyst+sage': {
    title: 'Steady Hand',
    line: 'You move quickly because you have done it before, and you do it properly.',
    role: 'Perfector',
  },
  'creator+healer': {
    title: 'Place Maker',
    line: 'You make rooms people do not want to leave.',
    role: 'Designer',
  },
  'creator+visionary': {
    title: 'World Builder',
    line: 'You draw the thing so clearly that people start making plans for it.',
    role: 'Designer',
  },
  'healer+visionary': {
    title: 'Keeper of the Long View',
    line: 'You hold on to why this matters, for the weeks when nobody else can.',
    role: 'Visionary',
  },
  'sage+visionary': {
    title: 'Pathfinder',
    line: 'You can see where this goes, and you work out the steps between here and there.',
    role: 'Developer',
  },
};

/** The most gifts someone can take, and the fewest that make a role. */
export const MOST = 3;
export const FEWEST = 2;

/** What two gifts make. The order they were taken in does not matter. */
export const together = (a: GiftId, b: GiftId): Pairing => PAIRS[[a, b].sort().join('+')];

type Member = View['me']['pod'][number];

const BY_SKILL: Array<[GiftId, string[]]> = [
  ['healer', ['childcare', 'care', 'nursing', 'first-aid', 'massage', 'wellness']],
  ['sage', ['teaching', 'facilitation', 'translation', 'languages']],
];
const BY_ROLE: Record<string, GiftId> = {
  Visionary: 'visionary',
  Connector: 'connector',
  Communicator: 'connector',
  Builder: 'catalyst',
  'Creative Orchestrator': 'catalyst',
  Perfector: 'sage',
  Developer: 'creator',
  Designer: 'creator',
  Storyteller: 'creator',
};

/** The gift someone in the pod leads with, read from what they can do and the role they hold. */
export const giftOf = ({ role, holds }: Pick<Member, 'role' | 'holds'>): GiftId =>
  BY_SKILL.find(([, skills]) => holds.some((skill) => skills.includes(skill)))?.[0] ??
  BY_ROLE[role] ??
  'creator';

/** Of the gifts someone took, the one their pod has least of. */
export function rarest(taken: readonly GiftId[], pod: readonly Member[]): { gift: GiftId; others: Member[] } {
  return taken
    .map((gift) => ({ gift, others: pod.filter((person) => giftOf(person) === gift) }))
    .reduce((least, next) => (next.others.length < least.others.length ? next : least));
}
