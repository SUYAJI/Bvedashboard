// Schematic floor plans for places. Coordinates are on a 100 x 64 sheet.
// Zone ids match the `zone` fields on project requirements and phases.

export type ZoneKind = 'room' | 'station' | 'outdoor' | 'storage' | 'hall' | 'water';

export interface PlanZone {
  id: string;
  label: string;
  kind: ZoneKind;
  x: number;
  y: number;
  w: number;
  h: number;
  /** For housing: this zone is a room someone can live in. */
  bed?: boolean;
}

export interface Plan {
  title: string;
  zones: PlanZone[];
}

const kitchen = (title: string): Plan => ({
  title,
  zones: [
    { id: 'hall', label: 'Dining hall', kind: 'hall', x: 2, y: 2, w: 55, h: 60 },
    { id: 'stoves', label: 'Stoves', kind: 'station', x: 59, y: 2, w: 39, h: 18 },
    { id: 'prep', label: 'Prep tables', kind: 'station', x: 59, y: 22, w: 39, h: 16 },
    { id: 'pantry', label: 'Pantry and cooler', kind: 'storage', x: 59, y: 40, w: 19, h: 22 },
    { id: 'dish', label: 'Dish station', kind: 'station', x: 80, y: 40, w: 18, h: 22 },
  ],
});

