import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Category, ProjectStage, World, Id, Match, Visibility } from '../sim/types.ts';
import { CATEGORY_LABEL } from '../sim/world/portland.ts';
import { TRUST_LABEL, type TrustLevel } from '../sim/trust.ts';
import { VIS_LABEL } from '../sim/visibility.ts';

export function Orb({
  size = 40,
  live = true,
  thinking = false,
  className = '',
}: {
  size?: number;
  live?: boolean;
  thinking?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`orb inline-block shrink-0 ${thinking ? 'orb-thinking' : live ? 'orb-live' : ''} ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

export function Meter({
  value,
  tone = 'moss',
  label,
  thin = false,
}: {
  value: number;
  tone?: 'moss' | 'blue' | 'gold' | 'plum' | 'ink';
  label?: string;
  thin?: boolean;
}) {
  const v = Math.max(0, Math.min(1, value));
  const bg = { moss: 'bg-moss', blue: 'bg-blue', gold: 'bg-gold', plum: 'bg-plum', ink: 'bg-ink-2' }[tone];
  return (
    <div
      className={`meter ${thin ? 'meter-thin' : ''}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      aria-label={label}
    >
      <i className={bg} style={{ width: `${v * 100}%` }} />
    </div>
  );
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const money = (n: number) => `$${Math.round(n).toLocaleString()}`;

const CAT_TONE: Record<Category, string> = {
  food: 'chip-moss',
  housing: 'chip-plum',
  repair: 'chip-gold',
  care: 'chip-plum',
  learning: 'chip-blue',
  arts: 'chip-blue',
  land: 'chip-moss',
  tech: 'chip-blue',
  mobility: 'chip-gold',
  wellness: 'chip-plum',
  organizing: 'chip-grey',
};
export function CategoryChip({ category }: { category: Category }) {
  return <span className={CAT_TONE[category]}>{CATEGORY_LABEL[category]}</span>;
}

const STAGE_LABEL: Record<ProjectStage, string> = {
  building: 'Building',
  operating: 'Running',
  paused: 'Paused',
  complete: 'Complete',
};
export function StageChip({ stage }: { stage: ProjectStage }) {
  const tone =
    stage === 'operating'
      ? 'chip-moss'
      : stage === 'paused'
        ? 'chip-plum'
        : stage === 'complete'
          ? 'chip-grey'
          : 'chip-gold';
  return <span className={tone}>{STAGE_LABEL[stage]}</span>;
}

export function TrustBadge({ level }: { level: TrustLevel }) {
  const tone =
    level === 'steward'
      ? 'chip-moss'
      : level === 'trusted'
        ? 'chip-blue'
        : level === 'known'
          ? 'chip-grey'
          : 'chip-gold';
  return <span className={tone}>{TRUST_LABEL[level]}</span>;
}

export function VisChip({ v }: { v: Visibility }) {
  return <span className="chip-grey">{v === 'me' ? 'Only you' : v === 'pod' ? 'Your pod' : 'Network'}</span>;
}
export { VIS_LABEL };

export function hoodName(w: World, id: Id) {
  return w.neighborhoods.find((n) => n.id === id)?.name ?? id;
}
export function actorName(w: World, id: Id) {
  if (w.player?.personId === id) return 'You';
  return (
    w.people.find((p) => p.id === id)?.name ??
    w.orgs.find((o) => o.id === id)?.name ??
    w.projects.find((p) => p.id === id)?.name ??
    w.neighborhoods.find((n) => n.id === id)?.name ??
    'Someone'
  );
}
export function actorLink(w: World, id: Id): string | null {
  if (w.people.some((p) => p.id === id)) return `/people/${id}`;
  const pj = w.projects.find((p) => p.id === id);
  if (pj) return `/places/${pj.spaceId}`;
  if (id === 'org-cacoon') return '/places/sp-storehouse';
  return null;
}

const AV_TONES = ['#11261c', '#2b2313', '#1f1c36', '#143039', '#161c27', '#2a2620'];
const AV_INK = ['#7fd6a6', '#f2c879', '#d9a8e6', '#b5f1fa', '#7fd6a6', '#f2c879'];
function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
export function initials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase();
}
export function avatarTone(id: string) {
  const i = hash(id) % AV_TONES.length;
  return { bg: AV_TONES[i], ink: AV_INK[i] };
}

