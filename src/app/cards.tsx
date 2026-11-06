import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import type { Match, World, Project, Requirement, Posting, CommunityEvent } from '../sim/types.ts';
import { readiness } from '../sim/engine.ts';
import { freeHoursFor } from '../sim/match.ts';
import { dispatch } from '../sim/store.ts';
import { SCHEDULE_LABEL } from '../sim/world/portland.ts';
import { Meter, Factors, StageChip, CategoryChip, pct, hoodName, actorName, money } from './ui.tsx';

/** Commit controls for one requirement. Used on match cards and the project page. */
export function CommitControl({ world, project, req, defaultAmount }: { world: World; project: Project; req: Requirement; defaultAmount?: number }) {
  const me = world.player?.personId;
  const remaining = req.needed - req.committed;
  const isWeekly = req.unit === 'hours/week';
  const free = me ? freeHoursFor(world, me) : 0;
  const max = Math.max(0, Math.min(remaining, isWeekly ? free : remaining));
  const [amount, setAmount] = useState(() => Math.max(1, Math.min(defaultAmount ?? (isWeekly ? Math.min(4, free) : req.unit === 'items' ? Math.min(10, remaining) : Math.min(3, remaining)), max || 1)));
  const already = me ? req.contributors.includes(me) : false;
  if (!me) return <Link to="/arrive" className="btn-secondary">Arrive to help</Link>;
  if (remaining <= 0) return <span className="chip-moss">Fully covered</span>;
  if (isWeekly && free <= 0) return <span className="text-[0.9rem] text-ink-3">No hours left this week. Withdraw from something, or add hours on your page.</span>;
  const unitLabel = req.unit === 'hours/week' ? 'h/week' : req.unit;
  const commit = () => {
    const before = readiness(project);
    const ok = dispatch({ type: 'commit', projectId: project.id, requirementId: req.id, amount });
    if (ok) {
      const after = readiness({ ...project, requirements: project.requirements.map((r) => (r.id === req.id ? { ...r, committed: r.committed + amount } : r)) });
      toast(`Committed ${amount} ${unitLabel} to ${project.name}`, { description: `Readiness ${pct(before)} to ${pct(after)}.${after >= 0.8 && before < 0.8 ? ' It can start next week.' : ''}` });
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex items-center gap-2 text-[0.95rem]">
        <span className="sr-only">Amount</span>
        <input type="range" min={1} max={Math.max(1, max)} value={Math.min(amount, Math.max(1, max))} onChange={(e) => setAmount(Number(e.target.value))} className="w-28 accent-blue" />
        <span className="num w-[5.5rem] text-[1.05rem] font-semibold">
          {Math.min(amount, Math.max(1, max))} <span className="font-body text-[0.85rem] font-normal text-ink-2">{unitLabel}</span>
        </span>
      </label>
      <button className="btn-primary" onClick={commit} disabled={max < 1}>
        {already ? 'Add more' : 'Commit'}
      </button>
    </div>
  );
}

export function ProjectMatchCard({ world, match }: { world: World; match: Match }) {
  const project = world.projects.find((p) => p.id === match.targetId)!;
  const req = project.requirements.find((r) => r.id === match.requirementId)!;
  const [open, setOpen] = useState(false);
  const r = readiness(project);
  return (
    <article className="obj p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StageChip stage={project.stage} />
            <span className="text-[0.9rem] text-ink-3">{hoodName(world, project.neighborhoodId)}</span>
          </div>
          <h3 className="mt-1.5">
            <Link to={`/projects/${project.id}`} className="hover:underline">
              {project.name}
            </Link>
          </h3>
          <p className="mt-0.5 text-ink-2">
            Needs <strong className="font-semibold text-ink">{req.label.toLowerCase()}</strong>: {req.needed - req.committed} {req.unit} still open.
          </p>
        </div>
        <div className="num text-right">
          <div className="text-[1.6rem] font-semibold leading-none">{Math.round(match.score * 100)}</div>
          <div className="font-body text-[0.8rem] text-ink-3">fit</div>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <Meter value={r} label={`${project.name} readiness`} />
        <span className="num w-10 text-right text-[0.95rem] text-ink-2">{pct(r)}</span>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <button className="text-[0.9rem] text-blue underline-offset-4 hover:underline" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? 'Hide why' : `Why: ${match.factors[0].note.toLowerCase()}`}
        </button>
        <CommitControl world={world} project={project} req={req} />
      </div>
      {open && (
        <div className="mt-3 border-t border-rule pt-3">
          <Factors match={match} />
        </div>
      )}
    </article>
  );
}

