// What something costs or brings in, as it reads on a card. Credits are for hours. Things are given.
import type { Page } from '../../show/live.ts';

export type Market = Page<'market'>;
export type Post = NonNullable<Page<'person'>>['posts'][number];

/** The figure and any words after it: "10" and "credits an hour", or "Free". */
export function priceOf(post: Post): { figure: string; words: string } {
  if (post.each === null) return { figure: 'Dollars', words: 'or a trade' };
  if (post.each === 0)
    return post.kind === 'offer' ? { figure: 'Free', words: '' } : { figure: 'A gift', words: 'to them' };
  return { figure: String(post.each), words: 'credits an hour' };
}

/** What taking it up says the member is doing. */
export const verbOf = (post: Post): string =>
  post.kind === 'need' ? 'I can help' : post.hours ? 'Agree' : 'I’d like it';

/** How it stands once the member has taken it up. Things change hands at once, and hours take a week. */
export const settledOf = (post: Post): string =>
  !post.done ? 'Agreed' : post.hours ? 'Done' : post.kind === 'offer' ? 'It’s yours' : 'Given';
