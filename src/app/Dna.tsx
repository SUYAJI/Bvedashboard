// The Blueprint DNA card and the Have / Want / Agree figure Blue uses to propose a pairing.
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import type { Blueprint, RoleId } from './blueprint.ts';
import { SCHEDULE_LABEL } from '../sim/world/portland.ts';

const ROLE_TONE = ['#7de3f4', '#b9a8ff', '#f08fc4'];

export function RoleRings({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" role="img" aria-label="Core, second and third role">
      <circle cx="28" cy="28" r="26" fill="none" stroke={ROLE_TONE[0]} strokeWidth="1.5" />
      <circle cx="28" cy="28" r="18" fill="none" stroke={ROLE_TONE[1]} strokeWidth="1.5" />
      <circle cx="28" cy="28" r="10" fill="none" stroke={ROLE_TONE[2]} strokeWidth="1.5" />
      <circle cx="28" cy="28" r="2.5" fill="#f4f6fa" />
    </svg>
  );
}

export function RoleCells({ roles }: { roles: RoleId[] }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {['Core', 'Second', 'Third'].map((label, i) => (
        <div key={label} className="rounded-[12px] border border-rule px-3 py-2.5">
          <div className="text-[0.68rem] font-medium uppercase tracking-[0.1em] text-ink-3">{label}</div>
          <div className="mt-1 text-[0.95rem] font-semibold leading-tight" style={{ color: ROLE_TONE[i] }}>
            {roles[i] ?? ''}
          </div>
        </div>
      ))}
    </div>
  );
}

export function DnaCard({
  bp,
  footer,
  animate = false,
}: {
  bp: Blueprint;
  footer?: ReactNode;
  animate?: boolean;
}) {
  const Row = animate ? motion.div : 'div';
  const step = (i: number) =>
    animate
      ? {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { delay: 0.25 + i * 0.35, duration: 0.5 },
        }
      : {};
  return (
    <section aria-label="Your Blueprint DNA" className="dna-card">
      <Row {...step(0)} className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[0.7rem] font-medium uppercase tracking-[0.14em] text-blue">Blueprint DNA</div>
          <h2 className="mt-1 truncate text-[1.6rem] font-semibold">{bp.person.name}</h2>
          <div className="mt-0.5 text-[0.9rem] text-ink-3">
            {bp.podName} pod &middot; {bp.podSize} neighbors
          </div>
        </div>
        <RoleRings />
      </Row>
      <Row {...step(1)} className="mt-5">
        <RoleCells roles={bp.roles} />
      </Row>
      <Row {...step(2)} className="mt-5">
        <div className="text-[0.7rem] font-medium uppercase tracking-[0.12em] text-ink-3">I have</div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {bp.have.length ? (
            bp.have.map((t) => (
              <span key={t} className="rounded-[8px] bg-paper-2 px-2.5 py-1.5 text-[0.86rem]">
                {t}
              </span>
            ))
          ) : (
            <span className="text-[0.9rem] text-ink-3">Nothing offered yet.</span>
          )}
        </div>
      </Row>
      <Row {...step(3)} className="mt-4">
        <div className="text-[0.7rem] font-medium uppercase tracking-[0.12em] text-ink-3">I want</div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {bp.want.length ? (
            bp.want.map((t) => (
              <span key={t} className="rounded-[8px] border border-rule px-2.5 py-1.5 text-[0.86rem]">
                {t}
              </span>
            ))
          ) : (
            <span className="text-[0.9rem] text-ink-3">Nothing asked for yet.</span>
          )}
        </div>
      </Row>
      <Row
        {...step(4)}
        className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-4 text-[0.88rem] text-ink-3"
      >
        <span>
          {bp.person.schedule.map((s) => SCHEDULE_LABEL[s]).join(', ')} &middot; {bp.person.hoursPerWeek} hrs
          a week
        </span>
        <span>
          Community Credits <b className="num text-ink">{bp.credits}</b>
        </span>
      </Row>
      {footer}
    </section>
  );
}

/** Have, Want and Agree as three linked rings. The third closes only when the player agrees. */
export function Triangle({
  have,
  want,
  agreed,
  haveLabel = 'You have',
  wantLabel = 'You want',
}: {
  have: string;
  want: string;
  agreed: boolean;
  haveLabel?: string;
  wantLabel?: string;
}) {
  return (
    <div className={`triangle ${agreed ? 'is-agreed' : ''}`}>
      <svg viewBox="0 0 340 236" aria-hidden className="absolute inset-0 h-full w-full">
        <line x1="92" y1="62" x2="248" y2="62" />
        <line x1="76" y1="104" x2="146" y2="166" />
        <line x1="264" y1="104" x2="194" y2="166" />
      </svg>
      <div className="tri-node left-0 top-0">
        <span className="tri-label">{haveLabel}</span>
        <span className="tri-text">{have}</span>
      </div>
      <div className="tri-node right-0 top-0">
        <span className="tri-label">{wantLabel}</span>
        <span className="tri-text">{want}</span>
      </div>
      <div className="tri-node tri-agree">
        <span className="tri-label">Agree</span>
        <span className="tri-text">{agreed ? 'done' : 'waiting on you'}</span>
      </div>
    </div>
  );
}
