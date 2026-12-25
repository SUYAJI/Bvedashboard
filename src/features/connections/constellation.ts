// Where everyone stands: the member in the middle, the people they know in a ring around them, and
// past each of those the people they could introduce. Pure, so it can be checked without a page.
import type { Size } from '../../lib/useSize.ts';

interface Star {
  id: string;
  x: number;
  y: number;
  angle: number;
}

interface Someone {
  id: string;
}

export interface Constellation {
  you: { x: number; y: number };
  near: Star[];
  far: Star[];
}

/** Room each person takes, from the centre of their disc to the edge of their name. */
interface Room {
  near: number;
  far: number;
}

const ROUNDS = 160;

export const roomFor = ({ width }: Size): Room =>
  width < 520 ? { near: 32, far: 25 } : width < 760 ? { near: 46, far: 38 } : { near: 54, far: 44 };

/** People who lead on to others are set evenly round the ring, with the rest between them. */
function spreadOut(near: readonly Someone[], far: ReadonlyArray<{ via: string }>): Someone[] {
  const lead = new Set(far.map((p) => p.via));
  const leaders = near.filter((p) => lead.has(p.id));
  const others = near.filter((p) => !lead.has(p.id));
  if (!leaders.length) return others;
  return near.map((_, i) => {
    const nth = Math.floor((i * leaders.length) / near.length);
    const starts = i === Math.ceil((nth * near.length) / leaders.length);
    return starts && leaders[nth] ? leaders[nth] : others[i - nth - 1];
  });
}

export function constellation(
  near: readonly Someone[],
  far: ReadonlyArray<Someone & { via: string }>,
  size: Size,
): Constellation {
  const you = { x: size.width / 2, y: size.height / 2 };
  const room = roomFor(size);
  const reach = { x: size.width / 2 - room.far, y: size.height / 2 - room.far };
  // Set a little in and out by turns, so a full ring reads as people standing round and not a dial.
  const inner = spreadOut(near, far).map(({ id }, i): Star => {
    const angle = -Math.PI / 2 + (i / Math.max(1, near.length)) * Math.PI * 2;
    const out = (size.width < 520 ? 0.62 : 0.52) + (i % 2 ? 0.08 : -0.035);
    return {
      id,
      angle,
      x: you.x + Math.cos(angle) * reach.x * out,
      y: you.y + Math.sin(angle) * reach.y * out,
    };
  });
  makeRoom(inner, room.near, [], 0, size);
  const at = new Map(inner.map((star) => [star.id, star]));
  const kin = new Map<string, number>();
  const outer: Star[] = [];
  for (const { id, via } of far) {
    const from = at.get(via);
    const nth = kin.get(via) ?? 0;
    kin.set(via, nth + 1);
    const step = ((nth % 2 ? 1 : -1) * Math.ceil((nth + 1) / 2) * Math.PI) / 15;
    const angle = (from?.angle ?? 0) + step;
    const star = { id, angle, x: you.x + Math.cos(angle) * reach.x, y: you.y + Math.sin(angle) * reach.y };
    outer.push(star);
    // Someone further along the way than the ring can lead on in turn.
    at.set(id, star);
  }
  makeRoom(outer, room.far, inner, room.near, size);
  return { you, near: inner, far: outer };
}

/** Moves these people off one another and off everyone already standing, and keeps them inside. */
function makeRoom(moving: Star[], own: number, standing: readonly Star[], theirs: number, size: Size) {
  for (let round = 0; round < ROUNDS; round++) {
    for (const star of moving) {
      const push = (other: Star, apart: number) => {
        const [dx, dy] = [star.x - other.x, star.y - other.y];
        const d = Math.hypot(dx, dy) || 0.01;
        if (d >= apart) return;
        star.x += (dx / d) * (apart - d) * 0.5;
        star.y += (dy / d) * (apart - d) * 0.5;
      };
      for (const other of standing) push(other, own + theirs);
      for (const other of moving) if (other !== star) push(other, own * 2);
      star.x = Math.min(size.width - own, Math.max(own, star.x));
      star.y = Math.min(size.height - own, Math.max(own, star.y));
    }
  }
}

/** A thread between two people that bows a little, always the same way for the same two. */
export function threadPath(
  from: { x: number; y: number },
  to: { x: number; y: number },
  bend = 0.12,
): string {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const [mx, my] = [(from.x + to.x) / 2 - dy * bend, (from.y + to.y) / 2 + dx * bend];
  const n = (value: number) => value.toFixed(1);
  return `M${n(from.x)} ${n(from.y)}Q${n(mx)} ${n(my)} ${n(to.x)} ${n(to.y)}`;
}
