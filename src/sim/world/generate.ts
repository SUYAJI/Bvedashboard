// Builds the initial world from a seed. Curated places and projects, generated people.
// Every starting number is backed by a person: pre-filled crew hours are real
// commitments, pre-delivered items came from someone's stock.

import type {
  World,
  Person,
  Project,
  Requirement,
  Phase,
  CommunityEvent,
  Schedule,
  BudgetBand,
  Category,
  Unit,
  ResourceKind,
  ItemKey,
  Stock,
  Pod,
  Vouch,
  Visibility,
} from '../types.ts';
import { makeRng, type Rng } from '../rng.ts';
import {
  NEIGHBORHOODS,
  ORGS,
  SPACES,
  PROJECT_SEEDS,
  STOREHOUSE_ID,
  type ProjectSeed,
  type ReqSeed,
} from './portland.ts';
import { snapshot } from '../indicators.ts';
import { A } from '../assumptions.ts';
import { post, EXT, FUND, totalStock, goodsInRequirements } from '../accounts.ts';
import { openRound } from '../fund.ts';
import { ROLE_IDS, type RoleId } from '../roles.ts';
import { MEMBER_NEIGHBORHOOD, POD_SIZE, ROSTER, personIdOf } from './roster.ts';

const FIRST = [
  'Amara',
  'Luis',
  'Priya',
  'Theo',
  'Rosa',
  'Dmitri',
  'Hana',
  'Marcus',
  'Yuki',
  'Nadia',
  'Owen',
  'Fatima',
  'Jonah',
  'Ingrid',
  'Kofi',
  'Leila',
  'Mateo',
  'Sigrid',
  'Tomas',
  'Adaeze',
  'Beatriz',
  'Caleb',
  'Dao',
  'Esme',
  'Farid',
  'Greta',
  'Hugo',
  'Imani',
  'Jules',
  'Kenji',
  'Lourdes',
  'Milo',
  'Noor',
  'Oksana',
  'Paulo',
  'Quinn',
  'Rafael',
  'Sunny',
  'Tariq',
  'Uma',
  'Vera',
  'Wendell',
  'Ximena',
  'Yara',
  'Zeke',
  'Abel',
  'Bettina',
  'Cyrus',
  'Delphine',
  'Efren',
  'Flora',
  'Gideon',
  'Harriet',
  'Isaac',
  'June',
  'Kwame',
  'Linnea',
  'Moussa',
  'Nell',
  'Otis',
  'Pilar',
  'Ravi',
  'Soledad',
  'Tova',
  'Anouk',
  'Bram',
  'Celeste',
  'Desmond',
  'Elif',
  'Fen',
  'Gus',
  'Hollis',
  'Ines',
  'Jasper',
  'Keiko',
  'Lior',
  'Mabel',
  'Niko',
  'Orla',
  'Pema',
  'Rhea',
  'Silas',
  'Thandi',
  'Ulla',
  'Vik',
  'Wren',
  'Xavi',
  'Yusuf',
  'Zora',
  'Arlo',
  'Bea',
  'Cass',
  'Dov',
  'Ezra',
  'Fia',
  'Gil',
];
const LAST = [
  'Okafor',
  'Reyes',
  'Nakamura',
  'Lindqvist',
  'Haddad',
  'Brennan',
  'Castillo',
  'Petrov',
  'Mensah',
  'Whitlock',
  'Duran',
  'Kowalski',
  'Abara',
  'Tran',
  'Moreno',
  'Halvorsen',
  'Osei',
  'Delgado',
  'Ferreira',
  'Sato',
  'Novak',
  'Amari',
  'Bergstrom',
  'Quispe',
  'Iyer',
  'Lavoie',
  'Nguyen',
  'Oyelaran',
  'Park',
  'Rasmussen',
  'Sandoval',
  'Takahashi',
  'Umar',
  'Varga',
  'Walsh',
  'Yilmaz',
  'Zamora',
  'Achebe',
  'Bianchi',
  'Cho',
  'Dahl',
  'Esposito',
];

interface Archetype {
  skills: string[];
  interests: Category[];
  bio: string;
  hours: [number, number];
  budget: BudgetBand[];
  schedule: Schedule[][];
  holds?: Stock;
  grows?: number;
}

