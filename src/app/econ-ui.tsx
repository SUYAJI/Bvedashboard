// Visual vocabulary for the cooperative economy.
//
// Four things move through the network and they are never added together:
//   hours (a short dash), goods (a square), simulated dollars (a disc), credits (a ring).
// The ring is the motif for credits because they circulate and come back.
// Every number is tagged with its basis: measured, assumed, estimated or indicator.

import { useMemo, useState, type ReactNode } from 'react';
import { CAT_INFO, BASIS_INFO, type FlowCat, type Basis } from '../sim/econview.ts';

export function Glyph({ cat, size = 12 }: { cat: FlowCat; size?: number }) {
  const c = CAT_INFO[cat].color;
  const s = size;
  return (
    <svg width={s} height={s} viewBox="0 0 12 12" aria-hidden className="inline-block shrink-0 align-[-1px]">
      {cat === 'hours' && <rect x="1" y="5" width="10" height="2.4" rx="1.2" fill={c} />}
      {cat === 'goods' && <rect x="2" y="2" width="8" height="8" rx="1.5" fill={c} />}
      {cat === 'money' && <circle cx="6" cy="6" r="4.6" fill={c} />}
      {cat === 'credits' && <circle cx="6" cy="6" r="4" fill="none" stroke={c} strokeWidth="2.2" />}
    </svg>
  );
}

export function Amount({
  cat,
  value,
  unit,
  className = '',
}: {
  cat: FlowCat;
  value: number;
  unit?: string;
  className?: string;
}) {
  const v = Math.round(value);
  const text = cat === 'money' ? `$${v.toLocaleString()}` : `${v.toLocaleString()}${unit ? ` ${unit}` : ''}`;
  return (
    <span className={`inline-flex items-baseline gap-1 ${className}`}>
      <Glyph cat={cat} size={11} />
      <span className="num">{text}</span>
    </span>
  );
}

const BASIS_LABEL: Record<Basis, string> = {
  measured: 'measured',
  assumed: 'assumption',
  estimated: 'estimate',
  indicator: 'indicator',
};

export function BasisTag({ k }: { k: Basis }) {
  const cls = {
    measured: 'border-ink/25 text-ink-2',
    assumed: 'border-dashed border-ink/40 text-ink-2',
    estimated: 'border-gold/60 text-[#f2c879]',
    indicator: 'border-plum/40 text-plum',
  }[k];
  return (
    <span
      title={BASIS_INFO[k]}
      className={`inline-flex items-center rounded-full border px-1.5 font-display text-[0.7rem] leading-[1.1rem] ${cls}`}
    >
      {k === 'estimated' ? '≈ ' : ''}
      {BASIS_LABEL[k]}
    </span>
  );
}

export function BasisLegend() {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-[0.85rem] text-ink-2">
      {(Object.keys(BASIS_INFO) as Basis[]).map((k) => (
        <span key={k} className="inline-flex max-w-[34ch] items-start gap-2">
          <BasisTag k={k} />
          <span className="leading-snug">{BASIS_INFO[k]}</span>
        </span>
      ))}
    </div>
  );
}

export function CatLegend({
  cats = ['hours', 'goods', 'money', 'credits'] as FlowCat[],
}: {
  cats?: FlowCat[];
}) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[0.85rem] text-ink-2">
      {cats.map((c) => (
        <span key={c} className="inline-flex items-center gap-1.5">
          <Glyph cat={c} /> {CAT_INFO[c].label}
        </span>
      ))}
    </div>
  );
}

export function Tabs<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: Array<{ id: T; label: ReactNode }>;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.id}
          role="radio"
          aria-checked={value === o.id}
          aria-pressed={value === o.id}
          className="pick"
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ---- A multi-series line chart with a readout ---------------------------------

export interface Series {
  id: string;
  label: string;
  color: string;
  values: number[];
  dashed?: boolean;
}

