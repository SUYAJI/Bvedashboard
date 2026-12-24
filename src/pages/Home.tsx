import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { usePlayer, useCounterfactual, dispatch, useSim, dismissNotice } from '../sim/store.ts';
import { currentRound, fundAvailable, draftTotal } from '../sim/fund.ts';
import { bal } from '../sim/accounts.ts';
import { weekLabel } from '../sim/calendar.ts';
import { Glyph } from '../app/econ-ui.tsx';
import { matchesFor, freeHoursFor } from '../sim/match.ts';
import { buildProgress, lastOutput, openPhase } from '../sim/projects.ts';
import { trustOf } from '../sim/trust.ts';
import { circulation } from '../sim/metrics.ts';
import { activeEffects } from '../sim/effects.ts';
import type { LogEntry, World, Project } from '../sim/types.ts';
import { ProjectMatchCard, PostingCard, ProposalCard, EventRow } from '../app/cards.tsx';
import { PlacePlan } from '../app/PlacePlan.tsx';
import { Atlas } from '../app/Atlas.tsx';
import { Section, Empty, pct, Stat, Orb, StageChip, TrustBadge, money } from '../app/ui.tsx';
import { ShowcasePage } from './Showcase.tsx';
import { blueprintOf, proposalsFor, nudgesOf } from '../app/blueprint.ts';
import { RoleCells } from '../app/Dna.tsx';
import { BlueOrb } from '../stage/BlueOrb.tsx';
import { useProgress } from '../app/progress.ts';
import { personName } from '../sim/match.ts';

export function HomePage() {
  const { me } = usePlayer();
  return me ? <Dashboard /> : <ShowcasePage />;
}

/** The earlier welcome page, kept for the migration notice and for anyone who links to it. */
export function WelcomePage() {
  return <Welcome />;
}

function Welcome() {
  const { world } = usePlayer();
  const navigate = useNavigate();
  const snap = world.history[world.history.length - 1];
  const open = world.postings.filter((p) => p.status === 'open');
  const running = world.projects.filter((p) => p.stage === 'operating').length;
  return (
    <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] xl:items-start">
      <div className="max-w-[640px]">
        <MigrationNotice />
        <h1>Say what you have. Say what you need. Blue introduces you.</h1>
        <p className="mt-5 text-[1.15rem] leading-relaxed text-ink-2">
          A working model of a cooperative community network, set in a fictional Portland.{' '}
          {world.people.length} invented neighbors in twelve pods, {world.projects.length} places they are
          building or running, and {open.length} open offers and needs between them. When you arrive, what you
          give and ask for changes what happens next.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Link to="/arrive" className="btn-primary">
            Arrive in Portland
          </Link>
          <Link to="/journey/winter-round" className="btn-secondary">
            Follow the winter round
          </Link>
          <Link to="/places" className="btn-quiet">
            Look around first
          </Link>
        </div>
        <dl className="mt-10 space-y-5">
          <div>
            <dt className="font-display text-[1.05rem] font-semibold">Places that come alive</dt>
            <dd className="mt-0.5 text-ink-2">
              An Open Kitchen in a church hall, a HAUS farmhouse built stage by stage, a tool library, the
              Storehouse. Each is drawn as a plan whose rooms fill in as people bring hours, things and money.{' '}
              {running ? `${running} already run.` : ''}
            </dd>
          </div>
          <div>
            <dt className="font-display text-[1.05rem] font-semibold">Exchange with rules</dt>
            <dd className="mt-0.5 text-ink-2">
              You decide who sees your skills and needs. Housing and care need trust, earned by working
              alongside people. Blue only ranks what you are allowed to see, and shows its reasons.
            </dd>
          </div>
          <div>
            <dt className="font-display text-[1.05rem] font-semibold">An economy you can test</dt>
            <dd className="mt-0.5 text-ink-2">
              Places have running costs and seasons. Members pool dues in a Cooperation Fund and decide
              together each month; hours earn Community Credits. Run alternative futures side by side and see
              why they differ. All money is simulated.
            </dd>
          </div>
          <div>
            <dt className="font-display text-[1.05rem] font-semibold">Consequences that spread</dt>
            <dd className="mt-0.5 text-ink-2">
              A running tool library speeds up building nearby. Childcare frees parents&rsquo; hours. A
              kitchen that works gets copied. The map replays it week by week.
            </dd>
          </div>
        </dl>
        <p className="mt-10 text-[0.92rem] text-ink-3">
          The people are invented and the numbers are estimates. Every assumption is listed on the{' '}
          <Link to="/learn/model" className="underline">
            model page
          </Link>
          .
        </p>
      </div>
      <div className="panel overflow-hidden p-2 sm:p-3">
        <Atlas
          w={world}
          layer="coop"
          snap={snap}
          compact
          onPlace={(id) => navigate(`/places/${id}`)}
          showFlows={false}
        />
        <p className="px-2 pb-1 pt-2 text-[0.88rem] text-ink-3">
          Neighborhoods shaded by cooperation. Rings around places show how far each is from opening.
        </p>
      </div>
    </div>
  );
}

