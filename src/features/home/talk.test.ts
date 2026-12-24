import { describe, expect, it } from 'vitest';
import story from './blue.ink';
import { Talk, type Beat } from './talk.ts';

const pick = (talk: Talk, beat: Beat, label: string) => {
  const index = beat.choices.indexOf(label);
  expect(index, `${label} among ${beat.choices.join(', ')}`).toBeGreaterThanOrEqual(0);
  return talk.choose(index);
};

describe('Blue’s conversation on the home screen', () => {
  it('opens with the match in the pod and where its agreement stands', () => {
    const beat = new Talk(story).next();
    expect(beat.lines[0]).toContain('Imani');
    expect(beat.tags).toMatchObject({ who: 'imani', flow: 'Offer' });
    expect(beat.choices).toEqual(['Offer Saturday', 'Not this week', 'Why me?']);
  });

  it('answers a question once and comes back to the same decision', () => {
    const talk = new Talk(story, { role: 'Builder' });
    const why = pick(talk, talk.next(), 'Why me?');
    expect(why.lines.join(' ')).toContain('Builder');
    expect(why.choices).toEqual(['Offer Saturday', 'Not this week']);
  });

  it('signs, settles and pays as the member works through what is waiting', () => {
    const talk = new Talk(story);
    const settled: string[] = [];
    let credits = 0;
    let beat = talk.next();
    for (const label of ['Offer Saturday', 'Nudge Dario', 'Co-sign for Hana']) {
      beat = pick(talk, beat, label);
      expect(beat.tags.sign).toBeDefined();
      settled.push(beat.tags.settle);
      credits += Number(beat.tags.credits ?? 0);
      beat = pick(talk, beat, 'What is next?');
    }
    expect(settled).toEqual(['match', 'shift', 'cosign']);
    expect(credits).toBe(12);
    expect(beat.tags.card).toBe('Nothing waiting');
  });

  it('skips what is already settled and leads with what was said in the session', () => {
    const talk = new Talk(story, { done_match: true, done_shift: true, said: 'A cargo bike.' });
    const beat = talk.next();
    expect(beat.lines[0]).toContain('A cargo bike.');
    expect(pick(talk, pick(talk, beat, 'Open it to your pod'), 'What is next?').tags.who).toBe('hana');
  });

  it('tells the member what it has noticed, with the figures it was given', () => {
    const talk = new Talk(story, {
      done_match: true,
      done_shift: true,
      done_cosign: true,
      circulation: '$32,736',
      growth: 42,
    });
    const noticed = pick(talk, talk.next(), 'What have you noticed?');
    expect(noticed.lines.join(' ')).toContain('$32,736 has circulated locally, up 42%');
  });
});
