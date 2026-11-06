// Curated Portland setting. Geography is approximate and recognisable; the
// population, organisations, spaces and projects are fictional demonstration data.

import type { Neighborhood, Org, Space, Project, Category, Schedule } from '../types.ts';

// Map coordinates come from approximate lat/lng:
//   x = (lng + 122.80) / 0.28 * 100   (west 0 .. east 100)
//   y = (45.62 - lat) / 0.18 * 100    (north 0 .. south 100)
export const NEIGHBORHOODS: Neighborhood[] = [
  { id: 'st-johns', name: 'St. Johns', quadrant: 'N', x: 18, y: 17, adjacent: ['kenton'], character: 'Peninsula town at the end of the bridge. Old main street, river workers, big back yards.' },
  { id: 'kenton', name: 'Kenton', quadrant: 'N', x: 39, y: 22, adjacent: ['st-johns', 'alberta', 'nw'], character: 'Small commercial strip, light industry along the slough, a lot of long-time residents.' },
  { id: 'cully', name: 'Cully', quadrant: 'NE', x: 72, y: 32, adjacent: ['alberta', 'hollywood', 'montavilla'], character: 'Large lots, unpaved streets, the most farmland left inside the city and the most languages spoken.' },
  { id: 'alberta', name: 'Alberta', quadrant: 'NE', x: 55, y: 34, adjacent: ['kenton', 'cully', 'hollywood', 'downtown'], character: 'Arts street, galleries, murals, rising rents, a history of displacement that people still talk about.' },
  { id: 'hollywood', name: 'Hollywood', quadrant: 'NE', x: 65, y: 46, adjacent: ['alberta', 'cully', 'montavilla', 'buckman'], character: 'Transit hub with a theatre, a farmers market and a lot of apartments.' },
  { id: 'montavilla', name: 'Montavilla', quadrant: 'SE', x: 79, y: 56, adjacent: ['cully', 'hollywood', 'buckman', 'foster-powell', 'lents'], character: 'Stark Street storefronts, a food co-op, bungalows, families who have been here forty years and families who arrived last spring.' },
  { id: 'buckman', name: 'Buckman', quadrant: 'SE', x: 54, y: 60, adjacent: ['hollywood', 'montavilla', 'downtown', 'sellwood', 'foster-powell'], character: 'Inner east side: old halls, workshops in converted garages, dense and walkable.' },
  { id: 'foster-powell', name: 'Foster-Powell', quadrant: 'SE', x: 71, y: 72, adjacent: ['montavilla', 'buckman', 'lents', 'sellwood'], character: 'Triangle between two arterials. Cheaper than inner Portland, changing fast, lots of young families.' },
  { id: 'lents', name: 'Lents', quadrant: 'SE', x: 86, y: 80, adjacent: ['montavilla', 'foster-powell'], character: 'Outer east side, a town centre that never quite got built, an international market, a lot of need and a lot of skill.' },
  { id: 'sellwood', name: 'Sellwood', quadrant: 'SE', x: 54, y: 86, adjacent: ['buckman', 'foster-powell'], character: 'River bluff, antique row, a wildlife refuge, older homeowners and new townhomes.' },
  { id: 'downtown', name: 'Old Town / Downtown', quadrant: 'SW', x: 42, y: 57, adjacent: ['alberta', 'buckman', 'nw'], character: 'Where the services are and where the city argues with itself about housing.' },
  { id: 'nw', name: 'Northwest', quadrant: 'NW', x: 32, y: 47, adjacent: ['downtown', 'kenton'], character: 'Industrial district turned apartments, with the hills behind it.' },
];

/** River path in map coordinates (south to north). */
export const LABEL_SIDE: Record<string, 'below' | 'above' | 'left' | 'right'> = {
  'st-johns': 'below', kenton: 'right', cully: 'right', alberta: 'left', hollywood: 'right', montavilla: 'below', buckman: 'below',
  'foster-powell': 'left', lents: 'below', sellwood: 'below', downtown: 'left', nw: 'above',
};

export const RIVER: [number, number][] = [
  [48, 100], [48, 94], [46, 80], [46, 70], [46, 60], [45, 50], [43, 40], [37, 31], [29, 25], [20, 16], [12, 9], [7, 0],
];
/** Columbia river along the northern edge. */
export const COLUMBIA: [number, number][] = [
  [10, 0], [25, 4], [45, 5], [65, 4], [85, 6], [100, 5],
];

