// Builds the initial world from a seed. Curated places and projects, generated people.

import type { World, Person, Posting, Project, Requirement, CommunityEvent, Schedule, BudgetBand, Category, Unit, ResourceKind } from '../types.ts';
import { makeRng } from '../rng.ts';
import { NEIGHBORHOODS, ORGS, SPACES, PROJECT_SEEDS } from './portland.ts';

const FIRST = [
  'Amara', 'Luis', 'Priya', 'Theo', 'Rosa', 'Dmitri', 'Hana', 'Marcus', 'Yuki', 'Nadia', 'Owen', 'Fatima', 'Jonah', 'Ingrid', 'Kofi', 'Leila',
  'Mateo', 'Sigrid', 'Tomas', 'Adaeze', 'Beatriz', 'Caleb', 'Dao', 'Esme', 'Farid', 'Greta', 'Hugo', 'Imani', 'Jules', 'Kenji', 'Lourdes', 'Milo',
  'Noor', 'Oksana', 'Paulo', 'Quinn', 'Rafael', 'Sunny', 'Tariq', 'Uma', 'Vera', 'Wendell', 'Ximena', 'Yara', 'Zeke', 'Abel', 'Bettina', 'Cyrus',
  'Delphine', 'Efren', 'Flora', 'Gideon', 'Harriet', 'Isaac', 'June', 'Kwame', 'Linnea', 'Moussa', 'Nell', 'Otis', 'Pilar', 'Ravi', 'Soledad', 'Tova',
];
const LAST = [
  'Okafor', 'Reyes', 'Nakamura', 'Lindqvist', 'Haddad', 'Brennan', 'Castillo', 'Petrov', 'Mensah', 'Whitlock', 'Duran', 'Kowalski', 'Abara', 'Tran',
  'Moreno', 'Halvorsen', 'Osei', 'Delgado', 'Ferreira', 'Sato', 'Novak', 'Amari', 'Bergstrom', 'Quispe', 'Iyer', 'Lavoie', 'Nguyen', 'Oyelaran',
  'Park', 'Rasmussen', 'Sandoval', 'Takahashi', 'Umar', 'Varga', 'Walsh', 'Yilmaz', 'Zamora', 'Achebe', 'Bianchi', 'Cho',
];

interface Archetype {
  skills: string[];
  interests: Category[];
  bio: string;
  hours: [number, number];
  budget: BudgetBand[];
  schedule: Schedule[][];
}

