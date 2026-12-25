// The three questions a Blueprint starts from, as Stone Soup asks them: what do you have, what do
// you want, what is your project. Each answer becomes a token the member owns.
import type { Declared } from '../../network/engine.ts';

export interface BootQuestion {
  what: Extract<Declared, 'have' | 'want' | 'project'>;
  ask: string;
  hint: string;
  /** Answers a visitor can take with one tap. */
  quick: [string, string, string];
  /** How the answer is named once it is given. */
  kept: string;
}

export const BOOT_QUESTIONS: BootQuestion[] = [
  {
    what: 'have',
    ask: 'What do you have?',
    hint: 'A skill, a tool, a spare room, a free Saturday. One thing is enough.',
    quick: ['I can cook for a crowd', 'I can fix bikes', 'I have a truck on weekends'],
    kept: 'You have',
  },
  {
    what: 'want',
    ask: 'What do you want?',
    hint: 'Something that would help you this season.',
    quick: ['Someone to teach me to sew', 'Help moving a couch', 'A ride to the clinic on Tuesdays'],
    kept: 'You want',
  },
  {
    what: 'project',
    ask: 'What is your project?',
    hint: 'Something you would like to see exist. It can be small.',
    quick: ['A repair café for the block', 'A weekly dinner for the neighbours', 'A tool library'],
    kept: 'Your project',
  },
];