export function Avatar({
  w,
  id,
  size = 28,
  you = false,
  link = true,
}: {
  w: World;
  id: Id;
  size?: number;
  you?: boolean;
  link?: boolean;
}) {
  const name = w.people.find((p) => p.id === id)?.name ?? actorName(w, id);
  const isYou = you || w.player?.personId === id;
  const tone = avatarTone(id);
  const el = (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-display font-semibold"
      style={{
        width: size,
        height: size,
        background: isYou ? 'var(--color-blue)' : tone.bg,
        color: isYou ? '#11161f' : tone.ink,
        fontSize: Math.max(10, size * 0.38),
        boxShadow: '0 0 0 2px var(--color-paper)',
      }}
      title={isYou ? 'You' : name}
      aria-label={isYou ? 'You' : name}
    >
      {isYou ? (size < 34 ? 'Y' : 'You') : initials(name)}
    </span>
  );
  const href = link ? actorLink(w, id) : null;
  return href ? (
    <Link to={href} className="rounded-full">
      {el}
    </Link>
  ) : (
    el
  );
}

export function AvatarStack({
  w,
  ids,
  max = 6,
  size = 26,
}: {
  w: World;
  ids: Id[];
  max?: number;
  size?: number;
}) {
  const shown = ids.slice(0, max);
  return (
    <span className="inline-flex items-center">
      {shown.map((id, i) => (
        <span key={id} style={{ marginLeft: i ? -size * 0.28 : 0 }}>
          <Avatar w={w} id={id} size={size} />
        </span>
      ))}
      {ids.length > max && <span className="ml-1.5 text-[0.85rem] text-ink-3">+{ids.length - max}</span>}
    </span>
  );
}

export function Factors({ match }: { match: Match }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-[0.88rem] text-ink-2 sm:grid-cols-4">
      {match.factors.map((f) => (
        <li key={f.label}>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display font-medium text-ink">{f.label}</span>
            <span className="num text-ink-3">{Math.round(f.score * 100)}</span>
          </div>
          <Meter value={f.score} tone="blue" thin />
          <div className="mt-1 leading-snug">{f.note}</div>
        </li>
      ))}
    </ul>
  );
}

export function Empty({
  title,
  children,
  to,
  cta,
}: {
  title: string;
  children?: ReactNode;
  to?: string;
  cta?: string;
}) {
  return (
    <div className="rounded-[var(--radius-panel)] border border-dashed border-rule p-5 text-ink-2">
      <div className="font-display font-semibold text-ink">{title}</div>
      {children && <div className="mt-1">{children}</div>}
      {to && cta && (
        <Link to={to} className="btn-secondary mt-3">
          {cta}
        </Link>
      )}
    </div>
  );
}

export function Section({
  title,
  aside,
  children,
  id,
  lead,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  id?: string;
  lead?: ReactNode;
}) {
  return (
    <section id={id} className="mt-12 first:mt-0 scroll-mt-20">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <h2>{title}</h2>
        {aside}
      </div>
      {lead && <p className="-mt-1 mb-4 max-w-[64ch] text-ink-2">{lead}</p>}
      {children}
    </section>
  );
}

export function Stat({ value, label, hint }: { value: ReactNode; label: string; hint?: string }) {
  return (
    <div className="min-w-0">
      <div className="num text-[1.6rem] font-semibold leading-none text-ink">{value}</div>
      <div className="mt-1 font-display text-[0.88rem] leading-tight text-ink-2">{label}</div>
      {hint && <div className="text-[0.82rem] leading-snug text-ink-3">{hint}</div>}
    </div>
  );
}

/** A small line chart for indicator history. */
export function Spark({
  values,
  w = 120,
  h = 28,
  tone = '#7fd6a6',
  max = 1,
}: {
  values: number[];
  w?: number;
  h?: number;
  tone?: string;
  max?: number;
}) {
  if (values.length < 2) return <svg width={w} height={h} aria-hidden />;
  const step = w / (values.length - 1);
  const pts = values
    .map((v, i) => `${(i * step).toFixed(1)},${(h - 2 - (Math.min(max, v) / max) * (h - 4)).toFixed(1)}`)
    .join(' ');
  return (
    <svg width={w} height={h} aria-hidden className="overflow-visible">
      <polyline
        points={pts}
        fill="none"
        stroke={tone}
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle
        cx={(values.length - 1) * step}
        cy={h - 2 - (Math.min(max, values[values.length - 1]) / max) * (h - 4)}
        r="2.4"
        fill={tone}
      />
    </svg>
  );
}