function placeLine(p: Project): string {
  if (p.stage === 'building')
    return `${openPhase(p)?.label ?? 'Opening'}, ${pct(buildProgress(p))} to opening`;
  if (p.stage === 'complete') return `Complete: ${p.producedTotal} ${p.operation.unit}`;
  const out = lastOutput(p);
  return out
    ? `${out.amount} ${p.operation.unit} last week${out.bottleneck ? `, short of ${out.bottleneck.toLowerCase()}` : ''}`
    : 'Opened, runs from next week';
}

function FundCallout() {
  const { world: w, me } = usePlayer();
  const r = currentRound(w);
  if (!r || !me) return null;
  const left = r.decidesWeek - w.week;
  const f = fundAvailable(w);
  return (
    <div className="mt-6 flex flex-wrap items-center gap-4 rounded-[var(--radius-panel)] border border-moss/30 bg-moss-tint/50 p-4">
      <Glyph cat="money" size={18} />
      <div className="min-w-[200px] flex-1">
        <div className="font-display font-semibold">
          Cooperation Fund, round {r.n}:{' '}
          {left <= 1 ? 'decides at the end of this week' : `decides in ${left} weeks`}
        </div>
        <div className="text-[0.95rem] text-ink-2">
          {r.proposals.length} requests, about {money(f.spendable)} to allocate.{' '}
          {r.playerDraft
            ? `Your draft (${money(draftTotal(r.playerDraft))}) is in.`
            : 'You can put forward a draft of your own.'}
        </div>
      </div>
      <Link to="/economy/futures" className="btn-moss">
        Compare futures
      </Link>
    </div>
  );
}

export function MigrationNotice() {
  const { notice } = useSim();
  if (!notice) return null;
  return (
    <div
      className="mb-6 flex flex-wrap items-start gap-3 rounded-[var(--radius-panel)] border border-blue/30 bg-blue-tint/50 p-4"
      role="status"
    >
      <Orb size={26} />
      <p className="min-w-0 flex-1 text-[0.98rem]">{notice}</p>
      <button className="btn-quiet" onClick={dismissNotice}>
        Got it
      </button>
    </div>
  );
}

