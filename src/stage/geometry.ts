// Where things sit on the stage. Coordinates are the atlas sheet (0..100 × 0..100).
// People get a stable home spot inside their neighborhood from a hash of their id,
// so the same person is always in the same place across frames and futures.
import type { World, Id } from '../sim/types.ts';
import { CITY_OUTLINE, RIVER, COLUMBIA, SLOUGH } from '../sim/world/portland.ts';
import { voronoi, inset, type Pt } from '../app/geo.ts';

export { RIVER, COLUMBIA, SLOUGH, CITY_OUTLINE };
export const SHEET_W = 100;
export const SHEET_H = 100;

export const FUND_ID = 'org-coop-fund';
export const STORE_ID = 'org-cacoon';
export const EXT_ID = 'ext';
export const COMMONS_ID = 'commons';

function hash(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
function unit(h: number, k: number): number {
  // k-th pseudo-random unit from a hash, cheap and stable
  let x = (h ^ (k * 0x9e3779b9)) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

export function inPoly(p: Pt, poly: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i],
      [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function centroid(poly: Pt[]): Pt {
  let a = 0,
    cx = 0,
    cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i],
      [x1, y1] = poly[(i + 1) % poly.length];
    const f = x0 * y1 - x1 * y0;
    a += f;
    cx += (x0 + x1) * f;
    cy += (y0 + y1) * f;
  }
  return a ? [cx / (3 * a), cy / (3 * a)] : poly[0];
}

export interface Geometry {
  cells: Record<Id, Pt[]>;
  innerCells: Record<Id, Pt[]>;
  hoodCentre: Record<Id, Pt>;
  /** Position of any id: place, person, neighborhood, org, ext, commons. */
  at(id: Id): Pt;
  placePos: Record<Id, Pt>;
  personPos: Record<Id, Pt>;
  fundPos: Pt;
  storePos: Pt;
}

const cache = new WeakMap<
  World['neighborhoods'],
  { cells: Record<Id, Pt[]>; inner: Record<Id, Pt[]>; center: Record<Id, Pt> }
>();

export function geometryFor(w: World): Geometry {
  let base = cache.get(w.neighborhoods);
  if (!base) {
    const cells = voronoi(w.neighborhoods, CITY_OUTLINE);
    const inner: Record<Id, Pt[]> = {};
    const center: Record<Id, Pt> = {};
    for (const n of w.neighborhoods) {
      inner[n.id] = inset(cells[n.id], 0.95);
      center[n.id] = centroid(cells[n.id]);
    }
    base = { cells, inner, center };
    cache.set(w.neighborhoods, base);
  }
  const placePos: Record<Id, Pt> = {};
  const spaceOf = new Map(w.spaces.map((s) => [s.id, s]));
  for (const p of w.projects) {
    const s = spaceOf.get(p.spaceId);
    if (s) placePos[p.id] = [s.x, s.y];
  }
  const storeSpace = w.projects.find((p) => p.id === 'pj-storehouse');
  const storePos: Pt = storeSpace ? placePos[storeSpace.id] : [50, 32];
  const downtown = w.neighborhoods.find((n) => n.id === 'downtown') ?? w.neighborhoods[0];
  const fundPos: Pt = [downtown.x - 6.5, downtown.y + 3.5];
  const personPos: Record<Id, Pt> = {};
  for (const person of w.people) {
    const poly = base.inner[person.neighborhoodId] ?? base.cells[person.neighborhoodId];
    const h = hash(person.id);
    const c = base.center[person.neighborhoodId];
    let pt: Pt = c;
    if (poly) {
      // bounding box rejection sampling, deterministic
      let minx = Infinity,
        miny = Infinity,
        maxx = -Infinity,
        maxy = -Infinity;
      for (const [x, y] of poly) {
        minx = Math.min(minx, x);
        maxx = Math.max(maxx, x);
        miny = Math.min(miny, y);
        maxy = Math.max(maxy, y);
      }
      for (let k = 0; k < 24; k++) {
        const cand: Pt = [minx + (maxx - minx) * unit(h, k * 2), miny + (maxy - miny) * unit(h, k * 2 + 1)];
        // keep people a little away from place markers
        const nearPlace = Object.values(placePos).some(
          ([px, py]) => Math.hypot(px - cand[0], py - cand[1]) < 2.2,
        );
        if (inPoly(cand, poly) && !nearPlace) {
          pt = cand;
          break;
        }
      }
    }
    personPos[person.id] = pt;
  }
  const at = (id: Id): Pt => {
    if (placePos[id]) return placePos[id];
    if (personPos[id]) return personPos[id];
    if (id === FUND_ID) return fundPos;
    if (id === STORE_ID) return storePos;
    if (id === EXT_ID) return [0, 46];
    if (id === COMMONS_ID) return [50, 1];
    if (base!.center[id]) return base!.center[id];
    const org = w.orgs.find((o) => o.id === id);
    if (org) {
      const pj = w.projects.find((p) => p.orgId === id);
      if (pj && placePos[pj.id]) return placePos[pj.id];
      const n = w.neighborhoods.find((x) => x.id === org.neighborhoodId);
      if (n) return [n.x + 2, n.y - 2];
    }
    return [50, 32];
  };
  return {
    cells: base.cells,
    innerCells: base.inner,
    hoodCentre: base.center,
    at,
    placePos,
    personPos,
    fundPos,
    storePos,
  };
}

/** A gentle arc between two points: control point offset to the side, more for longer hops. */
export function arcPoint(a: Pt, b: Pt, t: number, bend = 0.18): Pt {
  const mx = (a[0] + b[0]) / 2,
    my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len,
    ny = dx / len;
  const cx = mx + nx * len * bend,
    cy = my + ny * len * bend;
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cy + t * t * b[1]];
}

export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
