// The broadcast engine. Given the script, a time in seconds and what the member has done, it
// returns everything the Studio shows at that moment. It is a pure function with no clock of its
// own, so the same code runs in the page and in the test that plays the whole session.
import { PEOPLE, type PersonId } from '../../show/people.ts';
import type { RoleId } from '../blueprint/roles.ts';
import {
  AFTER,
  ASKS,
  BASE_SIGNALS,
  COMMIT,
  CUES,
  POINTS,
  POLL,
  QUIZ,
  SEGMENTS,
  SHOW,
  SPEAKERS,
  type AskId,
  type Camera,
  type Point,
  type SayCue,
  type Segment,
  type Signal,
  type Speaker,
} from './episode.ts';

/** Something the member did, stamped with the broadcast time it happened at. */
export type Action =
  | { kind: 'answer'; at: number; ask: AskId; text: string }
  | { kind: 'chat'; at: number; text: string }
  | { kind: 'vote'; at: number; option: number }
  | { kind: 'quiz'; at: number; option: number }
  | { kind: 'signal'; at: number; signal: Signal }
  | { kind: 'commit'; at: number };

export interface ChatLine {
  id: string;
  at: number;
  from: PersonId | 'blue' | 'you';
  text: string;
  signal?: Signal;
}

export type Prompt =
  | {
      kind: 'ask';
      id: AskId;
      signal: Signal;
      question: string;
      asker: Speaker;
      /** 0 to 1: how much of the window is left. */
      left: number;
      answer: string | null;
      open: boolean;
    }
  | {
      kind: 'quiz';
      question: string;
      options: string[];
      right: number;
      because: string;
      left: number;
      picked: number | null;
      open: boolean;
    }
  | {
      kind: 'poll';
      question: string;
      options: Array<{ label: string; votes: number; share: number }>;
      total: number;
      left: number;
      voted: number | null;
      open: boolean;
    }
  | { kind: 'commit'; question: string; left: number; committed: boolean; open: boolean }
  | { kind: 'outro' };

export interface View {
  t: number;
  ended: boolean;
  segment: Segment;
  caption: { who: Speaker; text: string } | null;
  camera: Camera;
  chat: ChatLine[];
  signals: Record<Signal, number>;
  /** Bursts from the last few seconds, for the reactions that float over the stage. */
  bursts: Array<{ id: string; signal: Signal; count: number }>;
  viewers: number;
  cohort: number;
  prompt: Prompt | null;
  topics: string[];
}

const BURST_WINDOW = 2.5;
const ANSWERED_HOLD = 14;
const POLL_HOLD = 6;
const QUIZ_HOLD = 8;
const COMMIT_HOLD = 8;
const AFTER_EVERY = 4.5;

const says = CUES.filter((c): c is SayCue => c.kind === 'say');

const fill = (text: string, role: RoleId, answer: string) =>
  text.replace('{role}', role).replace('{answer}', answer.replace(/[.!?]+$/, '') + '.');

function answerTo(actions: Action[], ask: AskId) {
  return (
    actions.find((a): a is Extract<Action, { kind: 'answer' }> => a.kind === 'answer' && a.ask === ask) ??
    null
  );
}

/** The ask that is open at `t` and still unanswered, if any. A chat message sent then counts as the answer. */
export function openAsk(t: number, actions: Action[]) {
  return ASKS.find((a) => t >= a.at && t < a.until && !answerTo(actions, a.id)) ?? null;
}

function captionAt(t: number, actions: Action[], role: RoleId): View['caption'] {
  for (let i = says.length - 1; i >= 0; i--) {
    const cue = says[i];
    if (cue.at > t) continue;
    const answered = cue.ifAnswered ? answerTo(actions, cue.ifAnswered.ask) : null;
    const text = answered && cue.ifAnswered ? fill(cue.ifAnswered.text, role, answered.text) : cue.text;
    const next = says[i + 1]?.at ?? SHOW.length;
    const hold = Math.min(next - cue.at, 2.4 + text.length * 0.06);
    return t < cue.at + hold ? { who: cue.who, text } : null;
  }
  return null;
}

