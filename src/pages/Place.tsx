import { useMemo, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { toast } from 'sonner';
import { usePlayer, useCounterfactual, dispatch } from '../sim/store.ts';
import {
  projectsAt,
  openPhase,
  phaseProgress,
  buildProgress,
  lastOutput,
  openRequirements,
  zoneViews,
} from '../sim/projects.ts';
import { activeEffects } from '../sim/effects.ts';
import { stockOf } from '../sim/match.ts';
import { ITEMS, ITEM_KEYS, fmtItem, stockCount } from '../sim/items.ts';
import { INITIATIVE_INFO, STOREHOUSE_ID, SCHEDULE_LABEL } from '../sim/world/portland.ts';
import { PLANS } from '../sim/world/plans.ts';
import type { World, Project, ItemKey, Id } from '../sim/types.ts';
import { PlacePlan, PlanLegend } from '../app/PlacePlan.tsx';
import { RequirementRow, EventRow } from '../app/cards.tsx';
import {
  Section,
  Stat,
  StageChip,
  Meter,
  pct,
  hoodName,
  actorName,
  actorLink,
  money,
  AvatarStack,
  Spark,
  Empty,
} from '../app/ui.tsx';
import { Log } from './Home.tsx';
import { viability, HEALTH_LABEL, HEALTH_TONE } from '../sim/econview.ts';
import { offersAt, redeemBlock, usesThisWeek, expectedNet, upkeepNow, runs } from '../sim/economy.ts';
import { bal } from '../sim/accounts.ts';
import { Glyph, BasisTag } from '../app/econ-ui.tsx';

export function ProjectRedirect() {
  const { id } = useParams();
  const { world } = usePlayer();
  const p = world.projects.find((x) => x.id === id);
  return <Navigate to={p ? `/places/${p.spaceId}` : '/places'} replace />;
}

export function PlacePage() {
  const { id } = useParams();
  const { world, me } = usePlayer();
  const [zone, setZone] = useState<string | null>(null);
  const space = world.spaces.find((s) => s.id === id);
  if (!space || space.dormant)
    return <Empty title="This place is not part of the network yet." to="/places" cta="All places" />;
  const project = projectsAt(world, space.id)[0];
  const hood = world.neighborhoods.find((n) => n.id === space.neighborhoodId)!;
  const owner = actorName(world, space.ownerId);
  const plan = PLANS[space.id];
  const zv = zoneViews(world, space.id);
  const selected = zone ? zv.find((z) => z.id === zone) : null;
  const people = project
    ? [
        ...new Set([
          ...project.phases.flatMap((ph) =>
            (ph.status === 'open' ? ph.requirements : []).flatMap((r) => r.contributors),
          ),
          ...project.operation.crew.flatMap((r) => r.contributors),
          ...project.residents
            .filter((r) => r.until === undefined || r.until > world.week)
            .map((r) => r.personId),
        ]),
      ].filter((x) => world.people.some((p) => p.id === x))
    : [];
  const isStore = space.id === 'sp-storehouse';

  return (
    <div>
      <Link to="/places" className="text-[0.95rem] text-ink-2 underline-offset-4 hover:underline">
        Places
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[0.9rem] text-ink-2">
        {project && (
          <span className="font-display font-medium text-ink">
            {INITIATIVE_INFO[project.initiative].name}
          </span>
        )}
        {project && <StageChip stage={project.stage} />}
        <span>
          {space.name}, {hood.name}
        </span>
      </div>
      <h1 className="mt-1.5">{project?.name ?? space.name}</h1>
      <p className="mt-2 max-w-[62ch] text-[1.12rem] text-ink-2">{project?.summary ?? space.story}</p>
      {project && <StatusLine w={world} p={project} />}

      <div className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,1fr)]">
        <div>
          {plan ? (
            <div className="panel p-3 sm:p-5">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <div className="font-display text-[0.95rem] font-semibold">{plan.title}</div>
                <div className="text-[0.85rem] text-ink-3">Select a room to see what it depends on</div>
              </div>
              <PlacePlan
                w={world}
                spaceId={space.id}
                selected={zone}
                onSelect={(z) => setZone(zone === z ? null : z)}
              />
              <div className="mt-3">
                <PlanLegend />
              </div>
              {selected && (
                <div className="mt-4 border-t border-rule pt-3 text-[0.95rem]" aria-live="polite">
                  <span className="font-display font-semibold">{selected.label}.</span>{' '}
                  <span className="text-ink-2">
                    {zoneText(world, project, selected.id, selected.state, selected.note)}
                  </span>
                </div>
              )}
            </div>
          ) : null}
        </div>
        <aside className="space-y-6">
          {project && project.stage === 'building' && <Stages w={world} p={project} />}
          {project && project.stage !== 'building' && !isStore && <ThisWeek w={world} p={project} />}
          {isStore && <StoreWeek w={world} />}
          <div>
            <div className="font-display text-[0.95rem] font-semibold">People here</div>
            {people.length ? (
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <AvatarStack w={world} ids={people} max={10} size={30} />
                <span className="text-[0.9rem] text-ink-2">
                  {people.length} {people.length === 1 ? 'person' : 'people'}
                  {me && people.includes(me.id) ? ', including you' : ''}
                </span>
              </div>
            ) : (
              <p className="mt-1 text-[0.95rem] text-ink-2">Nobody yet.</p>
            )}
            <p className="mt-2 text-[0.9rem] text-ink-3">
              Held by {owner}. {space.story}
            </p>
          </div>
        </aside>
      </div>

      {project && project.stage !== 'complete' && (
        <Section
          title={project.stage === 'building' ? 'What this stage still needs' : 'Who keeps it running'}
          lead={
            project.stage === 'building'
              ? 'Labor, things and money. The stage finishes when every line is covered and the work hours are done. You can also sign up now for the crew that runs it once it opens.'
              : 'A place runs as well as its scarcest input. Signing up for the short one does the most.'
          }
        >
          <RequirementList w={world} p={project} zone={zone} />
        </Section>
      )}

      {project && project.operation.supplies.length > 0 && <Pantry w={world} p={project} />}
      {isStore && <StorehouseShelves w={world} />}
      {project && <Economics w={world} p={project} />}

      {project && <Connections w={world} p={project} />}

      {project && (
        <Section title="The story">
          <div className="prose-tight max-w-[66ch] text-[1.05rem] leading-relaxed">
            <p>{project.story}</p>
          </div>
          {project.origin && (
            <p className="mt-3 max-w-[66ch] rounded-[var(--radius-obj)] bg-blue-tint/50 px-4 py-3 text-[0.98rem]">
              {project.origin.reason} (Week {project.origin.week + 1}.)
            </p>
          )}
          <dl className="mt-5 grid max-w-[66ch] gap-x-8 gap-y-2 text-[0.95rem] sm:grid-cols-2">
            <div>
              <dt className="text-ink-3">Runs</dt>
              <dd>
                {project.schedule
                  .map((s, i) => (i ? SCHEDULE_LABEL[s].toLowerCase() : SCHEDULE_LABEL[s]))
                  .join(', ')}
              </dd>
            </div>
            <div>
              <dt className="text-ink-3">When open</dt>
              <dd>
                Up to {project.operation.capacity} {project.operation.unit} a week
                {project.operation.goal ? `, until ${project.operation.goal} in total` : ''}
              </dd>
            </div>
          </dl>
        </Section>
      )}

      {project && <Counterfactual w={world} p={project} />}

      <Gatherings w={world} spaceId={space.id} />

      {project && (
        <Section title="History">
          <Log
            entries={world.log.filter(
              (l) =>
                (l.refType === 'project' && l.refId === project.id) ||
                (l.refType === 'place' && l.refId === space.id),
            )}
            world={world}
            limit={10}
          />
        </Section>
      )}
    </div>
  );
}

