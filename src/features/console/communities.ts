// The ten communities of the network, from the 2025 console: where each is, what it is working on,
// and which of its pods could take up what a place in Portland has learned.
export interface Community {
  id: string;
  name: string;
  city: string;
  /** Latitude and longitude. */
  at: readonly [number, number];
  since: number;
  line: string;
  /** What its pods are about. */
  focus: readonly string[];
  /** The place in Portland that it can learn the most from, and which of its own pods would. */
  learns: { from: string; pod: string } | null;
}

export const COMMUNITIES: readonly Community[] = [
  {
    id: 'portland',
    name: 'Restore the Village',
    city: 'Portland, Oregon',
    at: [45.52, -122.66],
    since: 2023,
    line: 'A thriving cooperative community focused on regenerative agriculture, local food systems and sustainable living practices.',
    focus: ['Food', 'Repair', 'Care', 'Housing', 'Learning'],
    learns: null,
  },
  {
    id: 'seattle',
    name: 'East Side Collective',
    city: 'Seattle, Washington',
    at: [47.61, -122.33],
    since: 2023,
    line: 'An emerging urban cooperative building solidarity economics and mutual aid networks across Seattle’s east side.',
    focus: ['Housing', 'Digital work', 'Mutual aid', 'Land', 'Finance'],
    learns: { from: 'pj-haus-kenton', pod: 'Housing Action' },
  },
  {
    id: 'san-francisco',
    name: 'Bay Area Commons',
    city: 'San Francisco, California',
    at: [37.77, -122.42],
    since: 2022,
    line: 'The largest cooperative network in the Bay Area, focusing on affordable housing, community ownership and sustainable urban development.',
    focus: ['Housing', 'Energy', 'Food', 'Labor', 'Finance', 'Care'],
    learns: { from: 'pj-foster-childcare', pod: 'Care Network' },
  },
  {
    id: 'phoenix',
    name: 'Desert Bloom Co-op',
    city: 'Phoenix, Arizona',
    at: [33.45, -112.07],
    since: 2024,
    line: 'Water conservation, desert-appropriate food systems and climate-resilient community infrastructure.',
    focus: ['Water', 'Food', 'Energy', 'Indigenous knowledge'],
    learns: { from: 'pj-sellwood-riverbank', pod: 'Water Stewards' },
  },
  {
    id: 'denver',
    name: 'Mile High Unity',
    city: 'Denver, Colorado',
    at: [39.74, -104.99],
    since: 2023,
    line: 'Mountain resilience, urban agriculture and climate action, joined into a thriving local economy.',
    focus: ['Climate', 'Food', 'Energy', 'Labor', 'Housing', 'Tools'],
    learns: { from: 'pj-lents-tool-library', pod: 'Tool Share' },
  },
  {
    id: 'minneapolis',
    name: 'Twin Cities Synergy',
    city: 'Minneapolis, Minnesota',
    at: [44.98, -93.27],
    since: 2023,
    line: 'Bridging Minneapolis and St. Paul with racial justice, worker ownership and community control.',
    focus: ['Finance', 'Labor', 'Food', 'Housing', 'Banking', 'Culture'],
    learns: { from: 'pj-open-kitchen-montavilla', pod: 'Food Access' },
  },
  {
    id: 'chicago',
    name: 'Great Lakes Alliance',
    city: 'Chicago, Illinois',
    at: [41.88, -87.63],
    since: 2022,
    line: 'Neighborhood resilience through democratic ownership and community control of resources.',
    focus: ['Organizing', 'Labor', 'Finance', 'Housing', 'Food', 'Health'],
    learns: { from: 'pj-storehouse', pod: 'Food Network' },
  },
  {
    id: 'kansas-city',
    name: 'Heartland Hub',
    city: 'Kansas City, Missouri',
    at: [39.1, -94.58],
    since: 2024,
    line: 'Rural and urban solidarity through cooperative agriculture, local manufacturing and regional economic networks.',
    focus: ['Farming', 'Making', 'Food processing', 'Logistics'],
    learns: { from: 'pj-bridgetown-rides', pod: 'Logistics Commons' },
  },
  {
    id: 'austin',
    name: 'Southern Roots',
    city: 'Austin, Texas',
    at: [30.27, -97.74],
    since: 2023,
    line: 'Tech innovation, local food systems and sustainable development in a rapidly growing city.',
    focus: ['Technology', 'Food', 'Housing', 'Music', 'Energy', 'Care'],
    learns: { from: 'pj-alberta-music-lab', pod: 'Music Collective' },
  },
  {
    id: 'boston',
    name: 'Atlantic Cooperative',
    city: 'Boston, Massachusetts',
    at: [42.36, -71.06],
    since: 2022,
    line: 'Education, healthcare, housing and local economy in a historic cooperative region.',
    focus: ['Health', 'Education', 'Housing', 'Food', 'Energy', 'Finance'],
    learns: { from: 'pj-repair-cafe-stjohns', pod: 'Tech Commons' },
  },
];
