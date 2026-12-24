// What Blue says. Blue answers from a fixed script, shaped by the member's role and by what the
// member allows Blue to read. The four actions come from the first prototype's assistant:
// visualize, report, suggest ideas, and save an insight.
import type { PersonId } from '../../show/people.ts';
import { ROLES, type RoleId } from '../blueprint/roles.ts';

/** The numbers Blue reports. Circulation, growth and the cooperation index are the first prototype's. */
export const ECOSYSTEM = {
  pods: 12,
  members: 121,
  circulation: 32_736,
  growth: 42,
  cooperation: 87,
  agreementsKept: 94,
  /** Dollars of local circulation per week of this cycle so far. */
  weekly: [3100, 3900, 5200, 6100, 6436, 8000],
} as const;

export type Permit = 'offers' | 'schedule' | 'credits';
export type Permits = Record<Permit, boolean>;
export const PERMIT_LABEL: Record<Permit, string> = {
  offers: 'Your haves and wants',
  schedule: 'Your schedule',
  credits: 'Your credits and receipts',
};

export type CardKind = 'chart' | 'report' | 'ideas' | 'people' | 'week' | 'permits';
export type TopicId = 'visualize' | 'report' | 'ideas' | 'week' | 'people' | 'permits';

export interface Reply {
  topic: TopicId | 'greeting' | 'saved' | 'unknown' | 'blocked';
  text: string;
  card?: CardKind;
}

export interface Topic {
  id: TopicId;
  /** How the member asks for it with one tap. */
  ask: string;
  /** Words in a typed message that point here. */
  words: string[];
  needs?: Permit;
}

export const TOPICS: Topic[] = [
  {
    id: 'visualize',
    ask: 'Visualize this cycle',
    words: ['visual', 'chart', 'graph', 'data', 'show', 'cycle', 'trend'],
    needs: 'credits',
  },
  {
    id: 'report',
    ask: 'Generate a report',
    words: ['report', 'summary', 'numbers', 'how are we', 'pod doing', 'cohort'],
  },
  { id: 'ideas', ask: 'Suggest ideas', words: ['idea', 'suggest', 'could', 'start', 'try', 'what if'] },
  {
    id: 'week',
    ask: 'What should I do this week?',
    words: ['week', 'today', 'next', 'should i', 'todo', 'do now', 'saturday'],
    needs: 'schedule',
  },
  {
    id: 'people',
    ask: 'Who should I meet?',
    words: ['meet', 'who', 'introduce', 'connect', 'people', 'person'],
    needs: 'offers',
  },
  {
    id: 'permits',
    ask: 'What can you see about me?',
    words: ['see', 'know about me', 'privacy', 'data about', 'permission', 'read', 'access'],
  },
];

/** Who Blue would introduce, by what the member's role tends to be missing. */
export const INTRODUCTIONS: Record<RoleId, [PersonId, PersonId]> = {
  Connector: ['bao', 'priya'],
  Builder: ['hana', 'ezra'],
  Developer: ['june', 'dario'],
  Designer: ['tomas', 'dee'],
  Visionary: ['bao', 'dario'],
  Storyteller: ['imani', 'kai'],
  Communicator: ['ezra', 'marcus'],
  Perfector: ['sol', 'amara'],
  'Creative Orchestrator': ['priya', 'tomas'],
};

export interface Idea {
  id: string;
  title: string;
  why: string;
}

/** Three ideas. The first is built from what this role tends to have. */
export function ideasFor(role: RoleId): Idea[] {
  return [
    {
      id: 'own',
      title: ROLES[role].haves[0]
        .replace(/^I can /, 'Offer to ')
        .replace(/^I (have|know) /, 'Put up: ')
        .replace(/\.$/, ''),
      why: `It is the first thing a ${role} said they had.`,
    },
    {
      id: 'circle',
      title: 'Start a Cooperation Circle',
      why: 'One hour a week where two pods trade haves. Lents and Montavilla overlap most.',
    },
    {
      id: 'pilot',
      title: 'Run a credit pilot between the kitchen and the tool library',
      why: 'They already share nine members, so credits would circulate from day one.',
    },
  ];
}

export const topicFor = (message: string): Topic | null => {
  const text = message.toLowerCase();
  let best: Topic | null = null;
  let hits = 0;
  for (const topic of TOPICS) {
    const n = topic.words.filter((w) => text.includes(w)).length;
    if (n > hits) [best, hits] = [topic, n];
  }
  return best;
};

export function greeting(role: RoleId, hour: number): Reply {
  const part = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  return {
    topic: 'greeting',
    text: `${part}. You are a ${role} in the Montavilla pod, and it is day 34 of 90. I can show you the cycle, write up where the cohort stands, suggest what to try, or tell you who to meet.`,
  };
}

export function reply(topic: TopicId, role: RoleId, permits: Permits): Reply {
  const needs = TOPICS.find((t) => t.id === topic)?.needs;
  if (needs && !permits[needs]) {
    return {
      topic: 'blocked',
      text: `I can’t answer that. You have ${PERMIT_LABEL[needs].toLowerCase()} closed to me, and I only read what you open.`,
      card: 'permits',
    };
  }
  switch (topic) {
    case 'visualize':
      return {
        topic,
        text: `Here is the cycle so far. Local circulation is at $${ECOSYSTEM.circulation.toLocaleString('en-US')}, up ${ECOSYSTEM.growth}% on last cycle, and the last week was the strongest yet.`,
        card: 'chart',
      };
    case 'report':
      return {
        topic,
        text: `Where the Portland cohort stands today. The cooperation index is ${ECOSYSTEM.cooperation}%, which means most agreements are between people in different pods.`,
        card: 'report',
      };
    case 'ideas':
      return {
        topic,
        text: `Three things a ${role} could set in motion. Propose one and it opens as a flow in your pod.`,
        card: 'ideas',
      };
    case 'week':
      return {
        topic,
        text: 'Three things have your name on them. Saturday morning is the only one with a clock on it.',
        card: 'week',
      };
    case 'people':
      return {
        topic,
        text: `Two people your pod is missing a ${role} for. I have not told them anything about you yet.`,
        card: 'people',
      };
    case 'permits':
      return {
        topic,
        text: 'Only what you open. I read your perspective with your permission, I propose, and nothing happens until you sign it.',
        card: 'permits',
      };
  }
}

export const UNKNOWN: Reply = {
  topic: 'unknown',
  text: 'I don’t have that in what you have opened to me. These are the things I can answer right now.',
};

export const SAVED: Reply = { topic: 'saved', text: 'Saved to your perspective. Only you can see it.' };
