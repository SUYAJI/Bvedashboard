// The night model's colours. Warm light for people and places, cool light for
// the institutions, one blue for credits and Blue. Saturation stays moderate so
// the stage reads as a lit model, not a neon board.
export const NIGHT = {
  ground: '#0b0e14',
  groundDeep: '#06080c',
  cell: '#141a24',
  cellLit: '#1b2d4a',
  cellEdge: 'rgba(190, 205, 230, 0.13)',
  river: '#0a1322',
  riverSheen: 'rgba(130, 170, 215, 0.22)',
  outline: 'rgba(200, 212, 235, 0.08)',
  ink: '#e8ebf1',
  ink2: 'rgba(232, 235, 241, 0.7)',
  ink3: 'rgba(232, 235, 241, 0.45)',
  // light
  lantern: '#ffd79a',
  lanternGlow: 'rgba(255, 196, 110, ',
  lanternDim: '#7d5a44',
  building: '#c9a26a',
  complete: '#cfd6e2',
  hearth: '#e6ecf7',
  hearthGlow: 'rgba(200, 215, 245, ',
  // categories
  hours: '#f3e9d2',
  goods: '#f0b35a',
  money: '#e3d49b',
  credits: '#7fb0ff',
  people: '#ffe9c7',
  state: '#ffffff',
  ghost: '#8fc3d6',
  blue: '#1e5bd6',
  blueLight: '#6f9bff',
};

/** Sky tint by month (0 = Jan): a faint wash over the ground. */
export const SKY: string[] = [
  'rgba(120, 150, 200, 0.10)', // Jan
  'rgba(130, 160, 200, 0.09)',
  'rgba(130, 170, 160, 0.09)', // Mar
  'rgba(140, 180, 140, 0.09)',
  'rgba(160, 190, 130, 0.09)',
  'rgba(200, 190, 120, 0.09)', // Jun
  'rgba(220, 180, 110, 0.10)',
  'rgba(225, 170, 100, 0.10)',
  'rgba(210, 150, 90, 0.10)', // Sep
  'rgba(190, 130, 80, 0.11)',
  'rgba(150, 130, 120, 0.10)', // Nov
  'rgba(120, 140, 190, 0.11)',
];

export const CAT_COLOR: Record<string, string> = {
  hours: NIGHT.hours,
  goods: NIGHT.goods,
  money: NIGHT.money,
  credits: NIGHT.credits,
  people: NIGHT.people,
  state: NIGHT.state,
};
