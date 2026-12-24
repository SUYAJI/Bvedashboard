// The Portland cohort as a field of 144 points in 12 pods. Filled points have joined. Light moves
// between pods as things happen, and the member's own pod answers when they act.
import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';

const PODS = 12;
const PER_POD = 12;
const TAU = Math.PI * 2;

interface Point {
  pod: number;
  /** Position in a unit square, before the canvas is sized. */
  u: number;
  v: number;
}

const podCentre = (pod: number) => {
  const a = (pod / PODS) * TAU - Math.PI / 2;
  return { u: 0.5 + Math.cos(a) * 0.36, v: 0.5 + Math.sin(a) * 0.34 };
};

function layout(): Point[] {
  const points: Point[] = [];
  for (let pod = 0; pod < PODS; pod++) {
    const centre = podCentre(pod);
    for (let i = 0; i < PER_POD; i++) {
      const inner = i < 4;
      const b = (i / (inner ? 4 : 8)) * TAU + pod * 0.7;
      const ring = inner ? 0.028 : 0.062;
      points.push({ pod, u: centre.u + Math.cos(b) * ring, v: centre.v + Math.sin(b) * ring });
    }
  }
  return points;
}

const POINTS = layout();
/** The order people joined in: the member's pod first, then one person per pod in turn. */
const ORDER = [
  ...Array.from({ length: PER_POD }, (_, i) => i),
  ...Array.from(
    { length: PER_POD * (PODS - 1) },
    (_, k) => (1 + (k % (PODS - 1))) * PER_POD + Math.floor(k / (PODS - 1)),
  ),
];

interface Spark {
  from: number;
  to: number;
  born: number;
  own: boolean;
}

export function CohortField({ joined, pulse }: { joined: number; pulse: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const live = useRef({ joined, pulse, sparks: [] as Spark[] });

  useEffect(() => {
    live.current.joined = joined;
    if (pulse === live.current.pulse) return;
    live.current.pulse = pulse;
    const to = ORDER[(pulse * 31) % Math.max(1, joined)];
    live.current.sparks.push({ from: 0, to, born: performance.now(), own: true });
  }, [pulse, joined]);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    let frame = 0;
    let width = 0;
    let height = 0;
    let lastSpark = 0;
    let visible = true;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      width = el.clientWidth;
      height = el.clientHeight;
      el.width = Math.round(width * dpr);
      el.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduced) draw(performance.now());
    };
    const at = (p: Point) => [p.u * width, p.v * height] as const;

    const draw = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      const unit = Math.min(width, height);
      const filled = new Set(ORDER.slice(0, live.current.joined));

      for (let pod = 0; pod < PODS; pod++) {
        const centre = podCentre(pod);
        ctx.beginPath();
        ctx.arc(centre.u * width, centre.v * height, unit * 0.085, 0, TAU);
        ctx.strokeStyle = pod === 0 ? 'rgba(123, 224, 255, 0.55)' : 'rgba(165, 190, 255, 0.12)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      const sparks = live.current.sparks.filter((s) => now - s.born < 1600);
      live.current.sparks = sparks;
      for (const spark of sparks) {
        const k = (now - spark.born) / 1600;
        const [x0, y0] = at(POINTS[spark.from]);
        const [x1, y1] = at(POINTS[spark.to]);
        const mx = width / 2 + (x0 + x1 - width) * 0.12;
        const my = height / 2 + (y0 + y1 - height) * 0.12;
        const color = spark.own ? '127, 227, 180' : '123, 224, 255';
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(mx, my, x1, y1);
        ctx.strokeStyle = `rgba(${color}, ${0.5 * (1 - k)})`;
        ctx.lineWidth = spark.own ? 1.6 : 1;
        ctx.stroke();
        const e = k < 0.7 ? k / 0.7 : 1;
        const px = (1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * mx + e * e * x1;
        const py = (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * my + e * e * y1;
        ctx.beginPath();
        ctx.arc(px, py, spark.own ? 3.2 : 2.4, 0, TAU);
        ctx.fillStyle = `rgba(${color}, ${1 - k * 0.6})`;
        ctx.fill();
      }

      POINTS.forEach((p, i) => {
        const [x, y] = at(p);
        const r = unit * 0.011;
        const twinkle = reduced ? 1 : 0.78 + 0.22 * Math.sin(now / 900 + i * 1.7);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        if (filled.has(i)) {
          ctx.fillStyle =
            p.pod === 0 ? `rgba(123, 224, 255, ${twinkle})` : `rgba(173, 198, 255, ${0.85 * twinkle})`;
          ctx.fill();
        } else {
          ctx.strokeStyle = 'rgba(165, 190, 255, 0.35)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      });
    };

    const loop = (now: number) => {
      if (!visible || document.hidden) return;
      if (now - lastSpark > 1500) {
        lastSpark = now;
        const n = Math.max(2, live.current.joined);
        const from = ORDER[Math.floor((now / 13) % n)];
        const to = ORDER[Math.floor((now / 7) % n)];
        if (POINTS[from].pod !== POINTS[to].pod)
          live.current.sparks.push({ from, to, born: now, own: false });
      }
      draw(now);
      frame = requestAnimationFrame(loop);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      if (reduced) draw(performance.now());
      else frame = requestAnimationFrame(loop);
    };

    const resizer = new ResizeObserver(resize);
    resizer.observe(el);
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    watcher.observe(el);
    document.addEventListener('visibilitychange', start);
    resize();
    start();
    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      watcher.disconnect();
      document.removeEventListener('visibilitychange', start);
    };
  }, [reduced]);

  return (
    <canvas
      ref={canvas}
      className="cohort-canvas"
      role="img"
      aria-label={`${joined} of 144 people have joined the Portland cohort, in 12 pods. Your pod is highlighted.`}
    />
  );
}
