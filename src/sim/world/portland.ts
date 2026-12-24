// The Portland setting. Geography is approximate but recognizable. The people,
// organizations, spaces, and projects are invented.

import type {
  Neighborhood,
  Org,
  Space,
  Category,
  Schedule,
  Initiative,
  ItemKey,
  Unit,
  CreditOffer,
} from '../types.ts';

// Map coordinates come from approximate lat/lng:
//   x = (lng + 122.80) / 0.28 * 100   (west 0 .. east 100)
//   y = (45.62 - lat) / 0.18 * 100    (north 0 .. south 100)
export const NEIGHBORHOODS: Neighborhood[] = [
  {
    id: 'st-johns',
    name: 'St. Johns',
    quadrant: 'N',
    x: 19,
    y: 18,
    adjacent: ['kenton'],
    character: 'Peninsula town at the end of the bridge. Old main street, river workers, big back yards.',
  },
  {
    id: 'kenton',
    name: 'Kenton',
    quadrant: 'N',
    x: 39,
    y: 22,
    adjacent: ['st-johns', 'alberta', 'nw'],
    character: 'Small commercial strip, light industry along the slough, a lot of long-time residents.',
  },
  {
    id: 'cully',
    name: 'Cully',
    quadrant: 'NE',
    x: 72,
    y: 31,
    adjacent: ['alberta', 'hollywood', 'montavilla'],
    character:
      'Large lots, unpaved streets, the most farmland left inside the city and the most languages spoken.',
  },
  {
    id: 'alberta',
    name: 'Alberta',
    quadrant: 'NE',
    x: 55,
    y: 34,
    adjacent: ['kenton', 'cully', 'hollywood', 'downtown'],
    character:
      'Arts street, galleries, murals, rising rents, a history of displacement that people still talk about.',
  },
  {
    id: 'hollywood',
    name: 'Hollywood',
    quadrant: 'NE',
    x: 65,
    y: 46,
    adjacent: ['alberta', 'cully', 'montavilla', 'buckman'],
    character: 'Transit hub with a theater, a farmers market and a lot of apartments.',
  },
  {
    id: 'montavilla',
    name: 'Montavilla',
    quadrant: 'SE',
    x: 80,
    y: 56,
    adjacent: ['cully', 'hollywood', 'buckman', 'foster-powell', 'lents'],
    character:
      'Stark Street storefronts, a food co-op, bungalows, families who have been here forty years and families who arrived last spring.',
  },
  {
    id: 'buckman',
    name: 'Buckman',
    quadrant: 'SE',
    x: 56,
    y: 60,
    adjacent: ['hollywood', 'montavilla', 'downtown', 'sellwood', 'foster-powell'],
    character: 'Inner east side: old halls, workshops in converted garages, dense and walkable.',
  },
  {
    id: 'foster-powell',
    name: 'Foster-Powell',
    quadrant: 'SE',
    x: 70,
    y: 73,
    adjacent: ['montavilla', 'buckman', 'lents', 'sellwood'],
    character:
      'Triangle between two arterials. Cheaper than inner Portland, changing fast, lots of young families.',
  },
  {
    id: 'lents',
    name: 'Lents',
    quadrant: 'SE',
    x: 87,
    y: 81,
    adjacent: ['montavilla', 'foster-powell'],
    character:
      'Outer east side, a town center that never quite got built, an international market, a lot of need and a lot of skill.',
  },
  {
    id: 'sellwood',
    name: 'Sellwood',
    quadrant: 'SE',
    x: 56,
    y: 88,
    adjacent: ['buckman', 'foster-powell'],
    character: 'River bluff, antique row, a wildlife refuge, older homeowners and new townhomes.',
  },
  {
    id: 'downtown',
    name: 'Old Town / Downtown',
    quadrant: 'SW',
    x: 37,
    y: 60,
    adjacent: ['alberta', 'buckman', 'nw'],
    character: 'Where the services are and where the city argues with itself about housing.',
  },
  {
    id: 'nw',
    name: 'Northwest',
    quadrant: 'NW',
    x: 27,
    y: 43,
    adjacent: ['downtown', 'kenton'],
    character: 'Industrial district turned apartments, with the forested hills behind it.',
  },
];

export const LABEL_SIDE: Record<string, 'below' | 'above' | 'left' | 'right'> = {
  'st-johns': 'below',
  kenton: 'above',
  cully: 'above',
  alberta: 'above',
  hollywood: 'below',
  montavilla: 'above',
  buckman: 'below',
  'foster-powell': 'below',
  lents: 'below',
  sellwood: 'below',
  downtown: 'below',
  nw: 'above',
};

/** The Willamette, south to north. */
export const RIVER: [number, number][] = [
  [47, 104],
  [47.5, 95],
  [46, 84],
  [45.5, 74],
  [46.5, 66],
  [45.5, 57],
  [44, 49],
  [41, 40],
  [35, 32],
  [27, 27],
  [16, 21],
  [9, 12],
  [5, 0],
];
/** The Columbia along the northern edge. */
export const COLUMBIA: [number, number][] = [
  [-4, 1],
  [12, 5],
  [30, 7],
  [50, 7],
  [70, 6],
  [88, 8],
  [104, 7],
];
/** Columbia Slough, a thin line south of the Columbia. */
export const SLOUGH: [number, number][] = [
  [14, 14],
  [28, 15],
  [42, 14],
  [58, 16],
  [74, 18],
  [90, 17],
  [104, 18],
];
/** The rough edge of the simulated city (convex, used to clip neighborhood regions). */
export const CITY_OUTLINE: [number, number][] = [
  [6, 9],
  [40, 10],
  [98, 12],
  [99, 97],
  [44, 99],
  [14, 70],
  [8, 40],
];