function zoneText(w: World, p: Project | undefined, zoneId: string, state: string, note: string): string {
  if (!p) return note;
  const reqs = [...(openPhase(p)?.requirements ?? []), ...p.operation.crew].filter((r) => r.zone === zoneId);
  const sup = p.operation.supplies.filter((s) => s.zone === zoneId);
  const phase = p.phases.find((ph) => ph.zones.includes(zoneId));
  const parts: string[] = [];
  if (state === 'unbuilt' && phase) parts.push(`Built in the stage "${phase.label}".`);
  if (state === 'building' && phase)
    parts.push(`Being built now in "${phase.label}", ${pct(phaseProgress(phase))} done.`);
  for (const r of reqs)
    parts.push(
      `${r.label}: ${r.kind === 'funding' ? `${money(r.committed)} of ${money(r.needed)}` : `${r.committed} of ${r.needed}`}.`,
    );
  for (const s of sup)
    parts.push(
      `${ITEMS[s.item].label}: ${fmtItem(s.item, Math.floor(stockOf(w, p.id, s.item)))} in stock, uses ${s.perWeek} a week.`,
    );
  if (!parts.length) parts.push(note || 'Nothing depends on this room right now.');
  return parts.join(' ');
}

function StatusLine({ w, p }: { w: World; p: Project }) {
  let text = '';
  if (p.stage === 'building') {
    const ph = openPhase(p);
    text = ph
      ? `Stage ${p.phases.indexOf(ph) + 1} of ${p.phases.length}: ${ph.label.toLowerCase()}. ${pct(buildProgress(p))} of the way to opening.`
      : 'Opening this week.';
  } else if (p.stage === 'complete') text = `Finished: ${p.producedTotal} ${p.operation.unit} in all.`;
  else {
    const out = lastOutput(p);
    text = out
      ? p.stage === 'paused'
        ? `Paused last week: not enough ${out.bottleneck?.toLowerCase()}.`
        : `Last week: ${out.amount} ${p.operation.unit}${p.operation.housing ? ' lived in' : ''} of ${p.operation.capacity}.${out.bottleneck ? ` Held back by ${out.bottleneck.toLowerCase()}.` : ' Every input covered.'}`
      : 'Opened this week. It runs from next week.';
  }
  return <p className="mt-3 max-w-[62ch] font-display text-[1.05rem] font-medium">{text}</p>;
}

