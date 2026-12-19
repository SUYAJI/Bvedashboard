import { useMemo, useState } from 'react';
import type { World, Id, Snapshot, Space } from '../sim/types.ts';
import { RIVER, COLUMBIA, SLOUGH, CITY_OUTLINE, LABEL_SIDE, STOREHOUSE_ID } from '../sim/world/portland.ts';
import { INDICATOR_LABEL, type IndicatorKey } from '../sim/indicators.ts';
import { projectsAt, buildProgress, lastOutput } from '../sim/projects.ts';
import { ITEMS } from '../sim/items.ts';
import { voronoi, inset, roundedPath, smoothLine } from './geo.ts';
import { actorName } from './ui.tsx';

export const RAMPS: Record<IndicatorKey, [string, string]> = {
  coop: ['#e9ecef', '#1e5bd6'],
  food: ['#efe9df', '#6b5230'],
  housing: ['#e6e8ee', '#3a4262'],
  repair: ['#efe9df', '#6b5230'],
  care: ['#e6e8ee', '#3a4262'],
  participation: ['#e9ecef', '#1e5bd6'],
  trust: ['#e3ebfb', '#10399a'],
};

/** The value range each color ramp spans. Trust and cooperation never reach the extremes, so their ramps are stretched to show the differences that do exist. */
export const RAMP_DOMAIN: Record<IndicatorKey, [number, number]> = {
  coop: [0.1, 0.9],
  food: [0, 1],
  housing: [0, 0.8],
  repair: [0, 1],
  care: [0, 1],
  participation: [0, 1],
  trust: [0.15, 0.75],
};