// Drawn from the 2018 user list: musicians, a bartender, a real estate agent, a retired couple,
// artists, organizers, plus the trades and care work a neighborhood actually runs on.
const ARCHETYPES: Archetype[] = [
  {
    skills: ['carpentry', 'framing', 'building'],
    interests: ['housing', 'repair'],
    bio: 'Carpenter, mostly remodels. Keeps a trailer of offcuts that always finds a use.',
    hours: [3, 8],
    budget: ['modest'],
    schedule: [['weekend'], ['weekday-eve', 'weekend']],
    holds: { tools: 3, lumber: 4 },
  },
  {
    skills: ['electrical', 'trades'],
    interests: ['housing', 'repair', 'tech'],
    bio: 'Licensed electrician. Will trade an evening of wiring for almost any home-cooked meal.',
    hours: [2, 5],
    budget: ['comfortable'],
    schedule: [['weekday-eve'], ['weekend']],
    holds: { parts: 3, tools: 2 },
  },
  {
    skills: ['plumbing', 'trades', 'repair'],
    interests: ['housing', 'repair'],
    bio: 'Semi-retired plumber who misses having apprentices.',
    hours: [4, 10],
    budget: ['modest'],
    schedule: [['weekday-day'], ['weekday-day', 'weekend']],
    holds: { parts: 4, tools: 2 },
  },
  {
    skills: ['painting', 'finishing', 'drawing'],
    interests: ['arts', 'housing'],
    bio: 'House painter by day, muralist when there is a wall going.',
    hours: [4, 8],
    budget: ['tight'],
    schedule: [['weekend'], ['weekday-eve']],
    holds: { paint: 3 },
  },
  {
    skills: ['cooking', 'kitchen', 'hosting'],
    interests: ['food', 'care'],
    bio: 'Ran a food cart for six years. Can feed a hundred people out of a church kitchen without blinking.',
    hours: [4, 10],
    budget: ['tight', 'modest'],
    schedule: [['weekday-eve'], ['weekday-eve', 'weekend']],
    holds: { kitchenware: 2 },
  },
  {
    skills: ['cooking', 'produce', 'gardening'],
    interests: ['food', 'land'],
    bio: 'Grows more than one household can eat and would rather give it away than compost it.',
    hours: [3, 6],
    budget: ['modest'],
    schedule: [['weekday-eve'], ['weekend']],
    holds: { produce: 4, plants: 10 },
    grows: 4,
  },
  {
    skills: ['music', 'guitar', 'teaching'],
    interests: ['arts', 'learning'],
    bio: 'Bartender four nights a week, guitarist the rest. Wants music to be the main thing.',
    hours: [3, 6],
    budget: ['tight'],
    schedule: [['weekday-eve'], ['weekday-day', 'weekend']],
    holds: { instruments: 1 },
  },
  {
    skills: ['music', 'piano', 'teaching', 'production'],
    interests: ['arts', 'learning', 'tech'],
    bio: 'Piano teacher and home producer with a spare keyboard and a lot of patience.',
    hours: [4, 8],
    budget: ['modest'],
    schedule: [['weekday-eve']],
    holds: { instruments: 2 },
  },
  {
    skills: ['music', 'drums', 'audio', 'production'],
    interests: ['arts', 'tech'],
    bio: 'Drummer who also runs sound for free shows. Owns too many cables.',
    hours: [2, 6],
    budget: ['tight'],
    schedule: [['weekend'], ['weekday-eve', 'weekend']],
    holds: { instruments: 1, parts: 2 },
  },
  {
    skills: ['childcare', 'care', 'teaching'],
    interests: ['care', 'learning'],
    bio: 'Parent of two, former preschool teacher. Already swaps afternoons with three families.',
    hours: [4, 10],
    budget: ['tight', 'modest'],
    schedule: [['weekday-day'], ['weekday-day', 'weekday-eve']],
    holds: { supplies: 3 },
  },
  {
    skills: ['first-aid', 'nursing', 'care'],
    interests: ['wellness', 'care'],
    bio: 'Night-shift nurse. Free in the daytime and good in a crisis.',
    hours: [2, 5],
    budget: ['modest', 'comfortable'],
    schedule: [['weekday-day']],
  },
  {
    skills: ['organizing', 'facilitation', 'outreach'],
    interests: ['organizing', 'housing'],
    bio: 'Spent a decade organizing tenants. Knows every landlord on the east side by first name.',
    hours: [5, 12],
    budget: ['tight', 'modest'],
    schedule: [['weekday-eve'], ['weekday-eve', 'weekend']],
  },
  {
    skills: ['legal', 'finance', 'accounting'],
    interests: ['organizing', 'housing'],
    bio: 'Real estate agent who would rather help neighbors keep houses than sell them.',
    hours: [1, 4],
    budget: ['comfortable'],
    schedule: [['weekday-eve']],
    holds: { furniture: 2 },
  },
  {
    skills: ['translation', 'languages', 'outreach'],
    interests: ['organizing', 'care', 'learning'],
    bio: 'Speaks four languages and gets asked to translate at every meeting. Would like to be asked properly.',
    hours: [3, 6],
    budget: ['tight'],
    schedule: [['weekday-eve'], ['weekend']],
  },
  {
    skills: ['data', 'web', 'tech', 'organizing'],
    interests: ['tech', 'learning', 'repair'],
    bio: 'Builds spreadsheets for nonprofits and small databases for fun.',
    hours: [3, 8],
    budget: ['modest', 'comfortable'],
    schedule: [['weekday-eve'], ['weekend']],
  },
  {
    skills: ['electronics', 'repair', 'tech'],
    interests: ['repair', 'tech'],
    bio: 'Fixes radios, amps and anything with a circuit board. Keeps a box of salvaged parts.',
    hours: [3, 6],
    budget: ['modest'],
    schedule: [['weekend']],
    holds: { parts: 5, tools: 1 },
  },
  {
    skills: ['bikes', 'repair', 'cycling'],
    interests: ['repair', 'mobility'],
    bio: 'Bike mechanic. Rides a cargo bike that has moved three households.',
    hours: [4, 8],
    budget: ['tight'],
    schedule: [['weekend'], ['weekday-eve', 'weekend']],
    holds: { tools: 2, parts: 2 },
  },
  {
    skills: ['sewing', 'repair', 'textiles'],
    interests: ['repair', 'arts'],
    bio: 'Tailor with a shop the size of a closet. Mends anything for a story.',
    hours: [2, 5],
    budget: ['tight', 'modest'],
    schedule: [['weekday-day'], ['weekend']],
    holds: { supplies: 1 },
  },
  {
    skills: ['driving', 'truck', 'hauling'],
    interests: ['mobility', 'land'],
    bio: 'Owns a pickup and a trailer, which in Portland makes you everyone’s friend.',
    hours: [2, 6],
    budget: ['modest'],
    schedule: [['weekend'], ['weekday-day', 'weekend']],
  },
  {
    skills: ['driving', 'coordination', 'phone'],
    interests: ['mobility', 'care'],
    bio: 'Retired dispatcher. Still answers the phone on the second ring.',
    hours: [6, 12],
    budget: ['modest'],
    schedule: [['weekday-day'], ['weekday-day', 'weekday-eve']],
  },
  {
    skills: ['mechanic', 'auto', 'repair'],
    interests: ['repair', 'mobility'],
    bio: 'Keeps a van alive that should have died in 2015.',
    hours: [2, 5],
    budget: ['modest'],
    schedule: [['weekend'], ['weekday-eve']],
    holds: { tools: 2, parts: 2 },
  },
  {
    skills: ['gardening', 'plants', 'outdoors', 'labor'],
    interests: ['land', 'food'],
    bio: 'Master gardener with a nursery of natives started from cuttings.',
    hours: [4, 10],
    budget: ['modest'],
    schedule: [['weekend'], ['weekday-day', 'weekend']],
    holds: { plants: 30, produce: 2 },
    grows: 3,
  },
  {
    skills: ['outdoors', 'labor', 'hosting'],
    interests: ['land', 'wellness'],
    bio: 'Shows up to every work party with a thermos and stays to the end.',
    hours: [4, 8],
    budget: ['tight', 'modest'],
    schedule: [['weekend']],
  },
  {
    skills: ['photography', 'drawing', 'web'],
    interests: ['arts', 'organizing'],
    bio: 'Visual artist. Documents what the neighborhood does so it is not forgotten.',
    hours: [2, 6],
    budget: ['tight'],
    schedule: [['weekday-eve'], ['weekend']],
  },
  {
    skills: ['hosting', 'organizing', 'cleaning'],
    interests: ['food', 'organizing'],
    bio: 'Half of a retired couple. Sets up chairs before anyone asks.',
    hours: [4, 10],
    budget: ['tight'],
    schedule: [['weekday-day'], ['weekday-day', 'weekday-eve']],
    holds: { furniture: 1, bedding: 1 },
  },
  {
    skills: ['teaching', 'facilitation', 'music'],
    interests: ['learning', 'arts', 'organizing'],
    bio: 'Project coordinator at the university, musician on weekends, wants to build community wherever they land.',
    hours: [3, 6],
    budget: ['modest', 'comfortable'],
    schedule: [['weekday-eve'], ['weekend']],
    holds: { instruments: 1 },
  },
  {
    skills: ['massage', 'wellness', 'care'],
    interests: ['wellness', 'care'],
    bio: 'Licensed massage therapist with a sliding scale and a folding table.',
    hours: [2, 5],
    budget: ['modest'],
    schedule: [['weekday-eve'], ['weekend']],
  },
  {
    skills: ['cleaning', 'labor', 'hauling', 'carpentry'],
    interests: ['housing', 'repair'],
    bio: 'Does clean-outs and small moves for a living. Knows exactly what fits in a van.',
    hours: [3, 7],
    budget: ['tight'],
    schedule: [['weekend'], ['weekday-day']],
    holds: { tools: 1 },
  },
];