function Dashboard() {
  const { world, me, player } = usePlayer();
  const m = useMemo(() => matchesFor(world, me!.id), [world, me]);
  const free = freeHoursFor(world, me!.id);
  const t = trustOf(world, me!.id);
  const inbox = world.proposals.filter((p) => p.toId === me!.id && p.status === 'pending');
  const myPlaces = world.projects.filter(
    (p) =>
      world.commitments.some((c) => c.personId === me!.id && c.projectId === p.id) ||
      p.residents.some((r) => r.personId === me!.id),
  );
  const hood = world.neighborhoods.find((n) => n.id === me!.neighborhoodId)!;
  const exchangeMatches = [...m.forMyNeeds.slice(0, 2), ...m.forMyOffers.slice(0, 2)];
  const firstWeek = player!.arrivedWeek === world.week && !myPlaces.length;
  const events = [
    ...world.events.filter((e) => e.attendees.includes(me!.id) && e.week >= world.week),
    ...m.events.slice(0, 3).map((x) => world.events.find((e) => e.id === x.targetId)!),
  ]
    .filter((e, i, a) => a.indexOf(e) === i)
    .slice(0, 4);

  return (
    <div>
      <MigrationNotice />
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="text-[0.8rem] font-medium uppercase tracking-[0.1em] text-ink-3">
            Week {world.week + 1} &middot; {weekLabel(world.week)} &middot; {hood.name}
          </div>
          <h1>
            {firstWeek ? `Welcome, ${me!.name.split(' ')[0]}.` : `Your week, ${me!.name.split(' ')[0]}.`}
          </h1>
        </div>
        <div className="grid grid-cols-5 gap-4 sm:gap-7">
          <Stat value={free} label="hours free" />
          <Stat value={myPlaces.length} label={myPlaces.length === 1 ? 'place' : 'places'} />
          <Stat value={inbox.length} label="to answer" />
          <Link to="/economy/credits" className="min-w-0">
            <Stat
              value={
                <span className="inline-flex items-center gap-1">
                  <Glyph cat="credits" size={14} />
                  {Math.round(bal(world, 'credits', me!.id))}
                </span>
              }
              label="credits"
            />
          </Link>
          <div>
            <TrustBadge level={t.level} />
            <div className="mt-1 font-display text-[0.88rem] text-ink-2">trust</div>
          </div>
        </div>
      </div>
      <BlueLead world={world} firstWeek={firstWeek} />
      <FundCallout />

      {inbox.length > 0 && (
        <Section title="Waiting for your answer">
          <div className="space-y-3">
            {inbox.slice(0, 3).map((pr) => (
              <ProposalCard key={pr.id} world={world} pr={pr} />
            ))}
          </div>
          {inbox.length > 3 && (
            <Link to="/exchange" className="btn-quiet mt-2">
              All {inbox.length}
            </Link>
          )}
        </Section>
      )}

      {myPlaces.length > 0 && (
        <Section title="Your places">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {myPlaces.map((p) => {
              const latest = world.log.find((l) => l.refType === 'project' && l.refId === p.id);
              return (
                <Link
                  key={p.id}
                  to={`/places/${p.spaceId}`}
                  className="group obj flex flex-col overflow-hidden hover:border-ink/40"
                >
                  <div className="border-b border-rule bg-paper/60 p-3">
                    <PlacePlan w={world} spaceId={p.spaceId} compact />
                  </div>
                  <div className="p-4">
                    <div className="flex items-center gap-2">
                      <StageChip stage={p.stage} />
                      <span className="text-[0.86rem] text-ink-3">
                        {p.residents.some((r) => r.personId === me!.id) ? 'You live here' : ''}
                      </span>
                    </div>
                    <h3 className="mt-1.5 group-hover:underline">{p.name}</h3>
                    <div className="text-[0.92rem] text-ink-2">{placeLine(p)}</div>
                    {latest && latest.week >= world.week - 1 && (
                      <div className="mt-2 text-[0.88rem] text-ink-3">{latest.text}</div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
          <WithoutYou />
        </Section>
      )}

      <Section
        title="Where you could help"
        aside={
          <Link to="/places" className="btn-quiet">
            All places
          </Link>
        }
      >
        {m.projects.length ? (
          <div className="grid gap-3 lg:grid-cols-2">
            {m.projects.slice(0, 4).map((x) => (
              <ProjectMatchCard key={x.id} world={world} match={x} />
            ))}
          </div>
        ) : (
          <Empty title="Nothing open needs what you listed right now." to="/you" cta="Your blueprint">
            New needs arrive every week.
          </Empty>
        )}
      </Section>

      <Section
        title="Exchanges that fit you"
        aside={
          <Link to="/exchange" className="btn-quiet">
            The exchange
          </Link>
        }
      >
        {exchangeMatches.length ? (
          <div className="grid gap-3 lg:grid-cols-2">
            {exchangeMatches.map((x) => {
              const target = world.postings.find((p) => p.id === x.targetId)!;
              const isOffer = target.kind === 'offer';
              return (
                <PostingCard
                  key={x.id}
                  world={world}
                  posting={target}
                  match={x}
                  onAccept={() => {
                    if (
                      dispatch({
                        type: 'exchange',
                        offerId: isOffer ? target.id : x.sourceId!,
                        needId: isOffer ? x.sourceId! : target.id,
                      })
                    )
                      toast('Agreed', { description: x.summary });
                  }}
                />
              );
            })}
          </div>
        ) : (
          <Empty title="No pairings yet." to="/exchange?new=need" cta="Ask for something">
            {world.postings.some((p) => p.ownerId === me!.id && p.status === 'open')
              ? 'Nothing visible fits your posts yet. Raise a need at the Thursday listening session and everyone in the room hears it.'
              : 'Post something you need or can offer, and Blue will look for a pairing.'}
          </Empty>
        )}
      </Section>

      {events.length > 0 && (
        <Section title="Gatherings">
          <ul className="divide-y divide-rule">
            {events.map((ev) => (
              <EventRow
                key={ev.id}
                world={world}
                ev={ev}
                match={m.events.find((x) => x.targetId === ev.id)}
              />
            ))}
          </ul>
        </Section>
      )}

      <ThisWeek w={world} />
    </div>
  );
}

function BlueLead({ world, firstWeek }: { world: World; firstWeek: boolean }) {
  const progress = useProgress();
  const bp = blueprintOf(world, nudgesOf(progress));
  const found = proposalsFor(world);
  const top = found[0];
  const them = top && world.postings.find((p) => p.id === top.match.targetId);
  const heard = Object.values(progress.chapters).some((c) => c.heard.length > 0);
  if (!bp) return null;
  return (
    <div className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="lead-card">
        <div className="blue-says !min-h-0">
          <BlueOrb size={48} speaking={!!top} />
          <p className="!text-ink">
            {top && them
              ? `I have ${found.length === 1 ? 'one pairing' : `${found.length} pairings`} for you. The closest is ${personName(world, them.ownerId)}, a ${Math.round(top.match.score * 100)}% fit: “${them.title}”.`
              : firstWeek
                ? 'Nobody fits what you have and want yet. Places below can use your hours today, and I will look again each week.'
                : 'No new pairings this week. Your places and the people you work with are below.'}
          </p>
        </div>
        <div className="mt-5 flex flex-wrap gap-2.5">
          {top ? (
            <Link to="/match" className="btn-primary">
              See the match
            </Link>
          ) : (
            <Link to="/exchange" className="btn-primary">
              Add an ask or an offer
            </Link>
          )}
          <Link to="/listen" className="btn-secondary">
            {heard ? 'Continue the episode' : 'Listen to episode 1'}
          </Link>
        </div>
      </div>
      <Link to="/you" className="lead-card block no-underline hover:border-blue/60">
        <div className="flex items-baseline justify-between">
          <span className="text-[0.7rem] font-medium uppercase tracking-[0.14em] text-blue">
            Blueprint DNA
          </span>
          <span className="text-[0.82rem] text-ink-3">
            Credits <b className="num text-ink">{bp.credits}</b>
          </span>
        </div>
        <div className="mt-3">
          <RoleCells roles={bp.roles} />
        </div>
        <div className="mt-3 truncate text-[0.86rem] text-ink-3">
          {bp.have.length} offered &middot; {bp.want.length} asked for &middot; {bp.podName} pod
        </div>
      </Link>
    </div>
  );
}

function ThisWeek({ w }: { w: World }) {
  const [filter, setFilter] = useState<'all' | 'you' | 'places' | 'network'>('all');
  const me = w.player!.personId;
  const circ = circulation(w, me);
  const effects = activeEffects(w);
  const wk = w.log.filter((l) => l.week === w.week && l.kind !== 'blue');
  const entries = wk.filter(
    (l) =>
      filter === 'all' ||
      (filter === 'you'
        ? l.kind === 'you'
        : filter === 'places'
          ? l.kind === 'project' || l.kind === 'effect' || l.kind === 'event'
          : l.kind === 'network'),
  );
  return (
    <Section
      title={w.week === w.player!.arrivedWeek ? 'Since you arrived' : `What happened in week ${w.week + 1}`}
      aside={
        <div className="flex flex-wrap gap-1">
          {(['all', 'you', 'places', 'network'] as const).map((f) => (
            <button key={f} className="pick" aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f === 'all' ? 'Everything' : f === 'you' ? 'You' : f === 'places' ? 'Places' : 'Neighbors'}
            </button>
          ))}
        </div>
      }
    >
      <Log entries={entries} world={w} />
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-[0.95rem] text-ink-2">
        <span>
          Value moved this week: an estimated{' '}
          <span className="num text-ink">${circ.weekValue.toLocaleString()}</span>,{' '}
          {pct(circ.weekValue ? circ.weekRetained / circ.weekValue : 0)} kept local.
          {effects.length
            ? ` ${effects.length} running ${effects.length === 1 ? 'place is' : 'places are'} changing the city.`
            : ''}
        </span>
        <Link to="/portland" className="text-blue underline-offset-4 hover:underline">
          See it on the map
        </Link>
      </div>
    </Section>
  );
}

function WithoutYou() {
  const { world, me } = usePlayer();
  const cf = useCounterfactual();
  if (!cf || !me) return null;
  const rows = world.projects
    .filter(
      (p) =>
        world.commitments.some((c) => c.personId === me.id && c.projectId === p.id) ||
        world.ledger.some((x) => x.fromId === me.id && x.toId === p.id),
    )
    .map((p) => {
      const o = cf.projects.find((q) => q.id === p.id);
      if (!o) return null;
      const bits: string[] = [];
      if (p.startedWeek !== o.startedWeek)
        bits.push(
          p.startedWeek !== undefined
            ? `opened week ${p.startedWeek + 1}${o.startedWeek !== undefined ? ` instead of ${o.startedWeek + 1}` : ', would still be building'}`
            : '',
        );
      if (p.producedTotal !== o.producedTotal)
        bits.push(`${p.producedTotal} ${p.operation.unit} instead of ${o.producedTotal}`);
      if (p.stage === 'building' && Math.round(buildProgress(p) * 100) !== Math.round(buildProgress(o) * 100))
        bits.push(`${pct(buildProgress(p))} built instead of ${pct(buildProgress(o))}`);
      const done = p.phases
        .map((ph, i) =>
          ph.doneWeek !== o.phases[i].doneWeek && ph.doneWeek !== undefined && ph.doneWeek >= 0
            ? `"${ph.label}" done week ${ph.doneWeek + 1}${o.phases[i].doneWeek !== undefined ? ` instead of ${o.phases[i].doneWeek! + 1}` : ''}`
            : '',
        )
        .filter(Boolean);
      return { p, bits: [...done, ...bits].filter(Boolean) };
    })
    .filter((x): x is { p: Project; bits: string[] } => !!x && x.bits.length > 0);
  if (!rows.length) return null;
  return (
    <div className="mt-5 rounded-[var(--radius-panel)] border border-dashed border-ink-3/50 p-4">
      <div className="font-display font-semibold">If you had only watched</div>
      <p className="text-[0.9rem] text-ink-2">
        The same weeks replayed without your crews, gifts, pledges and exchanges. Chance is identical in both.
      </p>
      <ul className="mt-2 space-y-1 text-[0.95rem]">
        {rows.map((r) => (
          <li key={r.p.id}>
            <span className="font-display font-medium">{r.p.name}:</span>{' '}
            <span className="text-ink-2">{r.bits.join('; ')}.</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Log({ entries, world, limit = 12 }: { entries: LogEntry[]; world: World; limit?: number }) {
  const [all, setAll] = useState(false);
  const shown = all ? entries : entries.slice(0, limit);
  if (!entries.length)
    return <p className="text-ink-2">Nothing yet. Advance the week and the network will respond.</p>;
  const dot: Record<LogEntry['kind'], string> = {
    you: 'bg-blue',
    project: 'bg-moss',
    blue: 'bg-blue-tint ring-1 ring-blue',
    event: 'bg-gold',
    network: 'bg-ink-3',
    effect: 'bg-plum',
  };
  return (
    <div>
      <ul className="space-y-2">
        {shown.map((l) => (
          <li key={l.id} className="flex gap-3 text-[0.98rem] leading-snug">
            <span className={`mt-[7px] h-2 w-2 shrink-0 rounded-full ${dot[l.kind]}`} aria-hidden />
            <span>
              <LogText w={world} l={l} />
            </span>
          </li>
        ))}
      </ul>
      {entries.length > limit && (
        <button className="btn-quiet mt-2" onClick={() => setAll((a) => !a)}>
          {all ? 'Show fewer' : `Show all ${entries.length}`}
        </button>
      )}
    </div>
  );
}

function LogText({ w, l }: { w: World; l: LogEntry }) {
  const p = l.refType === 'project' && l.refId ? w.projects.find((x) => x.id === l.refId) : undefined;
  if (!p || !l.text.includes(p.name)) return <>{l.text}</>;
  const [a, ...rest] = l.text.split(p.name);
  return (
    <>
      {a}
      <Link
        to={`/places/${p.spaceId}`}
        className="font-display font-medium text-ink underline-offset-4 hover:underline"
      >
        {p.name}
      </Link>
      {rest.join(p.name)}
    </>
  );
}