export const ORGS: Org[] = [
  {
    id: 'org-hollow-oak',
    name: 'Hollow Oak Hall',
    neighborhoodId: 'montavilla',
    kind: 'church',
    mission: 'A neighborhood church that opens its hall and kitchen to anyone feeding people.',
    tags: ['food', 'space', 'hall'],
  },
  {
    id: 'org-cully-commons',
    name: 'Cully Commons Co-op',
    neighborhoodId: 'cully',
    kind: 'coop',
    mission:
      'Residents buying and holding houses together so neighbors are not priced out. The first HAUS site.',
    tags: ['housing', 'land', 'organizing'],
  },
  {
    id: 'org-eastside-tools',
    name: 'Eastside Tool Share',
    neighborhoodId: 'lents',
    kind: 'nonprofit',
    mission: 'Tools and know-how, lent for free, so that fixing things is cheaper than replacing them.',
    tags: ['repair', 'tools'],
  },
  {
    id: 'org-peninsula-makers',
    name: 'Peninsula Makers',
    neighborhoodId: 'st-johns',
    kind: 'collective',
    mission: 'A shared workshop and a monthly repair cafe on the peninsula.',
    tags: ['repair', 'making', 'tech'],
  },
  {
    id: 'org-lents-grown',
    name: 'Lents Grown Farm',
    neighborhoodId: 'lents',
    kind: 'business',
    mission:
      'Two acres of vegetables. Sends its surplus to the Storehouse every week instead of the compost.',
    tags: ['food', 'land'],
  },
  {
    id: 'org-alberta-sound',
    name: 'Alberta Sound Collective',
    neighborhoodId: 'alberta',
    kind: 'collective',
    mission: 'Musicians who teach, record and put on free shows in the neighborhood.',
    tags: ['arts', 'music', 'learning'],
  },
  {
    id: 'org-foster-circle',
    name: 'Foster Family Circle',
    neighborhoodId: 'foster-powell',
    kind: 'nonprofit',
    mission: 'Parents organizing shared childcare and after-school time.',
    tags: ['care', 'learning'],
  },
  {
    id: 'org-slough-stewards',
    name: 'Slough and Riverbank Stewards',
    neighborhoodId: 'sellwood',
    kind: 'nonprofit',
    mission: 'Volunteer crews restoring the banks of the Willamette and the Columbia Slough.',
    tags: ['land', 'wellness'],
  },
  {
    id: 'org-bridgetown-aid',
    name: 'Bridgetown Mutual Aid',
    neighborhoodId: 'buckman',
    kind: 'collective',
    mission: 'A dispatch network for rides, groceries, moving days and emergencies.',
    tags: ['mobility', 'food', 'care', 'organizing'],
  },
  {
    id: 'org-kenton-credit',
    name: 'Kenton Credit Circle',
    neighborhoodId: 'kenton',
    kind: 'coop',
    mission: 'A small lending circle, a land trust study, and a duplex it is turning into short-stay rooms.',
    tags: ['housing', 'organizing'],
  },
  {
    id: 'org-alder-clinic',
    name: 'Alder Street Clinic',
    neighborhoodId: 'downtown',
    kind: 'nonprofit',
    mission: 'Sliding-scale care, with a waiting room that doubles as a resource desk.',
    tags: ['wellness', 'care'],
  },
  {
    id: 'org-coop-fund',
    name: 'Cooperation Fund',
    neighborhoodId: 'buckman',
    kind: 'coop',
    mission:
      'Members\u2019 dues and places\u2019 surplus, pooled and allocated together once a month at the listening session. Simulated money only.',
    tags: ['organizing'],
  },
  {
    id: 'org-cacoon',
    name: 'CACOON Portland',
    neighborhoodId: 'buckman',
    kind: 'collective',
    mission:
      'The Creative Action Center network: keeps the Storehouse, hosts the Thursday listening sessions, trains orchestrators.',
    tags: ['organizing', 'learning', 'arts'],
  },
];

export const STOREHOUSE_ID = 'org-cacoon';

export const SPACES: Space[] = [
  {
    id: 'sp-hollow-oak-kitchen',
    name: 'Hollow Oak kitchen and hall',
    neighborhoodId: 'montavilla',
    kind: 'kitchen',
    capacity: 90,
    hoursPerWeek: 30,
    ownerId: 'org-hollow-oak',
    tags: ['kitchen', 'hall', 'food'],
    story:
      'A commercial kitchen built for church suppers, idle most weeknights. Six burners, a walk-in cooler, ninety chairs.',
    x: 79,
    y: 59,
  },
  {
    id: 'sp-cully-house',
    name: 'The Cully house',
    neighborhoodId: 'cully',
    kind: 'house',
    capacity: 8,
    hoursPerWeek: 168,
    ownerId: 'org-cully-commons',
    tags: ['house', 'workshop', 'garden'],
    story:
      'A five-bedroom farmhouse on a double lot, bought by the co-op before a developer could. Rotten porch, sound bones, a barn that wants to be a workshop.',
    x: 74,
    y: 29,
  },
  {
    id: 'sp-kenton-duplex',
    name: 'Kenton duplex',
    neighborhoodId: 'kenton',
    kind: 'house',
    capacity: 4,
    hoursPerWeek: 168,
    ownerId: 'org-kenton-credit',
    tags: ['house', 'short-stay'],
    story:
      'Two small units the credit circle inherited. The plan is short stays for people between homes: after a fire, a lease ending, a hospital discharge.',
    x: 41,
    y: 24,
  },
  {
    id: 'sp-storehouse',
    name: 'The Storehouse',
    neighborhoodId: 'buckman',
    kind: 'storehouse',
    capacity: 30,
    hoursPerWeek: 40,
    ownerId: 'org-cacoon',
    tags: ['storehouse', 'storage', 'organizing'],
    story:
      'CACOON’s depot. Pooled tools, produce, furniture and supplies come in; projects across the city draw on them. Thursday nights it becomes the listening room.',
    x: 54,
    y: 58,
  },
  {
    id: 'sp-lents-storefront',
    name: 'Foster Road storefront',
    neighborhoodId: 'lents',
    kind: 'storefront',
    capacity: 25,
    hoursPerWeek: 40,
    ownerId: 'org-eastside-tools',
    tags: ['storefront', 'tools'],
    story: 'An empty shop with roll-up doors and a back room full of donated tools nobody has catalogued.',
    x: 85,
    y: 78,
  },
  {
    id: 'sp-peninsula-shop',
    name: 'Peninsula workshop',
    neighborhoodId: 'st-johns',
    kind: 'workshop',
    capacity: 20,
    hoursPerWeek: 50,
    ownerId: 'org-peninsula-makers',
    tags: ['workshop', 'tools', 'repair'],
    story: 'A former auto shop with benches, a lathe and a lot of goodwill.',
    x: 20,
    y: 20,
  },
  {
    id: 'sp-lents-farm',
    name: 'Lents Grown fields',
    neighborhoodId: 'lents',
    kind: 'garden',
    capacity: 40,
    hoursPerWeek: 60,
    ownerId: 'org-lents-grown',
    tags: ['garden', 'food', 'land'],
    story:
      'Rows of brassicas and a wash station. Forty boxes a week in season, more than the farm stand can sell.',
    x: 90,
    y: 85,
  },
  {
    id: 'sp-alberta-studio',
    name: 'Alberta back-room studio',
    neighborhoodId: 'alberta',
    kind: 'studio',
    capacity: 14,
    hoursPerWeek: 35,
    ownerId: 'org-alberta-sound',
    tags: ['studio', 'music', 'arts'],
    story: 'Behind a print shop: drum kit, two keyboards, a mixing desk that mostly works.',
    x: 54,
    y: 36,
  },
  {
    id: 'sp-foster-hall',
    name: 'Foster-Powell community room',
    neighborhoodId: 'foster-powell',
    kind: 'hall',
    capacity: 35,
    hoursPerWeek: 45,
    ownerId: 'org-foster-circle',
    tags: ['hall', 'care', 'learning'],
    story: 'A bright room off a parking lot with a locked toy cupboard.',
    x: 69,
    y: 71,
  },
  {
    id: 'sp-sellwood-bank',
    name: 'Oaks Bottom riverbank',
    neighborhoodId: 'sellwood',
    kind: 'garden',
    capacity: 60,
    hoursPerWeek: 20,
    ownerId: 'org-slough-stewards',
    tags: ['land', 'outdoors'],
    story: 'Three hundred meters of bank choked with blackberry and ivy, with herons watching.',
    x: 50,
    y: 85,
  },
  {
    id: 'sp-buckman-garage',
    name: 'Buckman dispatch garage',
    neighborhoodId: 'buckman',
    kind: 'workshop',
    capacity: 12,
    hoursPerWeek: 60,
    ownerId: 'org-bridgetown-aid',
    tags: ['workshop', 'mobility', 'storage'],
    story: 'Two cargo bikes, a van that starts most days, and a whiteboard of requests.',
    x: 58,
    y: 63,
  },
  {
    id: 'sp-kenton-office',
    name: 'Kenton Credit Circle office',
    neighborhoodId: 'kenton',
    kind: 'hall',
    capacity: 16,
    hoursPerWeek: 40,
    ownerId: 'org-kenton-credit',
    tags: ['hall', 'organizing'],
    story: 'A room above a hardware store with a long table and a map of every lot in the neighborhood.',
    x: 37,
    y: 20,
  },
  {
    id: 'sp-alder-waiting',
    name: 'Alder Street resource desk',
    neighborhoodId: 'downtown',
    kind: 'clinic',
    capacity: 20,
    hoursPerWeek: 50,
    ownerId: 'org-alder-clinic',
    tags: ['clinic', 'care', 'wellness'],
    story: 'A waiting room where people also find out about housing, food and work.',
    x: 36,
    y: 62,
  },
  // Dormant until a project claims them.
  {
    id: 'sp-lents-market-kitchen',
    name: 'International market back kitchen',
    neighborhoodId: 'lents',
    kind: 'kitchen',
    capacity: 60,
    hoursPerWeek: 20,
    ownerId: 'org-eastside-tools',
    tags: ['kitchen', 'food'],
    story: 'The prep kitchen behind the Saturday international market, unused the rest of the week.',
    x: 88,
    y: 77,
    dormant: true,
  },
  {
    id: 'sp-sellwood-bungalow',
    name: 'The Sellwood bungalow',
    neighborhoodId: 'sellwood',
    kind: 'house',
    capacity: 4,
    hoursPerWeek: 168,
    ownerId: 'pending',
    tags: ['house'],
    story: 'A four-bedroom bungalow on the bluff where one person has lived alone since her husband died.',
    x: 58,
    y: 90,
    dormant: true,
  },
];