export const ORGS: Org[] = [
  { id: 'org-hollow-oak', name: 'Hollow Oak Hall', neighborhoodId: 'montavilla', kind: 'church', mission: 'A neighbourhood church that opens its hall and kitchen to anyone feeding people.', tags: ['food', 'space', 'hall'] },
  { id: 'org-cully-commons', name: 'Cully Commons Co-op', neighborhoodId: 'cully', kind: 'coop', mission: 'Residents buying and holding land together so that neighbours are not priced out.', tags: ['housing', 'land', 'organizing'] },
  { id: 'org-eastside-tools', name: 'Eastside Tool Share', neighborhoodId: 'lents', kind: 'nonprofit', mission: 'Tools and know-how, lent for free, so that fixing things is cheaper than replacing them.', tags: ['repair', 'tools'] },
  { id: 'org-peninsula-makers', name: 'Peninsula Makers', neighborhoodId: 'st-johns', kind: 'collective', mission: 'A shared workshop and a monthly repair cafe on the peninsula.', tags: ['repair', 'making', 'tech'] },
  { id: 'org-lents-grown', name: 'Lents Grown Farm', neighborhoodId: 'lents', kind: 'business', mission: 'Two acres of vegetables and a farm stand that takes community credit.', tags: ['food', 'land'] },
  { id: 'org-alberta-sound', name: 'Alberta Sound Collective', neighborhoodId: 'alberta', kind: 'collective', mission: 'Musicians who teach, record and put on free shows in the neighbourhood.', tags: ['arts', 'music', 'learning'] },
  { id: 'org-foster-circle', name: 'Foster Family Circle', neighborhoodId: 'foster-powell', kind: 'nonprofit', mission: 'Parents organising shared childcare and after-school time.', tags: ['care', 'learning'] },
  { id: 'org-slough-stewards', name: 'Slough and Riverbank Stewards', neighborhoodId: 'sellwood', kind: 'nonprofit', mission: 'Volunteer crews restoring the banks of the Willamette and the Columbia Slough.', tags: ['land', 'wellness'] },
  { id: 'org-bridgetown-aid', name: 'Bridgetown Mutual Aid', neighborhoodId: 'buckman', kind: 'collective', mission: 'A dispatch network for rides, groceries, moving days and emergencies.', tags: ['mobility', 'food', 'care', 'organizing'] },
  { id: 'org-kenton-credit', name: 'Kenton Credit Circle', neighborhoodId: 'kenton', kind: 'coop', mission: 'A small lending circle and the beginnings of a community land trust.', tags: ['housing', 'organizing'] },
  { id: 'org-alder-clinic', name: 'Alder Street Clinic', neighborhoodId: 'downtown', kind: 'nonprofit', mission: 'Sliding-scale care, with a waiting room that doubles as a resource desk.', tags: ['wellness', 'care'] },
  { id: 'org-cacoon', name: 'CACOON Portland', neighborhoodId: 'buckman', kind: 'collective', mission: 'The Creative Action Center network itself: hosts listening sessions, keeps the resource storehouse, trains orchestrators.', tags: ['organizing', 'learning', 'arts'] },
];

