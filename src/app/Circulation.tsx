// The circulation view: where hours, goods, simulated dollars or credits came
// from, which pools and places they passed through, and where they ended up.
// Four fixed columns. Links that run backwards (a place sending surplus to the
// fund, a place returning tools to the Storehouse) loop underneath.

import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { World } from '../sim/types.ts';
import {
  flowLinks,
  groupLabel,
  groupColumn,
  groupLink,
  CAT_INFO,
  type FlowCat,
  type FlowLink,
} from '../sim/econview.ts';

interface Node {
  id: string;
  col: number;
  value: number;
  y: number;
  h: number;
  inY: number;
  outY: number;
}

const COLS = ['Comes from', 'Pooled in', 'Used at', 'Ends up'];

export function Circulation({
  w,
  cat,
  weeks,
  byHood = false,
  endWeek,
}: {
  w: World;
  cat: FlowCat;
  weeks: number;
  byHood?: boolean;
  endWeek?: number;
}) {
  const navigate = useNavigate();
  const [focus, setFocus] = useState<string | null>(null);
  const [hoverLink, setHoverLink] = useState<FlowLink | null>(null);
  const links = useMemo(() => flowLinks(w, cat, weeks, byHood, endWeek), [w, cat, weeks, byHood, endWeek]);
  const info = CAT_INFO[cat];

  const layout = useMemo(() => {
    const W = 940;
    const top = 30;
    const H = Math.max(300, 46 + Math.min(18, new Set(links.flatMap((l) => [l.from, l.to])).size) * 22);
    const xs = [180, 375, 570, 760];
    const nodeW = 12;
    const nodes = new Map<string, Node>();
    const ensure = (id: string) => {
      let n = nodes.get(id);
      if (!n) nodes.set(id, (n = { id, col: groupColumn(id), value: 0, y: 0, h: 0, inY: 0, outY: 0 }));
      return n;
    };
    const inSum = new Map<string, number>();
    const outSum = new Map<string, number>();
    for (const l of links) {
      ensure(l.from);
      ensure(l.to);
      outSum.set(l.from, (outSum.get(l.from) ?? 0) + l.value);
      inSum.set(l.to, (inSum.get(l.to) ?? 0) + l.value);
    }
    for (const n of nodes.values()) n.value = Math.max(inSum.get(n.id) ?? 0, outSum.get(n.id) ?? 0);
    const cols: Node[][] = [[], [], [], []];
    for (const n of nodes.values()) cols[n.col].push(n);
    for (const c of cols) c.sort((a, b) => b.value - a.value);
    const gap = 10;
    const avail = H - top - 12;
    const k = Math.min(
      ...cols
        .filter((c) => c.length)
        .map(
          (c) =>
            (avail - gap * (c.length - 1)) /
            Math.max(
              1,
              c.reduce((s, n) => s + n.value, 0),
            ),
        ),
    );
    for (const c of cols) {
      const total = c.reduce((s, n) => s + Math.max(2, n.value * k), 0) + gap * (c.length - 1);
      let y = top + Math.max(0, (avail - total) / 2);
      for (const n of c) {
        n.h = Math.max(2, n.value * k);
        n.y = y;
        n.inY = y;
        n.outY = y;
        y += n.h + gap;
      }
    }
    // Stack links on their nodes in the order of the other end, so bands do not cross needlessly.
    const sorted = links
      .slice()
      .sort((a, b) => nodes.get(a.to)!.y - nodes.get(b.to)!.y || nodes.get(a.from)!.y - nodes.get(b.from)!.y);
    const bands = sorted.map((l) => {
      const a = nodes.get(l.from)!;
      const b = nodes.get(l.to)!;
      const t = Math.max(1, l.value * k);
      const y0 = a.outY;
      a.outY += t;
      const y1 = b.inY;
      b.inY += t;
      const back = b.col <= a.col;
      const x0 = xs[a.col] + nodeW;
      const x1 = xs[b.col];
      let d: string;
      if (!back) {
        const mx = (x0 + x1) / 2;
        d = `M${x0},${y0} C${mx},${y0} ${mx},${y1} ${x1},${y1} L${x1},${y1 + t} C${mx},${y1 + t} ${mx},${y0 + t} ${x0},${y0 + t} Z`;
      } else {
        // Loop under the diagram from the right of the source to the left of the target.
        const low = H - 4;
        const xb = xs[b.col];
        d = `M${x0},${y0 + t / 2} C${x0 + 60},${y0 + t / 2} ${x0 + 60},${low} ${(x0 + xb) / 2},${low} C${xb - 60},${low} ${xb - 60},${y1 + t / 2} ${xb},${y1 + t / 2}`;
      }
      return { l, d, t, back };
    });
    return { W, H, xs, nodeW, nodes: [...nodes.values()], bands };
  }, [links]);

  const related = (l: FlowLink) => !focus || l.from === focus || l.to === focus;
  const unit = info.unit;
  const fmt = (v: number) =>
    cat === 'money' ? `$${Math.round(v).toLocaleString()}` : `${Math.round(v).toLocaleString()} ${unit}`;
  const top = links
    .slice()
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  if (!links.length) {
    return (
      <div className="rounded-[var(--radius-panel)] border border-dashed border-rule p-6 text-ink-2">
        Nothing of this kind moved in the selected weeks. Advance a week, or choose a longer window.
      </div>
    );
  }

  return (
    <div>
      <div className="relative overflow-x-auto">
        <svg
          viewBox={`0 0 ${layout.W} ${layout.H}`}
          className="block h-auto w-full min-w-[640px]"
          role="img"
          aria-label={`Circulation of ${info.label.toLowerCase()} over ${weeks} ${weeks === 1 ? 'week' : 'weeks'}`}
        >
          {COLS.map((c, i) => (
            <text
              key={c}
              x={layout.xs[i] + layout.nodeW / 2}
              y={14}
              textAnchor="middle"
              fontSize="11.5"
              fontFamily="Bricolage Grotesque, sans-serif"
              fontWeight="600"
              fill="#8f99ab"
              letterSpacing="0.04em"
            >
              {c.toUpperCase()}
            </text>
          ))}
          {layout.bands.map(({ l, d, t, back }, i) => {
            const on = related(l);
            return (
              <path
                key={i}
                d={d}
                fill={back ? 'none' : info.color}
                stroke={back ? info.color : 'none'}
                strokeWidth={back ? Math.max(1.2, t) : 0}
                strokeDasharray={back ? '6 4' : undefined}
                opacity={on ? (hoverLink === l ? 0.62 : back ? 0.45 : 0.28) : 0.06}
                onMouseEnter={() => setHoverLink(l)}
                onMouseLeave={() => setHoverLink(null)}
                className="transition-opacity"
              >
                <title>{`${groupLabel(w, l.from, cat)} → ${groupLabel(w, l.to, cat)}: ${fmt(l.value)}`}</title>
              </path>
            );
          })}
          {layout.nodes.map((n) => {
            const href = groupLink(w, n.id);
            const label = groupLabel(w, n.id, cat);
            const left = n.col === 0;
            const tx = left ? layout.xs[n.col] - 8 : layout.xs[n.col] + layout.nodeW + 8;
            const dim =
              focus &&
              focus !== n.id &&
              !links.some((l) => (l.from === focus && l.to === n.id) || (l.to === focus && l.from === n.id));
            return (
              <g
                key={n.id}
                className="cursor-pointer"
                opacity={dim ? 0.35 : 1}
                onMouseEnter={() => setFocus(n.id)}
                onMouseLeave={() => setFocus(null)}
                onFocus={() => setFocus(n.id)}
                onBlur={() => setFocus(null)}
                onClick={() => href && navigate(href)}
                tabIndex={0}
                role={href ? 'link' : undefined}
                aria-label={`${label}: ${fmt(n.value)}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && href) navigate(href);
                }}
              >
                <rect
                  x={layout.xs[n.col]}
                  y={n.y}
                  width={layout.nodeW}
                  height={n.h}
                  rx={2}
                  fill={
                    n.id.startsWith('end:spoiled')
                      ? '#f1a08a'
                      : n.id.startsWith('end:outside')
                        ? '#8f99ab'
                        : '#f4f6fa'
                  }
                />
                <text
                  x={tx}
                  y={n.y + n.h / 2 + (n.h >= 22 ? -1 : 4)}
                  textAnchor={left ? 'end' : 'start'}
                  fontSize="12.5"
                  fontFamily="Bricolage Grotesque, sans-serif"
                  fill="#f4f6fa"
                  stroke="#11161f"
                  strokeWidth="3"
                  paintOrder="stroke"
                  strokeLinejoin="round"
                >
                  {label.length > 26 ? label.slice(0, 25).trimEnd() + '…' : label}
                  {n.h >= 22 ? (
                    <tspan x={tx} dy="13" fill="#8f99ab" fontSize="11">
                      {fmt(n.value)}
                    </tspan>
                  ) : (
                    <tspan fill="#8f99ab" fontSize="11">
                      {' '}
                      {fmt(n.value)}
                    </tspan>
                  )}
                </text>
              </g>
            );
          })}
        </svg>
        {hoverLink && (
          <div className="pointer-events-none absolute left-2 top-6 rounded-[var(--radius-obj)] border border-rule bg-card/95 px-2.5 py-1.5 text-[0.85rem] shadow-sm">
            {groupLabel(w, hoverLink.from, cat)} &rarr; {groupLabel(w, hoverLink.to, cat)}:{' '}
            <span className="num font-semibold">{fmt(hoverLink.value)}</span>
          </div>
        )}
      </div>
      <details className="mt-3 text-[0.92rem]">
        <summary className="cursor-pointer font-display text-ink-2">The largest flows as a list</summary>
        <ul className="mt-2 grid gap-1 sm:grid-cols-2">
          {top.map((l, i) => (
            <li key={i} className="flex justify-between gap-3 border-b border-rule/60 py-1">
              <span className="min-w-0 truncate">
                {groupLabel(w, l.from, cat)} &rarr; {groupLabel(w, l.to, cat)}
              </span>
              <span className="num shrink-0">{fmt(l.value)}</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
