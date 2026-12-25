// The tree on the page, with each limb's name on it. The names are the way through it for anyone.
// Pointing at a leaf says what it is and whose.
import { useEffect, useMemo, useRef, useState } from 'react';
import { capital } from '../../lib/words.ts';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import { useSize } from '../../lib/useSize.ts';
import { COLOURS, type Resources } from './sectors.ts';
import { growTree } from './tree.ts';
import { TreeCanvas } from './TreeCanvas.ts';

interface TreeProps {
  resources: Resources | undefined;
  chosen: number | null;
  onChoose: (sector: number | null) => void;
}

export function Tree({ resources, chosen, onChoose }: TreeProps) {
  const frame = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef<TreeCanvas | null>(null);
  const size = useSize(frame);
  const still = useReducedMotion();
  const [near, setNear] = useState<{ leaf: number; x: number; y: number } | null>(null);

  const counts = resources?.sectors.map((sector) => sector.leaves.length).join(' ') ?? '';
  const tree = useMemo(() => (counts ? growTree(counts.split(' ').map(Number)) : null), [counts]);
  const leaves = useMemo(
    () =>
      resources?.sectors.flatMap((sector) =>
        sector.leaves.map((leaf) => ({ ...leaf, colour: COLOURS[sector.id] })),
      ) ?? [],
    [resources],
  );

  useEffect(() => {
    drawing.current = new TreeCanvas(canvas.current!, still);
    drawing.current.resize();
    return () => drawing.current?.destroy();
  }, [still]);
  useEffect(() => {
    if (tree) drawing.current?.set(tree, leaves);
  }, [tree, leaves, still]);
  useEffect(() => drawing.current?.choose(chosen), [chosen, still]);
  useEffect(() => drawing.current?.resize(), [size]);

  // The names are the same tree for the keyboard and for anyone who cannot see it, so pointing at
  // the leaves is an extra and is listened for on the drawing itself.
  useEffect(() => {
    const el = canvas.current!;
    const find = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const drawn = box.width / el.offsetWidth || 1;
      const [x, y] = [(e.clientX - box.left) / drawn, (e.clientY - box.top) / drawn];
      const leaf = drawing.current?.leafAt(x, y) ?? null;
      drawing.current?.point(leaf);
      setNear(leaf === null ? null : { leaf, x, y });
    };
    const leave = () => {
      drawing.current?.point(null);
      setNear(null);
    };
    el.addEventListener('pointermove', find);
    el.addEventListener('pointerdown', find);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', find);
      el.removeEventListener('pointerdown', find);
      el.removeEventListener('pointerleave', leave);
    };
  }, []);

  const at = near && leaves[near.leaf];
  const holder = at && resources?.holders[at.holder];
  const place = (limb: number) => {
    if (!tree || !size) return null;
    const scale = Math.min(size.width / 1000, size.height / 820);
    return {
      left: (size.width - 1000 * scale) / 2 + tree.names[limb].x * scale,
      top: size.height - 820 * scale + tree.names[limb].y * scale,
    };
  };

  return (
    <section ref={frame} className="rs-field" aria-label="The Community Resource Tree" aria-busy={!resources}>
      <canvas ref={canvas} aria-hidden="true" />
      <ul>
        {resources?.sectors.map((sector, i) => {
          const spot = place(i);
          return (
            spot && (
              <li key={sector.id} style={spot}>
                <button
                  type="button"
                  className="rs-limb"
                  aria-pressed={chosen === i}
                  onClick={() => onChoose(chosen === i ? null : i)}
                >
                  <i style={{ background: COLOURS[sector.id] }} aria-hidden="true" />
                  {capital(sector.id)}
                </button>
              </li>
            )
          );
        })}
      </ul>
      {near && at && holder && (
        <p className="rs-leaf" style={{ left: near.x, top: near.y }} aria-hidden="true">
          <b>{at.name}</b>
          {at.yours ? 'yours' : holder.first}
        </p>
      )}
    </section>
  );
}