function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((x, i) => Math.round(x + (pb[i] - x) * t)).join(',')})`;
}

export function rampColor(key: IndicatorKey, v: number) {
  const [a, b] = RAMPS[key];
  const [lo, hi] = RAMP_DOMAIN[key];
  return mix(a, b, Math.max(0, Math.min(1, (v - lo) / (hi - lo))));
}

function anchor(w: World, id: Id): [number, number] | null {
  const pj = w.projects.find((p) => p.id === id);
  if (pj) {
    const s = w.spaces.find((x) => x.id === pj.spaceId)!;
    return [s.x, s.y];
  }
  if (id === STOREHOUSE_ID) {
    const s = w.spaces.find((x) => x.id === 'sp-storehouse')!;
    return [s.x, s.y];
  }
  const org = w.orgs.find((o) => o.id === id);
  if (org) {
    const s = w.spaces.find((x) => x.ownerId === id && !x.dormant);
    if (s) return [s.x, s.y];
    const n = w.neighborhoods.find((x) => x.id === org.neighborhoodId)!;
    return [n.x, n.y];
  }
  const p = w.people.find((x) => x.id === id);
  if (p) {
    const n = w.neighborhoods.find((x) => x.id === p.neighborhoodId)!;
    return [n.x, n.y];
  }
  return null;
}

/** Where a flow is drawn from: people are grouped by neighborhood so the map shows movement between areas, not individuals. */
function source(w: World, id: Id): { key: string; name: string } {
  const p = w.people.find((x) => x.id === id);
  if (p)
    return {
      key: `hood:${p.neighborhoodId}`,
      name: `${w.neighborhoods.find((n) => n.id === p.neighborhoodId)?.name ?? 'neighbors'}`,
    };
  return { key: id, name: actorName(w, id) };
}

function centroid(poly: Array<[number, number]>): [number, number] {
  let a = 0,
    cx = 0,
    cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i];
    const [x1, y1] = poly[(i + 1) % poly.length];
    const f = x0 * y1 - x1 * y0;
    a += f;
    cx += (x0 + x1) * f;
    cy += (y0 + y1) * f;
  }
  return a ? [cx / (3 * a), cy / (3 * a)] : poly[0];
}

/** Neighborhood label positions: try spots around the center of each area and keep the one that covers the fewest place pins and earlier labels. */
function placeLabels(
  w: World,
  cells: Record<Id, Array<[number, number]>>,
  spaces: Space[],
  size: number,
  homeId?: Id,
) {
  const out: Record<Id, [number, number]> = {};
  const boxes: Array<[number, number, number, number]> = [];
  const pins = spaces.map((s) => [s.x, s.y] as [number, number]);
  for (const n of w.neighborhoods) {
    const text = n.name + (homeId === n.id ? ' (you)' : '');
    const half = text.length * size * 0.29;
    const c = cells[n.id]?.length ? centroid(cells[n.id]) : [n.x, n.y];
    const pref = LABEL_SIDE[n.id] === 'above' ? -1 : 1;
    const cands: Array<[number, number]> = [
      [n.x, n.y + pref * 4.4 + (pref < 0 ? 1 : 0)],
      [c[0], c[1] + 1],
      [n.x, n.y - pref * 4.4 + (pref > 0 ? 1 : 0)],
      [c[0], c[1] + 4],
      [c[0], c[1] - 3],
      [n.x + half * 0.6, n.y + 5.5],
      [n.x - half * 0.6, n.y + 5.5],
      [n.x, n.y + 7.5],
      [n.x, n.y - 6],
      [c[0], c[1] + 7],
      [c[0] - half * 0.5, c[1] + 6],
      [c[0] + half * 0.3, c[1] - 6],
    ];
    let best = cands[0];
    let bestCost = Infinity;
    cands.forEach(([x, y], i) => {
      const box: [number, number, number, number] = [x - half, y - size * 0.85, x + half, y + size * 0.25];
      let cost = i * 0.4;
      for (const [px, py] of pins) {
        const dx = Math.max(box[0] - px, 0, px - box[2]);
        const dy = Math.max(box[1] - py, 0, py - box[3]);
        if (Math.hypot(dx, dy) < 2.9) cost += 10;
      }
      for (const b of boxes)
        if (box[0] < b[2] + 0.6 && box[2] > b[0] - 0.6 && box[1] < b[3] + 0.4 && box[3] > b[1] - 0.4)
          cost += 25;
      if (box[0] < 1 || box[2] > 99) cost += 8;
      if (cost < bestCost) {
        bestCost = cost;
        best = [x, y];
      }
    });
    out[n.id] = best;
    boxes.push([best[0] - half, best[1] - size * 0.85, best[0] + half, best[1] + size * 0.25]);
  }
  return out;
}

function Glyph({ kind, x, y, s = 1 }: { kind: Space['kind']; x: number; y: number; s?: number }) {
  const t = `translate(${x} ${y}) scale(${s})`;
  const st = {
    fill: 'none',
    stroke: '#121416',
    strokeWidth: 0.32,
    strokeLinejoin: 'round' as const,
    strokeLinecap: 'round' as const,
  };
  switch (kind) {
    case 'house':
      return <path transform={t} d="M-0.9 0.7 V-0.1 L0 -0.9 L0.9 -0.1 V0.7 Z" {...st} />;
    case 'kitchen':
      return (
        <g transform={t} {...st}>
          <path d="M-0.9 -0.1 H0.9 V0.4 Q0 0.9 -0.9 0.4 Z" />
          <path d="M-0.4 -0.5 H0.4" />
        </g>
      );
    case 'storehouse':
      return (
        <g transform={t} {...st}>
          <rect x="-0.85" y="-0.75" width="1.7" height="1.5" />
          <path d="M-0.85 0 H0.85 M0 -0.75 V0.75" />
        </g>
      );
    case 'workshop':
      return (
        <g transform={t} {...st}>
          <circle r="0.55" />
          <path d="M0 -0.95 V-0.55 M0 0.55 V0.95 M-0.95 0 H-0.55 M0.55 0 H0.95" />
        </g>
      );
    case 'garden':
      return (
        <g transform={t} {...st}>
          <path d="M0 0.85 Q-0.9 0 0 -0.85 Q0.9 0 0 0.85 Z" />
          <path d="M0 0.85 V-0.4" />
        </g>
      );
    case 'studio':
      return (
        <g transform={t} {...st}>
          <circle cx="-0.25" cy="0.45" r="0.35" />
          <path d="M0.1 0.45 V-0.8 L0.7 -0.6" />
        </g>
      );
    case 'clinic':
      return (
        <path
          transform={t}
          d="M-0.25 -0.8 H0.25 V-0.25 H0.8 V0.25 H0.25 V0.8 H-0.25 V0.25 H-0.8 V-0.25 H-0.25 Z"
          {...st}
        />
      );
    case 'storefront':
      return (
        <g transform={t} {...st}>
          <path d="M-0.85 -0.3 L-0.6 -0.8 H0.6 L0.85 -0.3 Z" />
          <path d="M-0.7 -0.3 V0.75 H0.7 V-0.3" />
        </g>
      );
    default:
      return <rect transform={t} x="-0.75" y="-0.55" width="1.5" height="1.1" rx="0.3" {...st} />;
  }
}

/** Economy layers are counts, not shares; each is scaled to its highest value across all recorded weeks. */
export type EconLayer = 'hoursGiven' | 'credits' | 'fundIn';
export type MapLayer = IndicatorKey | EconLayer;
export const ECON_LAYERS: EconLayer[] = ['hoursGiven', 'credits', 'fundIn'];
export const ECON_LAYER_INFO: Record<
  EconLayer,
  { label: string; unit: string; ramp: [string, string]; help: string }
> = {
  hoursGiven: {
    label: 'Hours given',
    unit: 'hours this week',
    ramp: ['#e9ecef', '#2b3136'],
    help: 'Hours that people living here gave at places this week, wherever the place is. Measured.',
  },
  credits: {
    label: 'Credits held',
    unit: 'credits',
    ramp: ['#e3ebfb', '#10399a'],
    help: 'Community Credits held by people living here, net of any credit line used. Measured.',
  },
  fundIn: {
    label: 'Fund money in',
    unit: 'simulated dollars so far',
    ramp: ['#efe9df', '#6b5230'],
    help: 'Cooperation Fund allocations to places located here, all rounds so far. Measured.',
  },
};
export const isEcon = (l: MapLayer): l is EconLayer => (ECON_LAYERS as string[]).includes(l);
export function layerLabel(l: MapLayer) {
  return isEcon(l) ? ECON_LAYER_INFO[l].label : INDICATOR_LABEL[l];
}
export function econMax(w: World, l: EconLayer) {
  let m = 1;
  for (const h of w.history) for (const v of Object.values(h.hoods)) m = Math.max(m, v[l] ?? 0);
  return m;
}
function layerColor(w: World, l: MapLayer, v: number, max: number) {
  if (!isEcon(l)) return rampColor(l, v);
  const [a, b] = ECON_LAYER_INFO[l].ramp;
  return mix(a, b, Math.max(0, Math.min(1, v / max)));
}
function layerText(l: MapLayer, v: number) {
  return isEcon(l) ? `${Math.round(v)} ${ECON_LAYER_INFO[l].unit}` : `${Math.round(v * 100)}%`;
}

export interface AtlasProps {
  w: World;
  layer: MapLayer;
  snap: Snapshot;
  selectedHood?: Id | null;
  onHood?: (id: Id) => void;
  onPlace?: (spaceId: Id) => void;
  showFlows?: boolean;
  homeId?: Id;
  compact?: boolean;
}

export function Atlas({
  w,
  layer,
  snap,
  selectedHood,
  onHood,
  onPlace,
  showFlows = true,
  homeId,
  compact = false,
}: AtlasProps) {
  const cells = useMemo(() => voronoi(w.neighborhoods, CITY_OUTLINE), [w.neighborhoods]);
  const [hoverPlace, setHoverPlace] = useState<Id | null>(null);
  const spaces = w.spaces.filter((s) => !s.dormant);
  const flows = useMemo(() => {
    if (!showFlows) return [];
    const agg = new Map<
      string,
      {
        from: [number, number];
        to: [number, number];
        qty: number;
        kind: string;
        label: string;
        src: string;
        dst: string;
        item?: string;
      }
    >();
    for (const f of w.flows) {
      if (f.week !== w.week) continue;
      const a = anchor(w, f.fromId);
      const b = anchor(w, f.toId);
      if (!a || !b || (Math.abs(a[0] - b[0]) < 0.5 && Math.abs(a[1] - b[1]) < 0.5)) continue;
      const kind = f.kind === 'hours' ? 'hours' : f.kind === 'pledge' ? 'money' : 'things';
      const src = source(w, f.fromId);
      const dst = source(w, f.toId);
      const key = `${src.key}>${dst.key}>${kind}`;
      const e = agg.get(key);
      if (e) e.qty += f.qty;
      else
        agg.set(key, {
          from: a,
          to: b,
          qty: f.qty,
          kind,
          label: '',
          src: src.name,
          dst: dst.name,
          item: f.item,
        });
    }
    return [...agg.values()].map((f) => ({
      ...f,
      label:
        f.kind === 'hours'
          ? `${f.qty} hours from ${f.src} to ${f.dst}`
          : f.kind === 'money'
            ? `$${f.qty} pledged from ${f.src} to ${f.dst}`
            : `${f.item ? ITEMS[f.item as keyof typeof ITEMS].label : 'Things'} from ${f.src} to ${f.dst}`,
    }));
  }, [w, showFlows]);

  const labels = useMemo(
    () => placeLabels(w, cells, spaces, compact ? 2.3 : 2.5, homeId),
    [w, cells, spaces.length, compact, homeId],
  );

  const max = useMemo(() => (isEcon(layer) ? econMax(w, layer) : 1), [w, layer]);

  const hp = hoverPlace ? spaces.find((s) => s.id === hoverPlace) : null;
  const hpProject = hp ? projectsAt(w, hp.id)[0] : undefined;

  return (
    <div className="relative">
      <svg
        viewBox="0 0 100 100"
        className="block h-auto w-full"
        role="img"
        aria-label={`Map of Portland neighborhoods colored by ${layerLabel(layer).toLowerCase()}`}
      >
        <defs>
          <pattern id="atlas-dots" width="2.5" height="2.5" patternUnits="userSpaceOnUse">
            <circle cx="1.25" cy="1.25" r="0.18" fill="#c4cfcb" />
          </pattern>
        </defs>
        <rect width="100" height="100" fill="url(#atlas-dots)" />
        <path
          d={roundedPath(
            CITY_OUTLINE.map(([x, y]) => [x, y]),
            3,
          )}
          fill="#f6f8f7"
          stroke="#d9dad6"
          strokeWidth="0.3"
        />
        {w.neighborhoods.map((n) => {
          const poly = cells[n.id];
          if (!poly?.length) return null;
          const v = snap.hoods[n.id]?.[layer] ?? 0;
          const sel = selectedHood === n.id;
          return (
            <g
              key={n.id}
              className={onHood ? 'atlas-hood cursor-pointer' : 'atlas-hood'}
              role={onHood ? 'button' : undefined}
              tabIndex={onHood ? 0 : -1}
              aria-label={`${n.name}: ${layerLabel(layer)} ${layerText(layer, v)}`}
              aria-pressed={onHood ? sel : undefined}
              onClick={() => onHood?.(n.id)}
              onKeyDown={(e) => {
                if (onHood && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onHood(n.id);
                }
              }}
            >
              <path
                d={roundedPath(inset(poly, 0.965), 2.2)}
                fill={layerColor(w, layer, v, max)}
                stroke={sel ? '#121416' : '#ffffff'}
                strokeWidth={sel ? 0.7 : 0.5}
              />
            </g>
          );
        })}
        {/* Water on top of land */}
        <path d={smoothLine(COLUMBIA)} fill="none" stroke="#bcd3e1" strokeWidth="5" strokeLinecap="round" />
        <path d={smoothLine(SLOUGH)} fill="none" stroke="#bcd3e1" strokeWidth="0.7" strokeLinecap="round" />
        <path
          d={smoothLine(RIVER)}
          fill="none"
          stroke="#bcd3e1"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={smoothLine(RIVER)}
          fill="none"
          stroke="#9dbccf"
          strokeWidth="0.25"
          strokeDasharray="0.8 1.4"
        />
        {!compact && (
          <>
            <text
              x="61"
              y="4.6"
              fontSize="1.9"
              fontStyle="italic"
              fontFamily="Source Serif 4, serif"
              fill="#6f93aa"
            >
              Columbia River
            </text>
            <text
              x="44.3"
              y="80"
              fontSize="1.8"
              fontStyle="italic"
              fontFamily="Source Serif 4, serif"
              fill="#6f93aa"
              transform="rotate(-84 44.3 80)"
            >
              Willamette
            </text>
          </>
        )}

        {/* Flows this week */}
        {flows.map((f, i) => {
          const mx = (f.from[0] + f.to[0]) / 2;
          const my = (f.from[1] + f.to[1]) / 2;
          const dx = f.to[0] - f.from[0];
          const dy = f.to[1] - f.from[1];
          const len = Math.hypot(dx, dy) || 1;
          const c: [number, number] = [mx - (dy / len) * len * 0.18, my + (dx / len) * len * 0.18];
          const color = f.kind === 'hours' ? '#4a4f54' : f.kind === 'money' ? '#3d4a46' : '#8a6a3c';
          const width = Math.min(1.1, 0.18 + Math.log10(1 + f.qty) * 0.32);
          return (
            <path
              key={i}
              className="atlas-flow"
              d={`M${f.from[0]} ${f.from[1]} Q${c[0]} ${c[1]} ${f.to[0]} ${f.to[1]}`}
              fill="none"
              stroke={color}
              strokeOpacity={f.kind === 'hours' ? 0.45 : 0.8}
              strokeWidth={width}
              strokeLinecap="round"
              strokeDasharray="1.2 1.1"
            >
              <title>{f.label}</title>
            </path>
          );
        })}

        {/* Neighborhood names */}
        {w.neighborhoods.map((n) => {
          const [x, y] = labels[n.id];
          return (
            <text
              key={n.id}
              x={x}
              y={y}
              textAnchor="middle"
              fontSize={compact ? 2.3 : 2.5}
              fontFamily="Bricolage Grotesque, sans-serif"
              fontWeight="650"
              fill="#121416"
              stroke="#f6f8f7"
              strokeWidth="0.8"
              paintOrder="stroke"
              strokeLinejoin="round"
              pointerEvents="none"
            >
              {n.name}
              {homeId === n.id ? ' (you)' : ''}
            </text>
          );
        })}

        {/* Places */}
        {spaces.map((s) => {
          const p = projectsAt(w, s.id)[0];
          const stage = p?.stage;
          const ring =
            stage === 'operating'
              ? '#3d4a46'
              : stage === 'paused'
                ? '#4e5578'
                : stage === 'building'
                  ? '#8a6a3c'
                  : stage === 'complete'
                    ? '#7b8187'
                    : '#9aa7a4';
          const prog = p && stage === 'building' ? buildProgress(p) : 1;
          const r = 1.9;
          const circ = 2 * Math.PI * (r + 0.55);
          const isNew = p?.origin && w.week - p.origin.week <= 2;
          return (
            <g
              key={s.id}
              className="atlas-place cursor-pointer"
              role="link"
              tabIndex={0}
              aria-label={`${s.name}${p ? `: ${p.name}, ${stage}` : ''}`}
              onMouseEnter={() => setHoverPlace(s.id)}
              onMouseLeave={() => setHoverPlace(null)}
              onFocus={() => setHoverPlace(s.id)}
              onBlur={() => setHoverPlace(null)}
              onClick={() => onPlace?.(s.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onPlace?.(s.id);
              }}
            >
              {isNew && (
                <circle
                  cx={s.x}
                  cy={s.y}
                  r={r + 2.2}
                  fill="none"
                  stroke="#1e5bd6"
                  strokeWidth="0.3"
                  strokeDasharray="0.6 0.6"
                />
              )}
              <circle cx={s.x} cy={s.y} r={r} fill="#ffffff" stroke="#121416" strokeWidth="0.25" />
              {p && (
                <circle
                  cx={s.x}
                  cy={s.y}
                  r={r + 0.55}
                  fill="none"
                  stroke={ring}
                  strokeWidth="0.6"
                  strokeDasharray={stage === 'building' ? `${circ * prog} ${circ}` : undefined}
                  transform={`rotate(-90 ${s.x} ${s.y})`}
                  strokeLinecap="round"
                />
              )}
              <Glyph kind={s.kind} x={s.x} y={s.y} s={1.05} />
            </g>
          );
        })}
      </svg>
      {hp && (
        <div className="pointer-events-none absolute left-3 top-3 max-w-[260px] rounded-[var(--radius-obj)] border border-rule bg-card/95 px-3 py-2 text-[0.88rem] shadow-sm">
          <div className="font-display font-semibold leading-tight">{hpProject?.name ?? hp.name}</div>
          <div className="text-ink-2">
            {hpProject
              ? hpProject.stage === 'building'
                ? `Building: ${Math.round(buildProgress(hpProject) * 100)}% of the way to opening`
                : hpProject.stage === 'complete'
                  ? 'Complete'
                  : `${lastOutput(hpProject)?.amount ?? 0} ${hpProject.operation.unit} last week${lastOutput(hpProject)?.bottleneck ? `, short of ${lastOutput(hpProject)!.bottleneck!.toLowerCase()}` : ''}`
              : hp.story.split('.')[0] + '.'}
          </div>
        </div>
      )}
    </div>
  );
}

export function AtlasLegend({ layer, w }: { layer: MapLayer; w?: World }) {
  if (isEcon(layer)) {
    const [a, b] = ECON_LAYER_INFO[layer].ramp;
    const max = w ? econMax(w, layer) : 1;
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.84rem] text-ink-2">
        <span className="inline-flex items-center gap-2">
          <span>0</span>
          <span
            className="inline-block h-2.5 w-24 rounded-full"
            style={{ background: `linear-gradient(90deg, ${a}, ${b})` }}
          />
          <span>
            {Math.round(max)} {ECON_LAYER_INFO[layer].unit}, the most any neighborhood has had
          </span>
        </span>
      </div>
    );
  }
  const [a, b] = RAMPS[layer];
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.84rem] text-ink-2">
      <span className="inline-flex items-center gap-2">
        <span>
          {RAMP_DOMAIN[layer][0] > 0 ? '≤' : ''}
          {Math.round(RAMP_DOMAIN[layer][0] * 100)}%
        </span>
        <span
          className="inline-block h-2.5 w-24 rounded-full"
          style={{ background: `linear-gradient(90deg, ${a}, ${b})` }}
        />
        <span>
          {RAMP_DOMAIN[layer][1] < 1 ? '≥' : ''}
          {Math.round(RAMP_DOMAIN[layer][1] * 100)}%
        </span>
      </span>
      <span className="inline-flex items-center gap-1.5">
        <i className="inline-block h-3 w-3 rounded-full border-2 border-gold bg-white" /> building
      </span>
      <span className="inline-flex items-center gap-1.5">
        <i className="inline-block h-3 w-3 rounded-full border-2 border-moss bg-white" /> running
      </span>
      <span className="inline-flex items-center gap-1.5">
        <i className="inline-block h-3 w-3 rounded-full border-2 border-plum bg-white" /> paused
      </span>
      <span className="inline-flex items-center gap-1.5">
        <i className="inline-block h-[2px] w-4 bg-gold" /> things moved
      </span>
      <span className="inline-flex items-center gap-1.5">
        <i className="inline-block h-[2px] w-4 bg-moss" /> pledges
      </span>
      <span className="inline-flex items-center gap-1.5">
        <i className="inline-block h-[2px] w-4 bg-ink-3" /> hours given, by neighborhood
      </span>
    </div>
  );
}