const NEED_TEMPLATES: Array<{
  category: Category;
  resource: ResourceKind;
  tags: string[];
  title: string;
  detail: string;
  unit: Unit;
  qty: [number, number];
  budget: [number, number];
  schedule?: Schedule[];
}> = [
  {
    category: 'repair',
    resource: 'skill',
    tags: ['carpentry', 'building'],
    title: 'Help rebuilding a back porch',
    detail:
      'The boards are rotten and the steps are a hazard. I have lumber, I need hands that know what they are doing.',
    unit: 'hours',
    qty: [4, 10],
    budget: [0, 150],
  },
  {
    category: 'repair',
    resource: 'skill',
    tags: ['electrical', 'trades'],
    title: 'Two outlets and a light that trips the breaker',
    detail: 'Old house, old wiring. Small job for someone who knows.',
    unit: 'hours',
    qty: [2, 4],
    budget: [40, 120],
  },
  {
    category: 'repair',
    resource: 'skill',
    tags: ['bikes', 'repair'],
    title: 'Kids’ bikes need tuning before school starts',
    detail: 'Three bikes, flat tyres, one bent wheel.',
    unit: 'hours',
    qty: [2, 3],
    budget: [0, 40],
  },
  {
    category: 'food',
    resource: 'item',
    tags: ['produce', 'vegetables'],
    title: 'Vegetables for a household of five',
    detail: 'Stretching a tight month. Happy to trade sewing or child-minding.',
    unit: 'items',
    qty: [3, 6],
    budget: [0, 20],
  },
  {
    category: 'care',
    resource: 'time',
    tags: ['childcare', 'care'],
    title: 'After-school cover on Tuesdays and Thursdays',
    detail: 'Two kids, eight and ten, from three until six.',
    unit: 'hours/week',
    qty: [4, 6],
    budget: [0, 60],
    schedule: ['weekday-day'],
  },
  {
    category: 'learning',
    resource: 'skill',
    tags: ['music', 'guitar', 'teaching'],
    title: 'Guitar lessons for a teenager',
    detail: 'She has the guitar and the stubbornness. Needs someone patient.',
    unit: 'hours/week',
    qty: [1, 2],
    budget: [0, 40],
    schedule: ['weekday-eve', 'weekend'],
  },
  {
    category: 'learning',
    resource: 'skill',
    tags: ['web', 'data', 'tech'],
    title: 'A simple website for a sewing business',
    detail: 'Three pages and a way for people to find me. I can pay in alterations.',
    unit: 'hours',
    qty: [4, 8],
    budget: [0, 200],
  },
  {
    category: 'mobility',
    resource: 'skill',
    tags: ['driving', 'truck', 'hauling'],
    title: 'Moving a sofa and two bookcases across town',
    detail: 'Saturday morning, St. Johns to Lents.',
    unit: 'hours',
    qty: [2, 3],
    budget: [20, 60],
    schedule: ['weekend'],
  },
  {
    category: 'mobility',
    resource: 'skill',
    tags: ['driving'],
    title: 'Rides to dialysis three mornings a week',
    detail: 'Downtown clinic, early. The bus takes ninety minutes each way.',
    unit: 'hours/week',
    qty: [4, 6],
    budget: [0, 50],
    schedule: ['weekday-day'],
  },
  {
    category: 'housing',
    resource: 'space',
    tags: ['room', 'housing'],
    title: 'A room for a retired couple on a fixed income',
    detail: 'Quiet, clean, fifteen years of good references, and a credit history that scares landlords.',
    unit: 'rooms',
    qty: [1, 1],
    budget: [600, 900],
  },
  {
    category: 'housing',
    resource: 'space',
    tags: ['room', 'housing', 'short-stay'],
    title: 'Somewhere to stay for a month after a house fire',
    detail: 'Insurance will pay eventually. We need a door that locks now.',
    unit: 'rooms',
    qty: [1, 1],
    budget: [0, 500],
  },
  {
    category: 'wellness',
    resource: 'skill',
    tags: ['massage', 'wellness'],
    title: 'Massage for a bad back, within a tight budget',
    detail: 'Weekday evenings, east side, trade possible.',
    unit: 'hours',
    qty: [1, 2],
    budget: [0, 50],
    schedule: ['weekday-eve'],
  },
  {
    category: 'organizing',
    resource: 'skill',
    tags: ['translation', 'languages'],
    title: 'Translation at a tenants’ meeting',
    detail: 'Spanish and Vietnamese, one evening, maybe monthly.',
    unit: 'hours',
    qty: [2, 3],
    budget: [0, 60],
    schedule: ['weekday-eve'],
  },
  {
    category: 'arts',
    resource: 'item',
    tags: ['instruments', 'music'],
    title: 'A keyboard for a kid who practises on a paper piano',
    detail: 'Anything with weighted keys. Will collect.',
    unit: 'items',
    qty: [1, 1],
    budget: [0, 100],
  },
  {
    category: 'repair',
    resource: 'item',
    tags: ['tools'],
    title: 'Borrow a tile saw for a weekend',
    detail: 'Bathroom floor. Will return it cleaner than I found it.',
    unit: 'items',
    qty: [1, 1],
    budget: [0, 30],
    schedule: ['weekend'],
  },
  {
    category: 'land',
    resource: 'item',
    tags: ['plants', 'garden'],
    title: 'Starts for a new community garden bed',
    detail: 'Kale, chard, anything that will survive a beginner.',
    unit: 'items',
    qty: [10, 25],
    budget: [0, 30],
  },
  {
    category: 'care',
    resource: 'skill',
    tags: ['first-aid', 'nursing', 'care'],
    title: 'Someone to check on my mother twice a week',
    detail: 'She is fine, mostly. She would like company and someone who notices things.',
    unit: 'hours/week',
    qty: [2, 3],
    budget: [0, 40],
    schedule: ['weekday-day'],
  },
];