// ---- Project seeds ---------------------------------------------------------

export interface ReqSeed {
  kind: 'crew' | 'item' | 'funding';
  label: string;
  category: Category;
  tags?: string[];
  item?: ItemKey;
  needed: number;
  pre?: number;
  zone?: string;
  /** Reusable items (site tools) go back to the Storehouse when the stage is built. */
  returns?: boolean;
}
export interface PhaseSeed {
  label: string;
  summary: string;
  reqs: ReqSeed[];
  work: number;
  workPre?: number;
  zones: string[];
  done?: boolean;
}
export interface ProjectSeed {
  id: string;
  name: string;
  neighborhoodId: string;
  orgId?: string;
  initiative: Initiative;
  category: Category;
  summary: string;
  story: string;
  spaceId: string;
  schedule: Schedule[];
  phases: PhaseSeed[];
  op: {
    label: string;
    unit: string;
    capacity: number;
    satisfies: Category;
    crew: ReqSeed[];
    supplies?: Array<{ item: ItemKey; perWeek: number; zone?: string }>;
    goal?: number;
    housing?: { stayWeeks?: number };
    extra?: { label: string; satisfies: Category; perWeek: number };
    upkeep: number;
    income?: { perUnit: number; label: string };
    rent?: number;
    sponsor?: number;
    wear: number;
    repairCost: number;
    heated?: boolean;
    outdoor?: boolean;
    offers?: CreditOffer[];
  };
  stock?: Partial<Record<ItemKey, number>>;
  /** Simulated dollars the place starts with for running costs. */
  cash?: number;
  /** Starting condition (default 0.9). */
  condition?: number;
  /** Spawned later by the network, not present at the start. */
  latent?: boolean;
}

const eve: Schedule[] = ['weekday-eve'];
const wkend: Schedule[] = ['weekend'];

