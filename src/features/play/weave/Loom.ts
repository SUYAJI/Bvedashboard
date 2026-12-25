// Draws the threads of light on a canvas over the ground. A thread grows from one end to the other
// when it is made, and carries beads of light while something is moving along it. The canvas only
// redraws while there is something moving.
import { along, threadBetween, type Around, type Point, type Thread } from './thread.ts';

export interface Link {
  id: string;
  from: Point;
  to: Point;
  /** The colour of its light. */
  tone: string;
  /** How much is moving along it right now, from 0 to 1. */
  flow?: number;
  around: Around;
  /** A line that did not hold: it fades instead of growing. */
  lost?: boolean;
}

interface Drawn {
  link: Link;
  thread: Thread;
  grown: number;
  faded: number;
}

const GROW_SECONDS = 0.9;
const FADE_SECONDS = 0.7;
const TRAVEL_SECONDS = 0.95;
const BEADS = 7;
/** How far the canvas reaches past the field on every side, so a thread is not cut at its edge. */
export const MARGIN = 120;

const smooth = (t: number) => t * t * (3 - 2 * t);

export class Loom {
  readonly #canvas: HTMLCanvasElement;
  readonly #ctx: CanvasRenderingContext2D;
  readonly #still: boolean;
  #drawn: Drawn[] = [];
  #loose: { from: Point; to: Point; tone: string } | null = null;
  #frame = 0;
  #last = 0;
  #clock = 0;

  constructor(canvas: HTMLCanvasElement, still: boolean) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No canvas');
    this.#canvas = canvas;
    this.#ctx = ctx;
    this.#still = still;
  }

  set(links: readonly Link[]) {
    this.#drawn = links.map((link) => {
      const had = this.#drawn.find((d) => d.link.id === link.id);
      const moved = !had || String([had.link.from, had.link.to]) !== String([link.from, link.to]);
      return {
        link,
        thread: moved ? threadBetween(link.id, link.from, link.to, link.around) : had.thread,
        grown: had?.grown ?? (this.#still ? 1 : 0),
        faded: had?.faded ?? 0,
      };
    });
    this.#wake();
  }

  /** The line in the member's hand, before it reaches anyone. */
  hold(loose: { from: Point; to: Point; tone: string } | null) {
    this.#loose = loose;
    this.#wake();
  }

  resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.#canvas.width = Math.round(this.#canvas.clientWidth * ratio);
    this.#canvas.height = Math.round(this.#canvas.clientHeight * ratio);
    this.#wake();
  }

  destroy() {
    cancelAnimationFrame(this.#frame);
  }

  #wake() {
    if (this.#frame) return;
    this.#last = performance.now();
    this.#frame = requestAnimationFrame(this.#tick);
  }

  #tick = (time: number) => {
    this.#frame = 0;
    const dt = Math.min((time - this.#last) / 1000, 0.1);
    this.#last = time;
    this.#clock += dt;
    let busy = false;
    for (const d of this.#drawn) {
      if (d.link.lost) d.faded = this.#still ? 1 : Math.min(1, d.faded + dt / FADE_SECONDS);
      if (d.grown < 1) d.grown = Math.min(1, d.grown + dt / GROW_SECONDS);
      busy ||= d.grown < 1 || (d.link.lost === true && d.faded < 1) || (!this.#still && !!d.link.flow);
    }
    this.#draw();
    if (busy) this.#frame = requestAnimationFrame(this.#tick);
  };

  #stroke(points: readonly Point[], width: number, colour: string, alpha: number) {
    if (points.length < 2 || alpha <= 0) return;
    const c = this.#ctx;
    c.globalAlpha = alpha;
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length - 1; i++) {
      const [x, y] = points[i];
      c.quadraticCurveTo(x, y, (x + points[i + 1][0]) / 2, (y + points[i + 1][1]) / 2);
    }
    const end = points[points.length - 1];
    c.lineTo(end[0], end[1]);
    c.stroke();
  }

  #light(points: readonly Point[], tone: string, alpha: number, scale: number) {
    // Dark first, so the light reads on pale mist, then its glow, then a white core.
    this.#stroke(points, 9 * scale, '#0a102c', 0.16 * alpha);
    this.#stroke(points, 6 * scale, tone, 0.55 * alpha);
    this.#stroke(points, 3.4 * scale, tone, alpha);
    this.#stroke(points, 1.3 * scale, '#ffffff', 0.95 * alpha);
  }

  #draw() {
    const c = this.#ctx;
    const { width, clientWidth } = this.#canvas;
    const ratio = width / Math.max(1, clientWidth);
    const scale = Math.max(1, clientWidth / 1500);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.#canvas.width, this.#canvas.height);
    c.setTransform(ratio, 0, 0, ratio, MARGIN * ratio, MARGIN * ratio);
    c.lineCap = 'round';
    c.lineJoin = 'round';

    for (const { link, thread, grown, faded } of this.#drawn) {
      const alpha = 1 - faded;
      if (alpha <= 0) continue;
      const far = smooth(grown) * (thread.line.length - 1);
      const line = [...thread.line.slice(0, Math.floor(far) + 1), along(thread.line, smooth(grown))];
      if (!link.lost)
        thread.strands.forEach((strand, n) => {
          const start = 0.25 + n * 0.18;
          const out = Math.max(0, (grown - start) / (1 - start));
          this.#stroke(
            strand.slice(0, 1 + Math.ceil(out * (strand.length - 1))),
            1.4 * scale,
            link.tone,
            0.55 * alpha,
          );
        });
      this.#light(line, link.tone, alpha, scale);

      const flow = link.flow ?? 0;
      if (flow > 0) {
        const beads = Math.max(1, Math.round(BEADS * flow));
        for (let i = 0; i < beads; i++) {
          const t = this.#still ? (i + 0.5) / beads : (this.#clock / TRAVEL_SECONDS + i / beads) % 1;
          const [x, y] = along(thread.line, t);
          const r = (3.4 + 3.6 * flow) * scale;
          c.globalAlpha = 0.35;
          c.fillStyle = link.tone;
          c.beginPath();
          c.arc(x, y, r * 2.1, 0, Math.PI * 2);
          c.fill();
          c.globalAlpha = 1;
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.arc(x, y, r, 0, Math.PI * 2);
          c.fill();
        }
      }
    }
    if (this.#loose) {
      const { from, to, tone } = this.#loose;
      this.#light([from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], to], tone, 0.9, scale);
    }
    c.globalAlpha = 1;
  }
}