export const SKILL_OFFERS: Array<{
  category: Category;
  tags: string[];
  title: string;
  detail: string;
  unit: Unit;
  qty: [number, number];
  price: [number, number];
  schedule?: Schedule[];
  resource?: ResourceKind;
}> = [
  {
    category: 'repair',
    tags: ['carpentry', 'building'],
    title: 'Weekend carpentry',
    detail: 'Decks, steps, shelves. Trade for food, music lessons or a fair hourly.',
    unit: 'hours',
    qty: [4, 8],
    price: [0, 35],
    schedule: ['weekend'],
  },
  {
    category: 'repair',
    tags: ['electrical', 'trades'],
    title: 'Small electrical jobs, evenings',
    detail: 'Outlets, fixtures, fan installs. Not a full rewire.',
    unit: 'hours',
    qty: [2, 4],
    price: [0, 45],
    schedule: ['weekday-eve'],
  },
  {
    category: 'care',
    tags: ['childcare', 'care'],
    title: 'Afternoon childcare swap',
    detail: 'I have two, there is room for two more. Looking to trade days.',
    unit: 'hours/week',
    qty: [4, 8],
    price: [0, 0],
    schedule: ['weekday-day'],
    resource: 'time',
  },
  {
    category: 'learning',
    tags: ['music', 'guitar', 'piano', 'teaching'],
    title: 'Music lessons, sliding scale',
    detail: 'Guitar or piano, any age. Pay what you can, or trade.',
    unit: 'hours/week',
    qty: [2, 4],
    price: [0, 30],
    schedule: ['weekday-eve', 'weekend'],
  },
  {
    category: 'mobility',
    tags: ['driving', 'truck', 'hauling'],
    title: 'Pickup and trailer, Saturdays',
    detail: 'Moves, dump runs, plant pickups. Gas money welcome.',
    unit: 'hours',
    qty: [3, 6],
    price: [0, 20],
    schedule: ['weekend'],
  },
  {
    category: 'mobility',
    tags: ['driving'],
    title: 'Weekday morning rides',
    detail: 'I drive my mother to the clinic anyway. Room for one more.',
    unit: 'hours/week',
    qty: [3, 5],
    price: [0, 0],
    schedule: ['weekday-day'],
  },
  {
    category: 'learning',
    tags: ['web', 'data', 'tech'],
    title: 'Simple websites and spreadsheets',
    detail: 'For neighbors and small businesses. Trade preferred.',
    unit: 'hours',
    qty: [4, 8],
    price: [0, 40],
  },
  {
    category: 'wellness',
    tags: ['massage', 'wellness'],
    title: 'Massage, east side, evenings',
    detail: 'Licensed. Sliding scale for neighbors.',
    unit: 'hours',
    qty: [2, 4],
    price: [25, 50],
    schedule: ['weekday-eve'],
  },
  {
    category: 'organizing',
    tags: ['translation', 'languages'],
    title: 'Interpretation: Spanish, Vietnamese, Somali',
    detail: 'Meetings, forms, appointments.',
    unit: 'hours',
    qty: [2, 4],
    price: [0, 30],
  },
  {
    category: 'housing',
    tags: ['room', 'housing'],
    title: 'A room in a shared house, Cully',
    detail: 'Big house, four of us. We would rather choose a neighbor than a stranger from an app.',
    unit: 'rooms',
    qty: [1, 1],
    price: [650, 750],
    resource: 'space',
  },
  {
    category: 'repair',
    tags: ['sewing', 'repair', 'textiles'],
    title: 'Mending and alterations',
    detail: 'Zips, hems, patches. Bring it by the shop.',
    unit: 'hours',
    qty: [2, 4],
    price: [0, 25],
  },
  {
    category: 'repair',
    tags: ['bikes', 'repair'],
    title: 'Bike tune-ups in the driveway',
    detail: 'Bring the bike and a coffee.',
    unit: 'hours',
    qty: [2, 4],
    price: [0, 15],
    schedule: ['weekend'],
  },
  {
    category: 'care',
    tags: ['first-aid', 'nursing', 'care'],
    title: 'Daytime check-ins for older neighbors',
    detail: 'Nurse, nights. Free most weekday mornings.',
    unit: 'hours/week',
    qty: [2, 4],
    price: [0, 0],
    schedule: ['weekday-day'],
    resource: 'time',
  },
];

