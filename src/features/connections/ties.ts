// How two people are tied, as it reads in a sentence.
import { capital, withArticle } from '../../lib/words.ts';
import type { Page } from '../../show/live.ts';

export type Connections = Page<'connections'>;
type Near = Connections['near'][number];
export type Far = Connections['far'][number];
export type Someone = Near | Far;
export type Tie = Near['tie'];

export const isFar = (person: Someone): person is Far => 'via' in person;

/** "Imani and Nadia ___." */
export const TIED: Record<Tie, string> = {
  'agreed before': 'have worked something out together before',
  vouched: 'vouch for each other',
  'worked together': 'have worked together',
  'same pod': 'share a pod',
  'met at a gathering': 'met at a gathering',
  introduced: 'have been introduced',
};

/** A skill as the engine names it, in words: "first-aid" is "first aid". */
export const skillWords = (skill: string) => skill.replaceAll('-', ' ');

/** "A Builder in Cully". */
export const whoTheyAre = (person: { role: string; hood: string }) =>
  capital(`${withArticle(person.role)} in ${person.hood}`);
