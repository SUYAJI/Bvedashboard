// Tonight's session of The Orchestrator Podcast, written as data. Everything the broadcast shows
// comes from this file: what is said, who is on camera, what the room types, and the interaction
// points where the room is asked something. The engine in broadcast.ts only reads it.
//
// The session follows the Stone Soup Ecosystem Session document: the story, three of the
// "I AM CREATOR" questions, the Open Kitchen network, the 90-day cycle, and the cohort of 144.
import type { PersonId } from '../../show/people.ts';

export type Speaker = 'mara' | 'theo';
export type Camera = 'wide' | 'two' | 'mara' | 'theo';
export type Signal = 'have' | 'want' | 'agree';
export type AskId = 'have' | 'want';
type SegmentId = 'stone' | 'have' | 'kitchen' | 'want' | 'agree';

export interface Segment {
  id: SegmentId;
  title: string;
  at: number;
  /** What Blue has picked out of the conversation by this point. */
  topics: string[];
}

export interface SayCue {
  kind: 'say';
  at: number;
  who: Speaker;
  text: string;
  camera?: Camera;
  /** Said instead when the member answered this ask. `{role}` and `{answer}` are filled in. */
  ifAnswered?: { ask: AskId; text: string };
}

interface ChatCue {
  kind: 'chat';
  at: number;
  from: PersonId | 'blue';
  text: string;
  signal?: Signal;
  /** Only shown when the member did, or did not, answer this ask. */
  when?: { ask: AskId; answered: boolean };
}

interface BurstCue {
  kind: 'burst';
  at: number;
  signal: Signal;
  count: number;
}

export type Cue = SayCue | ChatCue | BurstCue;

export interface Ask {
  id: AskId;
  signal: Signal;
  at: number;
  until: number;
  asker: Speaker;
  question: string;
  /** Lines the room sends back after the member answers, timed from their answer. */
  replies: Array<{ after: number; from: PersonId; text: string }>;
}

/** A question with one right answer, about what has just been said. */
export interface Quiz {
  id: string;
  at: number;
  until: number;
  question: string;
  options: string[];
  right: number;
  /** Said once the member has answered, whichever they picked. */
  because: string;
}

export interface Poll {
  id: string;
  at: number;
  until: number;
  question: string;
  options: Array<{ label: string; start: number; rate: number }>;
}

export interface Commit {
  at: number;
  until: number;
  question: string;
  /** Cohort size over time, as [second, count] keyframes. */
  curve: Array<[number, number]>;
}

export const SHOW = {
  series: 'The Orchestrator Podcast',
  /** Where it sits in the series. */
  season: 1,
  episode: 1,
  title: 'Stone Soup: what is already in the room?',
  place: 'Blue Voice Studios, Portland',
  /** Seconds from joining to the end. */
  length: 240,
} as const;

export const SPEAKERS: Record<Speaker, { person: PersonId; camera: Camera }> = {
  mara: { person: 'mara', camera: 'mara' },
  theo: { person: 'theo', camera: 'theo' },
};

export const SEGMENTS: Segment[] = [
  { id: 'stone', title: 'Stone Soup', at: 0, topics: ['Stone Soup'] },
  { id: 'have', title: 'What do you have?', at: 34, topics: ['Haves', 'I AM CREATOR'] },
  { id: 'kitchen', title: 'The kitchen', at: 92, topics: ['Open Kitchen', '90-day cycle'] },
  { id: 'want', title: 'What is missing?', at: 140, topics: ['Wants', 'Matches'] },
  { id: 'agree', title: 'Agree', at: 192, topics: ['Cohort of 144'] },
];

/** Which part of the session a moment falls in, counted from 0. */
export const partAt = (t: number) => SEGMENTS.findLastIndex((segment) => segment.at <= t);

