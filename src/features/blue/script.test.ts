import { describe, expect, it } from 'vitest';
import type { View } from '../../show/live.ts';
import { TOPICS, changeOf, greeting, reply, topicFor, type Permits } from './script.ts';

const OPEN: Permits = { offers: true, schedule: true, credits: true };

/** As much of the engine's view as Blue's sentences read. */
const VIEW = {
  member: { role: 'Storyteller' },
  pod: { name: 'Montavilla pod' },
  cycle: { day: 41, length: 90 },
  ecosystem: { circulation: 13059, growth: -13, cooperation: 83, agreementsKept: 100 },
  week: [{ when: 'Each week', what: '3 hours at the kitchen' }],
  waiting: [{ id: 'a' }, { id: 'b' }],
  introductions: [{}],
} as unknown as View;

describe('what Blue says', () => {
  it('finds the topic a typed message is about', () => {
    expect(topicFor('can you show me a chart of the cycle')?.id).toBe('visualize');
    expect(topicFor('Who should I meet?')?.id).toBe('people');
    expect(topicFor('what do you know about me, what can you read')?.id).toBe('permits');
    expect(topicFor('tell me a joke')).toBeNull();
  });

  it('answers every topic with something to look at', () => {
    for (const topic of TOPICS) {
      const r = reply(topic.id, VIEW, OPEN);
      expect(r.topic).toBe(topic.id);
      expect(r.text.length).toBeGreaterThan(20);
      expect(r.card).toBeDefined();
    }
  });

  it('refuses a topic when the member has closed what it needs', () => {
    const r = reply('week', VIEW, { ...OPEN, schedule: false });
    expect(r.topic).toBe('blocked');
    expect(r.card).toBe('permits');
    expect(reply('report', VIEW, { offers: false, schedule: false, credits: false }).topic).toBe('report');
  });

  it('takes the role, the pod, the day and every figure from the view', () => {
    expect(greeting(VIEW, 9).text).toContain(
      'Good morning. You are a Storyteller in the Montavilla pod, and it is day 41 of 90',
    );
    expect(reply('visualize', VIEW, OPEN).text).toContain('$13,059');
    expect(reply('visualize', VIEW, OPEN).text).toContain('down 13% on the week before');
    expect(reply('report', VIEW, OPEN).text).toContain('83% of agreements');
    expect(reply('week', VIEW, OPEN).text).toContain('One thing has your name on it, and 2 more are waiting');
  });

  it('says a change in plain words whichever way it went', () => {
    expect(changeOf(12)).toBe('up 12% on the week before');
    expect(changeOf(0)).toBe('level with the week before');
  });
});