function Stages({ w, p }: { w: World; p: Project }) {
  const plan = PLANS[p.spaceId];
  return (
    <div>
      <div className="font-display text-[0.95rem] font-semibold">Stages</div>
      <ol className="mt-3 space-y-3">
        {p.phases.map((ph, i) => {
          const prog = ph.status === 'done' ? 1 : ph.status === 'open' ? phaseProgress(ph) : 0;
          const zones = ph.zones.map((z) => plan?.zones.find((x) => x.id === z)?.label).filter(Boolean);
          return (
            <li key={ph.id} className="grid grid-cols-[28px_1fr] gap-3">
              <span
                className={`mt-0.5 flex h-7 w-7 items-center justify-center rounded-full font-display text-[0.85rem] font-semibold ${ph.status === 'done' ? 'bg-moss text-white' : ph.status === 'open' ? 'bg-gold-tint text-[#6b4a0e] ring-2 ring-gold' : 'bg-paper-2 text-ink-3'}`}
              >
                {i + 1}
              </span>
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span
                    className={`font-display font-semibold ${ph.status === 'locked' ? 'text-ink-3' : ''}`}
                  >
                    {ph.label}
                  </span>
                  <span className="text-[0.85rem] text-ink-3">
                    {ph.status === 'done'
                      ? ph.doneWeek !== undefined && ph.doneWeek >= 0
                        ? `done week ${ph.doneWeek + 1}`
                        : 'done'
                      : ph.status === 'open'
                        ? pct(prog)
                        : 'later'}
                  </span>
                </div>
                <div className="text-[0.9rem] text-ink-2">{ph.summary}</div>
                {ph.status === 'open' && (
                  <div className="mt-1.5">
                    <Meter value={prog} tone="gold" thin label={`${ph.label} progress`} />
                    {ph.workNeeded > 0 && (
                      <div className="mt-1 text-[0.85rem] text-ink-3">
                        {Math.round(ph.workDone)} of {ph.workNeeded} work hours
                      </div>
                    )}
                  </div>
                )}
                {zones.length > 0 && (
                  <div className="mt-1 text-[0.82rem] text-ink-3">
                    Builds: {zones.join(', ').toLowerCase()}
                  </div>
                )}
              </div>
            </li>
          );
        })}
        <li className="grid grid-cols-[28px_1fr] gap-3">
          <span
            className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-ink-3 text-[0.8rem] text-ink-3"
            aria-hidden
          >
            &#9679;
          </span>
          <div className="text-[0.92rem] text-ink-2">
            Then it opens: up to {p.operation.capacity} {p.operation.unit} a week.
          </div>
        </li>
      </ol>
    </div>
  );
}

