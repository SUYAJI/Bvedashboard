// Grows the Community Resource Tree: a trunk, a limb for each sector as strong as what it holds,
// and a leaf for every token. Pure and seeded, so the same community always grows the same tree.
export interface Point {
  x: number;
  y: number;
}

export interface Bough {
  from: Point;
  /** The point the bough bends toward. */
  bend: Point;
  to: Point;
  /** How thick it is at each end. */
  thick: readonly [number, number];
  /** Which limb it is part of, or null for the trunk. */
  limb: number | null;
  /** How long after the tree begins to grow this part does, 0 to 1. */
  after: number;
}

export interface LeafSpot extends Point {
  limb: number;
  angle: number;
  size: number;
  after: number;
}

export interface Tree {
  boughs: Bough[];
  leaves: LeafSpot[];
  /** Where each limb's name goes, out past its leaves. */
  names: Point[];
}

/** The tree is grown in its own units and drawn at whatever size there is. */
export const TREE = { width: 1000, height: 820 };

const SPLITS = 4;
/** How far apart leaves are kept, so each one can be seen and pointed at. */
const LEAF_ROOM = 13.5;

function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const along = ({ from, bend, to }: Bough, t: number): Point => ({
  x: (1 - t) ** 2 * from.x + 2 * (1 - t) * t * bend.x + t ** 2 * to.x,
  y: (1 - t) ** 2 * from.y + 2 * (1 - t) * t * bend.y + t ** 2 * to.y,
});

/** The heaviest limb in the middle, and the rest to either side of it by turns. */
export function limbOrder(counts: readonly number[]): number[] {
  const byWeight = counts.map((_, i) => i).sort((a, b) => counts[b] - counts[a] || a - b);
  const order: number[] = [];
  byWeight.forEach((limb, i) => (i % 2 ? order.push(limb) : order.unshift(limb)));
  return order;
}

export function growTree(counts: readonly number[], seed = 7): Tree {
  const next = random(seed);
  const spread = (by: number) => (next() - 0.5) * 2 * by;
  const boughs: Bough[] = [];
  const base = { x: TREE.width / 2, y: TREE.height };
  const crown = { x: TREE.width / 2 + 14, y: TREE.height * 0.6 };
  const trunk: Bough = {
    from: base,
    bend: { x: base.x - 34, y: (base.y + crown.y) / 2 },
    to: crown,
    thick: [62, 34],
    limb: null,
    after: 0,
  };
  boughs.push(trunk);

  const most = Math.max(1, ...counts);
  const order = limbOrder(counts);
  const twigs: Bough[][] = counts.map(() => []);

  const grow = (limb: number, from: Point, angle: number, length: number, thick: number, split: number) => {
    const lean = angle + spread(0.16);
    const to = { x: from.x + Math.sin(lean) * length, y: from.y - Math.cos(lean) * length };
    const side = spread(0.2) * length;
    const bough: Bough = {
      from,
      bend: {
        x: (from.x + to.x) / 2 + Math.cos(lean) * side,
        y: (from.y + to.y) / 2 + Math.sin(lean) * side,
      },
      to,
      thick: [thick, thick * 0.62],
      limb,
      after: 0.18 + split * 0.14,
    };
    boughs.push(bough);
    if (split > 0) twigs[limb].push(bough);
    if (split === SPLITS) return;
    const ways = split === 0 ? 3 : 2 + Number(next() > 0.6);
    for (let i = 0; i < ways; i++) {
      const turn = ways === 1 ? 0 : (i / (ways - 1) - 0.5) * 1.02;
      grow(
        limb,
        to,
        angle * 0.94 + turn + spread(0.12),
        length * (0.66 + next() * 0.14),
        thick * 0.6,
        split + 1,
      );
    }
  };

  order.forEach((limb, i) => {
    const across = order.length === 1 ? 0 : i / (order.length - 1) - 0.5;
    const heavy = Math.sqrt(counts[limb] / most);
    // The outer limbs leave the trunk lower down, and reach further out than up.
    const start = along(trunk, 1 - Math.abs(across) * 0.52);
    grow(limb, start, across * 2.62, 128 + 44 * heavy + 34 * Math.abs(across), 15 + 13 * heavy, 0);
  });

  const leaves: LeafSpot[] = [];
  const names: Point[] = counts.map(() => crown);
  counts.forEach((count, limb) => {
    const mine: LeafSpot[] = [];
    const places = twigs[limb];
    for (let tries = 0; mine.length < count && tries < count * 60; tries++) {
      // Leaves crowd toward the ends. If the limb is full they are let a little closer.
      const twig = places[Math.floor(next() ** 0.6 * places.length)];
      if (!twig) break;
      const at = along(twig, 0.25 + next() * 0.75);
      const off = 6 + next() * 19;
      const way = next() * Math.PI * 2;
      const spot = { x: at.x + Math.cos(way) * off, y: at.y + Math.sin(way) * off };
      const room = LEAF_ROOM * (tries < count * 30 ? 1 : 0.6);
      if ([...leaves, ...mine].some((leaf) => Math.hypot(leaf.x - spot.x, leaf.y - spot.y) < room)) continue;
      mine.push({ ...spot, limb, angle: way, size: 8.4 + next() * 3.4, after: 0.5 + next() * 0.5 });
    }
    leaves.push(...mine);
    const ends = mine.length ? mine : [along(places[0] ?? trunk, 1)];
    const middle = {
      x: ends.reduce((sum, p) => sum + p.x, 0) / ends.length,
      y: ends.reduce((sum, p) => sum + p.y, 0) / ends.length,
    };
    names[limb] = middle;
  });
  return framed({ boughs, leaves, names });
}

/** Room left between the outermost leaves and the edge of the drawing. */
const EDGE = 16;

/** Draws the tree in or out until its crown just fits, standing where it stood. */
function framed({ boughs, leaves, names }: Tree): Tree {
  const middle = TREE.width / 2;
  const points = [...leaves, ...boughs.map((bough) => bough.to)];
  const wide = Math.max(...points.map((p) => Math.abs(p.x - middle)));
  const tall = Math.max(...points.map((p) => TREE.height - p.y));
  const scale = Math.min((middle - EDGE) / wide, (TREE.height - EDGE) / tall);
  const fit = <P extends Point>(p: P): P => ({
    ...p,
    x: middle + (p.x - middle) * scale,
    y: TREE.height - (TREE.height - p.y) * scale,
  });
  return {
    boughs: boughs.map((bough) => ({
      ...bough,
      from: fit(bough.from),
      bend: fit(bough.bend),
      to: fit(bough.to),
    })),
    leaves: leaves.map(fit),
    names: names.map(fit),
  };
}
