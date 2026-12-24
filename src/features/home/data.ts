// What the member's home shows: where the 90-day cycle stands, what is coming up, the cards Blue
// has waiting, and the pool of things happening around the network.
import type { PersonId } from '../../show/people.ts';
import type { FlowStep } from '../adam/flow.ts';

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

export type Signal = 'have' | 'want' | 'agree';

export interface BlueCard {
  id: string;
  kind: 'match' | 'mint' | 'cosign';
  title: string;
  who: PersonId;
  /** The sentence on the card, in parts so the signal words can be set apart. */
  line: Array<string | { signal: Signal; text: string }>;
  action: string;
  /** Steps already signed when the card appears, and the step the member's action signs. */
  from: FlowStep;
  to: FlowStep;
  noteBefore: string;
  noteAfter: string;
  /** Credits minted to the member when the card settles. */
  credits: number;
  result: string;
}

export const BLUE_CARDS: BlueCard[] = [
  {
    id: 'match',
    kind: 'match',
    title: 'A match in your pod',
    who: 'imani',
    line: [
      'Imani ',
      { signal: 'want', text: 'wants two people for Saturday prep' },
      '. You ',
      { signal: 'have', text: 'have Saturday mornings' },
      '.',
    ],
    action: 'Agree',
    from: 'Offer',
    to: 'Agreement',
    noteBefore: 'Blue drafted the offer from what you both said.',
    noteAfter: 'Signed by you and Imani. Saturday 9:00, Open Kitchen.',
    credits: 0,
    result: 'Agreed. It is on your Saturday.',
  },
  {
    id: 'shift',
    kind: 'mint',
    title: 'Your Tuesday shift',
    who: 'dario',
    line: [
      'Four of your pod have co-signed your tool library shift. ',
      { signal: 'agree', text: 'One more mints it' },
      '.',
    ],
    action: 'Nudge Dario',
    from: 'Task',
    to: 'Evidence',
    noteBefore: 'Evidence posted. 4 of 8 co-signed, 5 needed.',
    noteAfter: 'Dario co-signed. 5 of 8. Credits minted.',
    credits: 12,
    result: '12 credits minted to you.',
  },
  {
    id: 'cosign',
    kind: 'cosign',
    title: 'Hana needs your signature',
    who: 'hana',
    line: [
      'Hana drove the Saturday van run. You were on it. ',
      { signal: 'agree', text: 'Co-sign her evidence' },
      '?',
    ],
    action: 'Co-sign',
    from: 'Task',
    to: 'Evidence',
    noteBefore: 'Evidence posted. 4 of 8 co-signed, 5 needed.',
    noteAfter: 'You co-signed. 5 of 8. Credits minted to Hana.',
    credits: 0,
    result: '9 credits minted to Hana.',
  },
];

export interface Happening {
  who: PersonId;
  signal: Signal;
  text: string;
  where: string;
}

export const HAPPENINGS: Happening[] = [
  { who: 'tomas', signal: 'have', text: 'offered a cargo bike and trailer', where: 'Montavilla pod' },
  { who: 'ingrid', signal: 'want', text: 'asked for Saturday childcare', where: 'Open Kitchen' },
  { who: 'bao', signal: 'agree', text: 'agreed to wire the range hood', where: 'Open Kitchen' },
  { who: 'priya', signal: 'agree', text: 'co-signed the tool library ledger', where: 'Montavilla pod' },
  { who: 'lucia', signal: 'have', text: 'offered Spanish translation', where: 'Portland cohort' },
  { who: 'marcus', signal: 'want', text: 'asked for a second-hand chest freezer', where: 'Open Kitchen' },
  { who: 'june', signal: 'agree', text: 'earned 8 credits for the pod newsletter', where: 'Montavilla pod' },
  { who: 'sam', signal: 'have', text: 'offered a truck on Sundays', where: 'Co-House Development' },
  { who: 'amara', signal: 'want', text: 'asked for a ride from Lents', where: 'Portland cohort' },
  { who: 'ezra', signal: 'agree', text: 'agreed to design the kitchen signs', where: 'Blue Voice Studios' },
  { who: 'dee', signal: 'have', text: 'offered a label printer', where: 'Open Kitchen' },
  { who: 'kai', signal: 'agree', text: 'joined the Portland cohort', where: 'Portland cohort' },
];
