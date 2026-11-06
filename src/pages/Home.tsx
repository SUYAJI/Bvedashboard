import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { usePlayer, useCounterfactual, dispatch } from '../sim/store.ts';
import { matchesFor, freeHoursFor } from '../sim/match.ts';
import { readiness } from '../sim/engine.ts';
import { neighborhoodStats, circulation } from '../sim/metrics.ts';
import { ProjectMatchCard, PostingCard, EventRow } from '../app/cards.tsx';
import { Section, Empty, Meter, pct, hoodName, Stat, Orb, StageChip } from '../app/ui.tsx';
import type { LogEntry } from '../sim/types.ts';

export function HomePage() {
  const { world, me } = usePlayer();
  if (!me) return <Welcome />;
  return <Dashboard />;
}

function Welcome() {
  const { world } = usePlayer();
  const stats = neighborhoodStats(world);
  const openNeeds = stats.reduce((s, n) => s + n.openNeeds, 0);
  const openOffers = stats.reduce((s, n) => s + n.openOffers, 0);
  return (
    <div className="max-w-[760px]">
      <h1>Say what you have. Say what you need. Blue introduces you.</h1>
      <p className="mt-4 max-w-[62ch] text-[1.15rem] text-ink-2">
        This is a working model of a cooperative community network, set in a fictional Portland. {world.people.length} simulated neighbours, {world.orgs.length} organisations and {world.projects.length} community
        projects are already here, with {openNeeds} open needs and {openOffers} open offers between them. When you join, your choices change what happens next.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link to="/arrive" className="btn-primary">
          Arrive in Portland
        </Link>
        <Link to="/portland" className="btn-secondary">
          Look around first
        </Link>
      </div>
      <div className="mt-10 grid gap-6 sm:grid-cols-3">
        <div>
          <h3>Offers and needs</h3>
          <p className="mt-1 text-ink-2">Everyone lists what they can give and what they are looking for. Blue scores the fit, nearness, timing, budget and amount of every possible pairing, and shows its working.</p>
        </div>
        <div>
          <h3>Projects</h3>
          <p className="mt-1 text-ink-2">A shared kitchen, a tool library, a house turned into a workshop. Each asks for specific hours, things, space and money. When enough is committed it starts, and produces something you can count.</p>
        </div>
        <div>
          <h3>The wider network</h3>
          <p className="mt-1 text-ink-2">Each week, neighbours respond to what is moving. Projects that gather momentum attract more help. The map and the ledger show what your participation added up to.</p>
        </div>
      </div>
      <p className="mt-10 text-[0.95rem] text-ink-3">
        Everything here is demonstration data and a proposed model. The people are invented, the numbers are estimates, and every assumption is listed on the <Link to="/learn/model" className="underline">model page</Link>.
      </p>
    </div>
  );
}