export const ASKS: Ask[] = [
  {
    id: 'have',
    signal: 'have',
    at: 43,
    until: 66,
    asker: 'theo',
    question: 'What do you have that your neighborhood could use?',
    replies: [
      { after: 2.5, from: 'wren', text: 'yes. this.' },
      { after: 5.5, from: 'imani', text: 'Montavilla showing up tonight' },
    ],
  },
  {
    id: 'want',
    signal: 'want',
    at: 145,
    until: 166,
    asker: 'mara',
    question: 'What support would help you step in?',
    replies: [
      { after: 2.5, from: 'tomas', text: 'same here honestly' },
      { after: 5, from: 'priya', text: 'I might know someone' },
    ],
  },
];

export const QUIZ: Quiz = {
  id: 'soup',
  at: 24.5,
  until: 33.5,
  question: 'In the story, who made the soup?',
  options: ['The travelers, with their stone', 'The whole village, a little each', 'Whoever owned the pot'],
  right: 1,
  because:
    'Nobody had a meal alone. Everyone had one ingredient, and the pot gave them a reason to bring it.',
};

export const POLL: Poll = {
  id: 'first90',
  at: 106,
  until: 128,
  question: 'What should the kitchen’s first 90 days be for?',
  options: [
    { label: 'A weekly shared dinner', start: 18, rate: 1.5 },
    { label: 'A teaching kitchen', start: 11, rate: 0.6 },
    { label: 'Meals for elders on the block', start: 14, rate: 1.1 },
    { label: 'A start for food businesses', start: 9, rate: 0.4 },
  ],
};

export const COMMIT: Commit = {
  at: 201,
  until: 226,
  question: 'Are you in for the next 90 days?',
  curve: [
    [201, 121],
    [206, 124],
    [210, 129],
    [214, 133],
    [216, 136],
    [220, 141],
    [223, 143],
    [223.5, 144],
  ],
};

/**
 * The three kinds of interaction point. A quiz checks what was just said, a data point asks the
 * member for something of their own, which becomes a token they hold, and a social point is
 * something the room decides or does together.
 */
export type PointKind = 'quiz' | 'data' | 'social';

export interface Point {
  id: string;
  kind: PointKind;
  at: number;
  title: string;
}

/** Every interaction point of the session, in the order it comes. */
export const POINTS: Point[] = [
  { id: 'quiz', kind: 'quiz', at: QUIZ.at, title: 'Who made the soup?' },
  { id: 'have', kind: 'data', at: ASKS[0].at, title: 'What do you have?' },
  { id: 'poll', kind: 'social', at: POLL.at, title: 'The kitchen’s first 90 days' },
  { id: 'want', kind: 'data', at: ASKS[1].at, title: 'What would help you?' },
  { id: 'commit', kind: 'social', at: COMMIT.at, title: 'Are you in?' },
];

export const BASE_SIGNALS: Record<Signal, number> = { have: 40, want: 22, agree: 61 };

const say = (
  at: number,
  who: Speaker,
  text: string,
  camera?: Camera,
  ifAnswered?: SayCue['ifAnswered'],
): SayCue => ({
  kind: 'say',
  at,
  who,
  text,
  camera,
  ifAnswered,
});
const chat = (
  at: number,
  from: ChatCue['from'],
  text: string,
  extra: Pick<ChatCue, 'signal' | 'when'> = {},
): ChatCue => ({ kind: 'chat', at, from, text, ...extra });
const burst = (at: number, signal: Signal, count: number): BurstCue => ({ kind: 'burst', at, signal, count });