export const PROJECT_SEEDS: ProjectSeed[] = [
  {
    id: 'pj-open-kitchen-montavilla',
    name: 'Open Kitchen: Montavilla',
    neighborhoodId: 'montavilla',
    orgId: 'org-hollow-oak',
    initiative: 'open-kitchen',
    category: 'food',
    summary: 'A weekly shared meal, cooked together, free to anyone who comes.',
    story:
      'Open Kitchen started as a potluck in a back yard. One night a week, a neighborhood cooks for itself. Hollow Oak offers the kitchen; the network brings hands, produce from the Storehouse and a little money for staples. When it runs it feeds up to ninety people, and the long tables are where the next projects get talked into existence.',
    spaceId: 'sp-hollow-oak-kitchen',
    schedule: eve,
    phases: [
      {
        label: 'Ready the kitchen',
        summary: 'Deep clean, borrow pots and knives, stock a month of staples.',
        work: 12,
        workPre: 6,
        zones: ['stoves', 'prep', 'pantry', 'dish'],
        reqs: [
          {
            kind: 'crew',
            label: 'Clean-up and set-up crew',
            category: 'organizing',
            tags: ['hosting', 'cleaning', 'organizing'],
            needed: 6,
            pre: 2,
            zone: 'dish',
          },
          {
            kind: 'item',
            label: 'Pots, pans and knives',
            category: 'food',
            item: 'kitchenware',
            needed: 6,
            pre: 4,
            zone: 'prep',
          },
          {
            kind: 'funding',
            label: 'A month of staples',
            category: 'food',
            needed: 600,
            pre: 330,
            zone: 'pantry',
          },
        ],
      },
    ],
    op: {
      label: 'Meals shared',
      unit: 'meals',
      capacity: 90,
      satisfies: 'food',
      crew: [
        {
          kind: 'crew',
          label: 'Cooks',
          category: 'food',
          tags: ['cooking', 'kitchen'],
          needed: 12,
          pre: 5,
          zone: 'stoves',
        },
        {
          kind: 'crew',
          label: 'Hosts and clean-up',
          category: 'organizing',
          tags: ['hosting', 'cleaning', 'organizing'],
          needed: 8,
          pre: 3,
          zone: 'hall',
        },
      ],
      supplies: [
        { item: 'produce', perWeek: 24, zone: 'pantry' },
        { item: 'staples', perWeek: 3, zone: 'pantry' },
      ],
      upkeep: 55,
      income: { perUnit: 0.5, label: 'Pay-what-you-can jar' },
      sponsor: 15,
      wear: 0.012,
      repairCost: 1800,
      heated: true,
      offers: [
        {
          key: 'cook-along',
          label: 'A cook-along seat',
          detail: 'Learn one dish for forty from the Thursday crew, and take a portion home.',
          credits: 20,
          perWeek: 6,
        },
      ],
    },
    stock: { staples: 6, produce: 4 },
    cash: 220,
    condition: 0.62,
  },
  {
    id: 'pj-haus-cully',
    name: 'HAUS: the Cully house',
    neighborhoodId: 'cully',
    orgId: 'org-cully-commons',
    initiative: 'haus',
    category: 'housing',
    summary:
      'A co-op owned farmhouse becoming four shared rooms upstairs and a neighborhood workshop in the barn.',
    story:
      'HAUS is the proposal that existing houses can do more than house one household. This one has five bedrooms, a barn and a garden gone wild. Upstairs: four affordable rooms let by the co-op to people the market has shut out. The barn: a workshop the whole street can use. The kitchen: big enough for Open Kitchen when Hollow Oak is booked. It is built in stages, and each stage opens part of the house.',
    spaceId: 'sp-cully-house',
    schedule: ['weekend', 'weekday-day'],
    phases: [
      {
        label: 'Secure and survey',
        summary: 'Close on the house, survey it, agree the plan with the street.',
        work: 20,
        workPre: 20,
        zones: ['lot'],
        done: true,
        reqs: [
          {
            kind: 'funding',
            label: 'Closing costs and survey',
            category: 'housing',
            needed: 2000,
            pre: 2000,
          },
        ],
      },
      {
        label: 'Repair the structure',
        summary: 'New porch and stairs, roof patched, the barn made weathertight for the workshop.',
        work: 80,
        workPre: 26,
        zones: ['porch', 'barn', 'stairs'],
        reqs: [
          {
            kind: 'crew',
            label: 'Carpentry crew',
            category: 'repair',
            tags: ['carpentry', 'building', 'framing'],
            needed: 16,
            pre: 6,
            zone: 'porch',
          },
          {
            kind: 'item',
            label: 'Lumber',
            category: 'repair',
            item: 'lumber',
            needed: 24,
            pre: 10,
            zone: 'barn',
          },
          {
            kind: 'item',
            label: 'Tools for the site',
            category: 'repair',
            item: 'tools',
            needed: 8,
            pre: 4,
            zone: 'barn',
            returns: true,
          },
        ],
      },
      {
        label: 'Wiring and plumbing',
        summary: 'Rewire the upstairs, a second bathroom, a kitchen that can cook for forty.',
        work: 32,
        zones: ['kitchen', 'bath'],
        reqs: [
          {
            kind: 'crew',
            label: 'Electricians and plumbers',
            category: 'repair',
            tags: ['electrical', 'plumbing', 'trades'],
            needed: 8,
            zone: 'kitchen',
          },
          {
            kind: 'item',
            label: 'Fixtures and parts',
            category: 'repair',
            item: 'parts',
            needed: 12,
            zone: 'bath',
          },
          {
            kind: 'funding',
            label: 'Permits and materials',
            category: 'housing',
            needed: 2400,
            pre: 1100,
            zone: 'kitchen',
          },
        ],
      },
      {
        label: 'Finish and furnish',
        summary: 'Paint, beds, furniture. Then four people move in.',
        work: 36,
        zones: ['room1', 'room2', 'room3', 'room4', 'garden'],
        reqs: [
          {
            kind: 'crew',
            label: 'Painters and finishers',
            category: 'repair',
            tags: ['painting', 'finishing', 'building'],
            needed: 10,
            zone: 'room1',
          },
          { kind: 'item', label: 'Paint', category: 'repair', item: 'paint', needed: 10, zone: 'room2' },
          {
            kind: 'item',
            label: 'Furniture',
            category: 'housing',
            item: 'furniture',
            needed: 8,
            zone: 'room3',
          },
          {
            kind: 'item',
            label: 'Beds and bedding',
            category: 'housing',
            item: 'bedding',
            needed: 4,
            zone: 'room4',
          },
          { kind: 'funding', label: 'Furnishing fund', category: 'housing', needed: 1200, pre: 200 },
        ],
      },
    ],
    op: {
      label: 'Rooms lived in',
      unit: 'rooms',
      capacity: 4,
      satisfies: 'housing',
      housing: {},
      crew: [
        {
          kind: 'crew',
          label: 'House steward',
          category: 'housing',
          tags: ['organizing', 'hosting', 'facilitation'],
          needed: 3,
          zone: 'kitchen',
        },
      ],
      extra: { label: 'Workshop repairs for the street', satisfies: 'repair', perWeek: 1 },
      upkeep: 260,
      rent: 110,
      wear: 0.006,
      repairCost: 6000,
      heated: true,
      offers: [
        {
          key: 'barn-bench',
          label: 'A bench session in the barn workshop',
          detail: 'Three hours at a bench with the shared tools, for your own project.',
          credits: 20,
          perWeek: 6,
        },
      ],
    },
    stock: { lumber: 2 },
  },
  {
    id: 'pj-haus-kenton',
    name: 'HAUS: Kenton duplex',
    neighborhoodId: 'kenton',
    orgId: 'org-kenton-credit',
    initiative: 'haus',
    category: 'housing',
    summary: 'Two small units turned into short stays for people between homes.',
    story:
      'The second HAUS site is smaller and faster. Two units, each with a bed, a kettle and a door that locks, for up to six weeks at a time. The credit circle holds the keys; a steward checks in twice a week. It needs a clean-out, some repairs, furniture and bedding.',
    spaceId: 'sp-kenton-duplex',
    schedule: ['weekend', 'weekday-eve'],
    phases: [
      {
        label: 'Clean, repair, furnish',
        summary: 'Empty the units, fix the doors and heat, bring in beds.',
        work: 26,
        workPre: 8,
        zones: ['unitA', 'unitB', 'yard'],
        reqs: [
          {
            kind: 'crew',
            label: 'Repair and clean-out crew',
            category: 'repair',
            tags: ['carpentry', 'cleaning', 'repair', 'labor'],
            needed: 8,
            pre: 3,
            zone: 'unitA',
          },
          {
            kind: 'item',
            label: 'Furniture',
            category: 'housing',
            item: 'furniture',
            needed: 4,
            pre: 1,
            zone: 'unitA',
          },
          {
            kind: 'item',
            label: 'Beds and bedding',
            category: 'housing',
            item: 'bedding',
            needed: 2,
            zone: 'unitB',
          },
          {
            kind: 'funding',
            label: 'Heat, locks and a deposit fund',
            category: 'housing',
            needed: 1000,
            pre: 450,
            zone: 'unitB',
          },
        ],
      },
    ],
    op: {
      label: 'Short stays',
      unit: 'rooms',
      capacity: 2,
      satisfies: 'housing',
      housing: { stayWeeks: 6 },
      crew: [
        {
          kind: 'crew',
          label: 'Stay steward',
          category: 'housing',
          tags: ['organizing', 'hosting', 'care'],
          needed: 2,
          zone: 'yard',
        },
      ],
      upkeep: 70,
      sponsor: 35,
      wear: 0.01,
      repairCost: 2500,
      heated: true,
    },
    cash: 240,
  },
  {
    id: 'pj-storehouse',
    name: 'The Storehouse',
    neighborhoodId: 'buckman',
    orgId: 'org-cacoon',
    initiative: 'cacoon',
    category: 'organizing',
    summary: 'The pooled stock of the whole network, and the room where the listening sessions happen.',
    story:
      'Anyone can bring things to the Storehouse: surplus vegetables, a drill they rarely use, a spare bed. Every week the keepers send what is there to the places that need it, so a tool in Buckman can build a porch in Cully. The less the keepers are staffed, the less goes out. On Thursday nights the shelves are pushed back and the listening session begins.',
    spaceId: 'sp-storehouse',
    schedule: ['weekday-eve', 'weekend'],
    phases: [
      {
        label: 'Open the doors',
        summary: 'Shelving, a sign-out book, a key rota.',
        work: 0,
        zones: ['shelves', 'dock', 'room'],
        done: true,
        reqs: [],
      },
    ],
    op: {
      label: 'Items sent out',
      unit: 'items',
      capacity: 70,
      satisfies: 'organizing',
      crew: [
        {
          kind: 'crew',
          label: 'Keepers',
          category: 'organizing',
          tags: ['organizing', 'coordination', 'hauling', 'data'],
          needed: 6,
          pre: 3,
          zone: 'dock',
        },
      ],
      upkeep: 60,
      sponsor: 55,
      wear: 0.004,
      repairCost: 1500,
      heated: true,
      offers: [
        {
          key: 'shelf-tools',
          label: 'Take a tool home for good',
          detail: 'From the pooled shelves, when there are spares.',
          credits: 20,
          perWeek: 3,
          item: 'tools',
        },
        {
          key: 'shelf-furniture',
          label: 'A piece of furniture for your home',
          detail: 'From the pooled shelves, when there are spares.',
          credits: 30,
          perWeek: 2,
          item: 'furniture',
        },
      ],
    },
    stock: {},
    cash: 300,
  },
  {
    id: 'pj-lents-tool-library',
    name: 'Lents Tool Library',
    neighborhoodId: 'lents',
    orgId: 'org-eastside-tools',
    initiative: 'commons',
    category: 'repair',
    summary: 'A lending library for tools, with someone at the counter to show you how.',
    story:
      'The back room already holds forty donated tools. It needs twenty more, shelving and a catalog. Once open, anyone in Lents can borrow a drill instead of buying one, and building crews within two neighborhoods stop losing hours hunting for tools.',
    spaceId: 'sp-lents-storefront',
    schedule: wkend,
    phases: [
      {
        label: 'Catalog and shelve',
        summary: 'Sort, repair and label the donated tools; build shelves.',
        work: 18,
        workPre: 5,
        zones: ['shelves', 'bench'],
        reqs: [
          {
            kind: 'crew',
            label: 'Cataloguers and shelf builders',
            category: 'tech',
            tags: ['organizing', 'data', 'carpentry'],
            needed: 6,
            pre: 2,
            zone: 'shelves',
          },
          {
            kind: 'item',
            label: 'Tools in good condition',
            category: 'repair',
            item: 'tools',
            needed: 60,
            pre: 40,
            zone: 'shelves',
          },
          {
            kind: 'funding',
            label: 'Shelving and insurance',
            category: 'repair',
            needed: 800,
            pre: 320,
            zone: 'counter',
          },
        ],
      },
    ],
    op: {
      label: 'Tools lent',
      unit: 'loans',
      capacity: 45,
      satisfies: 'repair',
      crew: [
        {
          kind: 'crew',
          label: 'Counter volunteers',
          category: 'repair',
          tags: ['hosting', 'organizing', 'tools'],
          needed: 10,
          pre: 4,
          zone: 'counter',
        },
        {
          kind: 'crew',
          label: 'Fix-it bench',
          category: 'repair',
          tags: ['repair', 'carpentry', 'mechanic', 'electronics'],
          needed: 4,
          zone: 'bench',
        },
      ],
      upkeep: 35,
      income: { perUnit: 0.3, label: 'Suggested donation per loan' },
      sponsor: 15,
      wear: 0.008,
      repairCost: 1000,
      offers: [
        {
          key: 'trailer',
          label: 'The tool trailer for a weekend',
          detail: 'Everything for a deck or a fence, hitched and returned on Monday.',
          credits: 30,
          perWeek: 2,
        },
      ],
    },
    cash: 150,
  },
  {
    id: 'pj-repair-cafe-stjohns',
    name: 'St. Johns Repair Cafe',
    neighborhoodId: 'st-johns',
    orgId: 'org-peninsula-makers',
    initiative: 'commons',
    category: 'repair',
    summary: 'Every Saturday, bring the broken thing and stay while it gets fixed.',
    story:
      'Lamps, bikes, jackets, toasters. Repair cafes work because fixing is social: you sit next to the person fixing your thing and learn. The workshop is ready. It needs a stock of parts, repairers with a few specialities, and someone on the welcome table.',
    spaceId: 'sp-peninsula-shop',
    schedule: wkend,
    phases: [
      {
        label: 'Stock the benches',
        summary: 'Fuses, zips, inner tubes, thread, solder.',
        work: 0,
        zones: ['benches'],
        reqs: [
          {
            kind: 'item',
            label: 'Spare parts',
            category: 'repair',
            item: 'parts',
            needed: 15,
            pre: 7,
            zone: 'benches',
          },
          { kind: 'funding', label: 'Consumables fund', category: 'repair', needed: 300, pre: 140 },
        ],
      },
    ],
    op: {
      label: 'Things repaired',
      unit: 'repairs',
      capacity: 14,
      satisfies: 'repair',
      crew: [
        {
          kind: 'crew',
          label: 'Repairers: electronics, bikes, textiles',
          category: 'repair',
          tags: ['electronics', 'bikes', 'sewing', 'repair'],
          needed: 10,
          pre: 5,
          zone: 'benches',
        },
        {
          kind: 'crew',
          label: 'Welcome table',
          category: 'organizing',
          tags: ['hosting', 'organizing'],
          needed: 3,
          zone: 'door',
        },
      ],
      supplies: [{ item: 'parts', perWeek: 3, zone: 'benches' }],
      upkeep: 20,
      income: { perUnit: 1, label: 'Tip jar' },
      sponsor: 10,
      wear: 0.008,
      repairCost: 800,
      offers: [
        {
          key: 'mentor-bench',
          label: 'Bench time with a mentor',
          detail: 'Bring your own project; someone who knows sits with you.',
          credits: 20,
          perWeek: 4,
        },
      ],
    },
    cash: 120,
  },
  {
    id: 'pj-alberta-music-lab',
    name: 'Alberta Youth Music Lab',
    neighborhoodId: 'alberta',
    orgId: 'org-alberta-sound',
    initiative: 'cacoon',
    category: 'arts',
    summary: 'Free after-school lessons and a recording hour in the back-room studio.',
    story:
      'The collective has the room and the gear. It needs instruments students can take home, enough teachers for three afternoons a week, and a little money for strings and sticks. Twenty kids are on the waiting list.',
    spaceId: 'sp-alberta-studio',
    schedule: eve,
    phases: [
      {
        label: 'Equip the studio',
        summary: 'Instruments to lend, a second interface, soundproofing on the door.',
        work: 8,
        workPre: 2,
        zones: ['rack'],
        reqs: [
          {
            kind: 'crew',
            label: 'Set-up help',
            category: 'tech',
            tags: ['audio', 'carpentry', 'production'],
            needed: 4,
            pre: 1,
            zone: 'booth',
          },
          {
            kind: 'item',
            label: 'Instruments to lend',
            category: 'arts',
            item: 'instruments',
            needed: 12,
            pre: 4,
            zone: 'rack',
          },
          {
            kind: 'funding',
            label: 'Strings, sticks and an interface',
            category: 'arts',
            needed: 1000,
            pre: 400,
          },
        ],
      },
    ],
    op: {
      label: 'Student seats',
      unit: 'seats',
      capacity: 24,
      satisfies: 'learning',
      crew: [
        {
          kind: 'crew',
          label: 'Music teachers and mentors',
          category: 'arts',
          tags: ['music', 'teaching', 'guitar', 'drums', 'piano', 'production'],
          needed: 12,
          pre: 5,
          zone: 'room',
        },
        {
          kind: 'crew',
          label: 'Recording help',
          category: 'tech',
          tags: ['audio', 'production', 'tech'],
          needed: 3,
          zone: 'booth',
        },
      ],
      supplies: [{ item: 'supplies', perWeek: 1, zone: 'rack' }],
      upkeep: 45,
      sponsor: 30,
      wear: 0.006,
      repairCost: 1500,
      offers: [
        {
          key: 'recording',
          label: 'A recording hour',
          detail: 'The booth, the interface and someone to run it.',
          credits: 30,
          perWeek: 4,
        },
      ],
    },
    stock: { supplies: 2 },
    cash: 120,
  },
  {
    id: 'pj-foster-childcare',
    name: 'Foster-Powell Childcare Co-op',
    neighborhoodId: 'foster-powell',
    orgId: 'org-foster-circle',
    initiative: 'commons',
    category: 'care',
    summary: 'Parents trading childcare hours in the community room.',
    story:
      'Six families already swap afternoons. Formalising it means more families can join and nobody has to turn down a shift because of a pickup. When it runs, the parents it covers get hours back, and some of those hours go to other projects nearby.',
    spaceId: 'sp-foster-hall',
    schedule: ['weekday-day', 'weekday-eve'],
    phases: [
      {
        label: 'Insure and stock the room',
        summary: 'Liability insurance, a first-aid kit, toys and books.',
        work: 0,
        zones: ['cupboard'],
        reqs: [
          { kind: 'funding', label: 'Insurance deposit', category: 'care', needed: 1800, pre: 760 },
          {
            kind: 'item',
            label: 'Books, toys and art supplies',
            category: 'care',
            item: 'supplies',
            needed: 10,
            pre: 5,
            zone: 'cupboard',
          },
        ],
      },
    ],
    op: {
      label: 'Care hours covered',
      unit: 'hours',
      capacity: 60,
      satisfies: 'care',
      crew: [
        {
          kind: 'crew',
          label: 'Caregivers',
          category: 'care',
          tags: ['childcare', 'care', 'teaching'],
          needed: 26,
          pre: 13,
          zone: 'play',
        },
        {
          kind: 'crew',
          label: 'First-aid trained lead',
          category: 'care',
          tags: ['first-aid', 'nursing'],
          needed: 4,
          zone: 'office',
        },
      ],
      supplies: [{ item: 'supplies', perWeek: 1, zone: 'cupboard' }],
      upkeep: 75,
      income: { perUnit: 0.8, label: 'Sliding-scale family fees' },
      sponsor: 20,
      wear: 0.008,
      repairCost: 1200,
      heated: true,
    },
  },
  {
    id: 'pj-sellwood-riverbank',
    name: 'Oaks Bottom riverbank restoration',
    neighborhoodId: 'sellwood',
    orgId: 'org-slough-stewards',
    initiative: 'commons',
    category: 'land',
    summary: 'Weekend work parties pulling ivy and planting natives along three hundred meters of bank.',
    story:
      'Blackberry out, willow and dogwood in. The stewards supply gloves and know-how. Each Saturday needs bodies, plant starts and a truck for the green waste. Every work party ends with coffee on the bluff.',
    spaceId: 'sp-sellwood-bank',
    schedule: wkend,
    phases: [
      {
        label: 'Plan and permit',
        summary: 'A restoration plan the parks bureau will sign.',
        work: 0,
        zones: ['bank'],
        reqs: [{ kind: 'funding', label: 'Permit and gloves', category: 'land', needed: 600, pre: 270 }],
      },
    ],
    op: {
      label: 'Meters of bank restored',
      unit: 'meters',
      capacity: 15,
      satisfies: 'land',
      goal: 300,
      crew: [
        {
          kind: 'crew',
          label: 'Work-party hands',
          category: 'land',
          tags: ['outdoors', 'gardening', 'labor'],
          needed: 30,
          pre: 14,
          zone: 'bank',
        },
        {
          kind: 'crew',
          label: 'Truck for green waste',
          category: 'mobility',
          tags: ['truck', 'driving', 'hauling'],
          needed: 4,
          zone: 'path',
        },
      ],
      supplies: [{ item: 'plants', perWeek: 12, zone: 'bank' }],
      upkeep: 8,
      sponsor: 10,
      wear: 0,
      repairCost: 0,
      outdoor: true,
    },
    stock: { plants: 10 },
  },
  {
    id: 'pj-kenton-land-trust',
    name: 'Kenton land trust study',
    neighborhoodId: 'kenton',
    orgId: 'org-kenton-credit',
    initiative: 'cacoon',
    category: 'organizing',
    summary: 'Door-to-door organizing to see whether Kenton can hold its own land in trust.',
    story:
      'The credit circle has watched three houses on one block get flipped. A community land trust would let the neighborhood buy the next one. First: a survey of every household, translated, and Thursday meetings where people decide whether they want it.',
    spaceId: 'sp-kenton-office',
    schedule: eve,
    phases: [
      {
        label: 'Fund the study',
        summary:
          'A lawyer’s review and translated survey forms. Then a part-time organizer’s stipend every week it runs.',
        work: 0,
        zones: ['table'],
        reqs: [
          {
            kind: 'funding',
            label: 'Legal review and translation',
            category: 'organizing',
            needed: 2000,
            pre: 900,
          },
        ],
      },
    ],
    op: {
      label: 'Households surveyed',
      unit: 'households',
      capacity: 20,
      satisfies: 'organizing',
      goal: 320,
      crew: [
        {
          kind: 'crew',
          label: 'Community organizer',
          category: 'organizing',
          tags: ['organizing', 'facilitation', 'outreach'],
          needed: 8,
          pre: 3,
          zone: 'table',
        },
        {
          kind: 'crew',
          label: 'Door-knockers and translators',
          category: 'organizing',
          tags: ['outreach', 'languages', 'translation'],
          needed: 12,
          pre: 3,
          zone: 'map',
        },
      ],
      upkeep: 130,
      sponsor: 50,
      wear: 0,
      repairCost: 0,
    },
  },
  {
    id: 'pj-bridgetown-rides',
    name: 'Bridgetown ride and grocery dispatch',
    neighborhoodId: 'buckman',
    orgId: 'org-bridgetown-aid',
    initiative: 'commons',
    category: 'mobility',
    summary: 'Drivers and cargo-bike riders on call for appointments, groceries and moving days.',
    story:
      'The whiteboard fills up faster than the roster. Requests come from the clinic, from Open Kitchen regulars, from people who just heard. When it runs, distance matters less to everyone: a project two neighborhoods away is a ride away.',
    spaceId: 'sp-buckman-garage',
    schedule: ['weekday-day', 'weekday-eve', 'weekend'],
    phases: [
      {
        label: 'Fix the van',
        summary: 'Brakes, a battery, and the side door that sticks.',
        work: 8,
        workPre: 1,
        zones: ['van'],
        reqs: [
          {
            kind: 'crew',
            label: 'Mechanic',
            category: 'repair',
            tags: ['mechanic', 'auto', 'repair'],
            needed: 4,
            zone: 'van',
          },
          { kind: 'item', label: 'Parts', category: 'repair', item: 'parts', needed: 4, pre: 1, zone: 'van' },
          { kind: 'funding', label: 'Brakes and insurance', category: 'mobility', needed: 500, pre: 220 },
        ],
      },
    ],
    op: {
      label: 'Trips covered',
      unit: 'trips',
      capacity: 35,
      satisfies: 'mobility',
      crew: [
        {
          kind: 'crew',
          label: 'Drivers and riders',
          category: 'mobility',
          tags: ['driving', 'cycling', 'hauling'],
          needed: 18,
          pre: 9,
          zone: 'bikes',
        },
        {
          kind: 'crew',
          label: 'Dispatcher',
          category: 'organizing',
          tags: ['organizing', 'phone', 'coordination'],
          needed: 5,
          pre: 2,
          zone: 'board',
        },
      ],
      upkeep: 50,
      income: { perUnit: 0.5, label: 'Gas money' },
      sponsor: 20,
      wear: 0.015,
      repairCost: 1600,
      offers: [
        {
          key: 'errand-ride',
          label: 'A ride for a non-urgent errand',
          detail: 'Hardware store, the dump, a friend across the river. Urgent and medical rides stay free.',
          credits: 10,
          perWeek: 6,
        },
      ],
    },
    cash: 150,
  },
  // ---- Latent: proposed by the network when conditions are met ----
  {
    id: 'pj-open-kitchen-lents',
    name: 'Open Kitchen: Lents',
    neighborhoodId: 'lents',
    orgId: 'org-eastside-tools',
    initiative: 'open-kitchen',
    category: 'food',
    latent: true,
    summary: 'A second Open Kitchen, in the back kitchen of the international market.',
    story:
      'Neighbors from Lents kept coming to Montavilla for Open Kitchen night, a long bus ride each way. They asked the international market for its back kitchen on Wednesdays and got a yes. Same model, smaller room, closer to the farm.',
    spaceId: 'sp-lents-market-kitchen',
    schedule: eve,
    phases: [
      {
        label: 'Borrow a kitchen',
        summary: 'Agree the Wednesday slot, borrow pots, stock staples.',
        work: 10,
        zones: ['stoves', 'prep', 'pantry', 'dish'],
        reqs: [
          {
            kind: 'crew',
            label: 'Set-up crew',
            category: 'organizing',
            tags: ['hosting', 'cleaning', 'organizing'],
            needed: 4,
            zone: 'dish',
          },
          {
            kind: 'item',
            label: 'Pots, pans and knives',
            category: 'food',
            item: 'kitchenware',
            needed: 6,
            zone: 'prep',
          },
          { kind: 'funding', label: 'Staples fund', category: 'food', needed: 400, zone: 'pantry' },
        ],
      },
    ],
    op: {
      label: 'Meals shared',
      unit: 'meals',
      capacity: 60,
      satisfies: 'food',
      crew: [
        {
          kind: 'crew',
          label: 'Cooks',
          category: 'food',
          tags: ['cooking', 'kitchen'],
          needed: 8,
          zone: 'stoves',
        },
        {
          kind: 'crew',
          label: 'Hosts and clean-up',
          category: 'organizing',
          tags: ['hosting', 'cleaning', 'organizing'],
          needed: 5,
          zone: 'hall',
        },
      ],
      supplies: [
        { item: 'produce', perWeek: 16, zone: 'pantry' },
        { item: 'staples', perWeek: 2, zone: 'pantry' },
      ],
      upkeep: 40,
      income: { perUnit: 0.5, label: 'Pay-what-you-can jar' },
      sponsor: 10,
      wear: 0.01,
      repairCost: 1200,
      heated: true,
      offers: [
        {
          key: 'cook-along',
          label: 'A cook-along seat',
          detail: 'Learn one dish for forty from the Thursday crew, and take a portion home.',
          credits: 20,
          perWeek: 6,
        },
      ],
    },
  },
  {
    id: 'pj-haus-sellwood',
    name: 'HAUS: the Sellwood bungalow',
    neighborhoodId: 'sellwood',
    initiative: 'haus',
    category: 'housing',
    latent: true,
    summary:
      'A widow’s four-bedroom bungalow, offered to the HAUS network: two rooms for others, company for her.',
    story:
      'She came to the Cully house open day and asked how it worked. The answer: the house stays hers, the network fixes up two rooms, a steward helps choose who moves in, and the rent covers her property tax. HAUS does not need to buy houses to grow; it needs people willing to share the ones they have.',
    spaceId: 'sp-sellwood-bungalow',
    schedule: wkend,
    phases: [
      {
        label: 'Agree terms',
        summary: 'A written agreement, a survey, a fire inspection.',
        work: 10,
        zones: ['lot'],
        reqs: [
          {
            kind: 'crew',
            label: 'Organizer and paperwork',
            category: 'organizing',
            tags: ['organizing', 'legal', 'facilitation'],
            needed: 4,
            zone: 'kitchen',
          },
          { kind: 'funding', label: 'Inspection and legal fees', category: 'housing', needed: 800 },
        ],
      },
      {
        label: 'Ready two rooms',
        summary: 'Paint, beds, a lock on each door.',
        work: 20,
        zones: ['room1', 'room2', 'garden'],
        reqs: [
          {
            kind: 'crew',
            label: 'Painters and fixers',
            category: 'repair',
            tags: ['painting', 'carpentry', 'finishing'],
            needed: 8,
            zone: 'room1',
          },
          { kind: 'item', label: 'Paint', category: 'repair', item: 'paint', needed: 5, zone: 'room1' },
          {
            kind: 'item',
            label: 'Beds and bedding',
            category: 'housing',
            item: 'bedding',
            needed: 2,
            zone: 'room2',
          },
        ],
      },
    ],
    op: {
      label: 'Rooms lived in',
      unit: 'rooms',
      capacity: 2,
      satisfies: 'housing',
      housing: {},
      crew: [
        {
          kind: 'crew',
          label: 'House steward',
          category: 'housing',
          tags: ['organizing', 'hosting', 'care'],
          needed: 2,
          zone: 'kitchen',
        },
      ],
      upkeep: 60,
      rent: 110,
      wear: 0.005,
      repairCost: 3000,
      heated: true,
    },
  },
];