function ThisWeek({ w, p }: { w: World; p: Project }) {
  const out = lastOutput(p);
  const series = p.output.map((o) => o.amount);
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <div className="font-display text-[0.95rem] font-semibold">Last week</div>
        <Spark values={series.slice(-16)} max={p.operation.capacity} />
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="num text-[2.4rem] font-semibold leading-none">{out?.amount ?? 0}</span>
        <span className="text-ink-2">
          of {p.operation.capacity} {p.operation.unit}
          {p.operation.housing ? ' lived in' : ''}
        </span>
      </div>
      {out && out.ratios.length > 0 && (
        <ul className="mt-4 space-y-2.5">
          {out.ratios.map((r) => {
            const isB = out.bottleneck === r.label && r.ratio < 1;
            return (
              <li key={r.key}>
                <div className="flex items-baseline justify-between gap-2 text-[0.9rem]">
                  <span className={isB ? 'font-display font-semibold text-plum' : 'text-ink-2'}>
                    {r.label}
                    {isB ? ', the limit' : ''}
                  </span>
                  <span className="num text-ink-3">{pct(r.ratio)}</span>
                </div>
                <Meter value={r.ratio} tone={isB ? 'plum' : 'moss'} thin label={r.label} />
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 text-[0.88rem] text-ink-3">
        Output is capacity times the scarcest input. {p.producedTotal} {p.operation.unit} since it opened
        {p.operation.goal ? `, of a goal of ${p.operation.goal}` : ''}.
      </p>
      {p.operation.housing && p.residents.length > 0 && (
        <div className="mt-3 text-[0.92rem]">
          {p.residents
            .filter((r) => r.until === undefined || r.until > w.week)
            .map((r) => (
              <div key={r.personId}>
                <Link to={`/people/${r.personId}`} className="underline-offset-4 hover:underline">
                  {r.personId === w.player?.personId ? 'You' : actorName(w, r.personId)}
                </Link>
                , since week {r.since + 1}
                {r.until !== undefined ? `, until week ${r.until + 1}` : ''}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

function StoreWeek({ w }: { w: World }) {
  const p = w.projects.find((x) => x.id === 'pj-storehouse')!;
  const out = lastOutput(p);
  const s = w.stock[STOREHOUSE_ID] ?? {};
  const spoiled = w.history[w.history.length - 1]?.spoiled ?? 0;
  return (
    <div>
      <div className="font-display text-[0.95rem] font-semibold">Last week</div>
      <div className="mt-3 grid grid-cols-3 gap-4">
        <Stat
          value={out?.amount ?? 0}
          label="items sent out"
          hint={`limit ${Math.round(p.operation.capacity * (out?.fraction ?? 0))} with the keepers on hand`}
        />
        <Stat value={Math.floor(stockCount(s))} label="items on the shelves" />
        <Stat value={spoiled} label="boxes of produce spoiled" hint="anywhere in the city" />
      </div>
      <div className="mt-4">
        <div className="flex items-baseline justify-between text-[0.9rem]">
          <span className="text-ink-2">Keepers</span>
          <span className="num text-ink-3">{pct(out?.fraction ?? 0)}</span>
        </div>
        <Meter value={out?.fraction ?? 0} thin label="Keepers" />
      </div>
    </div>
  );
}

function RequirementList({ w, p, zone }: { w: World; p: Project; zone: string | null }) {
  const ph = openPhase(p);
  const groups: Array<{ title: string; reqs: Project['operation']['crew'] }> = [];
  if (ph) groups.push({ title: `Stage ${p.phases.indexOf(ph) + 1}: ${ph.label}`, reqs: ph.requirements });
  groups.push({
    title: p.stage === 'building' ? 'The crew that runs it once open' : 'Running crew',
    reqs: p.operation.crew,
  });
  return (
    <div className="grid gap-x-10 lg:grid-cols-2">
      {groups.map((g) => (
        <div key={g.title}>
          <div className="font-display text-[0.95rem] font-semibold text-ink-2">{g.title}</div>
          {g === groups[0] && ph && ph.workNeeded > 0 && (
            <div className="mt-2 text-[0.9rem] text-ink-2">
              Work: {Math.round(ph.workDone)} of {ph.workNeeded} hours done. Crews below supply them each
              week.
              <div className="mt-1.5">
                <Meter value={ph.workDone / ph.workNeeded} tone="gold" thin label="Work hours" />
              </div>
            </div>
          )}
          <ul className="divide-y divide-rule">
            {g.reqs.map((r) => (
              <RequirementRow
                key={r.id}
                world={w}
                project={p}
                req={r}
                highlight={!!zone && r.zone === zone}
              />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function DepositControl({ w, toId, items, label }: { w: World; toId: Id; items: ItemKey[]; label: string }) {
  const me = w.player?.personId;
  const held = me ? items.filter((k) => stockOf(w, me, k) >= 1) : [];
  const [item, setItem] = useState<ItemKey | ''>(held[0] ?? '');
  const max = me && item ? Math.floor(stockOf(w, me, item)) : 0;
  const [qty, setQty] = useState(1);
  if (!me) return null;
  if (!held.length)
    return (
      <p className="text-[0.92rem] text-ink-3">
        You hold nothing this place uses. Your holdings are on your page.
      </p>
    );
  const cur = item || held[0];
  const val = Math.max(1, Math.min(qty, max || 1));
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        className="field w-auto py-1.5"
        value={cur}
        onChange={(e) => setItem(e.target.value as ItemKey)}
        aria-label="Item"
      >
        {held.map((k) => (
          <option key={k} value={k}>
            {ITEMS[k].label} (you hold {Math.floor(stockOf(w, me, k))})
          </option>
        ))}
      </select>
      {max > 1 && (
        <input
          type="range"
          min={1}
          max={max}
          value={val}
          onChange={(e) => setQty(Number(e.target.value))}
          className="w-24 accent-blue"
          aria-label="Quantity"
        />
      )}
      <span className="num w-10 font-semibold">{val}</span>
      <button
        className="btn-primary"
        onClick={() => {
          if (dispatch({ type: 'deposit', item: cur, qty: val, toId }))
            toast(`${label}: ${fmtItem(cur, val)}`);
        }}
      >
        {label}
      </button>
    </div>
  );
}

function Pantry({ w, p }: { w: World; p: Project }) {
  return (
    <Section
      title="Pantry and supplies"
      lead="Each week the place uses these. The Storehouse tops them up when its keepers can; you can bring your own."
    >
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {p.operation.supplies.map((s) => {
          const have = Math.floor(stockOf(w, p.id, s.item));
          return (
            <li key={s.item} className="obj p-4">
              <div className="font-display font-semibold">{ITEMS[s.item].label}</div>
              <div className="mt-1 text-[0.92rem] text-ink-2">
                {fmtItem(s.item, have)} on hand, uses {s.perWeek} a week
              </div>
              <div className="mt-2">
                <Meter
                  value={have / (s.perWeek * 1.5)}
                  tone={have >= s.perWeek ? 'moss' : 'plum'}
                  thin
                  label={`${ITEMS[s.item].label} on hand`}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-4">
        <DepositControl
          w={w}
          toId={p.id}
          items={p.operation.supplies.map((s) => s.item)}
          label="Bring to the pantry"
        />
      </div>
    </Section>
  );
}

function StorehouseShelves({ w }: { w: World }) {
  const s = w.stock[STOREHOUSE_ID] ?? {};
  const sent = w.flows.filter((f) => f.fromId === STOREHOUSE_ID && f.week >= w.week - 1);
  const came = w.flows.filter((f) => f.toId === STOREHOUSE_ID && f.week >= w.week - 1);
  return (
    <Section
      title="On the shelves"
      lead="Everything here was brought by someone. Produce spoils by a quarter each week it sits, so the keepers send it out first."
    >
      <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        {ITEM_KEYS.map((k) => (
          <li key={k} className="flex items-baseline justify-between gap-3 border-b border-rule pb-2">
            <span>{ITEMS[k].label}</span>
            <span className="num font-semibold">
              {Math.floor(s[k] ?? 0)}{' '}
              <span className="font-body text-[0.82rem] font-normal text-ink-3">
                {ITEMS[k].unit}, ${ITEMS[k].value} each
              </span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-5">
        <DepositControl w={w} toId={STOREHOUSE_ID} items={ITEM_KEYS} label="Bring to the Storehouse" />
      </div>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div>
          <div className="font-display text-[0.95rem] font-semibold">Came in, last two weeks</div>
          <ul className="mt-2 space-y-1 text-[0.92rem] text-ink-2">
            {came.slice(0, 10).map((f, i) => (
              <li key={i}>
                {actorName(w, f.fromId)}: {f.item ? fmtItem(f.item, Math.round(f.qty)) : f.qty}
              </li>
            ))}
            {!came.length && <li>Nothing yet.</li>}
          </ul>
        </div>
        <div>
          <div className="font-display text-[0.95rem] font-semibold">Went out, last two weeks</div>
          <ul className="mt-2 space-y-1 text-[0.92rem] text-ink-2">
            {sent.slice(0, 10).map((f, i) => {
              const href = actorLink(w, f.toId);
              return (
                <li key={i}>
                  {href ? (
                    <Link to={href} className="underline-offset-4 hover:underline">
                      {actorName(w, f.toId)}
                    </Link>
                  ) : (
                    actorName(w, f.toId)
                  )}
                  : {f.item ? fmtItem(f.item, Math.round(f.qty)) : f.qty}
                </li>
              );
            })}
            {!sent.length && <li>Nothing yet.</li>}
          </ul>
        </div>
      </div>
    </Section>
  );
}

function Connections({ w, p }: { w: World; p: Project }) {
  const inflow = useMemo(() => {
    const m = new Map<string, { id: Id; kind: string; qty: number; item?: ItemKey }>();
    for (const f of w.flows) {
      if (f.toId !== p.id) continue;
      const key = `${f.fromId}|${f.kind}|${f.item ?? ''}`;
      const e = m.get(key);
      if (e) e.qty += f.qty;
      else m.set(key, { id: f.fromId, kind: f.kind, qty: f.qty, item: f.item });
    }
    return [...m.values()].sort((a, b) => b.qty - a.qty);
  }, [w, p.id]);
  const effects = activeEffects(w);
  const mine = effects.filter((e) => e.sourceId === p.id);
  const receives = effects.filter(
    (e) => e.sourceId !== p.id && (e.hoods.length === 0 || e.hoods.includes(p.neighborhoodId)),
  );
  const children = w.projects.filter((x) => x.origin?.fromProjectId === p.id);
  const parent = p.origin ? w.projects.find((x) => x.id === p.origin!.fromProjectId) : undefined;
  if (!inflow.length && !mine.length && !receives.length && !children.length && !parent) return null;
  return (
    <Section
      title="How it connects"
      lead="What came in over the last few weeks, and what this place does for the rest of the city."
    >
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <div className="font-display text-[0.95rem] font-semibold">Came in</div>
          <ul className="mt-2 space-y-1.5 text-[0.95rem]">
            {inflow.slice(0, 10).map((f) => {
              const href = actorLink(w, f.id);
              const name = actorName(w, f.id);
              return (
                <li key={`${f.id}${f.kind}${f.item}`} className="flex items-baseline justify-between gap-3">
                  <span>
                    {href ? (
                      <Link to={href} className="underline-offset-4 hover:underline">
                        {name}
                      </Link>
                    ) : (
                      name
                    )}
                  </span>
                  <span className="text-ink-2">
                    {f.kind === 'hours'
                      ? `${Math.round(f.qty)} hours`
                      : f.kind === 'pledge'
                        ? money(f.qty)
                        : f.item
                          ? fmtItem(f.item, Math.round(f.qty))
                          : Math.round(f.qty)}
                  </span>
                </li>
              );
            })}
            {!inflow.length && <li className="text-ink-2">Nothing in the last few weeks.</li>}
          </ul>
        </div>
        <div className="space-y-4 text-[0.95rem]">
          {mine.map((e) => (
            <div key={e.id}>
              <div className="font-display font-semibold text-moss">{e.label}</div>
              <div className="text-ink-2">{e.detail}</div>
            </div>
          ))}
          {receives.map((e) => (
            <div key={e.id}>
              <div className="font-display font-semibold">Helped by {actorName(w, e.sourceId)}</div>
              <div className="text-ink-2">
                {e.label}. {e.detail}
              </div>
            </div>
          ))}
          {parent && (
            <div>
              <div className="font-display font-semibold">
                Grew out of{' '}
                <Link to={`/places/${parent.spaceId}`} className="underline-offset-4 hover:underline">
                  {parent.name}
                </Link>
              </div>
            </div>
          )}
          {children.map((c) => (
            <div key={c.id}>
              <div className="font-display font-semibold">
                Led to{' '}
                <Link to={`/places/${c.spaceId}`} className="underline-offset-4 hover:underline">
                  {c.name}
                </Link>
              </div>
              <div className="text-ink-2">{c.origin?.reason}</div>
            </div>
          ))}
          {!mine.length && !receives.length && !children.length && !parent && (
            <p className="text-ink-2">
              {p.stage === 'operating'
                ? 'No knock-on effects modeled for this place yet.'
                : 'Once it runs, its effects on the city will show here.'}
            </p>
          )}
        </div>
      </div>
    </Section>
  );
}

function Counterfactual({ w, p }: { w: World; p: Project }) {
  const cf = useCounterfactual();
  const me = w.player?.personId;
  if (!cf || !me) return null;
  const involved =
    w.commitments.some((c) => c.personId === me && c.projectId === p.id) ||
    w.ledger.some((x) => x.fromId === me && x.toId === p.id);
  if (!involved) return null;
  const other = cf.projects.find((x) => x.id === p.id);
  if (!other) return null;
  const lines: string[] = [];
  p.phases.forEach((ph, i) => {
    const o = other.phases[i];
    if (ph.doneWeek !== o.doneWeek && ph.doneWeek !== undefined && ph.doneWeek >= 0)
      lines.push(
        `"${ph.label}" finished in week ${ph.doneWeek + 1}${o.doneWeek !== undefined ? ` instead of week ${o.doneWeek + 1}` : ', and would not have finished yet without you'}.`,
      );
  });
  if (p.startedWeek !== other.startedWeek && p.startedWeek !== undefined)
    lines.push(
      `It opened in week ${p.startedWeek + 1}${other.startedWeek !== undefined ? ` instead of week ${other.startedWeek + 1}` : '; without you it would still be building'}.`,
    );
  if (p.producedTotal !== other.producedTotal)
    lines.push(`${p.producedTotal} ${p.operation.unit} so far, against ${other.producedTotal} without you.`);
  if (p.stage === 'building' && Math.abs(buildProgress(p) - buildProgress(other)) >= 0.01)
    lines.push(
      `It is ${pct(buildProgress(p))} of the way to opening; without you, ${pct(buildProgress(other))}.`,
    );
  return (
    <div className="mt-10 rounded-[var(--radius-panel)] border border-dashed border-ink-3/50 p-5">
      <div className="font-display font-semibold">If you had only watched</div>
      <p className="mt-1 text-[0.95rem] text-ink-2">
        The same weeks replayed with your commitments, gifts, pledges and exchanges removed. Everything else,
        including chance, is identical.
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.98rem]">
        {lines.length ? (
          lines.map((l) => <li key={l}>{l}</li>)
        ) : (
          <li>
            No difference here yet. Others would have covered what you gave, or the stage is waiting on
            something else.
          </li>
        )}
      </ul>
    </div>
  );
}

function Gatherings({ w, spaceId }: { w: World; spaceId: Id }) {
  const evs = w.events
    .filter((e) => e.spaceId === spaceId && e.week >= w.week)
    .sort((a, b) => a.week - b.week);
  if (!evs.length) return null;
  return (
    <Section title="Gatherings here">
      <ul className="divide-y divide-rule">
        {evs.map((ev) => (
          <EventRow key={ev.id} world={w} ev={ev} />
        ))}
      </ul>
    </Section>
  );
}

function Economics({ w, p }: { w: World; p: Project }) {
  const { me } = usePlayer();
  const v = viability(w, p);
  const n = expectedNet(w, p);
  const offers = p.operation.offers ?? [];
  const live = offersAt(w, p);
  const entries = w.journal
    .filter((e) => e.cat === 'money' && (e.to === p.id || e.from === p.id))
    .slice(-10)
    .reverse();
  return (
    <Section
      title="Running costs and credits"
      aside={<span className={HEALTH_TONE[v.health]}>{HEALTH_LABEL[v.health]}</span>}
      lead={
        runs(p)
          ? 'What it takes to keep the doors open, where that comes from, and what the place can offer for credits from its spare capacity. Simulated money.'
          : 'Once it opens, this is what it will cost to run and what it can offer for credits.'
      }
    >
      <div className="grid gap-3 md:grid-cols-3">
        <div className="obj p-4">
          <div className="flex items-center justify-between font-display text-ink-2">
            <span>
              <Glyph cat="money" /> A typical week
            </span>
            <BasisTag k="measured" />
          </div>
          <ul className="mt-2 space-y-1 text-[0.92rem]">
            {p.operation.income && (
              <li className="flex justify-between">
                <span>{p.operation.income.label}</span>
                <span className="num">
                  +{money(p.operation.income.perUnit * p.operation.capacity)} at full output
                </span>
              </li>
            )}
            {p.operation.rent && (
              <li className="flex justify-between">
                <span>Rent, ${p.operation.rent} a room</span>
                <span className="num">+{money(n.income)}</span>
              </li>
            )}
            {!!p.operation.sponsor && (
              <li className="flex justify-between">
                <span>{p.orgId ? actorName(w, p.orgId) : 'Host'}</span>
                <span className="num">+{money(p.operation.sponsor)}</span>
              </li>
            )}
            <li className="flex justify-between">
              <span>Running costs{p.operation.heated ? ' (heated)' : ''}</span>
              <span className="num">&minus;{money(upkeepNow(w, p))}</span>
            </li>
            <li className="flex justify-between border-t border-rule pt-1 font-display">
              <span>Net, at recent output</span>
              <span className={`num ${n.net < 0 ? 'text-plum' : 'text-moss'}`}>
                {n.net >= 0 ? '+' : '\u2212'}
                {money(Math.abs(n.net))}
              </span>
            </li>
          </ul>
        </div>
        <div className="obj p-4">
          <div className="flex items-center justify-between font-display text-ink-2">
            <span>Cash and condition</span>
            <BasisTag k="measured" />
          </div>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <div>
              <div className="num text-[1.4rem] font-semibold">{money(v.cash)}</div>
              <div className="text-[0.84rem] text-ink-3">
                {Number.isFinite(v.runway)
                  ? `${Math.floor(v.runway)} weeks of running costs`
                  : 'covers its costs'}
              </div>
            </div>
            <div>
              <div className="num text-[1.4rem] font-semibold">
                {p.operation.repairCost > 0 ? `${Math.round(p.condition * 100)}%` : 'n/a'}
              </div>
              <div className="text-[0.84rem] text-ink-3">
                condition
                {p.operation.repairCost > 0 ? `; a full repair costs ${money(p.operation.repairCost)}` : ''}
              </div>
            </div>
          </div>
          {p.arrears > 0 && (
            <p className="mt-2 text-[0.88rem] text-plum">Owes {money(p.arrears)} in unpaid running costs.</p>
          )}
          {v.fundIn > 0 && (
            <p className="mt-2 text-[0.88rem] text-ink-2">
              Received {money(v.fundIn)} from the Cooperation Fund so far.
            </p>
          )}
          {v.cashSeries.length > 2 && (
            <div className="mt-2">
              <Spark
                values={v.cashSeries.map((x) => Math.max(0, x))}
                max={Math.max(1, ...v.cashSeries)}
                tone="#3d4a46"
                w={200}
                h={26}
              />
            </div>
          )}
        </div>
        <div className="obj p-4">
          <div className="flex items-center justify-between font-display text-ink-2">
            <span>
              <Glyph cat="credits" /> Credits here
            </span>
            <BasisTag k="measured" />
          </div>
          <p className="mt-1 text-[0.9rem] text-ink-2">
            Crews earn a credit per hour worked. The place holds{' '}
            <span className="num font-semibold">{Math.round(bal(w, 'credits', p.id))}</span> credits taken in
            from extras, and pays its crew from them first.
          </p>
          {offers.length ? (
            <ul className="mt-2 space-y-2">
              {offers.map((o) => {
                const open = live.some((x) => x.key === o.key);
                const block = !open
                  ? 'Only while the place is running.'
                  : me
                    ? redeemBlock(w, me.id, p, o)
                    : 'Arrive first.';
                return (
                  <li key={o.key} className="text-[0.9rem]">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-display font-medium">{o.label}</span>
                      <span className="shrink-0 font-display font-semibold text-blue">{o.credits} cr</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-ink-3">
                      <span>
                        {open
                          ? `${o.perWeek - usesThisWeek(w, p, o.key)} of ${o.perWeek} left this week`
                          : o.detail}
                      </span>
                      {open && (
                        <button
                          className="btn-quiet min-h-0 px-2 py-1"
                          disabled={!!block}
                          title={block ?? undefined}
                          onClick={() => {
                            if (dispatch({ type: 'redeem', projectId: p.id, offerKey: o.key }))
                              toast('Credits used', { description: `${o.credits} credits to ${p.name}.` });
                          }}
                        >
                          Use
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 text-[0.88rem] text-ink-3">
              No extras offered here. Essentials are never priced in credits.
            </p>
          )}
        </div>
      </div>
      {v.causes.length > 0 && (
        <ul className="mt-3 list-disc space-y-0.5 pl-5 text-[0.95rem] text-ink-2">
          {v.causes.map((c, i) => (
            <li key={i}>{c}</li>
          ))}
        </ul>
      )}
      {entries.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer font-display text-[0.92rem] text-ink-2">
            Recent money entries
          </summary>
          <ul className="mt-2 divide-y divide-rule/60 text-[0.9rem]">
            {entries.map((e, i) => (
              <li key={i} className="flex justify-between gap-3 py-1">
                <span>
                  Week {e.week + 1}: {e.memo}
                </span>
                <span className={`num ${e.to === p.id ? 'text-moss' : 'text-ink-2'}`}>
                  {e.to === p.id ? '+' : '\u2212'}
                  {money(e.amount)}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
      <Link to="/economy/places" className="btn-quiet mt-2 px-0">
        Compare with every place
      </Link>
    </Section>
  );
}