/** Everything said so far, oldest first, for the Listen view. */
export function transcriptAt(
  t: number,
  actions: Action[],
  role: RoleId,
): Array<{ id: string; who: Speaker; text: string }> {
  return says
    .filter((cue) => cue.at <= t)
    .map((cue) => {
      const answered = cue.ifAnswered ? answerTo(actions, cue.ifAnswered.ask) : null;
      const text = answered && cue.ifAnswered ? fill(cue.ifAnswered.text, role, answered.text) : cue.text;
      return { id: `s${cue.at}`, who: cue.who, text };
    });
}

function cameraAt(t: number): Camera {
  let camera: Camera = 'two';
  for (const cue of says) {
    if (cue.at > t) break;
    camera = cue.camera ?? SPEAKERS[cue.who].camera;
  }
  return camera;
}

/** The camera the next line will cut to, so the stage can have it loaded before the cut. */
export function upcomingCamera(t: number): Camera | null {
  const next = says.find((cue) => cue.at > t);
  return next ? (next.camera ?? SPEAKERS[next.who].camera) : null;
}

function chatAt(t: number, actions: Action[]): ChatLine[] {
  const lines: ChatLine[] = [];
  CUES.forEach((cue, i) => {
    if (cue.kind !== 'chat' || cue.at > t) return;
    if (cue.when && Boolean(answerTo(actions, cue.when.ask)) !== cue.when.answered) return;
    lines.push({ id: `c${i}`, at: cue.at, from: cue.from, text: cue.text, signal: cue.signal });
  });
  actions.forEach((action, i) => {
    if (action.kind === 'answer') {
      const ask = ASKS.find((a) => a.id === action.ask)!;
      lines.push({ id: `u${i}`, at: action.at, from: 'you', text: action.text, signal: ask.signal });
      ask.replies.forEach((reply, r) => {
        const at = action.at + reply.after;
        if (at <= t) lines.push({ id: `r${action.ask}${r}`, at, from: reply.from, text: reply.text });
      });
    } else if (action.kind === 'chat') {
      lines.push({ id: `u${i}`, at: action.at, from: 'you', text: action.text });
    } else if (action.kind === 'commit') {
      lines.push({ id: `u${i}`, at: action.at, from: 'you', text: 'in', signal: 'agree' });
    }
  });
  for (let k = 0, at = SHOW.length + 3; at <= t; k++, at += AFTER_EVERY) {
    const line = AFTER[k % AFTER.length];
    lines.push({ id: `a${k}`, at, from: line.from, text: line.text });
  }
  return lines.sort((a, b) => a.at - b.at);
}

function signalsAt(t: number, actions: Action[]): Record<Signal, number> {
  const totals = { ...BASE_SIGNALS };
  for (const cue of CUES) if (cue.kind === 'burst' && cue.at <= t) totals[cue.signal] += cue.count;
  for (const action of actions) {
    if (action.kind === 'signal') totals[action.signal] += 1;
    if (action.kind === 'commit') totals.agree += 1;
  }
  return totals;
}

function burstsAt(t: number): View['bursts'] {
  const out: View['bursts'] = [];
  CUES.forEach((cue, i) => {
    if (cue.kind === 'burst' && cue.at <= t && cue.at > t - BURST_WINDOW)
      out.push({ id: `b${i}`, signal: cue.signal, count: cue.count });
  });
  return out;
}

/** People watching: a slow climb with a small, repeatable wobble. */
export function viewersAt(t: number): number {
  const climb = 96 + 38 * Math.min(1, t / SHOW.length);
  return Math.round(climb + 2.5 * Math.sin(t / 7) + 1.5 * Math.sin(t / 2.3));
}

/** The Portland cohort filling toward 144 during the last segment. */
export function cohortAt(t: number): number {
  const curve = COMMIT.curve;
  if (t <= curve[0][0]) return curve[0][1];
  for (let i = 1; i < curve.length; i++) {
    const [t1, n1] = curve[i];
    const [t0, n0] = curve[i - 1];
    if (t <= t1) return Math.round(n0 + ((n1 - n0) * (t - t0)) / (t1 - t0));
  }
  return curve[curve.length - 1][1];
}

function pollAt(t: number, actions: Action[]): Prompt {
  const frozen = Math.min(t, POLL.until) - POLL.at;
  const vote = actions.find((a): a is Extract<Action, { kind: 'vote' }> => a.kind === 'vote') ?? null;
  const votes = POLL.options.map(
    (option, i) => Math.round(option.start + option.rate * frozen) + (vote?.option === i ? 1 : 0),
  );
  const total = votes.reduce((sum, v) => sum + v, 0);
  return {
    kind: 'poll',
    question: POLL.question,
    options: POLL.options.map((option, i) => ({
      label: option.label,
      votes: votes[i],
      share: votes[i] / total,
    })),
    total,
    left: Math.max(0, (POLL.until - t) / (POLL.until - POLL.at)),
    voted: vote ? vote.option : null,
    open: t < POLL.until,
  };
}

