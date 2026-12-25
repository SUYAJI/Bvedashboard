// Small things sentences need when their words come from somewhere else.
const WORDS = [
  'none',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
];

/** A small number, written out. */
export const inWords = (n: number): string => WORDS[n] ?? String(n);

export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** “a Builder”, “an Innovation Spark”. */
export const withArticle = (word: string) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;

export const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
