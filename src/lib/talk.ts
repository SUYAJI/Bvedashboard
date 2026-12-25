// Runs one of Blue's ink stories a beat at a time. A beat is what Blue says until the member has to
// choose, with the tags from those lines gathered into one record.
import { Story } from 'inkjs';

export interface Beat {
  lines: string[];
  tags: Record<string, string>;
  choices: string[];
}

export type TalkVars = Record<string, string | number | boolean>;

export class Talk {
  readonly #story: Story;

  constructor(json: string, vars: TalkVars = {}) {
    this.#story = new Story(json);
    this.set(vars);
  }

  /** Tell the story what is true now, before it speaks again. */
  set(vars: TalkVars) {
    for (const [name, value] of Object.entries(vars)) this.#story.variablesState.$(name, value);
  }

  /** Read on until the story needs an answer or ends. */
  next(): Beat {
    const lines: string[] = [];
    const tags: Record<string, string> = {};
    while (this.#story.canContinue) {
      const line = this.#story.Continue()?.trim();
      if (line) lines.push(line);
      for (const tag of this.#story.currentTags ?? []) {
        const at = tag.indexOf(':');
        if (at > 0) tags[tag.slice(0, at).trim()] = tag.slice(at + 1).trim();
      }
    }
    return { lines, tags, choices: this.#story.currentChoices.map((choice) => choice.text) };
  }

  choose(index: number): Beat {
    this.#story.ChooseChoiceIndex(index);
    return this.next();
  }

  /** Pick the story up at a named place in it, for a story that follows what happens on screen. */
  from(knot: string): Beat {
    this.#story.ChoosePathString(knot);
    return this.next();
  }
}