// People are generated from archetypes drawn from the 2018 user list: musicians,
// a bartender, a real estate agent, a retired couple, artists, organisers, tradespeople.
const ARCHETYPES: Archetype[] = [
  { skills: ['carpentry', 'framing', 'building'], interests: ['housing', 'repair'], bio: 'Carpenter, mostly remodels. Keeps a trailer of offcuts that always finds a use.', hours: [3, 8], budget: ['modest'], schedule: [['weekend'], ['weekday-eve', 'weekend']] },
  { skills: ['electrical', 'trades'], interests: ['housing', 'repair', 'tech'], bio: 'Licensed electrician. Will trade an evening of wiring for almost any home-cooked meal.', hours: [2, 5], budget: ['comfortable'], schedule: [['weekday-eve']] },
  { skills: ['plumbing', 'trades', 'repair'], interests: ['housing', 'repair'], bio: 'Semi-retired plumber who misses having apprentices.', hours: [4, 10], budget: ['modest'], schedule: [['weekday-day'], ['weekday-day', 'weekend']] },
  { skills: ['painting', 'finishing', 'drawing'], interests: ['arts', 'housing'], bio: 'House painter by day, muralist when there is a wall going.', hours: [4, 8], budget: ['tight'], schedule: [['weekend'], ['weekday-eve']] },
  { skills: ['cooking', 'kitchen', 'hosting'], interests: ['food', 'care'], bio: 'Ran a food cart for six years. Can feed a hundred people out of a church kitchen without blinking.', hours: [4, 10], budget: ['tight', 'modest'], schedule: [['weekday-eve'], ['weekday-eve', 'weekend']] },
  { skills: ['cooking', 'produce', 'gardening'], interests: ['food', 'land'], bio: 'Grows more than one household can eat and would rather give it away than compost it.', hours: [3, 6], budget: ['modest'], schedule: [['weekday-day'], ['weekend']] },
  { skills: ['music', 'guitar', 'teaching'], interests: ['arts', 'learning'], bio: 'Bartender four nights a week, guitarist the rest. Wants music to be the main thing.', hours: [3, 6], budget: ['tight'], schedule: [['weekday-day'], ['weekday-day', 'weekend']] },
  { skills: ['music', 'piano', 'teaching', 'production'], interests: ['arts', 'learning', 'tech'], bio: 'Piano teacher and home producer with a spare keyboard and a lot of patience.', hours: [4, 8], budget: ['modest'], schedule: [['weekday-eve']] },
  { skills: ['music', 'drums', 'audio', 'production'], interests: ['arts', 'tech'], bio: 'Drummer who also runs sound for free shows. Owns too many cables.', hours: [2, 6], budget: ['tight'], schedule: [['weekend'], ['weekday-eve', 'weekend']] },
  { skills: ['childcare', 'care', 'teaching'], interests: ['care', 'learning'], bio: 'Parent of two, former preschool teacher. Already swaps afternoons with three families.', hours: [4, 10], budget: ['tight', 'modest'], schedule: [['weekday-day'], ['weekday-day', 'weekday-eve']] },
  { skills: ['first-aid', 'nursing', 'care'], interests: ['wellness', 'care'], bio: 'Night-shift nurse. Free in the daytime and good in a crisis.', hours: [2, 5], budget: ['modest', 'comfortable'], schedule: [['weekday-day']] },
  { skills: ['organizing', 'facilitation', 'outreach'], interests: ['organizing', 'housing'], bio: 'Spent a decade organising tenants. Knows every landlord on the east side by first name.', hours: [5, 12], budget: ['tight', 'modest'], schedule: [['weekday-eve'], ['weekday-eve', 'weekend']] },
  { skills: ['legal', 'finance', 'accounting'], interests: ['organizing', 'housing'], bio: 'Real estate agent who would rather help neighbours keep houses than sell them.', hours: [1, 4], budget: ['comfortable'], schedule: [['weekday-eve']] },
  { skills: ['translation', 'languages', 'outreach'], interests: ['organizing', 'care', 'learning'], bio: 'Speaks four languages and gets asked to translate at every meeting. Would like to be asked properly.', hours: [3, 6], budget: ['tight'], schedule: [['weekday-eve'], ['weekend']] },
  { skills: ['data', 'web', 'tech', 'organizing'], interests: ['tech', 'learning', 'repair'], bio: 'Builds spreadsheets for nonprofits and small databases for fun.', hours: [3, 8], budget: ['modest', 'comfortable'], schedule: [['weekday-eve'], ['weekend']] },
  { skills: ['electronics', 'repair', 'tech'], interests: ['repair', 'tech'], bio: 'Fixes radios, amps and anything with a circuit board. Keeps a box of salvaged parts.', hours: [3, 6], budget: ['modest'], schedule: [['weekend']] },
  { skills: ['bikes', 'repair', 'cycling'], interests: ['repair', 'mobility'], bio: 'Bike mechanic. Rides a cargo bike that has moved three households.', hours: [4, 8], budget: ['tight'], schedule: [['weekend'], ['weekday-eve', 'weekend']] },
  { skills: ['sewing', 'repair', 'textiles'], interests: ['repair', 'arts'], bio: 'Tailor with a shop the size of a closet. Mends anything for a story.', hours: [2, 5], budget: ['tight', 'modest'], schedule: [['weekday-day'], ['weekend']] },
  { skills: ['driving', 'truck', 'hauling'], interests: ['mobility', 'land'], bio: 'Owns a pickup and a trailer, which in Portland makes you everyone’s friend.', hours: [2, 6], budget: ['modest'], schedule: [['weekend'], ['weekday-day', 'weekend']] },
  { skills: ['driving', 'coordination', 'phone'], interests: ['mobility', 'care'], bio: 'Retired dispatcher. Still answers the phone on the second ring.', hours: [6, 12], budget: ['modest'], schedule: [['weekday-day'], ['weekday-day', 'weekday-eve']] },
  { skills: ['mechanic', 'auto', 'repair'], interests: ['repair', 'mobility'], bio: 'Keeps a van alive that should have died in 2015.', hours: [2, 5], budget: ['modest'], schedule: [['weekend']] },
  { skills: ['gardening', 'plants', 'outdoors', 'labour'], interests: ['land', 'food'], bio: 'Master gardener with a nursery of natives started from cuttings.', hours: [4, 10], budget: ['modest'], schedule: [['weekend'], ['weekday-day', 'weekend']] },
  { skills: ['outdoors', 'labour', 'hosting'], interests: ['land', 'wellness'], bio: 'Shows up to every work party with a thermos and stays to the end.', hours: [4, 8], budget: ['tight', 'modest'], schedule: [['weekend']] },
  { skills: ['photography', 'drawing', 'web'], interests: ['arts', 'organizing'], bio: 'Visual artist. Documents what the neighbourhood does so it is not forgotten.', hours: [2, 6], budget: ['tight'], schedule: [['weekday-eve'], ['weekend']] },
  { skills: ['hosting', 'organizing', 'cleaning'], interests: ['food', 'organizing'], bio: 'Retired couple’s better half. Sets up chairs before anyone asks.', hours: [4, 10], budget: ['tight'], schedule: [['weekday-day'], ['weekday-day', 'weekday-eve']] },
  { skills: ['teaching', 'facilitation', 'music'], interests: ['learning', 'arts', 'organizing'], bio: 'Project coordinator at the university, musician on weekends, wants to build community wherever they land.', hours: [3, 6], budget: ['modest', 'comfortable'], schedule: [['weekday-eve'], ['weekend']] },
];