export const SPACES: Space[] = [
  { id: 'sp-hollow-oak-kitchen', name: 'Hollow Oak kitchen and hall', neighborhoodId: 'montavilla', kind: 'kitchen', capacity: 90, hoursPerWeek: 30, ownerId: 'org-hollow-oak', tags: ['kitchen', 'hall', 'food'], story: 'A commercial kitchen built for church suppers, idle most weeknights.' },
  { id: 'sp-cully-house', name: 'The Cully house', neighborhoodId: 'cully', kind: 'house', capacity: 8, hoursPerWeek: 168, ownerId: 'org-cully-commons', tags: ['house', 'workshop', 'garden'], story: 'A five-bedroom farmhouse on a double lot, bought by the co-op before a developer could. Needs work before anyone moves in.' },
  { id: 'sp-lents-storefront', name: 'Foster Road storefront', neighborhoodId: 'lents', kind: 'storefront', capacity: 25, hoursPerWeek: 40, ownerId: 'org-eastside-tools', tags: ['storefront', 'tools'], story: 'An empty shop with roll-up doors and a back room full of donated tools nobody has catalogued.' },
  { id: 'sp-peninsula-shop', name: 'Peninsula workshop', neighborhoodId: 'st-johns', kind: 'workshop', capacity: 20, hoursPerWeek: 50, ownerId: 'org-peninsula-makers', tags: ['workshop', 'tools', 'repair'], story: 'A former auto shop with benches, a lathe and a lot of goodwill.' },
  { id: 'sp-lents-farm', name: 'Lents Grown fields', neighborhoodId: 'lents', kind: 'garden', capacity: 40, hoursPerWeek: 60, ownerId: 'org-lents-grown', tags: ['garden', 'food', 'land'], story: 'Rows of brassicas and a wash station. Always short of hands in September.' },
  { id: 'sp-alberta-studio', name: 'Alberta back-room studio', neighborhoodId: 'alberta', kind: 'studio', capacity: 14, hoursPerWeek: 35, ownerId: 'org-alberta-sound', tags: ['studio', 'music', 'arts'], story: 'Behind a print shop: drum kit, two keyboards, a mixing desk that mostly works.' },
  { id: 'sp-foster-hall', name: 'Foster-Powell community room', neighborhoodId: 'foster-powell', kind: 'hall', capacity: 35, hoursPerWeek: 45, ownerId: 'org-foster-circle', tags: ['hall', 'care', 'learning'], story: 'A bright room off a parking lot with a locked toy cupboard.' },
  { id: 'sp-sellwood-bank', name: 'Oaks Bottom riverbank', neighborhoodId: 'sellwood', kind: 'garden', capacity: 60, hoursPerWeek: 20, ownerId: 'org-slough-stewards', tags: ['land', 'outdoors'], story: 'A stretch of bank choked with blackberry and ivy, with herons watching.' },
  { id: 'sp-buckman-garage', name: 'Buckman dispatch garage', neighborhoodId: 'buckman', kind: 'workshop', capacity: 12, hoursPerWeek: 60, ownerId: 'org-bridgetown-aid', tags: ['workshop', 'mobility', 'storage'], story: 'Two cargo bikes, a van that starts most days, and a whiteboard of requests.' },
  { id: 'sp-kenton-office', name: 'Kenton Credit Circle office', neighborhoodId: 'kenton', kind: 'hall', capacity: 16, hoursPerWeek: 40, ownerId: 'org-kenton-credit', tags: ['hall', 'organizing'], story: 'A room above a hardware store with a long table and a map of every lot in the neighbourhood.' },
  { id: 'sp-alder-waiting', name: 'Alder Street resource desk', neighborhoodId: 'downtown', kind: 'clinic', capacity: 20, hoursPerWeek: 50, ownerId: 'org-alder-clinic', tags: ['clinic', 'care', 'wellness'], story: 'A waiting room where people also find out about housing, food and work.' },
  { id: 'sp-storehouse', name: 'The Storehouse', neighborhoodId: 'buckman', kind: 'storefront', capacity: 30, hoursPerWeek: 40, ownerId: 'org-cacoon', tags: ['storehouse', 'storage', 'organizing'], story: 'CACOON’s depot for shared goods, and the room where listening sessions happen on Thursday nights.' },
];

export interface ProjectSeed extends Omit<Project, 'requirements' | 'fundingRaised' | 'weeksActive' | 'producedTotal' | 'stage'> {
  requirements: Array<{ label: string; resource: Project['requirements'][number]['resource']; category: Category; tags: string[]; needed: number; unit: Project['requirements'][number]['unit']; preCommitted?: number }>;
  preFunded: number;
}

const wkEve: Schedule[] = ['weekday-eve'];
const wkEnd: Schedule[] = ['weekend'];
const wkDay: Schedule[] = ['weekday-day'];

