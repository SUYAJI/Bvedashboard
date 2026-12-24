import { describe, expect, it } from 'vitest';
import { PEOPLE } from '../../show/people.ts';
import { ROLE_IDS } from '../blueprint/roles.ts';
import {
  ECOSYSTEM,
  INTRODUCTIONS,
  TOPICS,
  greeting,
  ideasFor,
  reply,
  topicFor,
  type Permits,
} from './script.ts';

const OPEN: Permits = { offers: true, schedule: true, credits: true };

describe('what Blue says', () => {
  it('finds the topic a typed message is about', () => {
    expect(topicFor('can you show me a chart of the cycle')?.id).toBe('visualize');
    expect(topicFor('Who should I meet?')?.id).toBe('people');
    expect(topicFor('what do you know about me, what can you read')?.id).toBe('permits');
    expect(topicFor('tell me a joke')).toBeNull();
  });

  it('answers every topic for every role', () => {
    for (const role of ROLE_IDS)
      for (const topic of TOPICS) {
        const r = reply(topic.id, role, OPEN);
        expect(r.topic).toBe(topic.id);
        expect(r.text.length).toBeGreaterThan(20);
        expect(r.card).toBeDefined();
      }
  });

  it('refuses a topic when the member has closed what it needs', () => {
    const r = reply('week', 'Builder', { ...OPEN, schedule: false });
    expect(r.topic).toBe('blocked');
    expect(r.card).toBe('permits');
    expect(reply('report', 'Builder', { offers: false, schedule: false, credits: false }).topic).toBe(
      'report',
    );
  });

  it('names the role in the greeting and builds the first idea from it', () => {
    expect(greeting('Storyteller', 9).text).toContain('Good morning. You are a Storyteller');
    for (const role of ROLE_IDS) {
      const ideas = ideasFor(role);
      expect(ideas).toHaveLength(3);
      expect(ideas[0].title).not.toMatch(/^I /);
    }
  });

  it('only introduces people who exist, and keeps its numbers consistent', () => {
    for (const pair of Object.values(INTRODUCTIONS)) for (const id of pair) expect(PEOPLE[id]).toBeDefined();
    expect(ECOSYSTEM.weekly.reduce((a, b) => a + b, 0)).toBe(ECOSYSTEM.circulation);
  });
});