export const CATEGORY_LABEL: Record<Category, string> = {
  food: 'Food',
  housing: 'Housing',
  repair: 'Repair and tools',
  care: 'Care',
  learning: 'Learning',
  arts: 'Arts and music',
  land: 'Land and water',
  tech: 'Tech',
  mobility: 'Rides and moving',
  wellness: 'Wellness',
  organizing: 'Organizing',
};

export const SCHEDULE_LABEL: Record<Schedule, string> = {
  'weekday-day': 'Weekdays, daytime',
  'weekday-eve': 'Weekday evenings',
  weekend: 'Weekends',
};

export const INITIATIVE_INFO: Record<Initiative, { name: string; line: string }> = {
  'open-kitchen': {
    name: 'Open Kitchen',
    line: 'Neighborhoods cooking for themselves once a week in kitchens that would otherwise sit idle.',
  },
  haus: {
    name: 'HAUS',
    line: 'Existing houses and spaces repurposed, stage by stage, for living, making and short stays.',
  },
  cacoon: {
    name: 'CACOON',
    line: 'The Creative Action Center network: the Storehouse, the listening sessions, and the projects that start there.',
  },
  commons: {
    name: 'Neighborhood commons',
    line: 'Shared services run by and for a neighborhood: tools, repair, care, rides, land.',
  },
};

