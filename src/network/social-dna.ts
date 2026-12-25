// A neighbourhood's Social DNA: the rules its members have agreed to, written as a Prolog program
// and run by a Prolog engine in the page. This is how Coasys writes such rules for AD4M. The
// program is data: it is what a neighbourhood would store and share, and it is shown as it is.
import './prolog-globals.ts';
import pl from 'tau-prolog';
import type { TrustLevel } from '../sim/trust.ts';
import type { Category } from '../sim/types.ts';
import type { FlowStep } from './flow.ts';

export const SOCIAL_DNA_NAME = 'Restore the Village';

/** The rules every pod in this cohort runs. */
export const SOCIAL_DNA = `
% The three signals a member can send.
signal(have).
signal(want).
signal(agree).

% An agreement moves through six steps, in this order. No step is skipped.
next(intent, request).
next(request, offer).
next(offer, agreement).
next(agreement, task).
next(task, evidence).

valid([_]).
valid([A, B | Rest]) :- next(A, B), valid([B | Rest]).

can_advance(From, To) :- next(From, To).

% How far a member is trusted, from their vouches and kept agreements.
rank(new, 0).
rank(known, 1).
rank(trusted, 2).
rank(steward, 3).

at_least(Trust, Level) :- rank(Trust, A), rank(Level, B), A >= B.

% Three kinds of help touch a home or a body, and ask for more than a first meeting.
guarded(housing).
guarded(care).
guarded(wellness).

% allowed(TrustOfGiver, TrustOfReceiver, SamePod, Kind)
allowed(_, _, _, Kind) :- \\+ guarded(Kind).
allowed(A, B, _, wellness) :- at_least(A, known), at_least(B, known).
allowed(A, B, _, Kind) :- home_or_care(Kind), at_least(A, trusted), at_least(B, trusted).
allowed(A, B, yes, Kind) :- home_or_care(Kind), at_least(A, known), at_least(B, known).

home_or_care(housing).
home_or_care(care).
`.trim();

let session: Promise<ReturnType<typeof pl.create>> | undefined;
let line: Promise<unknown> = Promise.resolve();

function ready() {
  session ??= new Promise((resolve, reject) => {
    const made = pl.create(4000);
    // The program is given as text. The other ways of finding one (a script tag, a file, an address) are
    // turned off, since each reaches for something a worker does not have.
    made.consult(SOCIAL_DNA, {
      script: false,
      file: false,
      url: false,
      html: false,
      success: () => resolve(made),
      error: (error) => reject(new Error(pl.format_answer(error))),
    });
  });
  return session;
}

/** Whether a goal holds under the Social DNA. Goals are answered one at a time, in the order asked. */
export function holds(goal: string): Promise<boolean> {
  const answer = line.then(async () => {
    const prolog = await ready();
    return new Promise<boolean>((resolve, reject) => {
      const fail = (error: unknown) => reject(new Error(pl.format_answer(error)));
      prolog.query(`${goal}.`, {
        success: () =>
          prolog.answer({
            success: () => resolve(true),
            fail: () => resolve(false),
            error: fail,
            limit: () => reject(new Error(`The Social DNA gave up on ${goal}`)),
          }),
        error: fail,
      });
    });
  });
  line = answer.catch(() => undefined);
  return answer;
}

export interface Party {
  trust: TrustLevel;
  pod: string | undefined;
}

/** The goal that asks whether one member may give this kind of help to another. */
export const allowedGoal = (giver: Party, receiver: Party, kind: Category) =>
  `allowed(${giver.trust}, ${receiver.trust}, ${giver.pod && giver.pod === receiver.pod ? 'yes' : 'no'}, ${kind})`;

/** The same goal in words, for a reader who does not read Prolog. */
export function readGoal(goal: string): string {
  const [giver, receiver, samePod, kind] = goal
    .slice(goal.indexOf('(') + 1, goal.lastIndexOf(')'))
    .split(', ');
  const pods = samePod === 'yes' ? 'they are in the same pod' : 'they are in different pods';
  return `The one giving is ${giver}, the one receiving is ${receiver}, ${pods}, and the help is ${kind?.replace(/_/g, ' ')}.`;
}

export const allowed = (giver: Party, receiver: Party, kind: Category) =>
  holds(allowedGoal(giver, receiver, kind));

const atom = (step: FlowStep) => step.toLowerCase();

/** Whether a run of steps is one the Social DNA accepts: in order, with none skipped. */
export const validFlow = (steps: readonly FlowStep[]) =>
  steps.length > 0 ? holds(`valid([${steps.map(atom).join(', ')}])`) : Promise.resolve(false);

export const canAdvance = (from: FlowStep, to: FlowStep) => holds(`can_advance(${atom(from)}, ${atom(to)})`);

/** The lines of the program that decide a kind of help, for showing beside a decision. */
export function rulesFor(kind: Category): string[] {
  const rules = SOCIAL_DNA.split('\n').filter((text) => text.startsWith('allowed('));
  if (kind === 'wellness') return rules.filter((text) => text.includes('wellness'));
  if (kind === 'housing' || kind === 'care') return rules.filter((text) => text.includes('home_or_care'));
  return rules.slice(0, 1);
}
