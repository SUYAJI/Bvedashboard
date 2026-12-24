import { describe, expect, it } from 'vitest';
import { ROLE_IDS } from '../blueprint/roles.ts';
import { QUESTIONS, ranked, score } from './dna/quiz.ts';
import { CHAIN_STAYS, circulate } from './dollar/dollar.ts';
import { LESSONS, LESSON_IDS, nextLesson } from './lessons.ts';
import {
  GROUPS,
  QUORUM,
  SHARES,
  SURPLUS,
  floors,
  move,
  outcome,
  passes,
  placed,
  remaining,
  votes,
} from './surplus/surplus.ts';

describe('the lesson list', () => {
  it('has an entry for every id and walks them in order', () => {
    for (const id of LESSON_IDS) expect(LESSONS[id].id).toBe(id);
    expect(nextLesson('soup')).toBe('dna');
    expect(nextLesson(LESSON_IDS[LESSON_IDS.length - 1])).toBeNull();
  });
});

describe('finding a role', () => {
  it('can reach every one of the nine roles', () => {
    const reachable = new Set<string>();
    const walk = (answers: number[]) => {
      if (answers.length === QUESTIONS.length) return void reachable.add(ranked(score(answers))[0]);
      QUESTIONS[answers.length].options.forEach((_, i) => walk([...answers, i]));
    };
    walk([]);
    expect([...reachable].sort()).toEqual([...ROLE_IDS].sort());
  });

  it('leans harder toward the first role of an answer', () => {
    const scores = score([0]);
    expect(scores.Builder).toBe(2);
    expect(scores.Perfector).toBe(1);
    expect(ranked(scores)[0]).toBe('Builder');
  });

  it('scores nothing before the first answer', () => {
    expect(Object.values(score([])).every((n) => n === 0)).toBe(true);
  });
});

describe('where a dollar goes', () => {
  it('does more local work the more places it passes through', () => {
    expect(circulate(100, 3)).toEqual([100, 180, 244]);
    expect(circulate(100, 1)).toEqual([100]);
    expect(circulate(100, 3)[2]).toBeGreaterThan(CHAIN_STAYS * 10);
  });
});

describe('splitting a surplus', () => {
  it('starts with every floor met and shares left over', () => {
    const start = floors();
    expect(placed(start)).toBe(GROUPS.reduce((sum, g) => sum + g.floor, 0));
    expect(remaining(start)).toBe(8);
  });

  it('never goes below a floor or past the surplus', () => {
    let a = floors();
    expect(move(a, 'workers', -1)).toBe(a);
    for (let i = 0; i < 12; i++) a = move(a, 'workers', 1);
    expect(remaining(a)).toBe(0);
    expect(placed(a)).toBe(SHARES);
    expect(move(a, 'community', 1)).toBe(a);
    expect(outcome(a).reduce((sum, g) => sum + g.dollars, 0)).toBe(SURPLUS);
  });

  it('passes whatever the split, and records who held out', () => {
    let lopsided = floors();
    for (let i = 0; i < 8; i++) lopsided = move(lopsided, 'regeneration', 1);
    expect(
      votes(lopsided)
        .filter((v) => !v.yes)
        .map((v) => v.who),
    ).toEqual(['dario', 'priya']);
    expect(1 + votes(lopsided).filter((v) => v.yes).length).toBeGreaterThanOrEqual(QUORUM);
    expect(passes(lopsided)).toBe(true);
    let even = floors();
    for (const id of [
      'workers',
      'workers',
      'community',
      'community',
      'regeneration',
      'regeneration',
      'reinvestment',
      'reinvestment',
    ] as const)
      even = move(even, id, 1);
    expect(votes(even).every((v) => v.yes)).toBe(true);
  });
});