/** Need postings that simulated people may hold. Paired with offers so the board has real matches. */
const NEED_TEMPLATES: Array<{ category: Category; resource: ResourceKind; tags: string[]; title: string; detail: string; unit: Unit; qty: [number, number]; budget: [number, number]; schedule?: Schedule[] }> = [
  { category: 'repair', resource: 'skill', tags: ['carpentry', 'building'], title: 'Help rebuilding a back porch', detail: 'The boards are rotten and the steps are a hazard. I have lumber, I need hands that know what they are doing.', unit: 'hours', qty: [4, 10], budget: [0, 150] },
  { category: 'repair', resource: 'skill', tags: ['electrical', 'trades'], title: 'Two outlets and a light that trips the breaker', detail: 'Old house, old wiring. Small job for someone who knows.', unit: 'hours', qty: [2, 4], budget: [40, 120] },
  { category: 'repair', resource: 'skill', tags: ['bikes', 'repair'], title: 'Kids’ bikes need tuning before school starts', detail: 'Three bikes, flat tyres, one bent wheel.', unit: 'hours', qty: [2, 3], budget: [0, 40] },
  { category: 'food', resource: 'item', tags: ['produce', 'vegetables'], title: 'Vegetables for a household of five', detail: 'Stretching a tight month. Happy to trade sewing or child-minding.', unit: 'items', qty: [10, 20], budget: [0, 20] },
  { category: 'care', resource: 'time', tags: ['childcare', 'care'], title: 'After-school cover on Tuesdays and Thursdays', detail: 'Two kids, eight and ten, from three until six.', unit: 'hours/week', qty: [4, 6], budget: [0, 60], schedule: ['weekday-day'] },
  { category: 'learning', resource: 'skill', tags: ['music', 'guitar', 'teaching'], title: 'Guitar lessons for a teenager', detail: 'She has the guitar and the stubbornness. Needs someone patient.', unit: 'hours/week', qty: [1, 2], budget: [0, 40], schedule: ['weekday-eve', 'weekend'] },
  { category: 'learning', resource: 'skill', tags: ['web', 'data', 'tech'], title: 'A simple website for a sewing business', detail: 'Three pages and a way for people to find me. I can pay in alterations.', unit: 'hours', qty: [4, 8], budget: [0, 200] },
  { category: 'mobility', resource: 'skill', tags: ['driving', 'truck', 'hauling'], title: 'Moving a sofa and two bookcases across town', detail: 'Saturday morning, St. Johns to Lents.', unit: 'hours', qty: [2, 3], budget: [20, 60], schedule: ['weekend'] },
  { category: 'mobility', resource: 'skill', tags: ['driving'], title: 'Rides to dialysis three mornings a week', detail: 'Downtown clinic, early. The bus takes ninety minutes each way.', unit: 'hours/week', qty: [4, 6], budget: [0, 50], schedule: ['weekday-day'] },
  { category: 'housing', resource: 'space', tags: ['room', 'housing'], title: 'A room for a retired couple on a fixed income', detail: 'Quiet, clean, good references from the last fifteen years, but a credit history that scares landlords.', unit: 'rooms', qty: [1, 1], budget: [600, 900] },
  { category: 'wellness', resource: 'skill', tags: ['massage', 'wellness'], title: 'Massage for a bad back, within a tight budget', detail: 'Weekday evenings, east side, trade possible.', unit: 'hours', qty: [1, 2], budget: [0, 50], schedule: ['weekday-eve'] },
  { category: 'organizing', resource: 'skill', tags: ['translation', 'languages'], title: 'Translation at a tenants’ meeting', detail: 'Spanish and Vietnamese, one evening, maybe monthly.', unit: 'hours', qty: [2, 3], budget: [0, 60], schedule: ['weekday-eve'] },
  { category: 'arts', resource: 'item', tags: ['instruments', 'music'], title: 'A keyboard for a kid who practises on a paper piano', detail: 'Anything with weighted keys. Will collect.', unit: 'items', qty: [1, 1], budget: [0, 100] },
  { category: 'repair', resource: 'item', tags: ['tools'], title: 'Borrow a tile saw for a weekend', detail: 'Bathroom floor. Will return it cleaner than I found it.', unit: 'items', qty: [1, 1], budget: [0, 30], schedule: ['weekend'] },
  { category: 'land', resource: 'item', tags: ['plants', 'garden'], title: 'Starts for a new community garden bed', detail: 'Kale, chard, anything that will survive a beginner.', unit: 'items', qty: [10, 25], budget: [0, 30] },
];