function Dashboard() {
  const { world, me, player } = usePlayer();
  const cf = useCounterfactual();
  const [logFilter, setLogFilter] = useState<'all' | 'you' | 'network'>('all');
  const m = useMemo(() => matchesFor(world, me!.id), [world, me]);
  const free = freeHoursFor(world, me!.id);
  const mine = world.projects.filter((p) => p.requirements.some((r) => r.contributors.includes(me!.id)));
  const commits = world.commitments.filter((c) => c.personId === me!.id && c.status === 'active');
  const hood = world.neighborhoods.find((n) => n.id === me!.neighborhoodId)!;
  const hoodStats = neighborhoodStats(world).find((s) => s.id === hood.id)!;
  const circ = circulation(world, me!.id);
  const myEvents = world.events.filter((e) => e.attendees.includes(me!.id) && e.week >= world.week);
  const exchangeMatches = [...m.forMyNeeds.slice(0, 2), ...m.forMyOffers.slice(0, 2)];
  const thisWeekLog = world.log.filter((l) => l.week === world.week && (logFilter === 'all' || (logFilter === 'you' ? l.kind === 'you' : l.kind !== 'you' && l.kind !== 'blue')));
  const firstWeek = player!.arrivedWeek === world.week && commits.length === 0;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="font-display text-[0.95rem] text-ink-2">
            Week {world.week + 1}, {hood.name}
          </div>
          <h1>{firstWeek ? `Welcome, ${me!.name.split(' ')[0]}.` : `Your week, ${me!.name.split(' ')[0]}.`}</h1>
        </div>
        <div className="grid grid-cols-3 gap-4 sm:flex sm:gap-8">
          <Stat value={free} label="hours free this week" hint={`of ${me!.hoursPerWeek} you offered`} />
          <Stat value={mine.length} label={mine.length === 1 ? 'project you are in' : 'projects you are in'} />
          <Stat value={hoodStats.openNeeds} label="open needs nearby" />
        </div>
      </div>

      {firstWeek && (
        <div className="panel mt-6 flex items-start gap-3 bg-blue-tint/50 p-4">
          <Orb size={32} />
          <p className="text-[0.98rem]">
            Here is where you fit, best fit first. Each card says why. Commit a few hours to one, then advance the week to see what it set in motion. You can also post a need of your own; the network works both ways.
          </p>
        </div>
      )}

      <Section title="Where you could help" aside={<Link to="/projects" className="btn-quiet">All projects</Link>}>
        {m.projects.length ? (
          <div className="grid gap-3 lg:grid-cols-2">
            {m.projects.slice(0, 4).map((x) => (
              <ProjectMatchCard key={x.id} world={world} match={x} />
            ))}
          </div>
        ) : (
          <Empty title="Nothing on the board needs what you listed right now." to="/you" cta="Add a skill">
            That is rare. New needs arrive every week.
          </Empty>
        )}
      </Section>

      <Section title="Exchanges that fit you" aside={<Link to="/exchange" className="btn-quiet">The exchange board</Link>}>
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
                    const ok = dispatch({ type: 'exchange', offerId: isOffer ? target.id : x.sourceId!, needId: isOffer ? x.sourceId! : target.id });
                    if (ok) toast('Agreed', { description: x.summary });
                  }}
                />
              );
            })}
          </div>
        ) : (
          <Empty title="No pairings yet." to="/exchange?new=need" cta="Post a need">
            {world.postings.some((p) => p.ownerId === me!.id && p.status === 'open') ? 'Nothing posted fits yours yet. Blue raises unmet needs at Thursday’s listening session.' : 'Post something you need, or something you can offer, and Blue will look for a pairing.'}
          </Empty>
        )}
      </Section>

      {mine.length > 0 && (
        <Section title="Your projects">
          <ul className="panel divide-y divide-rule">
            {mine.map((p) => {
              const myCommits = commits.filter((c) => c.projectId === p.id);
              const r = readiness(p);
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-4 p-4">
                  <div className="min-w-[200px] flex-1">
                    <div className="flex items-center gap-2">
                      <Link to={`/projects/${p.id}`} className="font-display font-semibold hover:underline">
                        {p.name}
                      </Link>
                      <StageChip stage={p.stage} />
                    </div>
                    <div className="text-[0.92rem] text-ink-2">
                      {myCommits.length ? `You: ${myCommits.map((c) => `${c.amount} ${c.unit}`).join(', ')}.` : 'You contributed earlier.'} {p.producedTotal > 0 ? `${p.producedTotal} ${p.output.unit} so far.` : ''}
                    </div>
                  </div>
                  <div className="flex w-full items-center gap-3 sm:w-64">
                    <Meter value={r} label={`${p.name} readiness`} />
                    <span className="num w-10 text-right text-ink-2">{pct(r)}</span>
                  </div>
                </li>
              );
            })}
          </ul>
          {cf && commits.length > 0 && <WithoutYou />}
        </Section>
      )}

      <Section title="Events" aside={myEvents.length ? <span className="text-ink-2">{myEvents.length} on your calendar</span> : undefined}>
        <ul className="panel px-4">
          {[...world.events.filter((e) => e.attendees.includes(me!.id) && e.week >= world.week), ...m.events.slice(0, 3).map((x) => world.events.find((e) => e.id === x.targetId)!)].slice(0, 4).map((ev) => (
            <EventRow key={ev.id} world={world} ev={ev} match={m.events.find((x) => x.targetId === ev.id)} />
          ))}
        </ul>
      </Section>

      <Section
        title={world.week === player!.arrivedWeek ? 'Since you arrived' : `What changed in week ${world.week + 1}`}
        aside={
          <div className="flex gap-1">
            {(['all', 'you', 'network'] as const).map((f) => (
              <button key={f} className="pick" aria-pressed={logFilter === f} onClick={() => setLogFilter(f)}>
                {f === 'all' ? 'Everything' : f === 'you' ? 'You' : 'The network'}
              </button>
            ))}
          </div>
        }
      >
        <Log entries={thisWeekLog} world={world} />
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1 text-[0.95rem] text-ink-2">
          <span>
            This week the network moved an estimated <strong className="num text-ink">${circ.weekValue.toLocaleString()}</strong> of value, {pct(circ.weekValue ? circ.weekRetained / circ.weekValue : 0)} of it kept local.
          </span>
          <Link to="/portland" className="text-blue underline-offset-4 hover:underline">
            See the map and the flows
          </Link>
        </div>
      </Section>
    </div>
  );
}