export const PLANS: Record<string, Plan> = {
  'sp-hollow-oak-kitchen': kitchen('Hollow Oak kitchen and hall'),
  'sp-lents-market-kitchen': kitchen('Market back kitchen'),
  'sp-cully-house': {
    title: 'The Cully house, both floors',
    zones: [
      { id: 'lot', label: 'Common room', kind: 'room', x: 2, y: 2, w: 42, h: 20 },
      { id: 'kitchen', label: 'Big kitchen', kind: 'station', x: 2, y: 24, w: 30, h: 20 },
      { id: 'bath', label: 'Bath', kind: 'room', x: 34, y: 24, w: 10, h: 20 },
      { id: 'porch', label: 'Porch', kind: 'outdoor', x: 2, y: 46, w: 30, h: 16 },
      { id: 'stairs', label: 'Stairs', kind: 'room', x: 34, y: 46, w: 10, h: 16 },
      { id: 'room1', label: 'Room 1', kind: 'room', x: 48, y: 2, w: 24, h: 20, bed: true },
      { id: 'room2', label: 'Room 2', kind: 'room', x: 74, y: 2, w: 24, h: 20, bed: true },
      { id: 'room3', label: 'Room 3', kind: 'room', x: 48, y: 24, w: 24, h: 20, bed: true },
      { id: 'room4', label: 'Room 4', kind: 'room', x: 74, y: 24, w: 24, h: 20, bed: true },
      { id: 'barn', label: 'Barn workshop', kind: 'station', x: 48, y: 46, w: 30, h: 16 },
      { id: 'garden', label: 'Garden', kind: 'outdoor', x: 80, y: 46, w: 18, h: 16 },
    ],
  },
  'sp-kenton-duplex': {
    title: 'Kenton duplex',
    zones: [
      { id: 'unitA', label: 'Unit A', kind: 'room', x: 2, y: 2, w: 46, h: 42, bed: true },
      { id: 'unitB', label: 'Unit B', kind: 'room', x: 52, y: 2, w: 46, h: 42, bed: true },
      { id: 'yard', label: 'Shared yard', kind: 'outdoor', x: 2, y: 47, w: 96, h: 15 },
    ],
  },
  'sp-sellwood-bungalow': {
    title: 'The Sellwood bungalow',
    zones: [
      { id: 'lot', label: 'Living room', kind: 'room', x: 2, y: 2, w: 46, h: 26 },
      { id: 'kitchen', label: 'Kitchen', kind: 'station', x: 2, y: 30, w: 30, h: 18 },
      { id: 'owner', label: 'Owner’s rooms', kind: 'room', x: 34, y: 30, w: 14, h: 18 },
      { id: 'room1', label: 'Room 1', kind: 'room', x: 52, y: 2, w: 46, h: 22, bed: true },
      { id: 'room2', label: 'Room 2', kind: 'room', x: 52, y: 26, w: 46, h: 22, bed: true },
      { id: 'garden', label: 'Garden on the bluff', kind: 'outdoor', x: 2, y: 50, w: 96, h: 12 },
    ],
  },
  'sp-storehouse': {
    title: 'The Storehouse',
    zones: [
      { id: 'shelves', label: 'Shelves', kind: 'storage', x: 2, y: 2, w: 60, h: 60 },
      { id: 'dock', label: 'Loading dock', kind: 'station', x: 64, y: 2, w: 34, h: 26 },
      { id: 'room', label: 'Listening room', kind: 'hall', x: 64, y: 30, w: 34, h: 32 },
    ],
  },
  'sp-lents-storefront': {
    title: 'Foster Road storefront',
    zones: [
      { id: 'shelves', label: 'Tool shelves', kind: 'storage', x: 2, y: 2, w: 58, h: 44 },
      { id: 'counter', label: 'Lending counter', kind: 'station', x: 62, y: 2, w: 36, h: 20 },
      { id: 'bench', label: 'Fix-it bench', kind: 'station', x: 62, y: 24, w: 36, h: 22 },
      { id: 'door', label: 'Street front', kind: 'outdoor', x: 2, y: 48, w: 96, h: 14 },
    ],
  },
  'sp-peninsula-shop': {
    title: 'Peninsula workshop',
    zones: [
      { id: 'benches', label: 'Repair benches', kind: 'station', x: 2, y: 2, w: 64, h: 60 },
      { id: 'door', label: 'Welcome table', kind: 'hall', x: 68, y: 2, w: 30, h: 28 },
      { id: 'lathe', label: 'Lathe and drill press', kind: 'station', x: 68, y: 32, w: 30, h: 30 },
    ],
  },
  'sp-alberta-studio': {
    title: 'Alberta back-room studio',
    zones: [
      { id: 'room', label: 'Lesson room', kind: 'hall', x: 2, y: 2, w: 60, h: 60 },
      { id: 'booth', label: 'Recording booth', kind: 'station', x: 64, y: 2, w: 34, h: 30 },
      { id: 'rack', label: 'Instrument rack', kind: 'storage', x: 64, y: 34, w: 34, h: 28 },
    ],
  },
  'sp-foster-hall': {
    title: 'Foster-Powell community room',
    zones: [
      { id: 'play', label: 'Play room', kind: 'hall', x: 2, y: 2, w: 64, h: 60 },
      { id: 'office', label: 'First-aid office', kind: 'room', x: 68, y: 2, w: 30, h: 26 },
      { id: 'cupboard', label: 'Toy cupboard', kind: 'storage', x: 68, y: 30, w: 30, h: 32 },
    ],
  },
  'sp-sellwood-bank': {
    title: 'Oaks Bottom riverbank',
    zones: [
      { id: 'river', label: 'Willamette', kind: 'water', x: 2, y: 2, w: 96, h: 16 },
      { id: 'bank', label: 'The bank, 300 metres', kind: 'outdoor', x: 2, y: 20, w: 96, h: 28 },
      { id: 'path', label: 'Trail and truck access', kind: 'outdoor', x: 2, y: 50, w: 96, h: 12 },
    ],
  },
  'sp-kenton-office': {
    title: 'Kenton Credit Circle office',
    zones: [
      { id: 'table', label: 'Meeting table', kind: 'hall', x: 2, y: 2, w: 60, h: 60 },
      { id: 'map', label: 'Lot map wall', kind: 'station', x: 64, y: 2, w: 34, h: 60 },
    ],
  },
  'sp-buckman-garage': {
    title: 'Buckman dispatch garage',
    zones: [
      { id: 'van', label: 'Van bay', kind: 'station', x: 2, y: 2, w: 50, h: 40 },
      { id: 'bikes', label: 'Cargo bikes', kind: 'station', x: 54, y: 2, w: 44, h: 40 },
      { id: 'board', label: 'Request board', kind: 'hall', x: 2, y: 44, w: 96, h: 18 },
    ],
  },
  'sp-lents-farm': {
    title: 'Lents Grown fields',
    zones: [
      { id: 'fields', label: 'Fields', kind: 'outdoor', x: 2, y: 2, w: 70, h: 60 },
      { id: 'wash', label: 'Wash and pack', kind: 'station', x: 74, y: 2, w: 24, h: 30 },
      { id: 'stand', label: 'Farm stand', kind: 'hall', x: 74, y: 34, w: 24, h: 28 },
    ],
  },
  'sp-alder-waiting': {
    title: 'Alder Street resource desk',
    zones: [
      { id: 'waiting', label: 'Waiting room', kind: 'hall', x: 2, y: 2, w: 60, h: 60 },
      { id: 'desk', label: 'Resource desk', kind: 'station', x: 64, y: 2, w: 34, h: 60 },
    ],
  },
};
