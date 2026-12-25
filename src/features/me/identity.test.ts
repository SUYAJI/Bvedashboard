import { describe, expect, it } from 'vitest';
import { ECONOMIC_IDENTITIES, leaning, orderFor, QUESTIONS } from './identity.ts';

describe('the Economic Identity Test', () => {
  it('offers every identity once in every question', () => {
    QUESTIONS.forEach((question, i) => {
      expect([...orderFor(i)].sort()).toEqual([...ECONOMIC_IDENTITIES].sort());
      for (const identity of ECONOMIC_IDENTITIES)
        expect(question.answers[identity].length).toBeGreaterThan(5);
    });
  });

  it('does not always lead with the same identity', () => {
    expect(new Set(QUESTIONS.map((_, i) => orderFor(i)[0])).size).toBe(QUESTIONS.length);
  });

  it('gives the identity picked most, and between equals the one picked first', () => {
    expect(leaning([])).toBeNull();
    expect(leaning(['Helper', 'Steward', 'Steward', 'Builder', 'Steward'])).toBe('Steward');
    expect(leaning(['Creator', 'Helper', 'Helper', 'Creator', 'Builder'])).toBe('Creator');
  });
});