export function PostingCard({ world, posting, match, onAccept, compact = false }: { world: World; posting: Posting; match?: Match; onAccept?: () => void; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const owner = actorName(world, posting.ownerId);
  const mine = world.player?.personId === posting.ownerId;
  return (
    <article className={`obj ${compact ? 'p-3' : 'p-4'}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={posting.kind === 'offer' ? 'chip-gold' : 'chip-plum'}>{posting.kind === 'offer' ? 'Offer' : 'Need'}</span>
        <CategoryChip category={posting.category} />
        {posting.status !== 'open' && <span className="chip-grey">{posting.status === 'fulfilled' ? 'Settled' : 'Matched'}</span>}
        {match && (
          <span className="num ml-auto text-[1.1rem] font-semibold">
            {Math.round(match.score * 100)} <span className="font-body text-[0.8rem] font-normal text-ink-3">fit</span>
          </span>
        )}
      </div>
      <h3 className="mt-1.5">{posting.title}</h3>
      <p className="text-[0.95rem] text-ink-2">
        {mine ? 'You' : owner}, {hoodName(world, posting.neighborhoodId)}. {posting.quantity} {posting.unit}
        {posting.kind === 'offer' ? (posting.price ? `, asking ${money(posting.price)}` : ', gift or swap') : posting.price ? `, budget up to ${money(posting.price)}` : ''}.
        {posting.schedule?.length ? ` ${posting.schedule.map((s) => SCHEDULE_LABEL[s]).join(' or ')}.` : ''}
      </p>
      {!compact && posting.detail && <p className="mt-1 text-[0.95rem] italic text-ink-2">&ldquo;{posting.detail}&rdquo;</p>}
      {(match || onAccept) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          {match ? (
            <button className="text-[0.9rem] text-blue underline-offset-4 hover:underline" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
              {open ? 'Hide why' : `Why: ${match.factors[0].note.toLowerCase()}`}
            </button>
          ) : (
            <span />
          )}
          {onAccept && posting.status === 'open' && (
            <button className="btn-primary" onClick={onAccept}>
              {posting.kind === 'offer' ? 'Accept this offer' : 'Offer to help'}
            </button>
          )}
        </div>
      )}
      {open && match && (
        <div className="mt-3 border-t border-rule pt-3">
          <Factors match={match} />
        </div>
      )}
    </article>
  );
}

export function EventRow({ world, ev, match }: { world: World; ev: CommunityEvent; match?: Match }) {
  const space = world.spaces.find((s) => s.id === ev.spaceId)!;
  const me = world.player?.personId;
  const joined = me ? ev.attendees.includes(me) : false;
  const past = ev.week < world.week;
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 border-b border-rule py-3 last:border-0">
      <div className="min-w-0">
        <div className="font-display font-semibold">{ev.name}</div>
        <div className="text-[0.92rem] text-ink-2">
          {past ? `Week ${ev.week + 1}` : ev.week === world.week ? 'This week' : `Week ${ev.week + 1}`}, {SCHEDULE_LABEL[ev.schedule].toLowerCase()}. {space.name}, {hoodName(world, space.neighborhoodId)}. {ev.attendees.length} going.
        </div>
        {match && <div className="text-[0.88rem] text-ink-3">{match.factors[0].note}</div>}
      </div>
      {!past && me && (
        joined ? (
          <span className="chip-moss">You&rsquo;re going</span>
        ) : (
          <button className="btn-secondary" onClick={() => dispatch({ type: 'join-event', eventId: ev.id }) && toast(`Signed up for ${ev.name}`)}>
            Sign up
          </button>
        )
      )}
    </li>
  );
}