export const SKILL_GROUPS: Array<{ label: string; skills: string[] }> = [
  {
    label: 'Hands and trades',
    skills: ['carpentry', 'painting', 'electrical', 'plumbing', 'mechanic', 'bikes', 'sewing', 'gardening'],
  },
  { label: 'Food and care', skills: ['cooking', 'childcare', 'first-aid', 'nursing', 'hosting'] },
  {
    label: 'Music and arts',
    skills: ['music', 'guitar', 'piano', 'drums', 'production', 'audio', 'drawing', 'photography'],
  },
  {
    label: 'Organizing and knowledge',
    skills: ['organizing', 'facilitation', 'teaching', 'translation', 'legal', 'accounting', 'data', 'web'],
  },
  { label: 'Moving things', skills: ['driving', 'cycling', 'truck', 'hauling'] },
];

export const INTEREST_OPTIONS = [
  'food',
  'housing',
  'repair',
  'care',
  'learning',
  'arts',
  'land',
  'tech',
  'mobility',
  'wellness',
  'organizing',
] as Category[];

export const HOLDING_OPTIONS: Array<{ item: ItemKey; label: string; qty: number }> = [
  { item: 'tools', label: 'A few tools', qty: 4 },
  { item: 'kitchenware', label: 'Spare pots and knives', qty: 2 },
  { item: 'instruments', label: 'An instrument you rarely play', qty: 1 },
  { item: 'furniture', label: 'Furniture you could part with', qty: 2 },
  { item: 'bedding', label: 'A spare bed', qty: 1 },
  { item: 'lumber', label: 'Leftover lumber', qty: 3 },
  { item: 'paint', label: 'Half-used paint', qty: 2 },
  { item: 'supplies', label: 'Books and toys the kids outgrew', qty: 3 },
  { item: 'plants', label: 'Plant starts', qty: 12 },
];

export type { Unit };