const ITEM_OFFER_TEXT: Partial<
  Record<ItemKey, { title: string; detail: string; category: Category; tags: string[] }>
> = {
  produce: {
    title: 'Surplus vegetables, weekly',
    detail: 'Whatever is coming up faster than we can eat it. Boxes on the porch.',
    category: 'food',
    tags: ['produce', 'vegetables'],
  },
  tools: {
    title: 'Tools to lend: saws, drills, a tile saw',
    detail: 'In the garage. Text first, return sharp.',
    category: 'repair',
    tags: ['tools'],
  },
  instruments: {
    title: 'A spare instrument that should be played',
    detail: 'Gathering dust. Should be making noise somewhere.',
    category: 'arts',
    tags: ['instruments', 'music'],
  },
  plants: {
    title: 'Native plant starts, by the flat',
    detail: 'Willow, dogwood, snowberry, kale. Free for anyone planting.',
    category: 'land',
    tags: ['plants', 'garden'],
  },
  furniture: {
    title: 'Furniture we no longer need',
    detail: 'A table, a dresser, two chairs. Come and get them.',
    category: 'housing',
    tags: ['furniture'],
  },
  supplies: {
    title: 'Books and toys the kids outgrew',
    detail: 'Three boxes, good condition.',
    category: 'care',
    tags: ['supplies', 'toys', 'books'],
  },
  paint: {
    title: 'Leftover paint, mostly whites',
    detail: 'Half-full gallons. Fine for a room or two.',
    category: 'repair',
    tags: ['paint'],
  },
  parts: {
    title: 'A box of salvaged parts',
    detail: 'Fuses, switches, valves, inner tubes.',
    category: 'repair',
    tags: ['parts'],
  },
};

export function newId(w: { counter: number }, p: string): string {
  return `${p}-${(w.counter++).toString(36)}`;
}

function addStock(w: World, owner: string, item: ItemKey, qty: number) {
  const s = (w.stock[owner] ??= {});
  s[item] = (s[item] ?? 0) + qty;
}

export const ARCHETYPE_COUNT = ARCHETYPES.length;

/** Dues follow budget: most comfortable members pay, fewer of those on tight budgets. */
function duesFor(rng: Rng, budget: BudgetBand): number {
  if (budget === 'comfortable') return rng.chance(0.8) ? A.duesComfortable : 0;
  if (budget === 'modest') return rng.chance(0.6) ? A.duesModest : 0;
  return rng.chance(0.3) ? A.duesTight : 0;
}

/** A new simulated neighbor. Used at generation and when people join over time. */
export function makePerson(
  w: World,
  rng: Rng,
  hoodId: string,
  archetypeIx: number,
  name: string,
  joinedWeek: number,
  holdings = true,
  written?: { id: string; role: RoleId },
): Person {
  const a = ARCHETYPES[archetypeIx % ARCHETYPES.length];
  const budget = rng.pick(a.budget);
  const person: Person = {
    id: written?.id ?? newId(w, 'p'),
    name,
    role: written?.role ?? rng.pick(ROLE_IDS),
    neighborhoodId: hoodId,
    podId: `pod-${hoodId}`,
    // A written member's story is told by the scripts, not taken from an archetype.
    bio: written ? '' : a.bio,
    skills: a.skills.slice(),
    interests: a.interests.slice(),
    schedule: rng.pick(a.schedule).slice(),
    hoursPerWeek: rng.int(a.hours[0], a.hours[1]),
    budget,
    sharing: rng.chance(0.8) ? 'network' : 'pod',
    dues: duesFor(rng, budget),
    joinedWeek,
  };
  const org = ORGS.find(
    (o) => o.neighborhoodId === hoodId && o.id !== 'org-coop-fund' && o.id !== 'org-cacoon',
  );
  if (org && rng.chance(0.3)) person.orgId = org.id;
  w.people.push(person);
  w.pods.find((p) => p.id === person.podId)?.memberIds.push(person.id);
  if (holdings && a.holds)
    for (const [k, q] of Object.entries(a.holds)) addStock(w, person.id, k as ItemKey, q! + rng.int(0, 1));
  if (a.grows) w.producers.push({ ownerId: person.id, item: 'produce', perWeek: a.grows });
  return person;
}

export function personNameFor(seed: number, ix: number): string {
  const r = makeRng(seed ^ 0x51ed27);
  const firsts = r.shuffle(FIRST);
  const lasts = r.shuffle(LAST);
  return `${firsts[ix % firsts.length]} ${lasts[(ix * 7 + Math.floor(ix / firsts.length)) % lasts.length]}`;
}

