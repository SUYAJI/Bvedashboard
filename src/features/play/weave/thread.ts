// The shape of a thread of light between two places: a line that wanders a little, the way a root
// or a footpath does, with a few fine strands leaving it. The same two ends always give the same
// thread.

export type Point = readonly [x: number, y: number];

export interface Thread {
  line: Point[];
  strands: Point[][];
}

const STEPS = 44;

/** A number from 0 to 1 that depends only on the text and the turn. */
function chance(text: string, turn: number): number {
  let h = 2166136261 ^ Math.imul(turn + 1, 0x9e3779b1);
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** How far to either side a thread may bow, as a share of its length. */
const BOWS = [0, 0.07, 0.14, 0.21, 0.28, 0.35];
/** Where along the way it bows the most : in the middle, or nearer one of the ends. */
const LEANS = [0, 0.45, -0.45];

/** What a thread has to find its way around. */
export interface Around {
  /** Whom it is not for. Through the middle of them it would look tied to them. */
  others: readonly Point[];
  /** The corners of their name cards, better missed but no harm if not. */
  cards: readonly Point[];
  /** How far from one of the others is clear of them. */
  clear: number;
  /** The size of the field it should stay on. */
  field: Point;
}

const OPEN: Around = { others: [], cards: [], clear: 0, field: [Infinity, Infinity] };

/** How much a way crosses what it should not : 0 is none, and through someone's middle is 6. */
function trouble(at: (t: number) => Point, { others, cards, clear, field }: Around): number {
  const near = (points: readonly Point[], x: number, y: number) =>
    points.map((p) => Math.max(0, 1 - Math.hypot(p[0] - x, p[1] - y) / clear));
  const met = others.map(() => 0);
  const brushed = cards.map(() => 0);
  let off = 0;
  for (let t = 0.04; t < 0.97; t += 0.03) {
    const [x, y] = at(t);
    near(others, x, y).forEach((n, i) => (met[i] = Math.max(met[i], n)));
    near(cards, x, y).forEach((n, i) => (brushed[i] = Math.max(brushed[i], n)));
    if (Math.min(x, y, field[0] - x, field[1] - y) < 0) off = 6;
  }
  const sum = (all: number[], weight: number) => all.reduce((total, n) => total + n * weight, 0);
  return sum(met, 6) + sum(brushed, 1) + off;
}

/** A thread between two places that keeps clear of the others. */
export function threadBetween(id: string, from: Point, to: Point, around: Around = OPEN): Thread {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(dx, dy) || 1;
  const across: Point = [-dy / length, dx / length];
  const sway = Math.min(7, length * 0.024);
  const turns = 1.5 + chance(id, 1) * 1.5;
  const phase = chance(id, 2) * Math.PI * 2;

  const curve =
    (bow: number, lean: number) =>
    (t: number): Point => {
      const free = Math.sin(Math.PI * t);
      const bend = bow * length * (free + lean * Math.sin(2 * Math.PI * t));
      const off = bend + Math.sin(t * turns * Math.PI * 2 + phase) * sway * free;
      return [from[0] + dx * t + across[0] * off, from[1] + dy * t + across[1] * off];
    };

  // The way that comes closest to no one, and of two as good, the gentler.
  const side = chance(id, 0) > 0.5 ? 1 : -1;
  let at = curve(0, 0);
  let least = trouble(at, around);
  for (const bow of BOWS)
    for (const lean of LEANS)
      for (const bent of [bow * side, -bow * side]) {
        const next = curve(bent, lean);
        const cost = trouble(next, around) + bow * 0.6;
        if (cost < least - 0.001) [at, least] = [next, cost];
      }
  const line = Array.from({ length: STEPS + 1 }, (_, i) => at(i / STEPS));

  const strands = [0, 1, 2, 3].map((n) => {
    const start = Math.round((0.15 + chance(id, 10 + n) * 0.7) * STEPS);
    const side = chance(id, 20 + n) > 0.5 ? 1 : -1;
    const lean = Math.atan2(dy, dx) + side * (0.45 + chance(id, 30 + n) * 0.5);
    const reach = Math.min(90, length * (0.12 + chance(id, 40 + n) * 0.14));
    const curl = (chance(id, 50 + n) - 0.5) * 1.6;
    return Array.from({ length: 9 }, (_, i): Point => {
      const along = (i / 8) * reach;
      const angle = lean + curl * (i / 8);
      return [line[start][0] + Math.cos(angle) * along, line[start][1] + Math.sin(angle) * along];
    });
  });
  return { line, strands };
}

/** The point a share of the way along a line. */
export function along(line: readonly Point[], t: number): Point {
  const at = Math.min(1, Math.max(0, t)) * (line.length - 1);
  const i = Math.min(line.length - 2, Math.floor(at));
  const f = at - i;
  return [line[i][0] + (line[i + 1][0] - line[i][0]) * f, line[i][1] + (line[i + 1][1] - line[i][1]) * f];
}
