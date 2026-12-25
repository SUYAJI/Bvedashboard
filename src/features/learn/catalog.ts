// What there is to learn: the interactive podcast and the course series of the Orchestrator
// Academy. The series, their descriptions and the way each one connects to the rest of the
// ecosystem are the 2025 console's. One episode is in production and plays: tonight's session.
import type { Category, EconomicIdentity } from '../../sim/types.ts';
import { CAMERAS } from '../studio/cameras.ts';
import { SHOW } from '../studio/episode.ts';
import type { RoleId } from '../blueprint/roles.ts';
import { LIVE } from './live.ts';
import bioregional from './media/bioregional-design.webp';
import currencies from './media/community-currencies.webp';
import cooperative from './media/cooperative-economics.webp';
import governance from './media/governance.webp';
import regenerative from './media/regenerative-finance.webp';
import sovereign from './media/sovereign-ai.webp';

interface Episode {
  id: string;
  title: string;
  line: string;
  minutes: number;
}

export interface Series {
  id: string;
  kind: 'Podcast series' | 'Course series';
  title: string;
  host: string;
  cover: string;
  /** The part of the cover to keep when a wide hero crops it, as an object-position. */
  focus?: string;
  description: string;
  tags: string[];
  /** What it is close to in a member's Blueprint. */
  identities: EconomicIdentity[];
  roles: RoleId[];
  about: Array<Category | string>;
  /** How it connects to the rest of the ecosystem, whoever is looking. */
  connects: Array<{ to: string; line: string }>;
  /** Season 1. */
  episodes: Episode[];
}

const ep = (id: string, title: string, line: string, minutes: number): Episode => ({
  id,
  title,
  line,
  minutes,
});

