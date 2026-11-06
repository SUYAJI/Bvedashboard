import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Category, ProjectStage, World, Id, Match } from '../sim/types.ts';
import { CATEGORY_LABEL } from '../sim/world/portland.ts';

export function Orb({ size = 40, live = true, thinking = false, className = '' }: { size?: number; live?: boolean; thinking?: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={`orb inline-block shrink-0 ${thinking ? 'orb-thinking' : live ? 'orb-live' : ''} ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

export function Meter({ value, tone = 'moss', label }: { value: number; tone?: 'moss' | 'blue' | 'gold' | 'plum'; label?: string }) {
  const v = Math.max(0, Math.min(1, value));
  const bg = { moss: 'bg-moss', blue: 'bg-blue', gold: 'bg-gold', plum: 'bg-plum' }[tone];
  return (
    <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)} aria-label={label}>
      <i className={bg} style={{ width: `${v * 100}%` }} />
    </div>
  );
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const money = (n: number) => `$${Math.round(n).toLocaleString()}`;

const CAT_TONE: Record<Category, string> = {
  food: 'chip-moss', housing: 'chip-plum', repair: 'chip-gold', care: 'chip-plum', learning: 'chip-blue', arts: 'chip-blue',
  land: 'chip-moss', tech: 'chip-blue', mobility: 'chip-gold', wellness: 'chip-plum', organizing: 'chip-grey',
};
export function CategoryChip({ category }: { category: Category }) {
  return <span className={CAT_TONE[category]}>{CATEGORY_LABEL[category]}</span>;
}

const STAGE_LABEL: Record<ProjectStage, string> = { proposed: 'Proposed', organizing: 'Organising', ready: 'Ready to start', active: 'Running', delivered: 'Complete' };
export function StageChip({ stage }: { stage: ProjectStage }) {
  const tone = stage === 'active' ? 'chip-moss' : stage === 'ready' ? 'chip-blue' : stage === 'delivered' ? 'chip-grey' : 'chip-gold';
  return <span className={tone}>{STAGE_LABEL[stage]}</span>;
}

export function hoodName(w: World, id: Id) {
  return w.neighborhoods.find((n) => n.id === id)?.name ?? id;
}
export function actorName(w: World, id: Id) {
  return w.people.find((p) => p.id === id)?.name ?? w.orgs.find((o) => o.id === id)?.name ?? w.projects.find((p) => p.id === id)?.name ?? hoodName(w, id);
}

export function Factors({ match }: { match: Match }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-[0.9rem] text-ink-2 sm:grid-cols-4">
      {match.factors.map((f) => (
        <li key={f.label}>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display font-medium text-ink">{f.label}</span>
            <span className="num text-ink-3">{Math.round(f.score * 100)}</span>
          </div>
          <Meter value={f.score} tone="blue" />
          <div className="mt-1 leading-snug">{f.note}</div>
        </li>
      ))}
    </ul>
  );
}

export function Empty({ title, children, to, cta }: { title: string; children?: ReactNode; to?: string; cta?: string }) {
  return (
    <div className="panel p-6 text-ink-2">
      <h3 className="text-ink">{title}</h3>
      {children && <div className="mt-1">{children}</div>}
      {to && cta && (
        <Link to={to} className="btn-secondary mt-4">
          {cta}
        </Link>
      )}
    </div>
  );
}

export function Section({ title, aside, children, id }: { title: string; aside?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="mt-10 first:mt-0">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <h2>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Stat({ value, label, hint }: { value: ReactNode; label: string; hint?: string }) {
  return (
    <div>
      <div className="num text-[1.75rem] font-semibold leading-none text-ink">{value}</div>
      <div className="mt-1 font-display text-[0.9rem] text-ink-2">{label}</div>
      {hint && <div className="text-[0.85rem] text-ink-3">{hint}</div>}
    </div>
  );
}