function promptAt(t: number, actions: Action[]): Prompt | null {
  if (t >= SHOW.length) return { kind: 'outro' };
  for (const ask of ASKS) {
    const answer = answerTo(actions, ask.id);
    const until = answer ? Math.max(ask.until, answer.at + ANSWERED_HOLD) : ask.until;
    if (t >= ask.at && t < until) {
      return {
        kind: 'ask',
        id: ask.id,
        signal: ask.signal,
        question: ask.question,
        asker: ask.asker,
        left: Math.max(0, (ask.until - t) / (ask.until - ask.at)),
        answer: answer ? answer.text : null,
        open: t < ask.until,
      };
    }
  }
  const pick = actions.find((a): a is Extract<Action, { kind: 'quiz' }> => a.kind === 'quiz') ?? null;
  // An answered quiz stays up long enough to read why, and never into the next question.
  const quizUntil = pick ? Math.min(Math.max(QUIZ.until, pick.at + QUIZ_HOLD), ASKS[0].at) : QUIZ.until;
  if (t >= QUIZ.at && t < quizUntil) {
    return {
      kind: 'quiz',
      question: QUIZ.question,
      options: QUIZ.options,
      right: QUIZ.right,
      because: QUIZ.because,
      left: Math.max(0, (QUIZ.until - t) / (QUIZ.until - QUIZ.at)),
      picked: pick ? pick.option : null,
      open: t < QUIZ.until,
    };
  }
  if (t >= POLL.at && t < POLL.until + POLL_HOLD) return pollAt(t, actions);
  if (t >= COMMIT.at && t < COMMIT.until + COMMIT_HOLD) {
    return {
      kind: 'commit',
      question: COMMIT.question,
      left: Math.max(0, (COMMIT.until - t) / (COMMIT.until - COMMIT.at)),
      committed: actions.some((a) => a.kind === 'commit'),
      // Joining stays possible for as long as the card is up, so nobody is left looking at a dead button.
      open: true,
    };
  }
  return null;
}

/** The interaction point a prompt belongs to. The end of the session is not one. */
export function pointOf(prompt: Prompt | null): Point | null {
  if (!prompt || prompt.kind === 'outro') return null;
  const id = prompt.kind === 'ask' ? prompt.id : prompt.kind;
  return POINTS.find((point) => point.id === id) ?? null;
}

export type PointState = 'ahead' | 'now' | 'done' | 'missed';

/** Where the member stands with each interaction point: still ahead, open now, taken part in, or gone by. */
export function pointsAt(t: number, actions: Action[]): Array<Point & { state: PointState }> {
  const open = pointOf(promptAt(t, actions))?.id;
  const took = (id: string) =>
    actions.some((a) =>
      id === 'have' || id === 'want'
        ? a.kind === 'answer' && a.ask === id
        : id === 'poll'
          ? a.kind === 'vote'
          : a.kind === id,
    );
  return POINTS.map((point) => ({
    ...point,
    state: took(point.id) ? 'done' : point.id === open ? 'now' : t < point.at ? 'ahead' : 'missed',
  }));
}

export function viewAt(t: number, actions: Action[], role: RoleId): View {
  const ended = t >= SHOW.length;
  const segment = [...SEGMENTS].reverse().find((s) => s.at <= t) ?? SEGMENTS[0];
  const topics = SEGMENTS.filter((s) => s.at <= t).flatMap((s) => s.topics);
  return {
    t,
    ended,
    segment,
    caption: ended ? null : captionAt(t, actions, role),
    camera: ended ? 'wide' : cameraAt(t),
    chat: chatAt(t, actions),
    signals: signalsAt(t, actions),
    bursts: ended ? [] : burstsAt(t),
    viewers: viewersAt(Math.min(t, SHOW.length)),
    cohort: cohortAt(t),
    prompt: promptAt(t, actions),
    topics,
  };
}

export const speakerName = (who: Speaker) => PEOPLE[SPEAKERS[who].person].name;