/** Create a project from a seed. Pre-filled amounts are attributed to real people as commitments. */
export function instantiateProject(w: World, seed: ProjectSeed, rng: Rng, week: number): Project {
  const hood = NEIGHBORHOODS.find((n) => n.id === seed.neighborhoodId)!;
  const locals = w.people.filter(
    (p) => !p.isPlayer && (p.neighborhoodId === hood.id || hood.adjacent.includes(p.neighborhoodId)),
  );
  const usedHours = (pid: string) =>
    w.commitments
      .filter((c) => c.personId === pid && c.status === 'active' && c.unit === 'hours/week')
      .reduce((s, c) => s + c.amount, 0);
  const projectId = seed.id;
  const pendingFunds: Array<{ amount: number; label: string; done: boolean }> = [];
  const mkReq = (r: ReqSeed): Requirement => {
    const req: Requirement = {
      id: newId(w, 'rq'),
      kind: r.kind,
      label: r.label,
      category: r.category,
      tags: r.tags ?? [],
      item: r.item,
      needed: r.needed,
      committed: 0,
      unit: r.kind === 'crew' ? 'hours/week' : r.kind === 'funding' ? 'dollars' : 'items',
      contributors: [],
      zone: r.zone,
      returns: r.returns,
    };
    let pre = r.pre ?? 0;
    if (pre <= 0) return req;
    if (r.kind === 'funding') {
      req.committed = pre;
      if (seed.orgId) req.contributors.push(seed.orgId);
      pendingFunds.push({ amount: pre, label: r.label, done: false });
      return req;
    }
    if (r.kind === 'crew') {
      const fits = rng.shuffle(
        locals.filter((p) => p.skills.some((s) => req.tags.includes(s)) || p.interests.includes(r.category)),
      );
      for (const p of fits) {
        if (pre <= 0) break;
        const free = p.hoursPerWeek - usedHours(p.id);
        if (free < 1) continue;
        const amt = Math.min(pre, free, rng.int(2, 4));
        w.commitments.push({
          id: newId(w, 'c'),
          personId: p.id,
          projectId,
          requirementId: req.id,
          amount: amt,
          unit: 'hours/week',
          week: week - rng.int(0, 2),
          status: 'active',
        });
        req.committed += amt;
        req.contributors.push(p.id);
        pre -= amt;
      }
      return req;
    }
    // Items: delivered from people who held them, or from the owning org.
    const holders = rng.shuffle(locals.filter((p) => (w.stock[p.id]?.[r.item!] ?? 0) > 0));
    for (const p of holders) {
      if (pre <= 0) break;
      const have = w.stock[p.id]![r.item!]!;
      const amt = Math.min(pre, have);
      w.stock[p.id]![r.item!] = have - amt;
      w.commitments.push({
        id: newId(w, 'c'),
        personId: p.id,
        projectId,
        requirementId: req.id,
        amount: amt,
        unit: 'items',
        item: r.item,
        week: week - 1,
        status: 'done',
      });
      req.committed += amt;
      req.contributors.push(p.id);
      pre -= amt;
    }
    if (pre > 0) {
      req.committed += pre;
      if (seed.orgId && !req.contributors.includes(seed.orgId)) req.contributors.push(seed.orgId);
    }
    return req;
  };
  const phases: Phase[] = seed.phases.map((ph) => {
    const before = pendingFunds.length;
    const phase: Phase = {
      id: newId(w, 'ph'),
      label: ph.label,
      summary: ph.summary,
      requirements: ph.reqs.map(mkReq),
      workNeeded: ph.work,
      workDone: ph.workPre ?? 0,
      status: ph.done ? 'done' : 'locked',
      zones: ph.zones,
      doneWeek: ph.done ? week - 4 : undefined,
    };
    if (ph.done) for (let i = before; i < pendingFunds.length; i++) pendingFunds[i].done = true;
    return phase;
  });
  const firstOpen = phases.findIndex((p) => p.status !== 'done');
  if (firstOpen >= 0) phases[firstOpen].status = 'open';
  const allDone = firstOpen < 0;
  const project: Project = {
    id: projectId,
    name: seed.name,
    neighborhoodId: seed.neighborhoodId,
    orgId: seed.orgId,
    initiative: seed.initiative,
    category: seed.category,
    summary: seed.summary,
    story: seed.story,
    spaceId: seed.spaceId,
    schedule: seed.schedule,
    phases,
    operation: {
      label: seed.op.label,
      unit: seed.op.unit,
      capacity: seed.op.capacity,
      satisfies: seed.op.satisfies,
      crew: seed.op.crew.map(mkReq),
      supplies: seed.op.supplies ?? [],
      goal: seed.op.goal,
      housing: seed.op.housing,
      extra: seed.op.extra,
      upkeep: seed.op.upkeep,
      income: seed.op.income,
      rent: seed.op.rent,
      sponsor: seed.op.sponsor,
      wear: seed.op.wear,
      repairCost: seed.op.repairCost,
      heated: seed.op.heated,
      outdoor: seed.op.outdoor,
      offers: seed.op.offers,
    },
    stage: allDone ? 'operating' : 'building',
    startedWeek: allDone ? week - 6 : undefined,
    weeksOperating: allDone ? 6 : 0,
    producedTotal: 0,
    output: [],
    stock: {},
    residents: [],
    condition: seed.condition ?? 0.9,
    arrears: 0,
    offerUses: {},
  };
  // A place's pantry lives with every other holder's stock.
  if (seed.stock) {
    const st = (w.stock[projectId] ??= {});
    for (const [k, q] of Object.entries(seed.stock)) st[k as ItemKey] = (st[k as ItemKey] ?? 0) + (q ?? 0);
  }
  // Money already raised for stages not yet built sits in the place's account until the stage is built and it is spent.
  const sponsorId = seed.orgId ?? w.spaces.find((s) => s.id === seed.spaceId)?.ownerId;
  for (const f of pendingFunds)
    if (!f.done)
      post(w, 'money', EXT, projectId, f.amount, 'sponsor', {
        by: sponsorId,
        memo: `already raised: ${f.label.toLowerCase()}`,
      });
  if (seed.cash)
    post(w, 'money', EXT, projectId, seed.cash, 'sponsor', {
      by: sponsorId,
      memo: 'starting cash for running costs',
    });
  return project;
}

