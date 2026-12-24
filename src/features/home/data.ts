// What the member's home shows: where the 90-day cycle stands, what is coming up, and what people
// around them are offering, asking for and gathering for.
import type { PersonId } from '../../show/people.ts';

export const CYCLE = {
  day: 34,
  length: 90,
  phase: 'Build',
  phases: ['Vision', 'Build', 'Test', 'Launch'],
} as const;

/** The cadence inside a cycle: Sessions, Town Halls, Events. */
export const GATHERINGS = [
  { kind: 'Session', when: 'Thu 6:30', what: 'Kitchen build plan', where: 'Willow HAUS' },
  { kind: 'Town Hall', when: 'Sun 4:00', what: 'Montavilla pod', where: 'Online' },
  { kind: 'Event', when: 'Sat 5:00', what: 'Stone Soup dinner', where: 'Open Kitchen' },
] as const;

/** What people post around the member, after Hylo's post types: an offer, a request or an event. */
export type PostKind = 'offer' | 'request' | 'event';

export interface Post {
  id: string;
  who: PersonId;
  kind: PostKind;
  text: string;
  where: string;
  /** Somebody has already answered it, so it shows as settled. */
  met?: PersonId;
}

export const POST_WORDS: Record<
  PostKind,
  { label: string; plural: string; answer: string; answered: string }
> = {
  offer: { label: 'Offer', plural: 'Offers', answer: 'I’m interested', answered: 'You asked about this' },
  request: { label: 'Request', plural: 'Requests', answer: 'I can help', answered: 'You offered to help' },
  event: { label: 'Event', plural: 'Events', answer: 'I’ll be there', answered: 'You are going' },
};

export const POSTS: Post[] = [
  {
    id: 'bike',
    who: 'tomas',
    kind: 'offer',
    text: 'A cargo bike and trailer, any weekday',
    where: 'Montavilla pod',
  },
  {
    id: 'childcare',
    who: 'ingrid',
    kind: 'request',
    text: 'Childcare during the Saturday sessions',
    where: 'Open Kitchen',
  },
  {
    id: 'dinner',
    who: 'sol',
    kind: 'event',
    text: 'Stone Soup dinner, Saturday at 5:00',
    where: 'Open Kitchen',
  },
  {
    id: 'hood',
    who: 'marcus',
    kind: 'request',
    text: 'Someone to wire the range hood',
    where: 'Open Kitchen',
    met: 'bao',
  },
  {
    id: 'spanish',
    who: 'lucia',
    kind: 'offer',
    text: 'Spanish translation for anything we print',
    where: 'Portland cohort',
  },
  {
    id: 'freezer',
    who: 'marcus',
    kind: 'request',
    text: 'A second-hand chest freezer',
    where: 'Open Kitchen',
  },
  { id: 'truck', who: 'sam', kind: 'offer', text: 'A truck on Sundays', where: 'Co-House Development' },
  {
    id: 'townhall',
    who: 'june',
    kind: 'event',
    text: 'Montavilla town hall, Sunday at 4:00',
    where: 'Online',
  },
  {
    id: 'ride',
    who: 'amara',
    kind: 'request',
    text: 'A ride from Lents on Saturdays',
    where: 'Portland cohort',
    met: 'hana',
  },
  {
    id: 'printer',
    who: 'dee',
    kind: 'offer',
    text: 'A label printer and a box of labels',
    where: 'Open Kitchen',
  },
];