export const SERIES: Series[] = [
  {
    id: LIVE.series,
    kind: 'Podcast series',
    title: SHOW.series,
    host: 'Michkael Baker',
    cover: CAMERAS.wide.still,
    description:
      'The interactive podcast of the Orchestrator Academy. Two people who are building something sit down in the studio, and the room takes part: what you answer is kept as your own, what the room decides is counted in front of you, and the project on the table can be backed before the session ends.',
    tags: ['Interactive', 'Live', 'Portland'],
    identities: ['Connector', 'Helper'],
    roles: ['Connector', 'Creative Orchestrator', 'Communicator'],
    about: ['organizing', 'food', 'hosting', 'facilitation'],
    connects: [
      { to: 'Orchestrator Academy', line: 'Every session trains the people who will run pods.' },
      { to: 'Restore the Village', line: 'Recorded with the Portland pilot, in its own neighborhoods.' },
      { to: 'Cooperation Fund', line: 'Each episode puts one project in front of the room to back.' },
    ],
    episodes: [
      ep(
        LIVE.episode,
        SHOW.title,
        'A story most people heard as children, three questions, and a kitchen in Montavilla that needs a hood wired.',
        4,
      ),
      ep(
        'blueprint',
        'Blueprint DNA: what you bring',
        'Nine roles, five identities, and why a pod needs all of them.',
        28,
      ),
      ep(
        'dollar',
        'Where a dollar goes',
        'Follow $100 through a chain store, then through three neighbors.',
        31,
      ),
      ep(
        'twelve',
        'Pods of twelve',
        'Why twelve people, why twelve pods, and what a cohort of 144 can carry.',
        26,
      ),
      ep(
        'fund',
        'The Cooperation Fund',
        'Dues, floors and a vote: how a pod splits what it has together.',
        34,
      ),
      ep(
        'launch',
        'Ninety days later',
        'The first cycle closes. What stood up, what did not, and what comes next.',
        40,
      ),
    ],
  },
  {
    id: 'cooperative-economics',
    kind: 'Course series',
    title: 'Cooperative Economics Fundamentals',
    host: 'Dr. Sarah Chen',
    cover: cooperative,
    focus: '50% 62%',
    description:
      'Master the principles of cooperative economics and learn how to build sustainable community-driven economic systems. The series covers resource allocation, democratic governance and collective ownership.',
    tags: ['Economics', 'Cooperation', 'Community'],
    identities: ['Helper', 'Steward'],
    roles: ['Connector', 'Visionary'],
    about: ['food', 'organizing', 'finance', 'accounting'],
    connects: [
      { to: 'CEDC', line: 'Community economics here runs on cooperative credit.' },
      { to: 'Cooperation Fund', line: 'What you learn here is how a project reaches regenerative capital.' },
      { to: 'Marketplace', line: 'The exchange you see on Home works by these rules.' },
    ],
    episodes: [
      ep(
        'commons',
        'What a commons is',
        'Shared things last when the people who use them set the rules.',
        22,
      ),
      ep(
        'ownership',
        'Who owns the kitchen',
        'Members, workers, neighbors: three ways to hold something together.',
        27,
      ),
      ep(
        'allocation',
        'Deciding who gets what',
        'Floors first, then the rest. Allocation without a boss.',
        25,
      ),
      ep(
        'credit',
        'Credit between neighbors',
        'Mutual credit, and why every account added together is zero.',
        30,
      ),
    ],
  },
  {
    id: 'governance',
    kind: 'Course series',
    title: 'Community Governance & Leadership',
    host: 'Marcus Johnson',
    cover: governance,
    focus: '50% 42%',
    description:
      'Develop the skills to lead regenerative communities through participatory governance. Learn conflict resolution, consensus building and distributed decision-making.',
    tags: ['Leadership', 'Governance', 'Community'],
    identities: ['Connector', 'Steward'],
    roles: ['Creative Orchestrator', 'Communicator', 'Visionary'],
    about: ['organizing', 'facilitation', 'coordination', 'legal'],
    connects: [
      { to: 'Orchestrator Academy', line: 'This is the core of an Orchestrator’s training.' },
      { to: 'CACOON', line: 'A pod’s Social DNA is these agreements, written so they can be checked.' },
      { to: 'Restore the Village', line: 'The Portland pilot uses these frameworks.' },
    ],
    episodes: [
      ep('circle', 'Sitting in a circle', 'What changes when nobody is at the head of the table.', 24),
      ep('consent', 'Consent, not consensus', 'Good enough for now, safe enough to try.', 29),
      ep('conflict', 'When neighbors disagree', 'A way through that leaves both people in the pod.', 33),
      ep('handing-on', 'Handing it on', 'Leading so that the next person can.', 26),
    ],
  },
  {
    id: 'regenerative-finance',
    kind: 'Course series',
    title: 'Regenerative Finance Principles',
    host: 'Elena Rodriguez',
    cover: regenerative,
    description:
      'Explore finance that heals communities and ecosystems. Learn about regenerative models, impact investing and capital that follows what a community values.',
    tags: ['Finance', 'Regenerative', 'Impact'],
    identities: ['Steward', 'Builder'],
    roles: ['Visionary', 'Perfector', 'Builder'],
    about: ['land', 'finance', 'accounting', 'gardening'],
    connects: [
      { to: 'Cooperation Fund', line: 'The fund reinvests by these principles.' },
      { to: 'Economics', line: 'It explains the circulation figures Blue reports.' },
      { to: 'Projects', line: 'A place that is short of money can be backed in credits first.' },
    ],
    episodes: [
      ep('leak', 'Where the money leaks', 'How much of a dollar leaves a neighborhood, and how fast.', 23),
      ep('patient', 'Patient capital', 'Money that can wait for a kitchen to open.', 28),
      ep('returns', 'What counts as a return', 'Meals served, hours given, people housed.', 26),
    ],
  },
  {
    id: 'community-currencies',
    kind: 'Course series',
    title: 'Tokenomics & Community Currencies',
    host: 'Alex Martinez',
    cover: currencies,
    focus: '50% 0%',
    description:
      'Design and run local currency systems that strengthen a community. Learn token design, value flows and how to make a currency that reflects what the people using it care about.',
    tags: ['Tokens', 'Currency', 'Economics'],
    identities: ['Builder', 'Creator'],
    roles: ['Developer', 'Designer', 'Builder'],
    about: ['tech', 'data', 'web', 'finance'],
    connects: [
      { to: 'CEDC', line: 'Community Credits are the currency this series takes apart.' },
      { to: 'Resource Tree', line: 'Every DDAT you own is a token of the kind it describes.' },
      { to: 'Marketplace', line: 'Prices there are in credits, not dollars.' },
    ],
    episodes: [
      ep('token', 'What a token stands for', 'A thing, an hour, a skill, a promise.', 21),
      ep('flow', 'Designing the flow', 'Where credits are made, where they go, where they rest.', 27),
      ep('limits', 'Limits that follow trust', 'How far below zero someone may go, and who decides.', 24),
      ep('fuel', 'Fuel under the surface', 'What pays the people who host and pass things on.', 25),
    ],
  },
  {
    id: 'sovereign-ai',
    kind: 'Course series',
    title: 'Sovereign AI for Community Building',
    host: 'Dr. Kenji Tanaka',
    cover: sovereign,
    description:
      'Use AI to strengthen community relationships and decisions. Learn how a sovereign AI lets a community keep its autonomy while using powerful technology.',
    tags: ['AI', 'Technology', 'Sovereignty'],
    identities: ['Creator', 'Connector'],
    roles: ['Developer', 'Designer', 'Storyteller'],
    about: ['tech', 'data', 'web', 'teaching'],
    connects: [
      { to: 'Blue', line: 'The assistant you talk to here is built on these principles.' },
      { to: 'Blueprint DNA', line: 'It reads only what you open, and what it makes from that is yours.' },
      { to: 'Analytics', line: 'It shows how the insights Blue gives you are reached.' },
    ],
    episodes: [
      ep('yours', 'An AI that is yours', 'What changes when the model answers to one person.', 26),
      ep('reads', 'What it may read', 'Permissions as the first design decision.', 23),
      ep('four', 'Four roles for one assistant', 'Personal, Community, Innovator, Orchestrator.', 29),
    ],
  },
  {
    id: 'bioregional-design',
    kind: 'Course series',
    title: 'Bioregional Design & Permaculture Economics',
    host: 'Maria Santos',
    cover: bioregional,
    focus: '50% 14%',
    description:
      'Connect an economy to the land it sits on. Learn how the patterns of permaculture can shape a regenerative local economy.',
    tags: ['Permaculture', 'Bioregional', 'Design'],
    identities: ['Steward', 'Creator'],
    roles: ['Designer', 'Builder', 'Perfector'],
    about: ['land', 'food', 'gardening', 'plants', 'produce'],
    connects: [
      { to: 'Restore the Village', line: 'The Portland pilot is drawn along these lines.' },
      { to: 'Communities', line: 'Each pod sits in a neighborhood with its own soil, water and season.' },
      { to: 'Resource Tree', line: 'Land and what grows on it are held in the tree like anything else.' },
    ],
    episodes: [
      ep('watershed', 'Start with the watershed', 'Drawing a community by where its water goes.', 25),
      ep('zones', 'Zones and edges', 'What is close gets the most care.', 22),
      ep('yield', 'Every part has more than one use', 'A kitchen that feeds, teaches and employs.', 28),
      ep('seasons', 'An economy with seasons', 'Planning by harvest, not by quarter.', 27),
    ],
  },
];

export const seriesOf = (id: string | undefined) => SERIES.find((series) => series.id === id);
