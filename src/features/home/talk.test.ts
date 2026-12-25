import { describe, expect, it } from 'vitest';
import type { Beat, Talk } from '../../lib/talk.ts';
import { homeTalk } from './talk.ts';

const ITEM = {
  waiting: 1,
  line_one: 'Jonah is asking you to join the kitchen.',
  line_two: 'You have six hours a week free.',
  yes: 'Join',
  no: 'Decline',
  why: 'Your blueprint lists hosting.',
};

const pick = (talk: Talk, beat: Beat, label: string) => {
  const index = beat.choices.indexOf(label);
  expect(index, `${label} among ${beat.choices.join(', ')}`).toBeGreaterThanOrEqual(0);
  return talk.choose(index);
};

describe('Blue’s conversation on the home screen', () => {
  it('opens with what the engine has waiting, in the engine’s words', () => {
    const beat = homeTalk(ITEM).next();
    expect(beat.lines).toEqual([ITEM.line_one, ITEM.line_two]);
    expect(beat.tags.beat).toBe('item');
    expect(beat.choices).toEqual(['Join', 'Decline', 'Why me?']);
  });

  it('gives its reason once and comes back to the same decision', () => {
    const talk = homeTalk(ITEM);
    const why = pick(talk, talk.next(), 'Why me?');
    expect(why.lines).toEqual([ITEM.why]);
    expect(why.choices).toEqual(['Join', 'Decline']);
  });

  it('offers no reason when the engine has none', () => {
    expect(homeTalk({ ...ITEM, why: '' }).next().choices).toEqual(['Join', 'Decline']);
  });

  it('says what a yes did, then moves to the next thing with its own reason', () => {
    const talk = homeTalk(ITEM);
    let beat = pick(talk, talk.next(), 'Why me?');
    talk.set({
      said: 'You are on the crew.',
      line_one: 'A class is tomorrow.',
      line_two: '',
      yes: 'I’ll be there',
    });
    beat = pick(talk, beat, 'Join');
    expect(beat.lines).toEqual(['You are on the crew.']);
    expect(beat.tags.result).toBe('yes');
    beat = pick(talk, beat, 'What is next?');
    expect(beat.lines).toEqual(['A class is tomorrow.']);
    expect(beat.choices).toEqual(['I’ll be there', 'Decline', 'Why me?']);
  });

  it('marks a no as a no', () => {
    const talk = homeTalk(ITEM);
    talk.set({ said: 'I told Jonah.' });
    expect(pick(talk, talk.next(), 'Decline').tags.result).toBe('no');
  });

  it('says once what came of the member’s newest question or what they said', () => {
    const heard = 'You said “A truck on Sundays”. I am watching for someone it fits.';
    const talk = homeTalk({ ...ITEM, heard });
    const beat = talk.next();
    expect(beat.lines).toEqual([heard]);
    expect(pick(talk, beat, 'What else is waiting?').lines[0]).toBe(ITEM.line_one);
  });

  it('reports what it has noticed from the numbers it is given', () => {
    const talk = homeTalk({
      in_step: 'Twelve of twelve are in step.',
      circulation: '$13,059',
      change: 'down 13% on the week before',
      cooperation: 83,
      fits: 7,
      role: 'Builder',
    });
    const clear = talk.next();
    expect(clear.tags.beat).toBe('clear');
    expect(clear.lines[0]).toContain('Twelve of twelve');
    const noticed = pick(talk, clear, 'What have you noticed?').lines.join(' ');
    expect(noticed).toContain('$13,059 has moved between neighbors so far, down 13% on the week before.');
    expect(noticed).toContain('83% of agreements');
    expect(noticed).toContain('7 open asks around the cohort fit a Builder.');
  });

  it('says how things stand when nobody has agreed anything yet', () => {
    const talk = homeTalk({ early: true, starting: '10 places are being built.', fits: 0, role: 'Builder' });
    const { lines } = pick(talk, talk.next(), 'What have you noticed?');
    expect(lines).toEqual([
      'It is early, and nobody has agreed anything yet.',
      '10 places are being built.',
      'Nothing open right now needs a Builder in particular.',
    ]);
  });
});
