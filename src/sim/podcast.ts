// Listening sessions: the interactive podcast format.
//
// A chapter is written around one dilemma in one reproducible world. The
// script is generated from that world: every figure a voice says is resolved
// from the simulation, with the same evidence references Blue uses, and the
// tests check them. The voices are invented neighbors from the simulation and
// Blue. Audio is produced in the listener's browser by its speech engine; there
// is no recorded production audio.

import type { World, Id } from './types.ts';
import { ev, format, type Evidence } from './explain.ts';
import { currentRound, fundAvailable } from './fund.ts';
import { scenarioWorld } from './scenarios.ts';

export type Speaker = 'blue' | 'cook' | 'steward' | 'builder';

export interface Voice {
  id: Speaker;
  name: string;
  role: string;
  /** For the browser's speech engine. */
  pitch: number;
  rate: number;
  prefer: 'female' | 'male' | 'any';
}

export type Moment =
  | { kind: 'explain'; target: 'place' | 'fund' | 'credits' | 'week'; id?: Id; prompt: string }
  | {
      kind: 'choice';
      id: string;
      question: string;
      options: Array<{ id: string; label: string; reply: string; preset: string }>;
    }
  | { kind: 'link'; prompt: string; label: string; to: string };

export interface Segment {
  id: string;
  speaker: Speaker;
  text: string;
  evidence?: Array<{ ev: Evidence; shown: string }>;
  moment?: Moment;
  /** A short label for the chapter index. */
  section?: string;
}

export interface Chapter {
  id: string;
  series: string;
  number: number;
  title: string;
  summary: string;
  scenarioId: string;
  week: number;
  voices: Voice[];
  segments: Segment[];
}

export const CHAPTER_IDS = ['winter-round'] as const;

function nameOf(w: World, id: Id | undefined, fallback: string) {
  return (id && w.people.find((p) => p.id === id)?.name) || fallback;
}