export const CUES: Cue[] = [
  // Stone Soup
  say(1, 'mara', 'Welcome back. If you just joined, we’re live from Blue Voice Studios in Portland.', 'two'),
  chat(2, 'michkael', 'Good evening Portland. Twelve neighborhoods in the room tonight.'),
  chat(4, 'june', 'Montavilla checking in'),
  say(5.5, 'mara', 'Tonight starts with a story most of you heard as kids. Stone Soup.'),
  chat(7, 'kai', 'St. Johns here'),
  chat(9.5, 'noor', 'my grandmother told this one with a nail instead of a stone'),
  say(
    10,
    'mara',
    'Travelers start a pot with just a stone. The village adds a carrot, an onion, a little salt.',
  ),
  chat(13, 'sam', 'we did this on our block last summer. 40 people came'),
  say(15.5, 'theo', 'And nobody thought they had enough to make a meal.'),
  chat(17, 'rosa', 'nobody ever thinks they have enough'),
  say(19.5, 'mara', 'Until it was a feast. Small contributions, one shared table.'),
  chat(21, 'bao', 'Lents is here'),
  burst(23, 'agree', 14),
  say(24, 'theo', 'That’s the whole session. What is already in this room?', 'two'),
  chat(26, 'amara', 'what is already in the room. yes'),
  say(28.5, 'mara', 'So let’s find out. Blue is listening with us tonight.', 'wide'),
  chat(30, 'blue', '12 pods present. Listening for haves and wants.'),

  // What do you have?
  say(34.5, 'theo', 'First question, and it’s one of the I AM CREATOR questions.'),
  say(38.5, 'theo', 'What do you love to create or contribute? Not your job title. What you would bring.'),
  say(44, 'mara', 'Put it in the chat. One line is plenty. Blue will hold onto it for you.'),
  chat(48, 'dario', 'I can teach knife skills. 20 years on a line.', { signal: 'have' }),
  chat(51, 'hana', 'I have a van that sits empty every Saturday', { signal: 'have' }),
  burst(53, 'have', 9),
  say(54.5, 'theo', 'Look at this. A van. Knife skills. Keep going.', 'two'),
  chat(56, 'priya', 'bookkeeping. I’ll do the kitchen’s books for a season', { signal: 'have' }),
  chat(59, 'tomas', 'cargo bike and a trailer, Montavilla', { signal: 'have' }),
  chat(61.5, 'lucia', 'I can translate everything into Spanish', { signal: 'have' }),
  say(62.5, 'mara', 'Somebody in Montavilla, I can see you typing.'),
  say(66.5, 'theo', 'Montavilla, we’ll come back to you. Dario, knife skills. Yes.', 'theo', {
    ask: 'have',
    text: 'From the Montavilla pod, a {role}: “{answer}” That is exactly it.',
  }),
  say(71.5, 'mara', 'Every one of those just became an offer the network can see.', 'two'),
  chat(72.5, 'blue', '31 haves saved to Open Kitchen.'),
  say(75.5, 'theo', 'This is the part people miss. You don’t start with money. You start with this list.'),
  chat(79, 'ezra', 'already seeing three things I need on this list'),
  burst(81, 'agree', 11),
  say(83, 'mara', 'And some things do need money. We’ll name those too.'),
  chat(86, 'michkael', 'Everything you share is permission-based. You choose who sees it.'),
  say(88.5, 'theo', 'Okay. The kitchen.', 'wide'),

  // The kitchen
  say(92.5, 'theo', 'Open Kitchen is the first of our four networks. Food, gathering, mutual support.'),
  say(97, 'theo', 'We have a room in Montavilla. A six-burner range. No hood wired yet.'),
  say(101.5, 'mara', 'And a 90-day cycle to make it real. Vision, build, test, launch.'),
  say(107, 'mara', 'So we’re asking you. The poll is open. What should the first 90 days be for?', 'two'),
  chat(110, 'june', 'weekly dinner. start with the table'),
  chat(112.5, 'wren', 'teaching kitchen!! my teens need this'),
  chat(115, 'dee', 'elders first. half my street can’t cook for themselves anymore'),
  say(117, 'theo', 'I’m watching it move. Dinner and elders are close.'),
  chat(119.5, 'felix', 'why not a dinner FOR the elders'),
  burst(122, 'agree', 17),
  say(123, 'mara', 'Felix just said it. Why not a dinner for the elders?'),
  say(
    128.5,
    'theo',
    'Poll’s closed. The weekly shared dinner takes it. First one is the Saturday after the hood goes in.',
    'two',
  ),
  chat(133, 'sol', 'I’ll cook the first one'),
  say(135, 'mara', 'Which brings us to what’s missing.', 'wide'),
  chat(137, 'michkael', 'Sol, I’m holding you to that.'),

  // What is missing?
  say(140.5, 'mara', 'Third question. What support or resources would help you step in?'),
  say(146, 'mara', 'It’s okay to need things. That’s what a village is for.'),
  chat(149.5, 'ingrid', 'childcare during the Saturday sessions', { signal: 'want' }),
  chat(152, 'marcus', 'someone to wire the hood. I’m not touching 240 volts', { signal: 'want' }),
  burst(154, 'want', 8),
  say(155.5, 'theo', 'Marcus needs a hood wired. Is there an electrician in the room?'),
  chat(158, 'bao', 'licensed. I can do it Thursday.', { signal: 'have' }),
  chat(160, 'blue', 'Matched Marcus (want) with Bao (have). Agreement drafted.', { signal: 'agree' }),
  say(161.5, 'theo', 'And there it is. That took four seconds.', 'two'),
  chat(164, 'amara', 'a ride from Lents on Saturdays', { signal: 'want' }),
  say(166.5, 'mara', 'Amara needs a ride from Lents. Hana, you have that van.', 'mara', {
    ask: 'want',
    text: 'Montavilla again: “{answer}” Okay. Who has that?',
  }),
  chat(170, 'hana', 'I think I can help with that. sending you a note', {
    when: { ask: 'want', answered: true },
  }),
  chat(170, 'hana', 'Amara, yes. I’ll pick you up at 8:30', { when: { ask: 'want', answered: false } }),
  chat(172, 'blue', '2 people in this room have what you asked for.', {
    signal: 'agree',
    when: { ask: 'want', answered: true },
  }),
  chat(172, 'blue', 'Matched Amara (want) with Hana (have).', {
    signal: 'agree',
    when: { ask: 'want', answered: false },
  }),
  say(174, 'theo', 'Have, want, agree. That is the whole pattern.'),
  say(178, 'theo', 'No platform decides it for you. Your pod’s own rules do.'),
  chat(181, 'kai', 'this is the first time it has clicked for me'),
  say(183.5, 'mara', 'Which leaves one more question.', 'two'),
  chat(186, 'noor', 'ask it'),
  burst(188, 'agree', 20),

  // Agree
  say(192.5, 'mara', 'In the next 90 days, are you willing to exchange value in more than one way?'),
  say(197.5, 'mara', 'Skills. Time. Barter. Collaboration. Community credits.'),
  say(202, 'theo', 'We need 144 for the first Portland cohort. We came in tonight at 121.'),
  chat(206, 'june', 'in'),
  chat(207, 'dario', 'in. obviously'),
  burst(208, 'agree', 25),
  say(209.5, 'theo', 'Watch that number.', 'two'),
  chat(211, 'priya', 'in for the season'),
  chat(212.5, 'tomas', 'Montavilla is in'),
  say(214, 'mara', '133. 136. Keep going.'),
  chat(216, 'lucia', 'estoy dentro'),
  chat(217.5, 'rosa', 'in!!'),
  burst(219, 'agree', 30),
  say(220, 'theo', '141.'),
  chat(222, 'sam', 'IN'),
  say(223.5, 'mara', 'That’s 144. That’s a village.', 'wide'),
  chat(227, 'michkael', '144. That is the first Portland cohort. Thank you.'),
  say(229, 'theo', 'Day one of the next cycle is Saturday, at Willow HAUS.', 'two'),
  say(233, 'mara', 'Everything you said tonight is saved to your own perspective. It stays yours.'),
  say(237, 'mara', 'Go see what Blue does with it.', 'two'),
];

/** What the room keeps saying after the session ends, so the chat never goes quiet. */
export const AFTER: Array<{ from: PersonId; text: string }> = [
  { from: 'june', text: 'see everyone Saturday' },
  { from: 'kai', text: 'St. Johns is bringing bread' },
  { from: 'dee', text: 'who is carpooling from Albina?' },
  { from: 'sol', text: 'menu ideas welcome. I mean it' },
  { from: 'ezra', text: 'I’ll bring the signs' },
  { from: 'noor', text: 'recording interviews at the dinner if anyone is up for it' },
  { from: 'bao', text: 'hood goes in Thursday' },
  { from: 'ingrid', text: 'childcare is covered for Saturday' },
];
