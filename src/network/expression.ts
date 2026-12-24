// Expressions and links, the two things the network is made of. An expression is something an agent
// said: an offer, a commitment, a transfer, a token. A link ties two of them together. Both are
// signed by their author, and neither is ever changed. A new revision supersedes the old one.
import { verify } from './keys.ts';

/** The kinds of expression. Their fields follow the Valueflows vocabulary where it has a word. */
export type Language = 'intent' | 'commitment' | 'event' | 'vouch' | 'dat';

interface Proof {
  /** The identifier whose key signed. */
  key: string;
  signature: string;
}

export interface Expression<Data = unknown> {
  /** `language://id`, with `#2`, `#3` and so on for later revisions. */
  address: string;
  language: Language;
  /** The author's identifier. */
  author: string;
  /** The day of the cycle it was said. */
  at: number;
  data: Data;
  /** The address of the revision this one replaces. */
  supersedes?: string;
  proof: Proof;
}

export interface Link {
  /** The perspective or neighbourhood this copy of the link sits in. */
  space: string;
  source: string;
  predicate: Predicate;
  target: string;
  author: string;
  at: number;
  proof: Proof;
}

export type Predicate =
  | 'offers'
  | 'wants'
  | 'committed'
  | 'satisfies'
  | 'serves'
  | 'gave'
  | 'received'
  | 'vouches'
  | 'proposes'
  | 'holds'
  | 'contains';

/** JSON with its keys in order, so the same content always gives the same text to sign. */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    const fields = Object.entries(value)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : 1));
    return `{${fields.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

/** The first address of an expression, which stays the same through its revisions. */
export const rootOf = (address: string) => address.split('#')[0];

export const revisionOf = (address: string) => Number(address.split('#')[1] ?? 1);

/** What an author signs: everything about an expression but the proof itself. */
export const expressionText = ({
  address,
  language,
  author,
  at,
  data,
  supersedes,
}: Omit<Expression, 'proof'>) => canonical({ address, language, author, at, data, supersedes });

export const linkText = (link: Pick<Link, 'source' | 'predicate' | 'target' | 'author' | 'at'>) =>
  canonical([link.source, link.predicate, link.target, link.author, link.at]);

export const verifyExpression = (expression: Expression) =>
  expression.proof.key === expression.author &&
  verify(expression.author, expressionText(expression), expression.proof.signature);

export const verifyLink = (link: Link) =>
  link.proof.key === link.author && verify(link.author, linkText(link), link.proof.signature);
