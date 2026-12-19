// Drawing the night model onto a canvas. Pure functions of (world, beats, time).
import type { World, Id, Project } from '../sim/types.ts';
import type { IndicatorKey } from '../sim/indicators.ts';
import { monthOf } from '../sim/calendar.ts';
import { bal } from '../sim/accounts.ts';
import { stockCount } from '../sim/items.ts';
import { buildProgress } from '../sim/projects.ts';
import {
  type Geometry,
  arcPoint,
  easeInOut,
  easeOut,
  RIVER,
  COLUMBIA,
  SLOUGH,
  CITY_OUTLINE,
  FUND_ID,
  STORE_ID,
} from './geometry.ts';
import { PHASES, type Beat } from './beats.ts';
import { NIGHT, SKY, CAT_COLOR } from './palette.ts';
import type { Pt } from '../app/geo.ts';

export interface View {
  /** css pixels */
  width: number;
  height: number;
  /** sheet → px */
  scale: number;
  ox: number;
  oy: number;
}

// The city outline spans roughly 6..99 × 9..99 on the sheet; fit that box with a margin.
const BOX = { x0: 4, y0: 7, x1: 100, y1: 100 };
export function fitView(width: number, height: number): View {
  const bw = BOX.x1 - BOX.x0,
    bh = BOX.y1 - BOX.y0;
  const scale = Math.min(width / bw, height / bh) * 0.96;
  return {
    width,
    height,
    scale,
    ox: (width - bw * scale) / 2 - BOX.x0 * scale,
    oy: (height - bh * scale) / 2 - BOX.y0 * scale,
  };
}
export const toPx = (v: View, p: Pt): Pt => [v.ox + p[0] * v.scale, v.oy + p[1] * v.scale];
export const toSheet = (v: View, x: number, y: number): Pt => [(x - v.ox) / v.scale, (y - v.oy) / v.scale];

export interface RenderState {
  prev: World | undefined;
  cur: World;
  beats: Beat[];
  /** 0..1 within the week; 1 = settled */
  phase: number;
  /** wall-clock seconds for ambient motion */
  clock: number;
  layer: IndicatorKey;
  hover: { type: 'place' | 'hood' | 'person'; id: Id } | null;
  selected: { type: 'place' | 'hood' | 'person'; id: Id } | null;
  ghost?: World;
  reduceMotion: boolean;
  playerId?: Id;
  /** Requests on the table: place id → funded share 0..1 (drawn as an open ring that fills). */
  marks?: Record<Id, number>;
  /** Places to pulse (hovered request). */
  pulse?: Id[];
}

let grain: HTMLCanvasElement | null = null;
function grainPattern(ctx: CanvasRenderingContext2D) {
  if (!grain) {
    grain = document.createElement('canvas');
    grain.width = grain.height = 160;
    const g = grain.getContext('2d')!;
    const img = g.createImageData(160, 160);
    let s = 12345;
    for (let i = 0; i < img.data.length; i += 4) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const v = 200 + ((s >>> 24) % 56);
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 10;
    }
    g.putImageData(img, 0, 0);
  }
  return ctx.createPattern(grain, 'repeat');
}