export function LineChart({
  series,
  xs,
  height = 220,
  format = (v: number) => String(Math.round(v)),
  xLabel = (x: number) => `wk ${x + 1}`,
  yMin,
}: {
  series: Series[];
  xs: number[];
  height?: number;
  format?: (v: number) => string;
  xLabel?: (x: number) => string;
  yMin?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 640;
  const H = height;
  const pad = { l: 44, r: 12, t: 12, b: 26 };
  const all = series.flatMap((s) => s.values);
  const max = Math.max(1, ...all);
  const min = yMin ?? Math.min(0, ...all);
  const nx = xs.length;
  const x = (i: number) => pad.l + (nx <= 1 ? 0 : (i / (nx - 1)) * (W - pad.l - pad.r));
  const y = (v: number) => pad.t + (1 - (v - min) / (max - min || 1)) * (H - pad.t - pad.b);
  const ticks = useMemo(() => {
    const raw = (max - min) / 4;
    const mag = Math.pow(10, Math.floor(Math.log10(Math.max(1, raw))));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
    const out: number[] = [];
    for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(v);
    return out;
  }, [max, min]);
  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block h-auto w-full"
        role="img"
        aria-label={`Chart of ${series.map((s) => s.label).join(', ')}`}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          const i = Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (nx - 1));
          setHover(i >= 0 && i < nx ? i : null);
        }}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#161c27" />
            <text
              x={pad.l - 6}
              y={y(t) + 4}
              textAnchor="end"
              fontSize="11"
              fill="#8f99ab"
              fontFamily="Bricolage Grotesque, sans-serif"
            >
              {format(t)}
            </text>
          </g>
        ))}
        {xs.map(
          (xv, i) =>
            (i % Math.max(1, Math.ceil(nx / 8)) === 0 || i === nx - 1) && (
              <text
                key={i}
                x={x(i)}
                y={H - 6}
                textAnchor="middle"
                fontSize="11"
                fill="#8f99ab"
                fontFamily="Bricolage Grotesque, sans-serif"
              >
                {xLabel(xv)}
              </text>
            ),
        )}
        {series.map((s) => (
          <polyline
            key={s.id}
            points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
            fill="none"
            stroke={s.color}
            strokeWidth={2.2}
            strokeDasharray={s.dashed ? '5 4' : undefined}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
        {hover !== null && (
          <g>
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={pad.t}
              y2={H - pad.b}
              stroke="#f4f6fa"
              strokeOpacity="0.25"
            />
            {series.map((s) => (
              <circle
                key={s.id}
                cx={x(hover)}
                cy={y(s.values[hover] ?? 0)}
                r="3.5"
                fill="#11161f"
                stroke={s.color}
                strokeWidth="2"
              />
            ))}
          </g>
        )}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute right-2 top-1 rounded-[var(--radius-obj)] border border-rule bg-card/95 px-2.5 py-1.5 text-[0.82rem] shadow-sm">
          <div className="font-display font-semibold">{xLabel(xs[hover])}</div>
          {series.map((s) => (
            <div key={s.id} className="flex items-center gap-2">
              <i className="inline-block h-[3px] w-3 rounded" style={{ background: s.color }} /> {s.label}:{' '}
              <span className="num">{format(s.values[hover] ?? 0)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** A ring gauge: the credit motif. */
export function Ring({
  value,
  max,
  size = 64,
  color = '#7de3f4',
  label,
}: {
  value: number;
  max: number;
  size?: number;
  color?: string;
  label?: string;
}) {
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  const f = Math.max(0, Math.min(1, max ? value / max : 0));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#161c27" strokeWidth="6" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="6"
        strokeDasharray={`${c * f} ${c}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
}

/** Small horizontal bar with a label, for comparisons inside a card. */
export function Bar({
  value,
  max,
  color,
  label,
  right,
}: {
  value: number;
  max: number;
  color: string;
  label: ReactNode;
  right?: ReactNode;
}) {
  const f = Math.max(0, Math.min(1, max ? value / max : 0));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-[0.88rem]">
        <span className="min-w-0 truncate">{label}</span>
        <span className="num shrink-0 text-ink-2">{right}</span>
      </div>
      <div className="mt-0.5 h-1.5 w-full rounded-full bg-paper-2">
        <div className="h-full rounded-full" style={{ width: `${f * 100}%`, background: color }} />
      </div>
    </div>
  );
}