function WithoutYou() {
  const { world, me } = usePlayer();
  const cf = useCounterfactual();
  if (!cf || !me) return null;
  const rows = world.projects
    .filter((p) => p.requirements.some((r) => r.contributors.includes(me.id)) || p.fundingRaised > 0)
    .map((p) => {
      const other = cf.projects.find((q) => q.id === p.id)!;
      return { p, with: readiness(p), without: readiness(other), producedWith: p.producedTotal, producedWithout: other.producedTotal, stageWith: p.stage, stageWithout: other.stage };
    })
    .filter((r) => r.with !== r.without || r.producedWith !== r.producedWithout);
  if (!rows.length) return null;
  return (
    <div className="mt-3 rounded-[var(--radius-obj)] border border-dashed border-rule p-4">
      <h3>If you had only watched</h3>
      <p className="text-[0.92rem] text-ink-2">The same weeks, replayed without your commitments and pledges.</p>
      <ul className="mt-2 space-y-1.5 text-[0.95rem]">
        {rows.map((r) => (
          <li key={r.p.id} className="flex flex-wrap items-baseline gap-x-3">
            <span className="font-display font-medium">{r.p.name}</span>
            <span className="text-ink-2">
              with you <span className="num text-ink">{pct(r.with)}</span>, without <span className="num text-ink">{pct(r.without)}</span>
              {r.producedWith !== r.producedWithout ? `; ${r.producedWith} vs ${r.producedWithout} ${r.p.output.unit}` : ''}
              {r.stageWith !== r.stageWithout ? ` (${r.stageWith} vs ${r.stageWithout})` : ''}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Log({ entries, world, limit = 12 }: { entries: LogEntry[]; world: ReturnType<typeof usePlayer>['world']; limit?: number }) {
  const [all, setAll] = useState(false);
  const shown = all ? entries : entries.slice(0, limit);
  if (!entries.length) return <p className="text-ink-2">Nothing yet. Advance the week and the network will respond.</p>;
  return (
    <div>
      <ul className="space-y-1.5">
        {shown.map((l) => (
          <li key={l.id} className="flex gap-3 text-[0.98rem]">
            <span className={`mt-[7px] h-2 w-2 shrink-0 rounded-full ${l.kind === 'you' ? 'bg-blue' : l.kind === 'project' ? 'bg-moss' : l.kind === 'blue' ? 'bg-blue-tint ring-1 ring-blue' : l.kind === 'event' ? 'bg-gold' : 'bg-ink-3'}`} aria-hidden />
            <span>
              {l.refType === 'project' && l.refId ? (
                <LogText text={l.text} to={`/projects/${l.refId}`} name={world.projects.find((p) => p.id === l.refId)?.name} />
              ) : (
                l.text
              )}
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

function LogText({ text, to, name }: { text: string; to: string; name?: string }) {
  if (!name || !text.includes(name)) return <>{text}</>;
  const [a, ...rest] = text.split(name);
  return (
    <>
      {a}
      <Link to={to} className="font-display font-medium text-ink underline-offset-4 hover:underline">
        {name}
      </Link>
      {rest.join(name)}
    </>
  );
}
