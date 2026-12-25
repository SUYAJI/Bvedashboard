// Draws the tree. It grows when the page opens, then its leaves move a little in the air. The boughs
// are drawn once and kept, so only the leaves are drawn again.
import { TREE, type Bough, type LeafSpot, type Point, type Tree } from './tree.ts';

export interface TreeLeaf {
  colour: string;
  yours: boolean;
}

/** The member is this blue on every screen. */
const YOURS = '#1a1fdb';
const GROW_SECONDS = 2.6;
const FRAME_MS = 1000 / 30;
const BARK = ['#5a3a2c', '#2b1a16'] as const;
/** A limb that is not the one being looked at, set back in the mist. */
const MISTED = '#b98261';
/** How near the pointer has to be to a leaf, in the tree's own units. */
const REACH = 16;

const ease = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

export class TreeCanvas {
  readonly #canvas: HTMLCanvasElement;
  readonly #ctx: CanvasRenderingContext2D;
  readonly #wood = document.createElement('canvas');
  readonly #still: boolean;
  #tree: Tree = { boughs: [], leaves: [], names: [] };
  #leaves: readonly TreeLeaf[] = [];
  #limb: number | null = null;
  #near: number | null = null;
  #grown = 0;
  #woodGrown = -1;
  #clock = 0;
  #last = 0;
  #frame = 0;

