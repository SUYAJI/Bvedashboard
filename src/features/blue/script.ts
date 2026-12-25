// What Blue says. The sentences are written here; every figure and name in them comes from the
// engine's view of the world, and Blue only uses what the member allows it to read. The four
// actions come from the first prototype's assistant: visualize, report, suggest ideas, and save an
// insight.
import { GREETING, daypart } from '../../identity/daylight.ts';
import type { View } from '../../show/live.ts';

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
  topic: TopicId | 'greeting' | 'saved' | 'asked' | 'blocked';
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

/** How a typed message opens when it is a need to send round, not a question for Blue. */
const NEED =
  /^(i need|i am looking for|i’m looking for|i'm looking for|looking for|need|someone|somebody|anyone|anybody|who can|who knows|who has|can anyone|does anyone|help with|help me find|find me|an? )/;

/** The topic a typed message points at. None means it is a need, and Blue asks around for it. */
export const topicFor = (message: string): Topic | null => {
  const text = message.trim().toLowerCase();
  if (NEED.test(text)) return null;
  const starts = (word: string) => new RegExp(`(^|[^a-z])${word}`).test(text);
  let best: Topic | null = null;
  let hits = 0;
  for (const topic of TOPICS) {
    const n = topic.words.filter(starts).length;
    if (n > hits) [best, hits] = [topic, n];
  }
  return best;
};

const money = (n: number) => `$${n.toLocaleString('en-US')}`;
const things = (n: number) => (n === 1 ? 'One thing has' : `${n} things have`);

/** Nobody has agreed anything yet, so there is nothing to compare or add up. */
export const early = ({ ecosystem }: View) => ecosystem.agreements === 0;

/** How the last whole week compares with the one before it. */
export function changeOf(growth: number): string {
  if (growth === 0) return 'level with the week before';
  return `${growth > 0 ? 'up' : 'down'} ${Math.abs(growth)}% on the week before`;
}

export function greeting({ member, pod, cycle }: View, hour: number, permits: Permits): Reply {
  const part = GREETING[daypart(hour)].replace('.', '');
  return {
    topic: 'greeting',
    text: `${part}. You are a ${member.role} in the ${pod.name}, and it is day\u00a0${cycle.day}\u00a0of\u00a0${cycle.length}.${permits.schedule ? ' This is what is in front of you.' : ''}`,
    card: permits.schedule ? 'week' : undefined,
  };
}

export function reply(topic: TopicId, view: View, permits: Permits): Reply {
  const needs = TOPICS.find((t) => t.id === topic)?.needs;
  if (needs && !permits[needs]) {
    return {
      topic: 'blocked',
      text: `I can’t answer that. You have ${PERMIT_LABEL[needs].toLowerCase()} closed to me, and I only read what you open.`,
      card: 'permits',
    };
  }
  const { ecosystem, member, week, waiting, introductions } = view;
  switch (topic) {
    case 'visualize':
      return {
        topic,
        text: early(view)
          ? 'Nothing has moved between neighbors yet. The pale bars are the ninety days as I expect them, from what people have said so far.'
          : `Here is the cycle so far. ${money(ecosystem.circulation)} has moved between neighbors, and the last whole week was ${changeOf(ecosystem.growth)}. The pale bars are what I expect from here.`,
        card: 'chart',
      };
    case 'report':
      return {
        topic,
        text: early(view)
          ? 'The first agreements are still being made, so this is who is here and what they are starting with.'
          : `Where the Portland cohort stands today. ${ecosystem.cooperation}% of agreements are between people in different pods, and ${ecosystem.agreementsKept}% of those that came due were kept.`,
        card: 'report',
      };
    case 'ideas':
      return {
        topic,
        text: `Things a ${member.role} could set in motion, from what the cohort is doing now. Propose one and it opens as a flow in your pod.`,
        card: 'ideas',
      };
    case 'week':
      return {
        topic,
        text: week.length
          ? `${things(week.length)} your name on ${week.length === 1 ? 'it' : 'them'}, and ${waiting.length} more ${waiting.length === 1 ? 'is' : 'are'} waiting for an answer on your home.`
          : `Nothing has your name on it yet. ${things(waiting.length)} been put to you on your home, waiting for a yes or a no.`,
        card: 'week',
      };
    case 'people':
      return {
        topic,
        text: introductions.length
          ? 'People in other pods who hold something yours does not, and care about what you care about. I have not told them anything about you yet.'
          : 'Your pod already holds every skill I can see in the cohort. There is nobody I would send you to today.',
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

/**
 * What came of a question Blue could not answer from the member's own perspective and sent round
 * the cohort instead: the answer that is now waiting on Home, or why there is none.
 */
export function asked(view: View): Reply {
  const found = view.waiting.find((item) => item.id.startsWith('asked-'));
  return {
    topic: 'asked',
    text: found
      ? `${found.lines.join(' ')} It is waiting on your home for a yes or a no.`
      : (view.said.note ?? 'I could not send that round the cohort.'),
  };
}

export const SAVED: Reply = { topic: 'saved', text: 'Saved to your perspective. Only you can see it.' };