export function generateWorld(seed: number): World {
  const rng = makeRng(seed);
  const w: World = {
    seed,
    week: 0,
    neighborhoods: NEIGHBORHOODS,
    pods: [],
    spaces: SPACES.map((s) => ({ ...s })),
    orgs: ORGS,
    people: [],
    postings: [],
    projects: [],
    commitments: [],
    agreements: [],
    proposals: [],
    vouches: [],
    stock: {},
    producers: [],
    ledger: [],
    flows: [],
    events: [],
    log: [],
    history: [],
    spawned: [],
    spoiledThisWeek: 0,
    counter: 1,
    money: {},
    credits: {},
    journal: [],
    links: {},
    fund: { rounds: [], matchPool: 0, matched: 0, allocatedTo: {} },
    goods: { created: {}, destroyed: {} },
    policy: { credits: true, fund: true, storehouse: true, reserveFloor: A.reserveFloor },
    tally: {
      exchanges: 0,
      creditSwaps: 0,
      needsMet: 0,
      redemptions: 0,
      joined: 0,
      steppedBack: 0,
      arrived: 0,
    },
  };

  // Pods ---------------------------------------------------------------------
  const pods: Pod[] = NEIGHBORHOODS.map((n) => ({
    id: `pod-${n.id}`,
    name: `${n.name} pod`,
    neighborhoodId: n.id,
    memberIds: [],
    meets: rng.pick([
      'Tuesday evenings',
      'first Sunday of the month',
      'Thursday after the listening session',
      'Saturday mornings',
    ]),
  }));
  w.pods = pods;

  // People -------------------------------------------------------------------
  const arch = rng.shuffle(ARCHETYPES.map((_, i) => i));
  let ix = 0;
  for (const hood of NEIGHBORHOODS) {
    const writtenHere = ROSTER.filter((n) => n.neighborhoodId === hood.id);
    for (const n of writtenHere) {
      const trade = ARCHETYPES.findIndex((a) => a.skills.includes(n.trade));
      makePerson(w, rng, hood.id, trade, n.name, -rng.int(4, 104), true, {
        id: personIdOf(n.key),
        role: n.role,
      });
    }
    // Twelve to a pod. The member's own pod keeps one place for them.
    const size = hood.id === MEMBER_NEIGHBORHOOD ? POD_SIZE - 1 : POD_SIZE;
    for (let i = writtenHere.length; i < size; i++) {
      // 11 is coprime with the archetype count, so every archetype appears.
      makePerson(w, rng, hood.id, arch[(ix * 11) % arch.length], personNameFor(seed, ix), -rng.int(4, 104));
      ix++;
    }
  }

  // Seeded trust: people vouch for some of their pod mates.
  const vouches: Vouch[] = [];
  for (const pod of pods) {
    for (const pid of pod.memberIds) {
      const n = rng.pick([0, 1, 1, 2, 2, 3, 4]);
      for (const from of rng.sample(
        pod.memberIds.filter((x) => x !== pid),
        n,
      ))
        vouches.push({ fromId: from, toId: pid, week: -rng.int(4, 40), context: 'pod' });
    }
  }
  w.vouches = vouches;
  for (const pod of pods) {
    const counts = pod.memberIds.map((id) => ({ id, n: vouches.filter((v) => v.toId === id).length }));
    pod.stewardId = counts.sort((a, b) => b.n - a.n)[0]?.id;
  }

  // The Storehouse and the farm ------------------------------------------------
  const pool: Stock = {
    produce: 18,
    staples: 8,
    tools: 6,
    lumber: 4,
    furniture: 3,
    bedding: 2,
    parts: 6,
    supplies: 3,
    kitchenware: 2,
    paint: 3,
    plants: 30,
  };
  for (const [k, q] of Object.entries(pool)) addStock(w, STOREHOUSE_ID, k as ItemKey, q!);
  w.producers.push(
    { ownerId: 'org-lents-grown', item: 'produce', perWeek: 40, label: 'Lents Grown surplus' },
    {
      ownerId: 'org-peninsula-makers',
      item: 'parts',
      perWeek: 2,
      toId: 'pj-repair-cafe-stjohns',
      label: 'Salvaged parts',
    },
    { ownerId: 'org-alder-clinic', item: 'staples', perWeek: 3, label: 'Clinic food shelf' },
    {
      ownerId: 'org-slough-stewards',
      item: 'plants',
      perWeek: 10,
      toId: 'pj-sellwood-riverbank',
      label: 'Stewards\u2019 nursery',
    },
    {
      ownerId: 'org-foster-circle',
      item: 'supplies',
      perWeek: 1,
      toId: 'pj-foster-childcare',
      label: 'Book and toy drive',
    },
  );
  addStock(w, 'org-lents-grown', 'produce', 10);

  // Projects -----------------------------------------------------------------
  for (const s of PROJECT_SEEDS.filter((p) => !p.latent)) w.projects.push(instantiateProject(w, s, rng, 0));
  // The Storehouse's own operating record starts clean.

  // Postings -----------------------------------------------------------------
  const pickOwner = (filter: (p: Person) => boolean) => rng.pick(w.people.filter(filter));
  const vis = (): Visibility => (rng.chance(0.7) ? 'network' : 'pod');
  for (const t of NEED_TEMPLATES) {
    const owner = pickOwner((p) => !w.postings.some((q) => q.ownerId === p.id));
    w.postings.push({
      id: newId(w, 'n'),
      kind: 'need',
      ownerId: owner.id,
      ownerType: 'person',
      resource: t.resource,
      category: t.category,
      tags: t.tags,
      title: t.title,
      detail: t.detail,
      quantity: rng.int(t.qty[0], t.qty[1]),
      unit: t.unit,
      neighborhoodId: owner.neighborhoodId,
      schedule: t.schedule ?? owner.schedule,
      price: rng.int(t.budget[0], t.budget[1]),
      visibility: (t.category === 'housing' || t.category === 'care') && rng.chance(0.5) ? 'pod' : vis(),
      status: 'open',
      createdWeek: -rng.int(0, 4),
    });
  }
  for (const t of SKILL_OFFERS) {
    const fit = rng
      .shuffle(w.people)
      .find(
        (p) =>
          p.skills.some((s) => t.tags.includes(s)) &&
          !w.postings.some((q) => q.ownerId === p.id && q.kind === 'offer'),
      );
    const owner = fit ?? rng.pick(w.people);
    w.postings.push({
      id: newId(w, 'o'),
      kind: 'offer',
      ownerId: owner.id,
      ownerType: 'person',
      resource: t.resource ?? 'skill',
      category: t.category,
      tags: t.tags,
      title: t.title,
      detail: t.detail,
      quantity: rng.int(t.qty[0], t.qty[1]),
      unit: t.unit,
      neighborhoodId: owner.neighborhoodId,
      schedule: t.schedule ?? owner.schedule,
      price: rng.int(t.price[0], t.price[1]),
      visibility: vis(),
      status: 'open',
      createdWeek: -rng.int(0, 4),
      acceptsCredits: (t.unit === 'hours' || t.unit === 'hours/week') && rng.chance(0.75),
    });
  }
  // Item offers come from what people actually hold.
  const itemOwners = rng.shuffle(
    w.people.filter((p) => Object.values(w.stock[p.id] ?? {}).some((q) => (q ?? 0) > 0)),
  );
  for (const p of itemOwners.slice(0, 14)) {
    const held = Object.entries(w.stock[p.id] ?? {}).filter(
      ([k, q]) => (q ?? 0) > 0 && ITEM_OFFER_TEXT[k as ItemKey],
    );
    if (!held.length) continue;
    const [k, q] = rng.pick(held);
    const t = ITEM_OFFER_TEXT[k as ItemKey]!;
    if (w.postings.some((x) => x.ownerId === p.id && x.item === k)) continue;
    w.postings.push({
      id: newId(w, 'o'),
      kind: 'offer',
      ownerId: p.id,
      ownerType: 'person',
      resource: 'item',
      category: t.category,
      tags: t.tags,
      title: t.title,
      detail: t.detail,
      quantity: q!,
      unit: 'items',
      item: k as ItemKey,
      neighborhoodId: p.neighborhoodId,
      schedule: p.schedule,
      price: 0,
      visibility: vis(),
      status: 'open',
      createdWeek: -rng.int(0, 3),
    });
  }
  w.postings.push({
    id: newId(w, 'o'),
    kind: 'offer',
    ownerId: 'org-hollow-oak',
    ownerType: 'org',
    resource: 'space',
    category: 'food',
    tags: ['kitchen', 'hall', 'space'],
    title: 'Hall and kitchen, weeknights',
    detail: 'Free for anything that feeds or gathers the neighborhood.',
    quantity: 20,
    unit: 'hours',
    neighborhoodId: 'montavilla',
    price: 0,
    visibility: 'network',
    status: 'open',
    createdWeek: -3,
    schedule: ['weekday-eve'],
  });

  // Events -------------------------------------------------------------------
  const evs: CommunityEvent[] = [
    {
      id: newId(w, 'ev'),
      name: 'Listening session',
      kind: 'listening-session',
      spaceId: 'sp-storehouse',
      hostId: 'org-cacoon',
      week: 0,
      schedule: 'weekday-eve',
      capacity: 30,
      attendees: rng.sample(w.people, 10).map((p) => p.id),
      tags: ['organizing', 'learning'],
      detail:
        'An orchestrator hosts. Everyone says one thing they have and one thing they need. Whatever you raise here is heard by everyone in the room, whatever your pod settings, for two weeks.',
    },
    {
      id: newId(w, 'ev'),
      name: 'HAUS open day',
      kind: 'workshop',
      spaceId: 'sp-cully-house',
      hostId: 'org-cully-commons',
      projectId: 'pj-haus-cully',
      week: 1,
      schedule: 'weekend',
      capacity: 40,
      attendees: rng.sample(w.people, 8).map((p) => p.id),
      tags: ['housing', 'repair', 'organizing'],
      detail: 'Walk the house, see the plans, sign up for a crew. Lunch in the garden.',
    },
    {
      id: newId(w, 'ev'),
      name: 'Cooperative finance workshop',
      kind: 'workshop',
      spaceId: 'sp-kenton-office',
      hostId: 'org-kenton-credit',
      projectId: 'pj-kenton-land-trust',
      week: 2,
      schedule: 'weekday-eve',
      capacity: 16,
      attendees: rng.sample(w.people, 5).map((p) => p.id),
      tags: ['learning', 'housing', 'organizing'],
      detail: 'How a land trust works, with the numbers for one actual block.',
    },
    {
      id: newId(w, 'ev'),
      name: 'Studio open hour',
      kind: 'workshop',
      spaceId: 'sp-alberta-studio',
      hostId: 'org-alberta-sound',
      projectId: 'pj-alberta-music-lab',
      week: 2,
      schedule: 'weekday-eve',
      capacity: 14,
      attendees: rng.sample(w.people, 4).map((p) => p.id),
      tags: ['arts', 'music', 'learning'],
      detail: 'Meet the teachers, try the gear, sign a kid up.',
    },
  ];
  w.events = evs;

  // The fund's starting balance, and its first allocation round.
  post(w, 'money', EXT, FUND, A.fundSeed, 'seed', {
    memo: 'balance carried over from earlier fundraising (invented)',
  });

  // Goods audit: everything in the world at the start counts as created at the start.
  const all = totalStock(w);
  const held = goodsInRequirements(w);
  for (const [k, q] of Object.entries(held)) all[k as ItemKey] = (all[k as ItemKey] ?? 0) + (q ?? 0);
  w.goods.created = all;
  w.journal = w.journal.map((e) => ({ ...e, week: 0 }));
  w.links = {};

  openRound(w);
  w.history.push(snapshot(w));
  return w;
}