const OFFER_TEMPLATES: Array<{ category: Category; resource: ResourceKind; tags: string[]; title: string; detail: string; unit: Unit; qty: [number, number]; price: [number, number]; schedule?: Schedule[] }> = [
  { category: 'food', resource: 'item', tags: ['produce', 'vegetables', 'farm'], title: 'Weekly surplus vegetables', detail: 'Whatever is coming up faster than we can sell it. Boxes on the porch, take one.', unit: 'items', qty: [15, 30], price: [0, 0] },
  { category: 'repair', resource: 'item', tags: ['tools'], title: 'Tools to lend: saws, drills, a tile saw', detail: 'In the garage. Text first, return sharp.', unit: 'items', qty: [5, 12], price: [0, 0] },
  { category: 'arts', resource: 'item', tags: ['instruments', 'music'], title: 'A spare keyboard and two student guitars', detail: 'Gathering dust. Should be making noise somewhere.', unit: 'items', qty: [2, 3], price: [0, 0] },
  { category: 'repair', resource: 'skill', tags: ['carpentry', 'building'], title: 'Weekend carpentry', detail: 'Decks, steps, shelves. Trade for food, music lessons or a fair hourly.', unit: 'hours', qty: [4, 8], price: [0, 35], schedule: ['weekend'] },
  { category: 'repair', resource: 'skill', tags: ['electrical', 'trades'], title: 'Small electrical jobs, evenings', detail: 'Outlets, fixtures, fan installs. Not a full rewire.', unit: 'hours', qty: [2, 4], price: [0, 45], schedule: ['weekday-eve'] },
  { category: 'care', resource: 'time', tags: ['childcare', 'care'], title: 'Afternoon childcare swap', detail: 'I have two, there is room for two more. Looking to trade days.', unit: 'hours/week', qty: [4, 8], price: [0, 0], schedule: ['weekday-day'] },
  { category: 'learning', resource: 'skill', tags: ['music', 'guitar', 'piano', 'teaching'], title: 'Music lessons, sliding scale', detail: 'Guitar or piano, any age. Pay what you can, or trade.', unit: 'hours/week', qty: [2, 4], price: [0, 30], schedule: ['weekday-eve', 'weekend'] },
  { category: 'mobility', resource: 'skill', tags: ['driving', 'truck', 'hauling'], title: 'Pickup and trailer, Saturdays', detail: 'Moves, dump runs, plant pickups. Gas money welcome.', unit: 'hours', qty: [3, 6], price: [0, 20], schedule: ['weekend'] },
  { category: 'mobility', resource: 'skill', tags: ['driving'], title: 'Weekday morning rides', detail: 'I drive my mother to the clinic anyway. Room for one more.', unit: 'hours/week', qty: [3, 5], price: [0, 0], schedule: ['weekday-day'] },
  { category: 'learning', resource: 'skill', tags: ['web', 'data', 'tech'], title: 'Simple websites and spreadsheets', detail: 'For neighbours and small businesses. Trade preferred.', unit: 'hours', qty: [4, 8], price: [0, 40] },
  { category: 'wellness', resource: 'skill', tags: ['massage', 'wellness'], title: 'Massage, east side, evenings', detail: 'Licensed. Sliding scale for neighbours.', unit: 'hours', qty: [2, 4], price: [30, 60], schedule: ['weekday-eve'] },
  { category: 'organizing', resource: 'skill', tags: ['translation', 'languages'], title: 'Interpretation: Spanish, Vietnamese, Somali', detail: 'Meetings, forms, appointments.', unit: 'hours', qty: [2, 4], price: [0, 30] },
  { category: 'housing', resource: 'space', tags: ['room', 'housing'], title: 'A room in a shared house, Cully', detail: 'Big house, four of us, we would rather choose a neighbour than a stranger from an app.', unit: 'rooms', qty: [1, 1], price: [650, 750] },
  { category: 'land', resource: 'item', tags: ['plants', 'garden', 'nursery'], title: 'Native plant starts, by the flat', detail: 'Willow, dogwood, snowberry. Free for restoration projects.', unit: 'items', qty: [20, 40], price: [0, 0] },
  { category: 'repair', resource: 'skill', tags: ['sewing', 'repair', 'textiles'], title: 'Mending and alterations', detail: 'Zips, hems, patches. Bring it by the shop.', unit: 'hours', qty: [2, 4], price: [0, 25] },
];

