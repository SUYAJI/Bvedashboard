import { describe, expect, it } from 'vitest';
import { cohortAt, openAsk, pointOf, pointsAt, transcriptAt, viewAt, type Action } from './broadcast.ts';
import { ASKS, COMMIT, CUES, POINTS, POLL, QUIZ, SEGMENTS, SHOW, SPEAKERS } from './episode.ts';

const ROLE = 'Builder';
const STEP = 0.25;
const times = (from: number, to: number) =>
  Array.from({ length: Math.round((to - from) / STEP) + 1 }, (_, i) => from + i * STEP);

describe('the script', () => {
  it('is in time order and fits the session', () => {
    for (let i = 1; i < CUES.length; i++) expect(CUES[i].at).toBeGreaterThanOrEqual(CUES[i - 1].at);
    expect(CUES[CUES.length - 1].at).toBeLessThan(SHOW.length);
    expect(SEGMENTS[0].at).toBe(0);
  });

  it('never has two prompts open at once', () => {
    const windows = [
      [QUIZ.at, QUIZ.until],
      ...ASKS.map((a) => [a.at, a.until]),
      [POLL.at, POLL.until],
      [COMMIT.at, COMMIT.until],
    ].sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < windows.length; i++) expect(windows[i][0]).toBeGreaterThan(windows[i - 1][1]);
  });
});

describe('playing the session with no one answering', () => {
  const views = times(0, SHOW.length + 30).map((t) => viewAt(t, [], ROLE));

  it('produces a complete view at every moment', () => {
    for (const view of views) {
      expect(view.segment).toBeDefined();
      expect(view.viewers).toBeGreaterThan(80);
      expect(view.viewers).toBeLessThan(150);
      expect(new Set(view.chat.map((c) => c.id)).size).toBe(view.chat.length);
      const sorted = [...view.chat].sort((a, b) => a.at - b.at);
      expect(view.chat).toEqual(sorted);
    }
  });

  it('only ever adds chat, signals and cohort members', () => {
    for (let i = 1; i < views.length; i++) {
      expect(views[i].chat.length).toBeGreaterThanOrEqual(views[i - 1].chat.length);
      expect(views[i].signals.agree).toBeGreaterThanOrEqual(views[i - 1].signals.agree);
      expect(views[i].cohort).toBeGreaterThanOrEqual(views[i - 1].cohort);
    }
  });

  it('walks through all five segments in order', () => {
    const seen = [...new Set(views.map((v) => v.segment.id))];
    expect(seen).toEqual(SEGMENTS.map((s) => s.id));
  });

  it('puts the speaker on camera when the script does not choose a shot', () => {
    for (const cue of CUES) {
      if (cue.kind !== 'say') continue;
      const view = viewAt(cue.at + 0.1, [], ROLE);
      expect(view.caption?.who).toBe(cue.who);
      expect(view.camera).toBe(cue.camera ?? SPEAKERS[cue.who].camera);
    }
  });

  it('opens each prompt on schedule and moves on when it goes unanswered', () => {
    for (const ask of ASKS) {
      expect(viewAt(ask.at + 1, [], ROLE).prompt).toMatchObject({
        kind: 'ask',
        id: ask.id,
        open: true,
        answer: null,
      });
      expect(viewAt(ask.until + 0.5, [], ROLE).prompt).toBeNull();
    }
    expect(viewAt(POLL.at + 1, [], ROLE).prompt).toMatchObject({ kind: 'poll', open: true, voted: null });
    expect(viewAt(COMMIT.at + 1, [], ROLE).prompt).toMatchObject({
      kind: 'commit',
      open: true,
      committed: false,
    });
  });

  it('fills the cohort to 144 and ends on the outro', () => {
    expect(cohortAt(0)).toBe(121);
    expect(viewAt(SHOW.length - 1, [], ROLE).cohort).toBe(144);
    const end = viewAt(SHOW.length + 0.5, [], ROLE);
    expect(end.ended).toBe(true);
    expect(end.prompt).toEqual({ kind: 'outro' });
    expect(end.caption).toBeNull();
  });

  it('keeps the room talking after the session ends', () => {
    const atEnd = viewAt(SHOW.length, [], ROLE).chat.length;
    expect(viewAt(SHOW.length + 30, [], ROLE).chat.length).toBeGreaterThan(atEnd + 4);
  });
});