function path(ctx: CanvasRenderingContext2D, v: View, pts: Pt[], close = false) {
  ctx.beginPath();
  pts.forEach((p, i) => {
    const [x, y] = toPx(v, p);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  if (close) ctx.closePath();
}

function smooth(ctx: CanvasRenderingContext2D, v: View, pts: Pt[]) {
  const px = pts.map((p) => toPx(v, p));
  ctx.beginPath();
  ctx.moveTo(px[0][0], px[0][1]);
  for (let i = 1; i < px.length - 1; i++) {
    const [x0, y0] = px[i],
      [x1, y1] = px[i + 1];
    ctx.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
  }
  const last = px[px.length - 1];
  ctx.lineTo(last[0], last[1]);
}

function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((x, i) => Math.round(x + (pb[i] - x) * t)).join(',')})`;
}

/** Static ground: sky, cells, rivers. Cached by the caller per (world, layer, size). */
export function drawGround(
  ctx: CanvasRenderingContext2D,
  v: View,
  w: World,
  g: Geometry,
  layer: IndicatorKey,
) {
  ctx.fillStyle = NIGHT.ground;
  ctx.fillRect(0, 0, v.width, v.height);
  // sky wash by month, strongest at the top
  const grad = ctx.createLinearGradient(0, 0, 0, v.height);
  grad.addColorStop(0, SKY[monthOf(w.week)]);
  grad.addColorStop(0.7, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, v.width, v.height);
  // outline halo
  path(ctx, v, CITY_OUTLINE, true);
  ctx.fillStyle = 'rgba(20, 26, 38, 0.6)';
  ctx.fill();
  // cells
  const snap = w.history[w.history.length - 1];
  for (const n of w.neighborhoods) {
    const poly = g.innerCells[n.id];
    if (!poly) continue;
    const val = snap?.hoods[n.id]?.[layer] ?? 0;
    const t = Math.max(0, Math.min(1, layer === 'coop' || layer === 'trust' ? (val - 0.15) / 0.65 : val));
    path(ctx, v, poly, true);
    ctx.fillStyle = mix(NIGHT.cell, NIGHT.cellLit, t);
    ctx.fill();
    ctx.strokeStyle = NIGHT.cellEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    // inner edge light
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = `rgba(150, 190, 255, ${0.04 + 0.1 * t})`;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();
  }
  // rivers
  for (const [pts, wdt] of [
    [COLUMBIA, 3.2],
    [RIVER, 2.4],
    [SLOUGH, 1.1],
  ] as Array<[Pt[], number]>) {
    smooth(ctx, v, pts);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = NIGHT.river;
    ctx.lineWidth = wdt * v.scale;
    ctx.stroke();
    smooth(ctx, v, pts);
    ctx.strokeStyle = NIGHT.riverSheen;
    ctx.lineWidth = Math.max(1, 0.25 * v.scale);
    ctx.stroke();
  }
  // grain
  const pat = grainPattern(ctx);
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, v.width, v.height);
  }
  // vignette
  const vg = ctx.createRadialGradient(
    v.width / 2,
    v.height / 2,
    Math.min(v.width, v.height) * 0.35,
    v.width / 2,
    v.height / 2,
    Math.max(v.width, v.height) * 0.75,
  );
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(4, 6, 10, 0.55)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, v.width, v.height);
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgbaPrefix: string, a: number) {
  if (r <= 0 || a <= 0) return;
  const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `${rgbaPrefix}${a})`);
  gr.addColorStop(0.5, `${rgbaPrefix}${a * 0.35})`);
  gr.addColorStop(1, `${rgbaPrefix}0)`);
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

interface PlaceLook {
  fraction: number;
  stage: Project['stage'];
  progress: number;
  residents: number;
  rooms: number;
}

function lookOf(p: Project | undefined, w: World): PlaceLook {
  if (!p) return { fraction: 0, stage: 'building', progress: 0, residents: 0, rooms: 0 };
  const o = p.output[p.output.length - 1];
  const ran = o && o.week === w.week;
  return {
    fraction: p.stage === 'operating' && ran ? o.fraction : 0,
    stage: p.stage,
    progress: p.stage === 'building' ? buildProgress(p) : 1,
    residents: p.residents.filter((r) => r.until === undefined || r.until > w.week).length,
    rooms: p.operation.housing ? p.operation.capacity : 0,
  };
}

const stateBeatFor = (beats: Beat[], id: Id, kinds: string[]) =>
  beats.find((b) => b.to === id && kinds.includes(b.kind));

/** Everything that moves: people, places, institutions, beats. */
export function drawScene(ctx: CanvasRenderingContext2D, v: View, g: Geometry, s: RenderState) {
  const { cur, prev, beats, phase, clock } = s;
  const px = (p: Pt) => toPx(v, p);
  const u = v.scale; // one sheet unit in px

  // --- people ---
  const onCrew = new Set(
    cur.commitments.filter((c) => c.status === 'active' && c.unit === 'hours/week').map((c) => c.personId),
  );
  for (const person of cur.people) {
    const pos = g.personPos[person.id];
    if (!pos) continue;
    const [x, y] = px(pos);
    const active = onCrew.has(person.id);
    const isPlayer = person.id === s.playerId;
    const r = Math.max(1.1, (isPlayer ? 0.55 : active ? 0.34 : 0.26) * u);
    ctx.fillStyle = isPlayer
      ? NIGHT.blueLight
      : active
        ? 'rgba(255, 236, 205, 0.85)'
        : 'rgba(220, 228, 240, 0.32)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (isPlayer) glow(ctx, x, y, 2.4 * u, 'rgba(111, 155, 255, ', 0.5);
  }

  // --- institutions: the Storehouse and the fund ---
  {
    const [x, y] = px(g.storePos);
    const stock = stockCount(cur.stock[STORE_ID] ?? {});
    const level = Math.min(1, stock / 160);
    const sz = 1.9 * u;
    glow(ctx, x, y, 4.5 * u, 'rgba(240, 179, 90, ', 0.18 + 0.2 * level);
    ctx.fillStyle = 'rgba(20, 24, 32, 0.9)';
    ctx.strokeStyle = NIGHT.goods;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.rect(x - sz, y - sz * 0.8, sz * 2, sz * 1.6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = `rgba(240, 179, 90, ${0.5 + 0.4 * level})`;
    ctx.fillRect(x - sz + 2, y + sz * 0.8 - 2 - (sz * 1.6 - 4) * level, sz * 2 - 4, (sz * 1.6 - 4) * level);
  }
  {
    const [x, y] = px(g.fundPos);
    const balance = bal(cur, 'money', FUND_ID);
    const level = Math.max(0, Math.min(1, balance / 3000));
    const r = 1.8 * u;
    const roundBeat = beats.find((b) => b.kind === 'round');
    const firing =
      roundBeat && phase >= roundBeat.t0 && phase <= roundBeat.t1 + 0.1
        ? 1 - Math.min(1, (phase - roundBeat.t0) / 0.16)
        : 0;
    glow(ctx, x, y, (4 + 6 * firing) * u, NIGHT.hearthGlow, 0.22 + 0.35 * level + 0.3 * firing);
    ctx.strokeStyle = NIGHT.hearth;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(230, 236, 247, 0.9)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, r - 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * level);
    ctx.closePath();
    ctx.fill();
    if (firing > 0 && !s.reduceMotion) {
      for (let k = 0; k < 3; k++) {
        const rr = r + ((1 - firing) * 9 + k * 2.5) * u;
        ctx.strokeStyle = `rgba(230, 236, 247, ${0.5 * firing * (1 - k * 0.3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  // --- places ---
  const outputWin = PHASES.output;
  for (const p of cur.projects) {
    if (p.id === 'pj-storehouse') continue;
    const pos = g.placePos[p.id];
    if (!pos) continue;
    const [x, y] = px(pos);
    const now = lookOf(p, cur);
    const before = lookOf(
      prev?.projects.find((q) => q.id === p.id),
      prev ?? cur,
    );
    // gate state changes until their beat
    const opened = stateBeatFor(beats, p.id, ['opened']);
    const paused = stateBeatFor(beats, p.id, ['paused']);
    const resumed = stateBeatFor(beats, p.id, ['resumed']);
    const emerged = stateBeatFor(beats, p.id, ['emerged']);
    let stage = now.stage;
    if (opened && phase < opened.t0) stage = 'building';
    if (paused && phase < paused.t0) stage = 'operating';
    if (resumed && phase < resumed.t0) stage = 'paused';
    if (emerged && phase < emerged.t0) continue;
    const k = Math.max(0, Math.min(1, (phase - outputWin[0]) / (outputWin[1] - outputWin[0])));
    const fraction = before.fraction + (now.fraction - before.fraction) * easeInOut(k);
    const breathe = s.reduceMotion ? 0 : 0.06 * Math.sin(clock * 1.3 + x * 0.01);
    const hot = s.hover?.id === p.id || s.selected?.id === p.id;

    if (stage === 'operating') {
      const a = 0.25 + 0.6 * fraction + breathe;
      glow(ctx, x, y, (3.2 + 3.5 * fraction) * u, NIGHT.lanternGlow, a);
      ctx.fillStyle = NIGHT.lantern;
      ctx.beginPath();
      ctx.arc(x, y, (0.9 + 0.5 * fraction) * u, 0, Math.PI * 2);
      ctx.fill();
      if (now.rooms) {
        for (let i = 0; i < now.rooms; i++) {
          const ang = -Math.PI / 2 + (i / now.rooms) * Math.PI * 2;
          const rx = x + Math.cos(ang) * 2.2 * u,
            ry = y + Math.sin(ang) * 2.2 * u;
          ctx.fillStyle = i < now.residents ? NIGHT.lantern : 'rgba(255, 215, 154, 0.2)';
          ctx.fillRect(rx - 0.35 * u, ry - 0.35 * u, 0.7 * u, 0.7 * u);
        }
      }
    } else if (stage === 'paused') {
      const flick = s.reduceMotion ? 0 : 0.1 * Math.sin(clock * 7 + y);
      glow(ctx, x, y, 2.4 * u, 'rgba(180, 110, 80, ', 0.18 + flick);
      ctx.fillStyle = NIGHT.lanternDim;
      ctx.beginPath();
      ctx.arc(x, y, 0.9 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 180, 140, 0.5)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.arc(x, y, 1.6 * u, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (stage === 'building') {
      const prog = emerged
        ? 0
        : before.progress +
          (now.progress - before.progress) * easeInOut(Math.min(1, phase / PHASES.hours[1]));
      ctx.strokeStyle = 'rgba(201, 162, 106, 0.45)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.arc(x, y, 1.5 * u, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = NIGHT.building;
      ctx.lineWidth = Math.max(1.5, 0.35 * u);
      ctx.beginPath();
      ctx.arc(x, y, 1.5 * u, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
      ctx.stroke();
      ctx.fillStyle = 'rgba(201, 162, 106, 0.35)';
      ctx.beginPath();
      ctx.arc(x, y, 0.55 * u, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = NIGHT.complete;
      ctx.beginPath();
      ctx.arc(x, y, 0.8 * u, 0, Math.PI * 2);
      ctx.fill();
    }
    if (hot) {
      ctx.strokeStyle = 'rgba(232, 235, 241, 0.9)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, 2.6 * u, 0, Math.PI * 2);
      ctx.stroke();
    }
    // ghost: the other future's state as an outer ring
    if (s.ghost) {
      const gp = s.ghost.projects.find((q) => q.id === p.id);
      const gl = lookOf(gp, s.ghost);
      ctx.strokeStyle = NIGHT.ghost;
      ctx.lineWidth = 1.2;
      if (gp && gl.stage !== now.stage) ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.arc(
        x,
        y,
        3.1 * u,
        -Math.PI / 2,
        -Math.PI / 2 +
          Math.PI *
            2 *
            (gp
              ? gl.stage === 'operating'
                ? Math.max(0.04, gl.fraction)
                : gl.stage === 'building'
                  ? gl.progress
                  : 0.02
              : 0.02),
      );
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // --- beats ---
  for (const b of beats) {
    if (phase < b.t0) continue;
    const local = Math.min(1, (phase - b.t0) / Math.max(0.001, b.t1 - b.t0));
    const done = phase > b.t1;
    const col = CAT_COLOR[b.cat] ?? NIGHT.state;
    if (b.from && b.to && !done) {
      // a travelling particle
      const a = g.at(b.from),
        c = g.at(b.to);
      const t = easeInOut(local);
      const bend = b.cat === 'credits' ? -0.2 : 0.16;
      const [x, y] = px(arcPoint(a, c, t, bend));
      const size =
        b.cat === 'goods'
          ? Math.min(0.9, 0.3 + Math.sqrt(b.qty ?? 1) * 0.08)
          : b.cat === 'money'
            ? 0.28
            : b.cat === 'people'
              ? 0.42
              : 0.3;
      // trail
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = Math.max(1, size * u * 0.9);
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const tt = Math.max(0, t - i * 0.03);
        const [tx, ty] = px(arcPoint(a, c, tt, bend));
        if (i === 0) ctx.moveTo(tx, ty);
        else ctx.lineTo(tx, ty);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1.2, size * u), 0, Math.PI * 2);
      ctx.fill();
      if (b.cat === 'goods' || b.cat === 'people')
        glow(ctx, x, y, 2.2 * u, b.cat === 'goods' ? 'rgba(240, 179, 90, ' : 'rgba(255, 233, 199, ', 0.35);
      continue;
    }
    // arrivals: a point lighting up at home
    if (b.kind === 'arrived' && b.to) {
      const [x, y] = px(g.at(b.to));
      const r = (0.5 + 2.5 * easeOut(local)) * u;
      ctx.strokeStyle = `rgba(255, 233, 199, ${(1 - local) * 0.8})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
      continue;
    }
    if (!b.to && b.kind !== 'round') continue;
    const target = b.kind === 'round' ? g.fundPos : g.at(b.to!);
    const [x, y] = px(target);
    const fade = done ? Math.max(0, 1 - (phase - b.t1) / 0.12) : 1;
    if (fade <= 0) continue;
    if (b.kind === 'output' && (b.qty ?? 0) > 0) {
      const r = (1.5 + 3.5 * easeOut(local)) * u;
      ctx.strokeStyle = `rgba(255, 215, 154, ${(1 - local) * 0.7 * fade})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
      if (b.importance >= 1) {
        ctx.font = `600 ${Math.max(10, 1.5 * u)}px "Bricolage Grotesque", sans-serif`;
        ctx.fillStyle = `rgba(255, 236, 205, ${fade * (0.3 + 0.7 * Math.min(1, local * 3))})`;
        ctx.textAlign = 'center';
        ctx.fillText(`+${b.qty}`, x, y - (2.6 + 2.5 * easeOut(local)) * u);
      }
    } else if (b.kind === 'opened' || b.kind === 'resumed' || b.kind === 'finished' || b.kind === 'emerged') {
      const n = b.kind === 'opened' ? 3 : 1;
      for (let k = 0; k < n; k++) {
        const lt = Math.max(0, Math.min(1, local * 1.3 - k * 0.2));
        const r = (1 + (b.kind === 'opened' ? 9 : 4) * easeOut(lt)) * u;
        ctx.strokeStyle = `rgba(255, 230, 190, ${(1 - lt) * 0.8 * fade})`;
        ctx.lineWidth = b.kind === 'opened' ? 1.6 : 1;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (b.kind === 'opened')
        glow(ctx, x, y, (6 - 3 * local) * u, NIGHT.lanternGlow, (1 - local) * 0.9 * fade);
    } else if (b.kind === 'paused') {
      glow(ctx, x, y, 4 * u, 'rgba(180, 110, 80, ', (1 - local) * 0.5 * fade);
    } else if (b.kind === 'gathering') {
      glow(
        ctx,
        x,
        y,
        (3 + 2 * Math.sin(local * Math.PI)) * u,
        'rgba(255, 233, 199, ',
        0.25 * Math.sin(local * Math.PI) * fade,
      );
    } else if (b.kind === 'spoiled') {
      ctx.fillStyle = `rgba(160, 165, 175, ${(1 - local) * 0.5 * fade})`;
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.arc(
          x + (k - 1.5) * 0.8 * u,
          y - (1 + local * 3) * u - k * 0.3 * u,
          (0.3 + local * 0.5) * u,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
  }

  // --- requests on the table: open ring, filled as money is allotted ---
  if (s.marks) {
    for (const [id, share] of Object.entries(s.marks)) {
      const pos = g.at(id);
      if (!pos) continue;
      const [x, y] = toPx(v, pos);
      const hot = s.pulse?.includes(id);
      const r = (3.6 + (hot && !s.reduceMotion ? 0.5 * Math.sin(clock * 5) : 0)) * u;
      ctx.lineWidth = Math.max(1, 0.22 * u);
      ctx.strokeStyle = 'rgba(227, 212, 155, 0.35)';
      ctx.setLineDash([0.5 * u, 0.6 * u]);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (share > 0) {
        ctx.strokeStyle = NIGHT.money;
        ctx.lineWidth = Math.max(1.5, 0.34 * u);
        ctx.beginPath();
        ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, share));
        ctx.stroke();
      }
      if (hot) glow(ctx, x, y, 7 * u, 'rgba(227, 212, 155, ', 0.22);
    }
  }

  // --- hovered or selected neighborhood outline ---
  const hoodId = s.hover?.type === 'hood' ? s.hover.id : s.selected?.type === 'hood' ? s.selected.id : null;
  if (hoodId && g.cells[hoodId]) {
    path(ctx, v, g.innerCells[hoodId], true);
    ctx.strokeStyle = 'rgba(232, 235, 241, 0.6)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
}

/** Nearest place within reach, else the neighborhood under the point. */
export function hitTest(
  v: View,
  g: Geometry,
  w: World,
  x: number,
  y: number,
): { type: 'place' | 'hood'; id: Id } | null {
  const [sx, sy] = toSheet(v, x, y);
  let best: { id: Id; d: number } | null = null;
  for (const p of w.projects) {
    if (p.id === 'pj-storehouse') continue;
    const pos = g.placePos[p.id];
    if (!pos) continue;
    const d = Math.hypot(pos[0] - sx, pos[1] - sy);
    if (d < 2.6 && (!best || d < best.d)) best = { id: p.id, d };
  }
  if (best) return { type: 'place', id: best.id };
  const sd = Math.hypot(g.storePos[0] - sx, g.storePos[1] - sy);
  if (sd < 2.6) return { type: 'place', id: 'pj-storehouse' };
  for (const n of w.neighborhoods) {
    const poly = g.cells[n.id];
    if (poly && pointIn(poly, [sx, sy])) return { type: 'hood', id: n.id };
  }
  return null;
}

function pointIn(poly: Pt[], p: Pt): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i],
      [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