export function generateWorld(seed: number): World {
  const rng = makeRng(seed);
  let counter = 1;
  const id = (p: string) => `${p}-${(counter++).toString(36)}`;

  // People -----------------------------------------------------------------
  const firsts = rng.shuffle(FIRST);
  const lasts = rng.shuffle(LAST);
  const people: Person[] = [];
  const peoplePerHood = 5;
  let nameIx = 0;
  const usedArch = rng.shuffle(ARCHETYPES);
  for (const hood of NEIGHBORHOODS) {
    for (let i = 0; i < peoplePerHood; i++) {
      const arch = usedArch[(nameIx + i * 7) % usedArch.length];
      const name = `${firsts[nameIx % firsts.length]} ${lasts[(nameIx * 3) % lasts.length]}`;
      nameIx++;
      const person: Person = {
        id: id('p'),
        name,
        neighborhoodId: hood.id,
        bio: arch.bio,
        skills: arch.skills.slice(),
        interests: arch.interests.slice(),
        schedule: rng.pick(arch.schedule).slice(),
        hoursPerWeek: rng.int(arch.hours[0], arch.hours[1]),
        budget: rng.pick(arch.budget),
      };
      // Some people belong to the org in their neighbourhood.
      const org = ORGS.find((o) => o.neighborhoodId === hood.id);
      if (org && rng.chance(0.35)) person.orgId = org.id;
      people.push(person);
    }
  }

  // Projects ----------------------------------------------------------------
  const projects: Project[] = PROJECT_SEEDS.map((s) => {
    const requirements: Requirement[] = s.requirements.map((r) => {
      const pre = r.preCommitted ?? 0;
      // Attribute pre-committed amounts to a few local people with matching skills.
      const locals = people.filter((p) => p.neighborhoodId === s.neighborhoodId || NEIGHBORHOODS.find((n) => n.id === s.neighborhoodId)!.adjacent.includes(p.neighborhoodId));
      const fits = locals.filter((p) => p.skills.some((sk) => r.tags.includes(sk)));
      const contributors = rng.sample(fits.length ? fits : locals, pre > 0 ? Math.min(3, Math.max(1, Math.round(pre / 4))) : 0).map((p) => p.id);
      return { id: id('rq'), label: r.label, resource: r.resource, category: r.category, tags: r.tags, needed: r.needed, unit: r.unit, committed: pre, contributors };
    });
    const { requirements: _r, preFunded, ...rest } = s;
    return { ...rest, requirements, fundingRaised: preFunded, weeksActive: 0, producedTotal: 0, stage: 'proposed' } as Project;
  });

  // Postings ------------------------------------------------------------------
  const postings: Posting[] = [];
  const shuffledPeople = rng.shuffle(people);
  // Needs: about a third of people hold a need.
  NEED_TEMPLATES.forEach((t, i) => {
    const owner = shuffledPeople[i % shuffledPeople.length];
    postings.push({
      id: id('n'), kind: 'need', ownerId: owner.id, ownerType: 'person', resource: t.resource, category: t.category, tags: t.tags,
      title: t.title, detail: t.detail, quantity: rng.int(t.qty[0], t.qty[1]), unit: t.unit, neighborhoodId: owner.neighborhoodId,
      schedule: t.schedule ?? owner.schedule, price: rng.int(t.budget[0], t.budget[1]), status: 'open', createdWeek: -rng.int(0, 3),
    });
  });
  // Offers: another third hold an offer, aligned loosely with their skills when possible.
  OFFER_TEMPLATES.forEach((t, i) => {
    const fit = shuffledPeople.find((p) => p.skills.some((s) => t.tags.includes(s)) && !postings.some((q) => q.ownerId === p.id));
    const owner = fit ?? shuffledPeople[(i * 5 + 7) % shuffledPeople.length];
    postings.push({
      id: id('o'), kind: 'offer', ownerId: owner.id, ownerType: 'person', resource: t.resource, category: t.category, tags: t.tags,
      title: t.title, detail: t.detail, quantity: rng.int(t.qty[0], t.qty[1]), unit: t.unit, neighborhoodId: owner.neighborhoodId,
      schedule: t.schedule ?? owner.schedule, price: rng.int(t.price[0], t.price[1]), status: 'open', createdWeek: -rng.int(0, 3),
    });
  });
  // Org offers (space, produce, tools).
  postings.push(
    { id: id('o'), kind: 'offer', ownerId: 'org-lents-grown', ownerType: 'org', resource: 'item', category: 'food', tags: ['produce', 'vegetables', 'farm'], title: 'Second-grade produce for community meals', detail: 'Blemished but perfect. Thirty to fifty pounds a week in season.', quantity: 40, unit: 'items', neighborhoodId: 'lents', price: 0, status: 'open', createdWeek: -2 },
    { id: id('o'), kind: 'offer', ownerId: 'org-hollow-oak', ownerType: 'org', resource: 'space', category: 'food', tags: ['kitchen', 'hall', 'space'], title: 'Hall and kitchen, weeknights', detail: 'Free for anything that feeds or gathers the neighbourhood.', quantity: 20, unit: 'hours', neighborhoodId: 'montavilla', price: 0, status: 'open', createdWeek: -3, schedule: ['weekday-eve'] },
    { id: id('o'), kind: 'offer', ownerId: 'org-cacoon', ownerType: 'org', resource: 'item', category: 'organizing', tags: ['storage', 'tables', 'chairs', 'supplies'], title: 'Folding tables, chairs and a PA from the Storehouse', detail: 'For any community event. Sign them out on Thursday night.', quantity: 12, unit: 'items', neighborhoodId: 'buckman', price: 0, status: 'open', createdWeek: -1 },
  );

  // Events -------------------------------------------------------------------
  const events: CommunityEvent[] = [
    { id: id('ev'), name: 'Listening session: what does your block need?', kind: 'listening-session', spaceId: 'sp-storehouse', hostId: 'org-cacoon', week: 0, schedule: 'weekday-eve', capacity: 30, attendees: rng.sample(people, 9).map((p) => p.id), tags: ['organizing', 'learning'], detail: 'An orchestrator hosts. Everyone says one thing they have and one thing they need. Blue takes notes. Most projects on this map started in this room.' },
    { id: id('ev'), name: 'Open Kitchen night', kind: 'open-kitchen', spaceId: 'sp-hollow-oak-kitchen', hostId: 'org-hollow-oak', projectId: 'pj-open-kitchen-montavilla', week: 0, schedule: 'weekday-eve', capacity: 90, attendees: rng.sample(people, 14).map((p) => p.id), tags: ['food', 'hosting'], detail: 'Cooking from five, eating from seven. Bring a cutting board if you have one.' },
    { id: id('ev'), name: 'Repair Cafe', kind: 'repair-cafe', spaceId: 'sp-peninsula-shop', hostId: 'org-peninsula-makers', projectId: 'pj-repair-cafe-stjohns', week: 1, schedule: 'weekend', capacity: 40, attendees: rng.sample(people, 6).map((p) => p.id), tags: ['repair'], detail: 'Bring the broken thing. Stay while it gets fixed.' },
    { id: id('ev'), name: 'Riverbank work party', kind: 'work-party', spaceId: 'sp-sellwood-bank', hostId: 'org-slough-stewards', projectId: 'pj-sellwood-riverbank', week: 1, schedule: 'weekend', capacity: 60, attendees: rng.sample(people, 11).map((p) => p.id), tags: ['land', 'outdoors'], detail: 'Gloves provided. Nine to noon, coffee after.' },
    { id: id('ev'), name: 'Cooperative finance workshop', kind: 'workshop', spaceId: 'sp-kenton-office', hostId: 'org-kenton-credit', projectId: 'pj-kenton-land-trust', week: 2, schedule: 'weekday-eve', capacity: 16, attendees: rng.sample(people, 5).map((p) => p.id), tags: ['learning', 'housing', 'organizing'], detail: 'How a land trust works, with the numbers for one actual block.' },
    { id: id('ev'), name: 'Studio open hour', kind: 'workshop', spaceId: 'sp-alberta-studio', hostId: 'org-alberta-sound', projectId: 'pj-alberta-music-lab', week: 2, schedule: 'weekday-eve', capacity: 14, attendees: rng.sample(people, 4).map((p) => p.id), tags: ['arts', 'music', 'learning'], detail: 'Meet the teachers, try the gear, sign a kid up.' },
  ];

  const world: World = {
    seed,
    week: 0,
    neighborhoods: NEIGHBORHOODS,
    spaces: SPACES,
    orgs: ORGS,
    people,
    postings,
    projects,
    commitments: [],
    ledger: [],
    events,
    log: [],
    counter,
  };

  // Settle initial stages from the pre-committed numbers.
  for (const p of world.projects) p.stage = stageFor(p);
  return world;
}

// Readiness and stage are shared with the engine. Kept here so generation can call them without a cycle.
import { A } from '../assumptions.ts';

export function readiness(p: Project): number {
  const reqShare = p.requirements.length
    ? p.requirements.reduce((s, r) => s + Math.min(1, r.committed / Math.max(1, r.needed)), 0) / p.requirements.length
    : 1;
  const fundShare = p.fundingGoal > 0 ? Math.min(1, p.fundingRaised / p.fundingGoal) : 1;
  const spaceShare = p.spaceId ? 1 : 0;
  const w = 1 - A.fundingWeight - A.spaceWeight;
  return Math.round((reqShare * w + fundShare * A.fundingWeight + spaceShare * A.spaceWeight) * 1000) / 1000;
}

export function stageFor(p: Project): Project['stage'] {
  if (p.stage === 'delivered') return 'delivered';
  if (p.stage === 'active') return 'active';
  const r = readiness(p);
  if (r >= A.readyThreshold) return 'ready';
  if (r >= 0.3) return 'organizing';
  return 'proposed';
}
