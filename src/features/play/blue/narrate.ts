// Blue's side of the experiences: what is said at each moment, from the story in play.ink.
import { Talk, type TalkVars } from '../../../lib/talk.ts';
import story from './play.ink';

export interface Say {
  /** The knot in the story. */
  at: string;
  vars?: TalkVars;
}

export interface Line {
  text: string;
  /** The question the member can ask about it, when there is one. */
  ask: string | null;
}

export class Narrator {
  readonly #talk = new Talk(story);

  say({ at, vars }: Say): Line {
    if (vars) this.#talk.set(vars);
    const { lines, choices } = this.#talk.from(at);
    return { text: lines.join(' '), ask: choices[0] ?? null };
  }

  /** The answer to the question that came with the last line. */
  answer(): Line {
    return { text: this.#talk.choose(0).lines.join(' '), ask: null };
  }
}