export const PROJECT_SEEDS: ProjectSeed[] = [
  {
    id: 'pj-open-kitchen-montavilla',
    name: 'Open Kitchen: Montavilla',
    neighborhoodId: 'montavilla', orgId: 'org-hollow-oak', initiative: 'open-kitchen', category: 'food',
    summary: 'A weekly shared meal, cooked together, free to anyone who comes.',
    story: 'Open Kitchen started as a potluck in a back yard. The idea is simple: one night a week, a neighbourhood cooks for itself. The hall is offered. What is missing is hands, produce and a little money for staples. When it runs, the meal feeds about eighty people and the table is where the next projects get talked into existence.',
    spaceId: 'sp-hollow-oak-kitchen',
    fundingGoal: 600, output: { label: 'Meals shared', perWeek: 80, unit: 'meals', satisfies: 'food' },
    duration: 0, schedule: wkEve,
    requirements: [
      { label: 'Cooks and kitchen hands', resource: 'skill', category: 'food', tags: ['cooking', 'kitchen', 'hosting'], needed: 14, unit: 'hours/week', preCommitted: 8 },
      { label: 'Fresh produce', resource: 'item', category: 'food', tags: ['produce', 'vegetables', 'farm'], needed: 40, unit: 'items', preCommitted: 22 },
      { label: 'Set-up, clean-up, welcome', resource: 'time', category: 'organizing', tags: ['hosting', 'organizing', 'cleaning'], needed: 8, unit: 'hours/week', preCommitted: 4 },
    ],
    preFunded: 320,
  },
  {
    id: 'pj-haus-cully',
    name: 'HAUS: the Cully house',
    neighborhoodId: 'cully', orgId: 'org-cully-commons', initiative: 'haus', category: 'housing',
    summary: 'Turning a co-op owned farmhouse into shared living upstairs and a neighbourhood workshop downstairs.',
    story: 'HAUS is the proposal that houses can be more than housing. This one has five bedrooms, a barn and a garden gone wild. The plan: four affordable rooms, a workshop that the street can use, and a kitchen big enough for Open Kitchen when Hollow Oak is booked. It needs trades, paint, tools, and about nine thousand dollars the co-op does not have yet.',
    spaceId: 'sp-cully-house',
    fundingGoal: 9000, output: { label: 'Rooms and a workshop', perWeek: 4, unit: 'rooms', satisfies: 'housing' },
    duration: 10, schedule: ['weekend', 'weekday-day'],
    requirements: [
      { label: 'Carpentry and framing', resource: 'skill', category: 'repair', tags: ['carpentry', 'building', 'framing'], needed: 16, unit: 'hours/week', preCommitted: 4 },
      { label: 'Electrical and plumbing', resource: 'skill', category: 'repair', tags: ['electrical', 'plumbing', 'trades'], needed: 8, unit: 'hours/week', preCommitted: 0 },
      { label: 'Painting and finishing', resource: 'skill', category: 'repair', tags: ['painting', 'finishing', 'building'], needed: 12, unit: 'hours/week', preCommitted: 3 },
      { label: 'Tools and materials', resource: 'item', category: 'repair', tags: ['tools', 'lumber', 'materials'], needed: 30, unit: 'items', preCommitted: 9 },
    ],
    preFunded: 2100,
  },
  {
    id: 'pj-lents-tool-library',
    name: 'Lents Tool Library',
    neighborhoodId: 'lents', orgId: 'org-eastside-tools', initiative: 'commons', category: 'repair',
    summary: 'Open the storefront as a lending library for tools, with someone there to show you how.',
    story: 'The back room already has three hundred donated tools. What it lacks is a catalogue, shelving, and people to staff the counter on Saturdays. Once it opens, anyone in Lents can borrow a drill instead of buying one, and every borrowed drill is money that stays in the neighbourhood.',
    spaceId: 'sp-lents-storefront',
    fundingGoal: 1500, output: { label: 'Tools lent', perWeek: 45, unit: 'loans', satisfies: 'repair' },
    duration: 0, schedule: wkEnd,
    requirements: [
      { label: 'Counter volunteers', resource: 'time', category: 'repair', tags: ['hosting', 'organizing', 'tools'], needed: 12, unit: 'hours/week', preCommitted: 4 },
      { label: 'Cataloguing and shelving', resource: 'skill', category: 'tech', tags: ['organizing', 'data', 'carpentry'], needed: 10, unit: 'hours', preCommitted: 2 },
      { label: 'Tools in good condition', resource: 'item', category: 'repair', tags: ['tools'], needed: 60, unit: 'items', preCommitted: 38 },
    ],
    preFunded: 400,
  },
  {
    id: 'pj-repair-cafe-stjohns',
    name: 'St. Johns Repair Cafe',
    neighborhoodId: 'st-johns', orgId: 'org-peninsula-makers', initiative: 'commons', category: 'repair',
    summary: 'A monthly afternoon where people bring broken things and leave with working ones.',
    story: 'Lamps, bikes, jackets, toasters. Repair cafes work because fixing is social: you sit next to the person fixing your thing and learn. The workshop is ready. It needs repairers with a few specialities, spare parts, and someone to run the sign-in table.',
    spaceId: 'sp-peninsula-shop',
    fundingGoal: 300, output: { label: 'Things repaired', perWeek: 12, unit: 'repairs', satisfies: 'repair' },
    duration: 0, schedule: wkEnd,
    requirements: [
      { label: 'Repairers: electronics, bikes, textiles', resource: 'skill', category: 'repair', tags: ['electronics', 'bikes', 'sewing', 'repair'], needed: 10, unit: 'hours/week', preCommitted: 5 },
      { label: 'Spare parts and consumables', resource: 'item', category: 'repair', tags: ['parts', 'materials'], needed: 20, unit: 'items', preCommitted: 6 },
      { label: 'Welcome table', resource: 'time', category: 'organizing', tags: ['hosting', 'organizing'], needed: 3, unit: 'hours/week', preCommitted: 0 },
    ],
    preFunded: 120,
  },
  {
    id: 'pj-alberta-music-lab',
    name: 'Alberta Youth Music Lab',
    neighborhoodId: 'alberta', orgId: 'org-alberta-sound', initiative: 'cacoon', category: 'arts',
    summary: 'After-school music lessons and a recording hour, free, in the back-room studio.',
    story: 'The collective has the room and the gear. What it does not have is enough teachers to run three afternoons a week, instruments that students can take home, and money for strings, sticks and a second interface. Twenty kids on the waiting list.',
    spaceId: 'sp-alberta-studio',
    fundingGoal: 1200, output: { label: 'Student seats', perWeek: 24, unit: 'seats', satisfies: 'learning' },
    duration: 0, schedule: ['weekday-eve'],
    requirements: [
      { label: 'Music teachers and mentors', resource: 'skill', category: 'arts', tags: ['music', 'teaching', 'guitar', 'drums', 'piano', 'production'], needed: 12, unit: 'hours/week', preCommitted: 5 },
      { label: 'Instruments to lend', resource: 'item', category: 'arts', tags: ['instruments', 'music'], needed: 15, unit: 'items', preCommitted: 4 },
      { label: 'Recording and tech help', resource: 'skill', category: 'tech', tags: ['audio', 'production', 'tech'], needed: 4, unit: 'hours/week', preCommitted: 0 },
    ],
    preFunded: 350,
  },
  {
    id: 'pj-foster-childcare',
    name: 'Foster-Powell Childcare Co-op',
    neighborhoodId: 'foster-powell', orgId: 'org-foster-circle', initiative: 'commons', category: 'care',
    summary: 'Parents trading childcare hours in the community room, with a shared pool for insurance and snacks.',
    story: 'Six families already swap afternoons informally. Formalising it means more families can join, hours are tracked fairly, and nobody has to turn down a shift because of a pickup. The room is booked. The gap is caregivers, a first-aid trained lead, and the insurance deposit.',
    spaceId: 'sp-foster-hall',
    fundingGoal: 2200, output: { label: 'Care hours covered', perWeek: 60, unit: 'hours', satisfies: 'care' },
    duration: 0, schedule: ['weekday-day', 'weekday-eve'],
    requirements: [
      { label: 'Caregivers', resource: 'time', category: 'care', tags: ['childcare', 'care', 'teaching'], needed: 30, unit: 'hours/week', preCommitted: 14 },
      { label: 'First-aid trained lead', resource: 'skill', category: 'care', tags: ['first-aid', 'nursing', 'care'], needed: 4, unit: 'hours/week', preCommitted: 0 },
      { label: 'Toys, books, art supplies', resource: 'item', category: 'care', tags: ['toys', 'books', 'supplies'], needed: 25, unit: 'items', preCommitted: 11 },
    ],
    preFunded: 500,
  },
  {
    id: 'pj-sellwood-riverbank',
    name: 'Oaks Bottom riverbank restoration',
    neighborhoodId: 'sellwood', orgId: 'org-slough-stewards', initiative: 'commons', category: 'land',
    summary: 'Weekend work parties pulling ivy and planting natives along the bank.',
    story: 'Three hundred metres of bank. Blackberry out, willow and dogwood in. The stewards supply gloves and know-how; the project needs bodies on Saturdays, plant stock, and a truck for the green waste. Every work party ends with coffee on the bluff.',
    spaceId: 'sp-sellwood-bank',
    fundingGoal: 800, output: { label: 'Metres of bank restored', perWeek: 15, unit: 'metres', satisfies: 'land' },
    duration: 8, schedule: wkEnd,
    requirements: [
      { label: 'Work-party hands', resource: 'time', category: 'land', tags: ['outdoors', 'gardening', 'labour'], needed: 40, unit: 'hours/week', preCommitted: 18 },
      { label: 'Native plant stock', resource: 'item', category: 'land', tags: ['plants', 'garden', 'nursery'], needed: 120, unit: 'items', preCommitted: 30 },
      { label: 'Truck or trailer for green waste', resource: 'skill', category: 'mobility', tags: ['truck', 'driving', 'hauling'], needed: 4, unit: 'hours/week', preCommitted: 0 },
    ],
    preFunded: 260,
  },
  {
    id: 'pj-kenton-land-trust',
    name: 'Kenton land trust study',
    neighborhoodId: 'kenton', orgId: 'org-kenton-credit', initiative: 'cacoon', category: 'housing',
    summary: 'Six months of organising to see whether Kenton can hold its own land in trust.',
    story: 'The credit circle has watched three houses on one block get flipped. A community land trust would let the neighbourhood buy the next one. Before that it needs a feasibility study: an organiser, legal advice, a survey of residents, and the Thursday-night meetings where people decide if they want it.',
    spaceId: 'sp-kenton-office',
    fundingGoal: 4000, output: { label: 'Households surveyed', perWeek: 20, unit: 'households', satisfies: 'housing' },
    duration: 12, schedule: wkEve,
    requirements: [
      { label: 'Community organiser', resource: 'skill', category: 'organizing', tags: ['organizing', 'facilitation', 'outreach'], needed: 10, unit: 'hours/week', preCommitted: 3 },
      { label: 'Legal and finance advice', resource: 'skill', category: 'organizing', tags: ['legal', 'finance', 'accounting'], needed: 3, unit: 'hours/week', preCommitted: 0 },
      { label: 'Door-knockers and translators', resource: 'time', category: 'organizing', tags: ['outreach', 'languages', 'translation'], needed: 12, unit: 'hours/week', preCommitted: 2 },
    ],
    preFunded: 900,
  },
  {
    id: 'pj-bridgetown-rides',
    name: 'Bridgetown ride and grocery dispatch',
    neighborhoodId: 'buckman', orgId: 'org-bridgetown-aid', initiative: 'commons', category: 'mobility',
    summary: 'Drivers and cargo-bike riders on call for appointments, groceries and moving days.',
    story: 'The whiteboard in the garage fills up faster than the roster. Requests come from the clinic, from Open Kitchen regulars, from people who just heard. It needs drivers with a few hours a week, a working van, and a dispatcher two evenings.',
    spaceId: 'sp-buckman-garage',
    fundingGoal: 1000, output: { label: 'Trips covered', perWeek: 35, unit: 'trips', satisfies: 'mobility' },
    duration: 0, schedule: ['weekday-day', 'weekday-eve', 'weekend'],
    requirements: [
      { label: 'Drivers and riders', resource: 'skill', category: 'mobility', tags: ['driving', 'cycling', 'hauling'], needed: 20, unit: 'hours/week', preCommitted: 11 },
      { label: 'Dispatcher', resource: 'time', category: 'organizing', tags: ['organizing', 'phone', 'coordination'], needed: 6, unit: 'hours/week', preCommitted: 2 },
      { label: 'Van repairs', resource: 'skill', category: 'repair', tags: ['mechanic', 'auto', 'repair'], needed: 6, unit: 'hours', preCommitted: 0 },
    ],
    preFunded: 300,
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
  organizing: 'Organising',
};

export const SCHEDULE_LABEL: Record<Schedule, string> = {
  'weekday-day': 'Weekdays, daytime',
  'weekday-eve': 'Weekday evenings',
  weekend: 'Weekends',
};

/** Skills a player can choose from. Grouped for the arrival flow. */
export const SKILL_GROUPS: Array<{ label: string; skills: string[] }> = [
  { label: 'Hands and trades', skills: ['carpentry', 'painting', 'electrical', 'plumbing', 'mechanic', 'bikes', 'sewing', 'gardening'] },
  { label: 'Food and care', skills: ['cooking', 'childcare', 'first-aid', 'nursing', 'hosting'] },
  { label: 'Music and arts', skills: ['music', 'guitar', 'piano', 'drums', 'production', 'audio', 'drawing', 'photography'] },
  { label: 'Organising and knowledge', skills: ['organizing', 'facilitation', 'teaching', 'translation', 'legal', 'accounting', 'data', 'web'] },
  { label: 'Moving things', skills: ['driving', 'cycling', 'truck', 'hauling'] },
];

export const INTEREST_OPTIONS = ['food', 'housing', 'repair', 'care', 'learning', 'arts', 'land', 'tech', 'mobility', 'wellness', 'organizing'] as Category[];
