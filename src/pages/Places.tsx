import { Link } from 'react-router-dom';
import { usePlayer } from '../sim/store.ts';
import { projectsAt, openPhase, buildProgress, lastOutput } from '../sim/projects.ts';
import { INITIATIVE_INFO } from '../sim/world/portland.ts';
import { PLANS } from '../sim/world/plans.ts';
import { ITEMS } from '../sim/items.ts';
import type { World, Project, Initiative, Space } from '../sim/types.ts';
import { PlacePlan } from '../app/PlacePlan.tsx';
import { StageChip, pct, hoodName, money } from '../app/ui.tsx';

const ORDER: Initiative[] = ['open-kitchen', 'haus', 'cacoon', 'commons'];

function nextNeed(p: Project): string {
  if (p.stage === 'building') {
    const ph = openPhase(p);
    if (!ph) return 'Opening this week';
    const gaps = ph.requirements
      .filter((r) => r.committed < r.needed)
      .sort((a, b) => a.committed / a.needed - b.committed / b.needed);
    const g = gaps[0];
    if (g)
      return `Next: ${g.kind === 'funding' ? `${money(g.needed - g.committed)} for ${g.label.toLowerCase()}` : `${g.needed - g.committed} ${g.kind === 'crew' ? 'h/week' : ITEMS[g.item!].unit} of ${g.label.toLowerCase()}`}`;
    return `Next: ${Math.max(0, Math.round(ph.workNeeded - ph.workDone))} hours of work`;
  }
  if (p.stage === 'complete') return `Done: ${p.producedTotal} ${p.operation.unit}`;
  const out = lastOutput(p);
  if (!out) return 'Runs from next week';
  return out.bottleneck ? `Short of ${out.bottleneck.toLowerCase()}` : 'Every input covered';
}

function statusText(p: Project): string {
  if (p.stage === 'building') {
    const ph = openPhase(p);
    return `Stage ${ph ? p.phases.indexOf(ph) + 1 : p.phases.length} of ${p.phases.length}, ${pct(buildProgress(p))} to opening`;
  }
  const out = lastOutput(p);
  if (p.stage === 'complete') return 'Complete';
  return out ? `${out.amount} ${p.operation.unit} last week` : 'Just opened';
}

function PlaceCard({ w, space, p }: { w: World; space: Space; p?: Project }) {
  const me = w.player?.personId;
  const mine =
    me && p && w.commitments.some((c) => c.personId === me && c.projectId === p.id && c.status === 'active');
  return (
    <Link
      to={`/places/${space.id}`}
      className="group obj flex flex-col overflow-hidden transition-colors hover:border-ink/40"
    >
      {PLANS[space.id] && (
        <div className="border-b border-rule bg-paper/60 p-3">
          <PlacePlan w={w} spaceId={space.id} compact />
        </div>
      )}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-2 text-[0.86rem] text-ink-3">
          {p && <StageChip stage={p.stage} />}
          <span>{hoodName(w, space.neighborhoodId)}</span>
          {mine && <span className="chip-blue">You are in</span>}
          {p?.origin && w.week - p.origin.week <= 3 && <span className="chip-blue">New</span>}
        </div>
        <h3 className="mt-1.5 group-hover:underline">{p?.name ?? space.name}</h3>
        <p className="mt-0.5 text-[0.95rem] text-ink-2">{p?.summary ?? space.story}</p>
        {p && (
          <div className="mt-auto pt-3 text-[0.9rem]">
            <div className="font-display font-medium">{statusText(p)}</div>
            <div className="text-ink-2">{nextNeed(p)}</div>
          </div>
        )}
      </div>
    </Link>
  );
}

export function PlacesPage() {
  const { world } = usePlayer();
  const spaces = world.spaces.filter((s) => !s.dormant);
  const byInit = (i: Initiative) =>
    spaces.map((s) => ({ s, p: projectsAt(world, s.id)[0] })).filter((x) => x.p?.initiative === i);
  const other = spaces.filter((s) => !projectsAt(world, s.id).length);
  const haus = world.projects.filter((p) => p.initiative === 'haus');
  const rooms = haus.reduce(
    (s, p) => s + (p.stage === 'operating' || p.stage === 'paused' ? p.operation.capacity : 0),
    0,
  );
  const housed = haus.reduce(
    (s, p) => s + p.residents.filter((r) => r.until === undefined || r.until > world.week).length,
    0,
  );
  const kitchens = world.projects.filter((p) => p.initiative === 'open-kitchen');
  const meals = kitchens.reduce(
    (s, p) => s + (lastOutput(p)?.week === world.week ? lastOutput(p)!.amount : 0),
    0,
  );
  const summary: Partial<Record<Initiative, string>> = {
    'open-kitchen': `${kitchens.length} ${kitchens.length === 1 ? 'kitchen' : 'kitchens'}, ${meals} meals shared last week.`,
    haus: `${haus.length} houses in the network, ${rooms} rooms open, ${housed} lived in.`,
  };
  return (
    <div>
      <h1>Places</h1>
      <p className="mt-2 max-w-[64ch] text-[1.1rem] text-ink-2">
        Kitchens, houses, workshops and rooms that the network is building or already running. Every plan is
        drawn from the simulation: hatched rooms are not built yet, gold is being built, green is running.
      </p>
      {ORDER.map((i) => {
        const list = byInit(i);
        if (!list.length) return null;
        return (
          <section key={i} className="mt-12">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2>{INITIATIVE_INFO[i].name}</h2>
              {summary[i] && <span className="font-display text-[0.95rem] text-ink-2">{summary[i]}</span>}
            </div>
            <p className="mt-1 max-w-[64ch] text-ink-2">{INITIATIVE_INFO[i].line}</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {list.map(({ s, p }) => (
                <PlaceCard key={s.id} w={world} space={s} p={p} />
              ))}
            </div>
          </section>
        );
      })}
      {other.length > 0 && (
        <section className="mt-12">
          <h2>Other places in the network</h2>
          <p className="mt-1 max-w-[64ch] text-ink-2">
            Not projects, but part of how things move: the farm that sends its surplus, the clinic that sends
            people.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {other.map((s) => (
              <PlaceCard key={s.id} w={world} space={s} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
