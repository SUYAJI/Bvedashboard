import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import type { Match, World, Project, Requirement, Posting, CommunityEvent, Proposal } from '../sim/types.ts';
import { freeHoursFor, stockOf } from '../sim/match.ts';
import { buildProgress, findRequirement, openRequirements, lastOutput } from '../sim/projects.ts';
import { trustOf } from '../sim/trust.ts';
import { A } from '../sim/assumptions.ts';
import { ITEMS, fmtItem } from '../sim/items.ts';
import { dispatch } from '../sim/store.ts';
import { SCHEDULE_LABEL } from '../sim/world/portland.ts';
import {
  Meter,
  Factors,
  StageChip,
  CategoryChip,
  pct,
  hoodName,
  actorName,
  money,
  Avatar,
  VisChip,
} from './ui.tsx';

function reqUnit(req: Requirement) {
  return req.kind === 'crew' ? 'h/week' : req.kind === 'funding' ? 'dollars' : ITEMS[req.item!].unit;
}

/** Commit controls for one requirement: hours, items from your holdings, or a pledge. */
export function CommitControl({
  world,
  project,
  req,
  compact = false,
}: {
  world: World;
  project: Project;
  req: Requirement;
  compact?: boolean;
}) {
  const me = world.player?.personId;
  const remaining = Math.max(0, req.needed - req.committed);
  const open = openRequirements(project).some((x) => x.req.id === req.id);
  const free = me ? freeHoursFor(world, me) : 0;
  const held = me && req.item ? stockOf(world, me, req.item) : 0;
  const trust = me ? trustOf(world, me).level : 'new';
  const pledgeCap = trust === 'new' ? A.pledgeTrustLimit : 2000;
  const max =
    req.kind === 'crew'
      ? Math.min(remaining, free)
      : req.kind === 'item'
        ? Math.min(remaining, held)
        : Math.min(remaining, pledgeCap);
  const step = req.kind === 'funding' ? 10 : 1;
  const [amount, setAmount] = useState(() =>
    req.kind === 'crew'
      ? Math.min(3, Math.max(1, max))
      : req.kind === 'funding'
        ? Math.min(100, Math.max(10, max))
        : Math.max(1, max),
  );
  if (!me)
    return (
      <Link to="/arrive" className="btn-secondary">
        Arrive to help
      </Link>
    );
  if (remaining <= 0) return <span className="chip-moss">Covered</span>;
  if (!open) return <span className="text-[0.88rem] text-ink-3">Opens at a later stage</span>;
  if (req.kind === 'crew' && free < 1)
    return (
      <span className="text-[0.88rem] text-ink-3">
        No hours left. Step back from something on your page first.
      </span>
    );
  if (req.kind === 'item' && held < 1)
    return (
      <span className="text-[0.88rem] text-ink-3">
        You hold no {ITEMS[req.item!].label.toLowerCase()}. The Storehouse sends what it has.
      </span>
    );
  const val = Math.max(step, Math.min(amount, max));
  const act = () => {
    const before = buildProgress(project);
    const ok =
      req.kind === 'funding'
        ? dispatch({ type: 'pledge', projectId: project.id, requirementId: req.id, dollars: val })
        : dispatch({ type: 'commit', projectId: project.id, requirementId: req.id, amount: val });
    if (!ok) {
      toast('That could not be done', { description: 'Something changed. Try again.' });
      return;
    }
    if (req.kind === 'crew')
      toast(`You joined ${project.name}`, {
        description: `${val} hours a week, ${req.label.toLowerCase()}. ${project.stage === 'building' ? 'Your hours go into the build each week.' : 'You count from next week.'}`,
      });
    else if (req.kind === 'item')
      toast(`Gave ${fmtItem(req.item!, val)} to ${project.name}`, {
        description: `Progress was ${pct(before)}.`,
      });
    else
      toast(`Pledged ${money(val)} to ${project.name}`, {
        description: 'The Cooperation Fund matches pledges while its weekly limit lasts.',
      });
  };
  const label =
    req.kind === 'crew'
      ? req.contributors.includes(me)
        ? 'Add hours'
        : 'Join'
      : req.kind === 'item'
        ? 'Give'
        : 'Pledge';
  return (
    <div className={`flex flex-wrap items-center gap-2 ${compact ? '' : ''}`}>
      {max > step && (
        <input
          type="range"
          min={step}
          max={max}
          step={step}
          value={val}
          onChange={(e) => setAmount(Number(e.target.value))}
          className="w-24 accent-blue sm:w-28"
          aria-label={`Amount for ${req.label}`}
        />
      )}
      <span className="num min-w-[4.5rem] text-[1rem] font-semibold">
        {req.kind === 'funding' ? money(val) : val}{' '}
        {req.kind !== 'funding' && (
          <span className="font-body text-[0.82rem] font-normal text-ink-2">{reqUnit(req)}</span>
        )}
      </span>
      <button className={req.kind === 'funding' ? 'btn-secondary' : 'btn-primary'} onClick={act}>
        {label}
      </button>
      {req.kind === 'funding' && trust === 'new' && remaining > A.pledgeTrustLimit && (
        <span className="w-full text-[0.82rem] text-ink-3">
          Up to {money(A.pledgeTrustLimit)} until someone vouches for you.
        </span>
      )}
    </div>
  );
}

