// What the show remembers about the member between visits: their Blueprint DNA role, their credit
// balance, and what they have done on the home screen and in the Studio.
import { createStore, useStore } from '../lib/store.ts';
import type { RoleId } from '../features/blueprint/roles.ts';

export interface Member {
  role: RoleId;
  credits: number;
  /** Links added to the member's perspective by acting in the show. */
  links: number;
  /** Ids of Blue's cards the member has settled on the home screen. */
  settled: string[];
  /** What the member said in the Studio session. */
  session: { have?: string; want?: string; committed?: boolean };
  /** Ids of the Academy experiences the member has finished. */
  learned: string[];
  /** What the member lets Blue read. */
  permits: { offers: boolean; schedule: boolean; credits: boolean };
  /** Things Blue said that the member chose to keep. */
  insights: string[];
  /** Keys of the things the member has already been paid credits for. */
  rewards: string[];
  /** Credits the member has put into the funding round's bucket. */
  backed: number;
  /** Ids of the posts around them the member has answered. */
  answered: string[];
}

const INITIAL: Member = {
  role: 'Connector',
  credits: 148,
  links: 0,
  settled: [],
  session: {},
  learned: [],
  permits: { offers: true, schedule: true, credits: true },
  insights: [],
  rewards: [],
  backed: 0,
  answered: [],
};

export const member = createStore<Member>(INITIAL, 'bluevoice.show.v1');
export const useMember = () => useStore(member);

export const setRole = (role: RoleId) => member.set((m) => ({ ...m, role }));

export function settle(id: string, credits = 0) {
  member.set((m) =>
    m.settled.includes(id)
      ? m
      : { ...m, settled: [...m.settled, id], credits: m.credits + credits, links: m.links + 3 },
  );
}

export function saveSession(patch: Member['session']) {
  member.set((m) => ({ ...m, session: { ...m.session, ...patch }, links: m.links + 1 }));
}

export function markLearned(id: string) {
  member.set((m) => (m.learned.includes(id) ? m : { ...m, learned: [...m.learned, id], links: m.links + 1 }));
}

export function togglePermit(key: keyof Member['permits']) {
  member.set((m) => ({ ...m, permits: { ...m.permits, [key]: !m.permits[key] } }));
}

export function saveInsight(text: string) {
  member.set((m) =>
    m.insights.includes(text) ? m : { ...m, insights: [text, ...m.insights].slice(0, 6), links: m.links + 1 },
  );
}

/** Pay credits once for something the member did. A second call with the same key pays nothing. */
export function reward(key: string, credits: number) {
  member.set((m) =>
    m.rewards.includes(key) ? m : { ...m, rewards: [...m.rewards, key], credits: m.credits + credits },
  );
}

/** Answer an offer, a request or an event in the stream. */
export function answerPost(id: string) {
  member.set((m) =>
    m.answered.includes(id) ? m : { ...m, answered: [...m.answered, id], links: m.links + 1 },
  );
}

/** Move credits from the member into the bucket. */
export function back(credits: number) {
  member.set((m) =>
    m.credits < credits
      ? m
      : { ...m, credits: m.credits - credits, backed: m.backed + credits, links: m.links + 1 },
  );
}

export const resetMember = () => member.set(INITIAL);