/** The person most committed to a place's crew, for casting a voice from the world itself. */
function crewLead(w: World, projectId: Id): Id | undefined {
  const hours = new Map<Id, number>();
  for (const c of w.commitments)
    if (c.projectId === projectId && c.status === 'active')
      hours.set(c.personId, (hours.get(c.personId) ?? 0) + c.amount);
  return [...hours.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
}

/** Build a segment whose {0}, {1} placeholders are filled from evidence. */
function seg(
  id: string,
  speaker: Speaker,
  template: string,
  evidence: Evidence[] = [],
  extra: Partial<Segment> = {},
): Segment {
  const text = template.replace(/\{(\d+)\}/g, (_, i) => format(evidence[Number(i)]));
  return { id, speaker, text, evidence: evidence.map((e) => ({ ev: e, shown: text })), ...extra };
}

export function chapterFor(w: World): Chapter {
  const KITCHEN = 'pj-open-kitchen-montavilla';
  const DUPLEX = 'pj-haus-kenton';
  const BUNGALOW = 'pj-haus-sellwood';
  const cook = nameOf(w, crewLead(w, KITCHEN), 'a cook');
  const steward = nameOf(w, crewLead(w, DUPLEX), 'the steward');
  const builder = nameOf(w, crewLead(w, BUNGALOW), 'a builder');
  const first = (n: string) => n.split(' ')[0];
  const r = currentRound(w);
  const bungalow = w.projects.find((p) => p.id === BUNGALOW);
  const termsReq = bungalow?.phases
    .flatMap((ph) => ph.requirements)
    .find((x) => x.kind === 'funding' && x.committed < x.needed);
  const kitchenOut = w.projects.find((p) => p.id === KITCHEN)?.output.at(-1);
  const kitchenLow = kitchenOut?.ratios.length
    ? kitchenOut.ratios.reduce((a, b) => (b.ratio < a.ratio ? b : a))
    : undefined;
  void fundAvailable;

  const voices: Voice[] = [
    { id: 'blue', name: 'Blue', role: 'the network’s guide', pitch: 1.0, rate: 1.0, prefer: 'any' },
    {
      id: 'cook',
      name: cook,
      role: 'cook, Open Kitchen: Montavilla',
      pitch: 1.15,
      rate: 1.02,
      prefer: 'female',
    },
    {
      id: 'steward',
      name: steward,
      role: 'steward, HAUS: Kenton duplex',
      pitch: 0.85,
      rate: 0.96,
      prefer: 'male',
    },
    {
      id: 'builder',
      name: builder,
      role: 'crew, HAUS: the Sellwood bungalow',
      pitch: 1.05,
      rate: 1.05,
      prefer: 'any',
    },
  ];

  const segments: Segment[] = [
    seg(
      'open',
      'blue',
      'This is a Blue Voice listening session. I’m Blue. The people you’ll hear are invented neighbors from the simulated Portland in this app, and every voice, mine included, is made by your browser’s speech engine. Every figure we mention comes from the simulation, and you can check it as we go.',
      [],
      { section: 'Opening' },
    ),
    seg(
      'week',
      'blue',
      'It is the last day of November. The gardens and the farm are producing {0} of a full harvest, and the Cooperation Fund has to decide what to pay for before the end of the year.',
      [ev(w, 'Harvest this month', { t: 'harvest' }, 'pct')],
    ),
    seg(
      'kitchen',
      'cook',
      `I cook at the Montavilla Open Kitchen. Last week we served {0} meals. The room holds {1}.`,
      [
        ev(w, 'Meals last week', { t: 'output', projectId: KITCHEN, field: 'amount' }),
        ev(w, 'Kitchen capacity', { t: 'capacity', projectId: KITCHEN }),
      ],
      { section: 'The kitchen' },
    ),
    seg(
      'kitchen-why',
      'cook',
      `It isn’t the food, and it isn’t the cooks. The hall is wearing out. It’s at {0} of the condition it should be in, and that holds everything else back.`,
      [ev(w, 'Kitchen condition', { t: 'condition', projectId: KITCHEN }, 'pct')],
      {
        moment: {
          kind: 'explain',
          target: 'place',
          id: KITCHEN,
          prompt: `Blue: why is the kitchen limited by ${kitchenLow ? kitchenLow.label.toLowerCase() : 'its scarcest input'}?`,
        },
      },
    ),
    seg(
      'kitchen-money',
      'cook',
      `And money. We take in {0} a week less than it costs to run, and there’s {1} in the kitchen’s account.`,
      [
        ev(w, 'Weekly shortfall', { t: 'shortfall', projectId: KITCHEN }, 'usd'),
        ev(w, 'Kitchen cash', { t: 'money', id: KITCHEN }, 'usd'),
      ],
    ),
    seg(
      'duplex',
      'steward',
      `I look after the HAUS duplex in Kenton. Two rooms for people between places. Last week {0} of them was lived in. It runs {1} a week short of its costs, and we hold {2}. That buys a few weeks.`,
      [
        ev(w, 'Rooms lived in', { t: 'output', projectId: DUPLEX, field: 'amount' }),
        ev(w, 'Duplex weekly shortfall', { t: 'shortfall', projectId: DUPLEX }, 'usd'),
        ev(w, 'Duplex cash', { t: 'money', id: DUPLEX }, 'usd'),
      ],
      { section: 'The duplex' },
    ),
    seg(
      'bungalow',
      'builder',
      termsReq
        ? `We’re trying to open a second HAUS house in Sellwood. Before anyone can live there it needs inspection and legal work. We’ve raised {0} of the {1} that stage needs. Once it’s open it houses people for years. Until then it houses nobody.`
        : 'We’re trying to open a second HAUS house in Sellwood. Once it’s open it houses people for years. Until then it houses nobody.',
      termsReq
        ? [
            ev(
              w,
              'Raised for terms',
              { t: 'requirement', projectId: BUNGALOW, reqId: termsReq.id, field: 'committed' },
              'usd',
            ),
            ev(
              w,
              'Needed for terms',
              { t: 'requirement', projectId: BUNGALOW, reqId: termsReq.id, field: 'needed' },
              'usd',
            ),
          ]
        : [],
      {
        section: 'The bungalow',
        moment: {
          kind: 'explain',
          target: 'place',
          id: BUNGALOW,
          prompt: 'Blue: what else does the bungalow need besides money?',
        },
      },
    ),
    seg(
      'fund',
      'blue',
      r
        ? 'Here is the problem. The fund holds {0}. It keeps a reserve, so about {1} can be spent this round. The requests add up to {2}.'
        : 'The fund is not deciding anything in this world right now.',
      r
        ? [
            ev(w, 'Fund balance', { t: 'fund', field: 'balance' }, 'usd'),
            ev(w, 'Spendable', { t: 'fund', field: 'spendable' }, 'usd'),
            ev(w, 'Requested', { t: 'round', field: 'requested' }, 'usd'),
          ]
        : [],
      {
        section: 'The round',
        moment: { kind: 'explain', target: 'fund', prompt: 'Blue: how will the fund decide?' },
      },
    ),
    seg(
      'ask',
      'blue',
      'Before you hear them argue it out: if you could fund only one thing first, which would it be?',
      [],
      {
        moment: {
          kind: 'choice',
          id: 'first',
          question: 'Fund one thing first',
          options: [
            {
              id: 'kitchen',
              label: 'Keep the kitchen running',
              preset: 'running',
              reply: `${first(cook)} would say meals are the most immediate thing the network does in winter. The model agrees that running costs keep places open now; it also says the hall’s condition, not its cash, is what limits meals, so money alone may not raise them.`,
            },
            {
              id: 'duplex',
              label: 'Heat the duplex',
              preset: 'essentials',
              reply: `${first(steward)}’s rooms are essential, and they are cheap to keep open compared with building new ones. The cost: the same money does not move the bungalow forward.`,
            },
            {
              id: 'bungalow',
              label: 'Finish the bungalow’s paperwork',
              preset: 'build',
              reply: `${first(builder)}’s case is the long one: a house that opens houses people for years. In this world it also needs crew hours that money cannot buy, so the futures show whether the money arrives before the hours do.`,
            },
            {
              id: 'keep',
              label: 'Keep it in reserve',
              preset: 'keep',
              reply:
                'Money kept back pays for whatever breaks next, and next month’s round gets a bigger pot. Places that run short this month may stop first.',
            },
          ],
        },
      },
    ),
    seg(
      'argue-1',
      'steward',
      `${first(cook)}, I know the kitchen reaches far more people than my two rooms do. But a room in December isn’t something you can postpone.`,
      [],
      { section: 'The argument' },
    ),
    seg(
      'argue-2',
      'cook',
      `I’m not arguing against heat. I’m saying if the hall gets any worse, money won’t matter. We’d have cash and nowhere to cook.`,
    ),
    seg(
      'argue-3',
      'builder',
      `And if every month goes to keeping things alive, nothing new ever opens. That’s how a network stays the same size forever.`,
    ),
    seg(
      'credits',
      'blue',
      'One thing that won’t settle this: Community Credits. Crews earn them, an hour for an hour, and people hold {0} between them. But credits buy hours and spare capacity, never heat or permits. Dollars and credits are kept apart on purpose.',
      [ev(w, 'Credits held across the network', { t: 'credit-outstanding' })],
      {
        section: 'What credits can’t do',
        moment: { kind: 'explain', target: 'credits', prompt: 'Blue: why keep credits and dollars apart?' },
      },
    ),
    seg(
      'unknown',
      'blue',
      'Here is what I can’t tell you. Nobody knows which choice is best in general. What I can do is run this exact world forward under different choices, with the same luck in each, and show you what follows.',
      [],
      { section: 'Try it' },
    ),
    seg(
      'try',
      'blue',
      'Open the futures lab with this round loaded. Your choice from earlier is set up as a draft. Run it against the panel’s, then come back here and I’ll explain what happened.',
      [],
      {
        moment: {
          kind: 'link',
          prompt: 'Run the winter round forward',
          label: 'Open the futures lab',
          to: '/economy/futures?scenario=winter-round&from=listen',
        },
      },
    ),
    seg(
      'close',
      'blue',
      'That’s the session. The world you just heard about is a fixed scenario, the same every time. Your own world in this app has its own rounds, and you can take part in them. The model’s assumptions are listed on the model page, with a reason for each.',
      [],
      {
        section: 'Close',
        moment: { kind: 'link', prompt: 'See every assumption', label: 'The model page', to: '/learn/model' },
      },
    ),
  ];

  return {
    id: 'winter-round',
    series: 'Blue Voice listening sessions',
    number: 1,
    title: 'The winter round',
    summary:
      'A kitchen wearing out, a duplex running short of heating money, a house waiting for its paperwork, and a fund that cannot pay for all of it.',
    scenarioId: 'winter-round',
    week: w.week,
    voices,
    segments,
  };
}

let cached: Chapter | null = null;
let cachedWorld: World | null = null;
/** The chapter and the scenario world it was written from. */
export function loadChapter(id: string): { chapter: Chapter; world: World } | null {
  if (id !== 'winter-round') return null;
  if (!cached || !cachedWorld) {
    cachedWorld = scenarioWorld('winter-round');
    if (!cachedWorld) return null;
    cached = chapterFor(cachedWorld);
  }
  return { chapter: cached, world: cachedWorld };
}
