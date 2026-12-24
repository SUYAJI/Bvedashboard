// The network scene: one canvas that stays on screen for the whole visit. The guided run and the
// hub are both views of it. You are the point at the centre; your pod is the twelve around you;
// twelve pods make the network of 144. Drawn in 2D so it is on screen in the first frame.
import { GLYPHS } from './glyphs.tsx';

export type Stage = 'open' | 'you' | 'dna' | 'pod' | 'match' | 'kitchen' | 'episode' | 'hub';
export type Reach = 12 | 48 | 144;

export interface SceneState {
  stage: Stage;
  reach: Reach;
  /** How many answers have been given so far; each one adds a small point beside you. */
  sparks: number;
  roles: string[];
  /** Names for the people in your pod, in order. */
  pod: string[];
  /** Names for the twelve pods; index 0 is yours. */
  pods: string[];
  match: { name: string; what: string; near: boolean } | null;
  agreed: boolean;
  listening: boolean;
  name: string;
  /** The part of the screen the scene should compose itself inside, in pixels from the top. */
  clear: { top: number; bottom: number; right?: number } | null;
}

export const HUBS = [
  { id: 'kitchen', name: 'Open Kitchen', color: '#f2b866', x: 168, y: -64 },
  { id: 'cohouse', name: 'Co-House', color: '#86dcae', x: -150, y: 118 },
  { id: 'studios', name: 'Blue Voice Studios', color: '#b9a2ff', x: -176, y: -92 },
  { id: 'village', name: 'Community Village Hub', color: '#74d7ee', x: 96, y: 178 },
] as const;

interface Node {
  x: number;
  y: number;
  cluster: number;
  phase: number;
  r: number;
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;
const ROYAL = '54, 99, 255';
const ICE = '206, 218, 255';
const MONO = '"JetBrains Mono", ui-monospace, "SFMono-Regular", Menlo, monospace';

export class Scene {
  private ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private raf = 0;
  private last = 0;
  private t = 0;
  private nodes: Node[] = [];
  private edges: Array<[number, number]> = [];
  private centers: Array<{ x: number; y: number }> = [];
  private links: Array<[number, number]> = [];
  private stars: Array<{ x: number; y: number; r: number; a: number; d: number }> = [];
  private cam = { x: 0, y: 0, z: 0.32, fy: 0.5, fx: 0.5 };
  private rv = { pod: 0, c48: 0, c144: 0, hubs: 0, roles: 0, match: 0, dim: 1, line: 0, agree: 0, wave: 0 };
  private glyphs = new Map<string, Path2D>();
  private still = false;
  private ro: ResizeObserver;
  state: SceneState = {
    stage: 'open',
    reach: 12,
    sparks: 0,
    roles: [],
    pod: [],
    pods: [],
    match: null,
    agreed: false,
    listening: false,
    name: '',
    clear: null,
  };

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    this.build();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
    this.snap();
    this.raf = requestAnimationFrame(this.frame);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
  }

  set(next: Partial<SceneState>) {
    this.state = { ...this.state, ...next };
    if (this.still) this.snap();
  }

