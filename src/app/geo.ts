// Neighborhood regions: Voronoi cells of the neighborhood centers, clipped to the
// (convex) city outline. Computed once by half-plane clipping.

export type Pt = [number, number];

function clip(poly: Pt[], a: number, b: number, c: number): Pt[] {
  // Keep points with a*x + b*y <= c.
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const fp = a * p[0] + b * p[1] - c;
    const fq = a * q[0] + b * q[1] - c;
    if (fp <= 0) out.push(p);
    if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) {
      const t = fp / (fp - fq);
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return out;
}

export function voronoi(
  sites: Array<{ id: string; x: number; y: number }>,
  outline: Pt[],
): Record<string, Pt[]> {
  const res: Record<string, Pt[]> = {};
  for (const s of sites) {
    let poly = outline.slice();
    for (const o of sites) {
      if (o === s) continue;
      const a = o.x - s.x;
      const b = o.y - s.y;
      const c = (o.x * o.x + o.y * o.y - s.x * s.x - s.y * s.y) / 2;
      poly = clip(poly, a, b, c);
      if (!poly.length) break;
    }
    res[s.id] = poly;
  }
  return res;
}

/** Shrink a polygon toward its centroid, leaving a gutter between regions. */
export function inset(poly: Pt[], k = 0.94): Pt[] {
  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
  const cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
  return poly.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
}

/** Rounded path through polygon corners. */
export function roundedPath(poly: Pt[], r = 1.6): string {
  if (poly.length < 3) return '';
  const n = poly.length;
  let d = '';
  for (let i = 0; i < n; i++) {
    const p0 = poly[(i - 1 + n) % n];
    const p1 = poly[i];
    const p2 = poly[(i + 1) % n];
    const v1: Pt = [p0[0] - p1[0], p0[1] - p1[1]];
    const v2: Pt = [p2[0] - p1[0], p2[1] - p1[1]];
    const l1 = Math.hypot(...v1) || 1;
    const l2 = Math.hypot(...v2) || 1;
    const rr = Math.min(r, l1 / 2, l2 / 2);
    const a: Pt = [p1[0] + (v1[0] / l1) * rr, p1[1] + (v1[1] / l1) * rr];
    const b: Pt = [p1[0] + (v2[0] / l2) * rr, p1[1] + (v2[1] / l2) * rr];
    d += `${i === 0 ? 'M' : 'L'}${a[0].toFixed(2)} ${a[1].toFixed(2)} Q${p1[0].toFixed(2)} ${p1[1].toFixed(2)} ${b[0].toFixed(2)} ${b[1].toFixed(2)} `;
  }
  return d + 'Z';
}

export function smoothLine(pts: Pt[]): string {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += ` Q${pts[i][0]} ${pts[i][1]} ${mx} ${my}`;
  }
  const last = pts[pts.length - 1];
  return d + ` L${last[0]} ${last[1]}`;
}
