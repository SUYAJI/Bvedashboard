// The three things a member can put out, and the words each one uses.
import type { Schedule } from '../../sim/types.ts';

export type Kind = 'offer' | 'need' | 'event';
export type Time = Schedule;

export const KINDS: Record<
  Kind,
  { label: string; ask: string; example: string; post: string; token: string; around: string; made: string }
> = {
  offer: {
    label: 'Offer',
    ask: 'What can you give?',
    example: 'I can fix bikes on Saturdays',
    post: 'Post the offer',
    token: 'Service',
    around: 'People are looking for',
    made: 'Your offer is out',
  },
  need: {
    label: 'Request',
    ask: 'What would help?',
    example: 'I need someone who can teach me guitar',
    post: 'Post the request',
    token: 'Request',
    around: 'People are offering',
    made: 'Your request is out',
  },
  event: {
    label: 'Event',
    ask: 'What are you gathering people for?',
    example: 'Sunday soup for the block',
    post: 'Call the gathering',
    token: 'Gathering',
    around: 'Coming up already',
    made: 'Your gathering is on',
  },
};

export const WEEKS = [
  { value: 1, label: 'Next week' },
  { value: 2, label: 'In two weeks' },
  { value: 3, label: 'In three' },
] as const satisfies ReadonlyArray<{ value: number; label: string }>;

export const TIMES: ReadonlyArray<{ value: Time; label: string }> = [
  { value: 'weekend', label: 'Weekend' },
  { value: 'weekday-eve', label: 'Weekday evening' },
  { value: 'weekday-day', label: 'Weekday daytime' },
];