  private build() {
    const r = rng(144);
    this.centers = [{ x: 0, y: 0 }];
    for (let i = 0; i < 3; i++) {
      const a = (-150 + i * 120 + 8) * (Math.PI / 180);
      this.centers.push({ x: Math.cos(a) * 340, y: Math.sin(a) * 300 * 0.72 });
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * 45 + 18) * (Math.PI / 180);
      const rad = 700 + (i % 2) * 60;
      this.centers.push({ x: Math.cos(a) * (rad + 40), y: Math.sin(a) * rad * 0.52 });
    }
    this.centers.forEach((c, ci) => {
      const start = this.nodes.length;
      const off = r() * TAU;
      for (let k = 0; k < 12; k++) {
        if (ci === 0 && k === 0) {
          this.nodes.push({ x: 0, y: 0, cluster: 0, phase: 0, r: 1 });
          continue;
        }
        const inner = k < 5;
        const n = inner ? 4 : 7;
        const idx = inner ? k - 1 : k - 5;
        const a = off + (idx / n) * TAU + (r() - 0.5) * 0.5 + (inner ? 0 : 0.4);
        const rad = (inner ? 48 : 96) + (r() - 0.5) * 22;
        this.nodes.push({
          x: c.x + Math.cos(a) * rad,
          y: c.y + Math.sin(a) * rad,
          cluster: ci,
          phase: r() * TAU,
          r: 0.75 + r() * 0.5,
        });
      }
      // Each point joins its two nearest neighbours in the pod.
      for (let i = start; i < start + 12; i++) {
        const near = [];
        for (let j = start; j < start + 12; j++) {
          if (i === j) continue;
          near.push([j, Math.hypot(this.nodes[i].x - this.nodes[j].x, this.nodes[i].y - this.nodes[j].y)]);
        }
        near.sort((a, b) => a[1] - b[1]);
        for (const [j] of near.slice(0, 2)) {
          if (!this.edges.some(([a, b]) => (a === i && b === j) || (a === j && b === i)))
            this.edges.push([i, j]);
        }
      }
    });
    this.links = [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 2],
      [2, 3],
      [3, 1],
    ];
    for (let i = 4; i < 12; i++) {
      this.links.push([i, i === 11 ? 4 : i + 1]);
      let best = 1;
      for (let j = 1; j < 4; j++)
        if (this.dist(this.centers[i], this.centers[j]) < this.dist(this.centers[i], this.centers[best]))
          best = j;
      this.links.push([i, best]);
    }
    for (let i = 0; i < 340; i++)
      this.stars.push({ x: r(), y: r(), r: 0.4 + r() * 1.1, a: 0.08 + r() * 0.4, d: 0.15 + r() * 0.5 });
    for (const [k, d] of Object.entries(GLYPHS)) this.glyphs.set(k, new Path2D(d));
  }

  private dist(a: { x: number; y: number }, b: { x: number; y: number }) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  private resize() {
    const b = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = Math.max(1, b.width);
    this.h = Math.max(1, b.height);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  }

  /** The node Blue pairs you with: someone in your pod, or in the pod next door. */
  private matchNode() {
    return this.state.match?.near === false ? 12 + 6 : 7;
  }

  /** Centre the view on a box of the world and zoom until it fits the clear part of the screen. */
  private fit(cx: number, cy: number, rx: number, ry: number, maxZ: number) {
    const cl = this.state.clear;
    const top = cl ? cl.top : 0;
    const bottom = cl ? Math.min(this.h, cl.bottom) : this.h;
    const availH = Math.max(140, bottom - top);
    const side = this.w < 700 ? 16 : 60;
    const availW = cl?.right ? Math.min(this.w, cl.right) : this.w;
    const z = Math.min(maxZ, Math.min((availW / 2 - side) / rx, (availH / 2 - 14) / ry) / this.unit());
    return { x: cx, y: cy, z, fy: (top + availH / 2) / this.h, fx: availW / 2 / this.w };
  }

  private target() {
    const s = this.state;
    const m = this.nodes[this.matchNode()];
    const k = HUBS[0];
    switch (s.stage) {
      case 'open':
        return this.fit(0, 0, 700, 400, 0.6);
      case 'you':
        return this.fit(0, 0, 70, 60, 2.5);
      case 'dna':
        return this.fit(0, -24, 130, 78, 2.3);
      case 'pod':
        return s.reach === 12
          ? this.fit(0, 0, 150, 122, 1.6)
          : s.reach === 48
            ? this.fit(0, 38, 430, 268, 1)
            : this.fit(0, 0, 900, 500, 0.6);
      case 'match':
        return this.fit(m.x / 2, m.y / 2 - 6, Math.abs(m.x) / 2 + 96, Math.abs(m.y) / 2 + 46, 2);
      case 'kitchen':
        return this.fit(k.x / 2 + 20, k.y / 2, Math.abs(k.x) / 2 + 120, Math.abs(k.y) / 2 + 60, 1.7);
      case 'episode':
        return this.fit(k.x - 20, k.y + 8, 170, 96, 1.8);
      default:
        return this.fit(0, 0, 880, 470, 0.6);
    }
  }

  private want() {
    const s = this.state;
    const st = s.stage;
    const after = (list: Stage[]) => list.includes(st);
    return {
      pod: st === 'you' || st === 'dna' ? 0 : 1,
      c48:
        st === 'open' || st === 'hub'
          ? 1
          : st === 'pod'
            ? s.reach >= 48
              ? 1
              : 0
            : after(['match', 'kitchen', 'episode'])
              ? 0.45
              : 0,
      c144: st === 'open' || st === 'hub' ? 1 : st === 'pod' && s.reach === 144 ? 1 : 0,
      hubs: after(['kitchen', 'episode']) ? 1 : 0,
      roles: after(['dna']) ? 1 : 0,
      match: st === 'match' && s.match ? 1 : after(['kitchen', 'episode', 'hub']) && s.agreed ? 0.5 : 0,
      dim: st === 'open' ? 0.55 : st === 'hub' ? 0.5 : 1,
      line: st === 'match' && s.match ? 1 : s.agreed && s.match ? 1 : 0,
      agree: s.agreed ? 1 : 0,
      wave: s.listening ? 1 : 0,
    };
  }

  private snap() {
    Object.assign(this.cam, this.target());
    Object.assign(this.rv, this.want());
  }

  private frame = (now: number) => {
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    this.t += dt;
    if (!document.hidden) {
      const k = 1 - Math.exp(-dt * 2.6);
      const tg = this.target();
      // Zoom eases in log space so pulling back from 1 person to 144 feels even.
      this.cam.x += (tg.x - this.cam.x) * k;
      this.cam.y += (tg.y - this.cam.y) * k;
      this.cam.z = Math.exp(Math.log(this.cam.z) + (Math.log(tg.z) - Math.log(this.cam.z)) * k);
      this.cam.fy += (tg.fy - this.cam.fy) * k;
      this.cam.fx += (tg.fx - this.cam.fx) * k;
      const w = this.want();
      const kr = 1 - Math.exp(-dt * 3.2);
      for (const key of Object.keys(w) as Array<keyof typeof w>) {
        const slow = key === 'line' ? 1 - Math.exp(-dt * 1.4) : kr;
        this.rv[key] += (w[key] - this.rv[key]) * slow;
      }
      this.draw();
    }
    this.raf = requestAnimationFrame(this.frame);
  };

  private unit() {
    return Math.min(this.w, this.h * 1.25) / 520;
  }
  private sx(x: number) {
    return this.w * this.cam.fx + (x - this.cam.x) * this.cam.z * this.unit();
  }
  private sy(y: number) {
    return this.h * this.cam.fy + (y - this.cam.y) * this.cam.z * this.unit();
  }
  private pos(n: Node) {
    const bob = this.still ? 0 : 1.6;
    return {
      x: this.sx(n.x + Math.cos(this.t * 0.5 + n.phase) * bob),
      y: this.sy(n.y + Math.sin(this.t * 0.43 + n.phase * 1.7) * bob),
    };
  }
  private reveal(cluster: number) {
    return cluster === 0 ? this.rv.pod : cluster < 4 ? this.rv.c48 : this.rv.c144;
  }

  private label(
    x: number,
    y: number,
    text: string,
    alpha: number,
    opts: { left?: boolean; color?: string; sub?: string } = {},
  ) {
    if (alpha < 0.03) return;
    const c = this.ctx;
    const rgb = opts.color ?? '255,255,255';
    const upper = text.toUpperCase();
    c.save();
    c.font = `500 10px ${MONO}`;
    (c as unknown as { letterSpacing: string }).letterSpacing = '0.9px';
    // Keep the label on screen: flip it to the other side of its point when it would run off.
    const wide =
      Math.max(c.measureText(upper).width, opts.sub ? c.measureText(opts.sub.toUpperCase()).width : 0) + 49;
    let left = !!opts.left;
    if (!left && x + wide > this.w - 6) left = true;
    if (left && x - wide < 6) left = false;
    const dir = left ? -1 : 1;
    c.globalAlpha = alpha;
    c.strokeStyle = `rgba(${rgb},0.55)`;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x + 5 * dir, y - 5);
    c.lineTo(x + 17 * dir, y - 17);
    c.lineTo(x + 38 * dir, y - 17);
    c.stroke();
    c.textAlign = left ? 'right' : 'left';
    c.textBaseline = 'middle';
    c.fillStyle = `rgba(${rgb},0.95)`;
    c.fillText(upper, x + 43 * dir, y - 16.5);
    if (opts.sub) {
      c.fillStyle = 'rgba(255,255,255,0.5)';
      c.fillText(opts.sub.toUpperCase(), x + 43 * dir, y - 3.5);
    }
    c.restore();
  }

  private glyph(name: string, x: number, y: number, size: number, color: string, alpha: number, ring = true) {
    const p = this.glyphs.get(name);
    if (!p || alpha < 0.03) return;
    const c = this.ctx;
    c.save();
    c.globalAlpha = alpha;
    if (ring) {
      c.fillStyle = 'rgba(5,8,18,0.92)';
      c.beginPath();
      c.arc(x, y, size * 0.92, 0, TAU);
      c.fill();
      c.strokeStyle = color;
      c.lineWidth = 1;
      c.stroke();
    }
    const s = size / 24;
    c.translate(x - size / 2, y - size / 2);
    c.scale(s, s);
    c.strokeStyle = color;
    c.lineWidth = 1.5 / Math.max(0.6, s);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.stroke(p);
    c.restore();
  }

  private draw() {
    const c = this.ctx;
    const { w, h } = this;
    const s = this.state;
    const dim = this.rv.dim;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.fillStyle = '#04060d';
    c.fillRect(0, 0, w, h);

    // Haze: one royal blue light behind wherever the view is centred, and slow fog over it.
    const fx = w * this.cam.fx;
    const fy = h * this.cam.fy;
    const big = Math.max(w, h);
    let g = c.createRadialGradient(fx, fy, 0, fx, fy, big * 0.62);
    g.addColorStop(0, `rgba(${ROYAL},0.34)`);
    g.addColorStop(0.35, `rgba(${ROYAL},0.12)`);
    g.addColorStop(1, 'rgba(4,6,13,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 3; i++) {
      const a = this.t * 0.02 + i * 2.1;
      const x = fx + Math.cos(a) * big * 0.34;
      const y = fy + Math.sin(a * 1.3) * big * 0.22;
      g = c.createRadialGradient(x, y, 0, x, y, big * 0.42);
      g.addColorStop(0, `rgba(${i === 1 ? '120,96,255' : ROYAL},0.085)`);
      g.addColorStop(1, 'rgba(4,6,13,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    }

    // Star field, with a little parallax against the camera.
    const u = this.unit() * this.cam.z;
    for (const st of this.stars) {
      const x = (((st.x * w * 1.6 - this.cam.x * u * st.d * 0.25) % w) + w) % w;
      const y = (((st.y * h * 1.6 - this.cam.y * u * st.d * 0.25) % h) + h) % h;
      const tw = this.still ? 1 : 0.7 + 0.3 * Math.sin(this.t * (0.4 + st.d) + st.x * 40);
      c.fillStyle = `rgba(${ICE},${st.a * tw * 0.8})`;
      c.fillRect(x, y, st.r, st.r);
    }

    const P = this.nodes.map((n) => this.pos(n));

    // Lines between pods.
    c.lineWidth = 1;
    for (const [a, b] of this.links) {
      const al = Math.min(this.reveal(a), this.reveal(b)) * 0.16 * dim;
      if (al < 0.01) continue;
      c.strokeStyle = `rgba(${ICE},${al})`;
      c.beginPath();
      c.moveTo(this.sx(this.centers[a].x), this.sy(this.centers[a].y));
      c.lineTo(this.sx(this.centers[b].x), this.sy(this.centers[b].y));
      c.stroke();
    }
    // Lines inside each pod.
    for (const [a, b] of this.edges) {
      const al = this.reveal(this.nodes[a].cluster) * (this.nodes[a].cluster === 0 ? 0.42 : 0.22) * dim;
      if (al < 0.01) continue;
      c.strokeStyle = `rgba(255,255,255,${al})`;
      c.beginPath();
      c.moveTo(P[a].x, P[a].y);
      c.lineTo(P[b].x, P[b].y);
      c.stroke();
    }

    // People.
    const dot = Math.max(1.3, Math.min(3.2, 1.1 + this.cam.z * 1.1));
    for (let i = 1; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      const al = this.reveal(n.cluster) * dim;
      if (al < 0.02) continue;
      c.fillStyle = `rgba(255,255,255,${al * (n.cluster === 0 ? 0.95 : 0.7)})`;
      c.beginPath();
      c.arc(P[i].x, P[i].y, dot * n.r, 0, TAU);
      c.fill();
    }

    // Hubs.
    HUBS.forEach((hub, i) => {
      const al = this.rv.hubs * (s.stage === 'hub' ? 0.9 : i === 0 ? 1 : 0.5);
      if (al < 0.03) return;
      const x = this.sx(hub.x);
      const y = this.sy(hub.y);
      const size = Math.max(13, Math.min(26, 15 * Math.sqrt(this.cam.z) + 4));
      c.strokeStyle = `rgba(255,255,255,${0.16 * al})`;
      c.beginPath();
      c.moveTo(P[0].x, P[0].y);
      c.lineTo(x, y);
      c.stroke();
      if (i === 0 && this.rv.wave > 0.02) {
        for (let k = 0; k < 3; k++) {
          const ph = (this.t * 0.45 + k / 3) % 1;
          c.strokeStyle = `rgba(242,184,102,${(1 - ph) * 0.5 * this.rv.wave})`;
          c.beginPath();
          c.arc(x, y, size + ph * 70 * Math.sqrt(this.cam.z), 0, TAU);
          c.stroke();
        }
      }
      this.glyph(hub.id, x, y, size, hub.color, al);
      if (this.cam.z > 0.7 && (i === 0 || s.stage === 'hub'))
        this.label(x + size * 0.6, y - size * 0.6, hub.name, al, { color: '255,255,255' });
    });

    // The pairing Blue proposes.
    const m = this.matchNode();
    if (this.rv.line > 0.01 && s.match) {
      const a = P[0];
      const b = P[m];
      const tEnd = Math.min(1, this.rv.line * 1.05);
      c.save();
      c.strokeStyle = `rgba(${s.agreed ? '255,255,255' : '142,168,255'},${0.95 * Math.max(this.rv.match, 0.35)})`;
      c.lineWidth = s.agreed ? 1.8 : 1.4;
      if (!s.agreed) c.setLineDash([5, 5]);
      c.lineDashOffset = -this.t * 14;
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(a.x + (b.x - a.x) * tEnd, a.y + (b.y - a.y) * tEnd);
      c.stroke();
      c.restore();
      if (this.rv.line > 0.8) {
        c.strokeStyle = `rgba(255,255,255,${this.rv.match})`;
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(b.x, b.y, 8 + (s.agreed ? 0 : Math.sin(this.t * 3) * 1.5), 0, TAU);
        c.stroke();
        this.label(b.x, b.y, s.match.name, this.rv.match * (s.stage === 'match' ? 1 : 0), {
          left: b.x < a.x,
          sub: s.match.what,
        });
      }
    }

    // Pod names, and the names of the other pods once they are in view.
    if (s.stage === 'pod') {
      if (s.reach === 12) {
        [2, 5, 9, 11].forEach((i, k) => {
          const name = s.pod[k];
          if (name && i !== m) this.label(P[i].x, P[i].y, name, this.rv.pod, { left: P[i].x < P[0].x });
        });
      } else {
        this.centers.forEach((ctr, i) => {
          const name = s.pods[i];
          if (!name || this.reveal(i) < 0.5) return;
          if (s.reach === 144 && i > 0 && this.w < 700) return;
          this.label(this.sx(ctr.x), this.sy(ctr.y - 30), name, this.reveal(i) * (i === 0 ? 1 : 0.75), {
            left: ctr.x < -10,
            sub: i === 0 ? 'your pod' : undefined,
          });
        });
      }
    }

    // Blueprint DNA roles, held around you.
    if (this.rv.roles > 0.03 && s.roles.length) {
      s.roles.slice(0, 3).forEach((role, i) => {
        const a = -Math.PI / 2 + [0, 1.12, -1.12][i] + (this.still ? 0 : Math.sin(this.t * 0.35 + i) * 0.05);
        const rad = 54 * this.cam.z * this.unit();
        const x = P[0].x + Math.cos(a) * rad;
        const y = P[0].y + Math.sin(a) * rad;
        const al = this.rv.roles;
        c.strokeStyle = `rgba(142,168,255,${0.6 * al})`;
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(P[0].x, P[0].y);
        c.lineTo(x, y);
        c.stroke();
        const size = i === 0 ? 30 : 23;
        this.glyph(role, x, y, size, i === 0 ? '#ffffff' : '#aebfff', al);
        if (s.stage === 'dna' && (i === 0 || this.w >= 700))
          this.label(x + size * 0.62, y - size * 0.62, role, al, {
            left: x < P[0].x - 4,
            sub: ['core', 'second', 'third'][i],
          });
      });
    }

    // You.
    const you = P[0];
    const pulse = this.still ? 0.5 : (this.t * 0.5) % 1;
    const youAl = s.stage === 'open' ? 0.7 : 1;
    c.strokeStyle = `rgba(142,168,255,${(1 - pulse) * 0.7 * youAl})`;
    c.lineWidth = 1;
    c.beginPath();
    c.arc(you.x, you.y, 7 + pulse * 22 * Math.min(2, Math.max(0.6, this.cam.z)), 0, TAU);
    c.stroke();
    g = c.createRadialGradient(you.x, you.y, 0, you.x, you.y, 22);
    g.addColorStop(0, `rgba(${ROYAL},0.9)`);
    g.addColorStop(1, `rgba(${ROYAL},0)`);
    c.fillStyle = g;
    c.beginPath();
    c.arc(you.x, you.y, 22, 0, TAU);
    c.fill();
    c.fillStyle = `rgba(255,255,255,${youAl})`;
    c.beginPath();
    c.arc(you.x, you.y, Math.max(3, dot * 1.7), 0, TAU);
    c.fill();
    for (let i = 0; i < Math.min(6, s.sparks); i++) {
      const a = this.t * 0.9 + (i * TAU) / 6;
      const rad =
        (s.stage === 'you' ? 20 : 12) * Math.min(2.4, Math.max(0.5, this.cam.z)) * 0.5 * this.unit() + 9;
      c.fillStyle = 'rgba(190,205,255,0.95)';
      c.beginPath();
      c.arc(you.x + Math.cos(a) * rad, you.y + Math.sin(a) * rad * 0.9, 1.7, 0, TAU);
      c.fill();
    }
    if (s.stage !== 'open' && s.stage !== 'hub' && s.stage !== 'dna' && this.cam.z > 0.5)
      this.label(you.x, you.y, s.name || 'You', 0.95, { left: true });

    // Edges fall away into the dark.
    g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, big * 0.75);
    g.addColorStop(0, 'rgba(4,6,13,0)');
    g.addColorStop(1, 'rgba(4,6,13,0.78)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
}