  constructor(canvas: HTMLCanvasElement, still: boolean) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No canvas');
    this.#canvas = canvas;
    this.#ctx = ctx;
    this.#still = still;
    if (still) this.#grown = 1;
  }

  /** What hangs on the tree. A tree that has grown stays grown when a leaf is added. */
  set(tree: Tree, leaves: readonly TreeLeaf[]) {
    this.#tree = tree;
    this.#leaves = leaves;
    this.#woodGrown = -1;
    this.#wake();
  }

  /** Holds one limb up to the light, or all of them. */
  choose(limb: number | null) {
    this.#limb = limb;
    this.#woodGrown = -1;
    this.#wake();
  }

  point(near: number | null) {
    if (near === this.#near) return;
    this.#near = near;
    this.#wake();
  }

  resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const [width, height] = [this.#canvas.clientWidth, this.#canvas.clientHeight].map((side) =>
      Math.round(side * ratio),
    );
    if (this.#canvas.width === width && this.#canvas.height === height) return;
    this.#canvas.width = this.#wood.width = width;
    this.#canvas.height = this.#wood.height = height;
    this.#woodGrown = -1;
    this.#wake();
  }

  destroy() {
    cancelAnimationFrame(this.#frame);
  }

  /** How the tree's units sit on the page: its own size, standing on the bottom edge. */
  #fit() {
    const { clientWidth: width, clientHeight: height } = this.#canvas;
    const scale = Math.min(width / TREE.width, height / TREE.height);
    return { scale, x: (width - TREE.width * scale) / 2, y: height - TREE.height * scale };
  }

  /** Where a point of the tree is on the page. */
  onPage({ x, y }: Point): Point {
    const fit = this.#fit();
    return { x: fit.x + x * fit.scale, y: fit.y + y * fit.scale };
  }

  /** The leaf at a point of the page, if there is one. */
  leafAt(x: number, y: number): number | null {
    const fit = this.#fit();
    const [tx, ty] = [(x - fit.x) / fit.scale, (y - fit.y) / fit.scale];
    let best: number | null = null;
    let least = REACH;
    this.#tree.leaves.forEach((leaf, i) => {
      if (this.#limb !== null && leaf.limb !== this.#limb) return;
      const d = Math.hypot(leaf.x - tx, leaf.y - ty);
      if (d < least) [best, least] = [i, d];
    });
    return best;
  }

  #wake() {
    if (this.#frame) return;
    this.#last = 0;
    this.#frame = requestAnimationFrame(this.#tick);
  }

  #tick = (time: number) => {
    this.#frame = 0;
    if (!this.#still) this.#frame = requestAnimationFrame(this.#tick);
    if (document.hidden || (this.#last && time - this.#last < FRAME_MS - 2)) return;
    const dt = this.#last ? Math.min((time - this.#last) / 1000, 0.1) : 0;
    this.#last = time;
    this.#clock += dt;
    this.#grown = Math.min(1, this.#grown + dt / GROW_SECONDS);
    this.#draw();
  };

  #place(ctx: CanvasRenderingContext2D) {
    const ratio = this.#canvas.width / Math.max(1, this.#canvas.clientWidth);
    const { scale, x, y } = this.#fit();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.#canvas.width, this.#canvas.height);
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * x, ratio * y);
  }

  /** One bough as a tapering shape, drawn as far along as it has grown. */
  #bough(ctx: CanvasRenderingContext2D, bough: Bough, far: number) {
    const { from, bend, to, thick } = bough;
    const STEPS = 8;
    const left: Point[] = [];
    const right: Point[] = [];
    for (let i = 0; i <= STEPS; i++) {
      const t = (i / STEPS) * far;
      const x = (1 - t) ** 2 * from.x + 2 * (1 - t) * t * bend.x + t ** 2 * to.x;
      const y = (1 - t) ** 2 * from.y + 2 * (1 - t) * t * bend.y + t ** 2 * to.y;
      const dx = 2 * (1 - t) * (bend.x - from.x) + 2 * t * (to.x - bend.x);
      const dy = 2 * (1 - t) * (bend.y - from.y) + 2 * t * (to.y - bend.y);
      const d = Math.hypot(dx, dy) || 1;
      // The trunk flares where it meets the ground.
      const flare = bough.limb === null ? 26 * (1 - t) ** 5 : 0;
      const half = (thick[0] + (thick[1] - thick[0]) * t) / 2 + flare;
      left.push({ x: x - (dy / d) * half, y: y + (dx / d) * half });
      right.push({ x: x + (dy / d) * half, y: y - (dx / d) * half });
    }
    ctx.beginPath();
    [...left, ...right.reverse()].forEach(({ x, y }, i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
    const end = left[STEPS];
    const other = right[0];
    ctx.beginPath();
    ctx.arc(
      (end.x + other.x) / 2,
      (end.y + other.y) / 2,
      Math.hypot(end.x - other.x, end.y - other.y) / 2,
      0,
      7,
    );
    ctx.fill();
  }

  #drawWood() {
    if (this.#woodGrown === this.#grown) return;
    this.#woodGrown = this.#grown;
    const ctx = this.#wood.getContext('2d')!;
    this.#place(ctx);
    const light = ctx.createLinearGradient(0, 0, TREE.width, TREE.height);
    light.addColorStop(0, BARK[0]);
    light.addColorStop(1, BARK[1]);
    const back = (bough: Bough) => this.#limb !== null && bough.limb !== null && bough.limb !== this.#limb;
    const draw = (bough: Bough) => {
      const far = ease((this.#grown - bough.after * 0.62) / 0.3);
      if (far > 0) this.#bough(ctx, bough, far);
    };
    ctx.fillStyle = MISTED;
    this.#tree.boughs.filter(back).forEach(draw);
    ctx.fillStyle = light;
    this.#tree.boughs.filter((bough) => !back(bough)).forEach(draw);
  }

  #leaf(ctx: CanvasRenderingContext2D, spot: LeafSpot, leaf: TreeLeaf, near: boolean) {
    const out = ease((this.#grown - spot.after * 0.7) / 0.3);
    if (out <= 0) return;
    const sway = this.#still ? 0 : Math.sin(this.#clock * 1.1 + spot.x * 0.02 + spot.angle) * 0.16;
    const size = spot.size * out * (near ? 1.9 : leaf.yours ? 2 : 1);
    const away = this.#limb !== null && spot.limb !== this.#limb;
    ctx.save();
    ctx.translate(spot.x + sway * 7, spot.y + sway * 3);
    ctx.rotate(spot.angle + sway);
    ctx.globalAlpha = away ? 0.2 : 1;
    if (leaf.yours && !away) {
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 40;
    }
    ctx.fillStyle = leaf.yours ? YOURS : leaf.colour;
    ctx.beginPath();
    ctx.moveTo(-size, 0);
    ctx.quadraticCurveTo(-size * 0.1, -size * 0.86, size * 1.15, 0);
    ctx.quadraticCurveTo(-size * 0.1, size * 0.86, -size, 0);
    ctx.fill();
    if (leaf.yours && !away) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    // The half of a leaf turned to the light.
    ctx.globalAlpha *= 0.26;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-size, 0);
    ctx.quadraticCurveTo(-size * 0.1, -size * 0.86, size * 1.15, 0);
    ctx.fill();
    ctx.restore();
  }

  #draw() {
    this.#drawWood();
    const ctx = this.#ctx;
    this.#place(ctx);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.#wood, 0, 0);
    ctx.restore();
    const last: number[] = [];
    this.#tree.leaves.forEach((spot, i) => {
      const leaf = this.#leaves[i];
      if (!leaf) return;
      // The member's own, and the one being pointed at, hang in front.
      if (leaf.yours || i === this.#near) last.push(i);
      else this.#leaf(ctx, spot, leaf, false);
    });
    for (const i of last) this.#leaf(ctx, this.#tree.leaves[i], this.#leaves[i], i === this.#near);
  }
}