export function RequirementRow({
  world,
  project,
  req,
  highlight = false,
}: {
  world: World;
  project: Project;
  req: Requirement;
  highlight?: boolean;
}) {
  const share = Math.min(1, req.committed / Math.max(1, req.needed));
  const people = req.contributors.filter((c) => world.people.some((p) => p.id === c));
  const orgs = req.contributors.filter((c) => !world.people.some((p) => p.id === c));
  return (
    <li className={`py-4 ${highlight ? 'bg-blue-tint/40 -mx-3 px-3 rounded-[var(--radius-obj)]' : ''}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div className="font-display font-semibold">{req.label}</div>
        <div className="num text-[0.95rem] text-ink-2">
          {req.kind === 'funding'
            ? `${money(req.committed)} of ${money(req.needed)}`
            : `${req.committed} of ${req.needed} ${reqUnit(req)}`}
        </div>
      </div>
      <div className="mt-2">
        <Meter
          value={share}
          tone={req.kind === 'funding' ? 'gold' : req.kind === 'item' ? 'gold' : 'moss'}
          thin
          label={req.label}
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2 text-[0.88rem] text-ink-2">
          {people.length > 0 && (
            <span className="inline-flex items-center">
              {people.slice(0, 5).map((id, i) => (
                <span key={id} style={{ marginLeft: i ? -6 : 0 }}>
                  <Avatar w={world} id={id} size={22} />
                </span>
              ))}
            </span>
          )}
          <span className="truncate">
            {people.length ? `${people.length} ${people.length === 1 ? 'person' : 'people'}` : ''}
            {orgs.length
              ? `${people.length ? ', ' : ''}${orgs.map((o) => actorName(world, o)).join(', ')}`
              : ''}
            {!req.contributors.length ? 'Nobody yet' : ''}
            {req.kind === 'crew' && req.tags.length ? `. Looking for ${req.tags.slice(0, 3).join(', ')}` : ''}
          </span>
        </div>
        <CommitControl world={world} project={project} req={req} />
      </div>
    </li>
  );
}

export function ProjectMatchCard({ world, match }: { world: World; match: Match }) {
  const project = world.projects.find((p) => p.id === match.targetId)!;
  const req = findRequirement(project, match.requirementId!)!.req;
  const [open, setOpen] = useState(false);
  const state =
    project.stage === 'building'
      ? `${pct(buildProgress(project))} built`
      : `ran at ${pct(lastOutput(project)?.fraction ?? 0)} last week`;
  return (
    <article className="obj flex flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[0.88rem] text-ink-3">
            <StageChip stage={project.stage} />
            <span>
              {hoodName(world, project.neighborhoodId)}, {state}
            </span>
          </div>
          <h3 className="mt-1.5">
            <Link to={`/places/${project.spaceId}`} className="hover:underline">
              {project.name}
            </Link>
          </h3>
          <p className="mt-0.5 text-ink-2">
            {req.kind === 'funding' ? 'Raising' : 'Needs'}{' '}
            <span className="text-ink">{req.label.toLowerCase()}</span>:{' '}
            {req.kind === 'funding'
              ? money(req.needed - req.committed)
              : `${req.needed - req.committed} ${reqUnit(req)}`}{' '}
            to go.
          </p>
        </div>
        <div className="num shrink-0 text-right">
          <div className="text-[1.5rem] font-semibold leading-none">{Math.round(match.score * 100)}</div>
          <div className="font-body text-[0.78rem] text-ink-3">fit</div>
        </div>
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
        <button
          className="text-left text-[0.88rem] text-blue underline-offset-4 hover:underline"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
        >
          {open ? 'Hide why' : `Why: ${match.factors[0].note.toLowerCase()}`}
        </button>
        <CommitControl world={world} project={project} req={req} compact />
      </div>
      {open && (
        <div className="mt-3 border-t border-rule pt-3">
          <Factors match={match} />
        </div>
      )}
    </article>
  );
}

export function PostingCard({
  world,
  posting,
  match,
  onAccept,
  compact = false,
  showOwner = true,
}: {
  world: World;
  posting: Posting;
  match?: Match;
  onAccept?: () => void;
  compact?: boolean;
  showOwner?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const mine = world.player?.personId === posting.ownerId;
  const qty = posting.item
    ? Math.min(posting.quantity, stockOf(world, posting.ownerId, posting.item))
    : posting.quantity;
  const qtyText = posting.item ? fmtItem(posting.item, qty) : `${qty} ${posting.unit}`;
  return (
    <article className={`obj ${compact ? 'p-3' : 'p-4'}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={posting.kind === 'offer' ? 'chip-gold' : 'chip-plum'}>
          {posting.kind === 'offer' ? 'Has' : 'Needs'}
        </span>
        <CategoryChip category={posting.category} />
        {mine && <VisChip v={posting.visibility} />}
        {posting.status !== 'open' && (
          <span className="chip-grey">
            {posting.status === 'agreed' ? 'Agreed' : posting.status === 'withdrawn' ? 'Withdrawn' : 'Done'}
          </span>
        )}
        {match && (
          <span className="num ml-auto text-[1.05rem] font-semibold">
            {Math.round(match.score * 100)}{' '}
            <span className="font-body text-[0.78rem] font-normal text-ink-3">fit</span>
          </span>
        )}
      </div>
      <h3 className="mt-1.5">{posting.title}</h3>
      <div className="mt-1 flex items-center gap-2 text-[0.92rem] text-ink-2">
        {showOwner && !mine && <Avatar w={world} id={posting.ownerId} size={22} />}
        <span>
          {showOwner ? (mine ? 'You' : actorName(world, posting.ownerId)) + ', ' : ''}
          {hoodName(world, posting.neighborhoodId)}. {qtyText}
          {posting.kind === 'offer'
            ? posting.price
              ? `, asking ${money(posting.price)}${posting.acceptsCredits ? ' or an hour\u2019s credit per hour' : ''}`
              : posting.unit === 'hours' || posting.unit === 'hours/week'
                ? ', a credit an hour, or as a gift'
                : ', gift or swap'
            : posting.price
              ? `, budget up to ${money(posting.price)}`
              : ''}
          .
          {posting.schedule?.length && !compact
            ? ` ${posting.schedule.map((s) => SCHEDULE_LABEL[s]).join(' or ')}.`
            : ''}
        </span>
      </div>
      {!compact && posting.detail && (
        <p className="mt-1.5 text-[0.95rem] italic text-ink-2">&ldquo;{posting.detail}&rdquo;</p>
      )}
      {match?.gate && (
        <p className="mt-2 rounded-[var(--radius-obj)] bg-gold-tint/60 px-3 py-2 text-[0.88rem] text-[#6b4a0e]">
          {match.gate}{' '}
          <Link to="/you#trust" className="underline">
            How trust works
          </Link>
        </p>
      )}
      {(match || onAccept) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          {match ? (
            <button
              className="text-left text-[0.88rem] text-blue underline-offset-4 hover:underline"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
            >
              {open ? 'Hide why' : `Why: ${match.factors[0].note.toLowerCase()}`}
            </button>
          ) : (
            <span />
          )}
          {onAccept && posting.status === 'open' && !match?.gate && (
            <button className="btn-primary" onClick={onAccept}>
              {posting.kind === 'offer' ? 'Ask for this' : 'Offer yours'}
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

export function ProposalCard({ world, pr }: { world: World; pr: Proposal }) {
  const project = pr.projectId ? world.projects.find((p) => p.id === pr.projectId) : undefined;
  const offer = pr.offerId ? world.postings.find((p) => p.id === pr.offerId) : undefined;
  const need = pr.needId ? world.postings.find((p) => p.id === pr.needId) : undefined;
  const title =
    pr.kind === 'invite'
      ? `Join ${project?.name}`
      : offer && need
        ? offer.ownerId === world.player?.personId
          ? `${need.title}`
          : `${offer.title}`
        : 'A proposal';
  const respond = (accept: boolean) => {
    const ok = dispatch({ type: 'respond', proposalId: pr.id, accept });
    if (ok)
      toast(accept ? (pr.kind === 'invite' ? 'You joined' : 'Agreed') : 'Declined', {
        description: accept
          ? pr.kind === 'invite'
            ? `${project?.name}: you count from next week.`
            : offer?.resource === 'item' || offer?.resource === 'space'
              ? 'Done. It is in your ledger.'
              : 'It happens this week. Advance a week to complete it.'
          : undefined,
      });
  };
  return (
    <article className="obj flex flex-col gap-3 border-blue/40 p-4 sm:flex-row sm:items-start">
      <Avatar w={world} id={pr.fromId} size={38} />
      <div className="min-w-0 flex-1">
        <div className="text-[0.88rem] text-ink-3">
          {pr.kind === 'invite' ? 'Invitation' : 'Proposal'} from {actorName(world, pr.fromId)}, expires after
          week {pr.expiresWeek + 1}
        </div>
        <h3 className="mt-0.5">{title}</h3>
        <p className="mt-1 text-[0.95rem] text-ink-2">{pr.reason}</p>
      </div>
      <div className="flex shrink-0 gap-2 sm:flex-col">
        <button className="btn-primary" onClick={() => respond(true)}>
          {pr.kind === 'invite' ? `Join, ${pr.amount ?? 2} h/week` : 'Accept'}
        </button>
        <button className="btn-quiet" onClick={() => respond(false)}>
          Decline
        </button>
      </div>
    </article>
  );
}

export function EventRow({ world, ev, match }: { world: World; ev: CommunityEvent; match?: Match }) {
  const space = world.spaces.find((s) => s.id === ev.spaceId)!;
  const me = world.player?.personId;
  const joined = me ? ev.attendees.includes(me) : false;
  const past = ev.week < world.week;
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <div className="font-display font-semibold">{ev.name}</div>
        <div className="text-[0.9rem] text-ink-2">
          {past ? `Week ${ev.week + 1}` : ev.week === world.week ? 'This week' : `Week ${ev.week + 1}`},{' '}
          {SCHEDULE_LABEL[ev.schedule].toLowerCase()}.{' '}
          <Link to={`/places/${space.id}`} className="underline-offset-4 hover:underline">
            {space.name}
          </Link>
          , {hoodName(world, space.neighborhoodId)}. {ev.attendees.length} going.
        </div>
        {(match || ev.kind === 'listening-session') && (
          <div className="text-[0.86rem] text-ink-3">
            {ev.kind === 'listening-session'
              ? 'Needs you raise here are heard by everyone in the room.'
              : match?.factors[0].note}
          </div>
        )}
      </div>
      {!past &&
        me &&
        (joined ? (
          <span className="chip-moss">You are going</span>
        ) : (
          <button
            className="btn-secondary"
            onClick={() =>
              dispatch({ type: 'join-event', eventId: ev.id }) && toast(`Signed up for ${ev.name}`)
            }
          >
            Sign up
          </button>
        ))}
    </li>
  );
}