describe('playing the session as a member who takes part', () => {
  const have: Action = { kind: 'answer', at: 50, ask: 'have', text: 'I can wire the range hood.' };
  const want: Action = { kind: 'answer', at: 150, ask: 'want', text: 'A second pair of hands' };

  it('puts the answer in the chat, and the room replies to it', () => {
    const view = viewAt(56, [have], ROLE);
    const mine = view.chat.find((c) => c.from === 'you');
    expect(mine).toMatchObject({ text: have.text, signal: 'have' });
    expect(view.chat.filter((c) => c.id.startsWith('rhave'))).toHaveLength(2);
    expect(view.prompt).toMatchObject({ kind: 'ask', answer: have.text });
  });

  it('has the host read the answer out with the member’s role', () => {
    const cue = CUES.find((c) => c.kind === 'say' && c.ifAnswered?.ask === 'have')!;
    const plain = viewAt(cue.at + 0.2, [], ROLE).caption!.text;
    const read = viewAt(cue.at + 0.2, [have], ROLE).caption!.text;
    expect(read).not.toBe(plain);
    expect(read).toContain('a Builder');
    expect(read).toContain('I can wire the range hood.');
  });

  it('swaps the room’s matching lines depending on whether the member asked for something', () => {
    const without = viewAt(175, [], ROLE).chat.map((c) => c.text);
    const withWant = viewAt(175, [want], ROLE).chat.map((c) => c.text);
    expect(without).toContain('Matched Amara (want) with Hana (have).');
    expect(withWant).toContain('2 people in this room have what you asked for.');
    expect(withWant).not.toContain('Matched Amara (want) with Hana (have).');
  });

  it('treats a chat message during an open ask as the answer', () => {
    expect(openAsk(50, [])?.id).toBe('have');
    expect(openAsk(50, [have])).toBeNull();
    expect(openAsk(80, [])).toBeNull();
  });

  it('counts a vote, and the shared dinner still wins', () => {
    const view = viewAt(POLL.until + 1, [{ kind: 'vote', at: 110, option: 1 }], ROLE);
    if (view.prompt?.kind !== 'poll') throw new Error('expected the poll result');
    const base = viewAt(POLL.until + 1, [], ROLE);
    if (base.prompt?.kind !== 'poll') throw new Error('expected the poll result');
    expect(view.prompt.options[1].votes).toBe(base.prompt.options[1].votes + 1);
    expect(view.prompt.voted).toBe(1);
    const winner = [...view.prompt.options].sort((a, b) => b.votes - a.votes)[0];
    expect(winner.label).toBe(POLL.options[0].label);
    expect(view.prompt.options.reduce((sum, o) => sum + o.share, 0)).toBeCloseTo(1);
  });

  it('still lets a member join after the count reaches 144', () => {
    const late = viewAt(COMMIT.until + 2, [], ROLE);
    expect(late.cohort).toBe(144);
    expect(late.prompt).toMatchObject({ kind: 'commit', open: true, committed: false });
  });

  it('counts signals and the commitment', () => {
    const actions: Action[] = [
      { kind: 'signal', at: 20, signal: 'agree' },
      { kind: 'commit', at: 205 },
    ];
    const view = viewAt(210, actions, ROLE);
    expect(view.signals.agree).toBe(viewAt(210, [], ROLE).signals.agree + 2);
    expect(view.prompt).toMatchObject({ kind: 'commit', committed: true });
    expect(view.chat.some((c) => c.from === 'you' && c.text === 'in')).toBe(true);
  });
});

describe('the transcript for the Listen view', () => {
  it('grows in order and ends with every line that was said', () => {
    expect(transcriptAt(0, [], ROLE)).toEqual([]);
    const all = transcriptAt(SHOW.length, [], ROLE);
    expect(all).toHaveLength(CUES.filter((c) => c.kind === 'say').length);
    expect(new Set(all.map((l) => l.id)).size).toBe(all.length);
  });

  it('carries the member’s own answer where a host reads it out', () => {
    const answered: Action[] = [{ kind: 'answer', at: 50, ask: 'have', text: 'A cargo bike' }];
    expect(transcriptAt(SHOW.length, answered, ROLE).some((l) => l.text.includes('A cargo bike.'))).toBe(
      true,
    );
  });
});

describe('the interaction points', () => {
  it('has all three kinds, in the order they come', () => {
    expect(new Set(POINTS.map((p) => p.kind))).toEqual(new Set(['quiz', 'data', 'social']));
    for (let i = 1; i < POINTS.length; i++) expect(POINTS[i].at).toBeGreaterThan(POINTS[i - 1].at);
  });

  it('opens each one as the prompt at its own moment', () => {
    for (const point of POINTS) expect(pointOf(viewAt(point.at + 1, [], ROLE).prompt)?.id).toBe(point.id);
    expect(pointOf(viewAt(SHOW.length + 1, [], ROLE).prompt)).toBeNull();
  });

  it('tells what is ahead, open, done and gone by', () => {
    const states = (t: number, actions: Action[]) => pointsAt(t, actions).map((p) => p.state);
    expect(states(0, [])).toEqual(['ahead', 'ahead', 'ahead', 'ahead', 'ahead']);
    expect(states(QUIZ.at + 1, [])).toEqual(['now', 'ahead', 'ahead', 'ahead', 'ahead']);
    const picked: Action[] = [{ kind: 'quiz', at: QUIZ.at + 1, option: QUIZ.right }];
    expect(states(ASKS[0].at + 1, picked)).toEqual(['done', 'now', 'ahead', 'ahead', 'ahead']);
    expect(states(SHOW.length + 1, picked)).toEqual(['done', 'missed', 'missed', 'missed', 'missed']);
  });

  it('holds an answered quiz long enough to read why, and never into the next question', () => {
    const late: Action[] = [{ kind: 'quiz', at: QUIZ.until - 0.5, option: 0 }];
    expect(viewAt(QUIZ.until + 2, late, ROLE).prompt).toMatchObject({ kind: 'quiz', picked: 0, open: false });
    expect(viewAt(ASKS[0].at + 0.5, late, ROLE).prompt).toMatchObject({ kind: 'ask' });
    expect(viewAt(QUIZ.until + 0.5, [], ROLE).prompt).toBeNull();
  });
});
