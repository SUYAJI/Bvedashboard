import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { usePlayer, useCounterfactual, dispatch } from '../sim/store.ts';
import { readiness } from '../sim/engine.ts';
import { scoreRequirement, freeHoursFor } from '../sim/match.ts';
import { A } from '../sim/assumptions.ts';
import { SCHEDULE_LABEL } from '../sim/world/portland.ts';
import type { Project, World } from '../sim/types.ts';
import { Section, Stat, StageChip, CategoryChip, Meter, pct, hoodName, actorName, money, Empty, Factors } from '../app/ui.tsx';
import { CommitControl, EventRow } from '../app/cards.tsx';
import { Log } from './Home.tsx';

const INITIATIVE_LABEL = { 'open-kitchen': 'Open Kitchen', haus: 'HAUS', cacoon: 'CACOON', commons: 'Neighbourhood commons' } as const;

function gap(p: Project) {
  const r = [...p.requirements].sort((a, b) => a.committed / a.needed - b.committed / b.needed)[0];
  const fund = p.fundingGoal > 0 ? p.fundingRaised / p.fundingGoal : 1;
  if (r && r.committed / r.needed <= fund) return `${r.label} (${r.needed - r.committed} ${r.unit} short)`;
  return `${money(p.fundingGoal - p.fundingRaised)} of funding`;
}

export function ProjectsPage() {
  const { world, me } = usePlayer();
  const [params, setParams] = useSearchParams();
  const filter = params.get('show') || 'all';
  const mineIds = me ? new Set(world.projects.filter((p) => p.requirements.some((r) => r.contributors.includes(me.id))).map((p) => p.id)) : new Set<string>();
  const fitScore = useMemo(() => {
    const m = new Map<string, number>();
    if (!me) return m;
    const free = freeHoursFor(world, me.id);
    for (const p of world.projects) {
      let best = 0;
      for (const r of p.requirements) {
        const s = scoreRequirement(world, me, p, r, free)?.score ?? 0;
        if (s > best) best = s;
      }
      m.set(p.id, best);
    }
    return m;
  }, [world, me]);
  const list = world.projects
    .filter((p) => (filter === 'mine' ? mineIds.has(p.id) : filter === 'running' ? p.stage === 'active' || p.stage === 'delivered' : filter === 'near' ? me && (p.neighborhoodId === me.neighborhoodId || world.neighborhoods.find((n) => n.id === me.neighborhoodId)!.adjacent.includes(p.neighborhoodId)) : true))
    .sort((a, b) => (filter === 'all' && me ? (fitScore.get(b.id) ?? 0) - (fitScore.get(a.id) ?? 0) : readiness(b) - readiness(a)));
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1>Projects</h1>
          <p className="mt-1 max-w-[60ch] text-ink-2">Each one asks for specific hours, things, space and money. At {pct(A.readyThreshold)} committed it starts, and then it produces something you can count.</p>
        </div>
        <div className="flex flex-wrap gap-1">
          {[['all', me ? 'Best fit for you' : 'All'], ['near', 'Near you'], ['mine', 'Yours'], ['running', 'Running']].map(([k, l]) => (
            <button key={k} className="pick" aria-pressed={filter === k} onClick={() => setParams({ show: k })} disabled={!me && k !== 'all' && k !== 'running'}>{l}</button>
          ))}
        </div>
      </div>
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {list.map((p) => {
          const r = readiness(p);
          const fit = fitScore.get(p.id) ?? 0;
          return (
            <article key={p.id} className="obj flex flex-col p-4">
              <div className="flex flex-wrap items-center gap-2">
                <StageChip stage={p.stage} />
                <CategoryChip category={p.category} />
                <span className="text-[0.9rem] text-ink-3">{hoodName(world, p.neighborhoodId)}</span>
                {me && fit > 0 && <span className="num ml-auto text-ink-2">{Math.round(fit * 100)} <span className="font-body text-[0.8rem] text-ink-3">fit</span></span>}
              </div>
              <h3 className="mt-2"><Link to={`/projects/${p.id}`} className="hover:underline">{p.name}</Link></h3>
              <p className="text-ink-2">{p.summary}</p>
              <div className="mt-3 flex items-center gap-3">
                <Meter value={r} label={`${p.name} readiness`} />
                <span className="num w-10 text-right text-ink-2">{pct(r)}</span>
              </div>
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2 text-[0.92rem] text-ink-2">
                <span>{p.stage === 'active' ? `${p.producedTotal} ${p.output.unit} so far` : p.stage === 'delivered' ? `Done: ${p.producedTotal} ${p.output.unit}` : `Biggest gap: ${gap(p).toLowerCase()}`}</span>
                <span>{p.requirements.reduce((s, q) => s + q.contributors.length, 0)} people in</span>
              </div>
            </article>
          );
        })}
        {!list.length && <Empty title="Nothing here yet.">{filter === 'mine' ? 'Commit to a project and it will appear here.' : 'No project is running yet.'}</Empty>}
      </div>
    </div>
  );
}

export function ProjectDetailPage() {
  const { id } = useParams();
  const { world, me } = usePlayer();
  const cf = useCounterfactual();
  const project = world.projects.find((p) => p.id === id);
  const [pledge, setPledge] = useState(50);
  if (!project) return <Empty title="No such project." to="/projects" cta="All projects" />;
  const r = readiness(project);
  const hood = world.neighborhoods.find((n) => n.id === project.neighborhoodId)!;
  const org = project.orgId ? world.orgs.find((o) => o.id === project.orgId) : undefined;
  const space = project.spaceId ? world.spaces.find((s) => s.id === project.spaceId) : undefined;
  const contributors = [...new Set(project.requirements.flatMap((q) => q.contributors))];
  const events = world.events.filter((e) => e.projectId === project.id && e.week >= world.week - 1).sort((a, b) => a.week - b.week);
  const history = world.log.filter((l) => l.refType === 'project' && l.refId === project.id);
  const free = me ? freeHoursFor(world, me.id) : 0;
  const cfProject = cf?.projects.find((p) => p.id === project.id);
  const iAmIn = me ? contributors.includes(me.id) : false;
  const fundLeft = Math.max(0, project.fundingGoal - project.fundingRaised);
  const weight = 1 - A.fundingWeight - A.spaceWeight;

  return (
    <div className="max-w-[900px]">
      <Link to="/projects" className="text-[0.95rem] text-ink-2 underline-offset-4 hover:underline">All projects</Link>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <StageChip stage={project.stage} />
        <CategoryChip category={project.category} />
        <span className="chip-grey">{INITIATIVE_LABEL[project.initiative]}</span>
      </div>
      <h1 className="mt-2">{project.name}</h1>
      <p className="mt-2 max-w-[62ch] text-[1.1rem] text-ink-2">{project.summary}</p>
      <div className="mt-5 grid gap-5 sm:grid-cols-[1fr_auto]">
        <div>
          <div className="flex items-center gap-3">
            <Meter value={r} label="Readiness" />
            <span className="num text-[1.4rem] font-semibold">{pct(r)}</span>
          </div>
          <p className="mt-1 text-[0.92rem] text-ink-2">
            Readiness blends people and things ({pct(weight)}), funding ({pct(A.fundingWeight)}) and a secured space ({pct(A.spaceWeight)}). It starts at {pct(A.readyThreshold)}.
          </p>
        </div>
        <div className="flex gap-6">
          <Stat value={contributors.length} label="people in" />
          <Stat value={project.producedTotal} label={project.output.unit} hint={project.output.label.toLowerCase()} />
        </div>
      </div>

      <div className="prose-tight mt-6 max-w-[66ch] text-[1.05rem]">
        {project.story.split('\n').map((p, i) => (<p key={i}>{p}</p>))}
      </div>
      <dl className="mt-5 grid gap-x-8 gap-y-2 text-[0.95rem] sm:grid-cols-2">
        <div><dt className="text-ink-3">Where</dt><dd>{space ? `${space.name}, ${hood.name}. ${space.story}` : hood.name}</dd></div>
        <div><dt className="text-ink-3">Who holds it</dt><dd>{org ? `${org.name}. ${org.mission}` : 'Neighbours, informally'}</dd></div>
        <div><dt className="text-ink-3">When</dt><dd>{project.schedule.map((s) => SCHEDULE_LABEL[s]).join(', ')}</dd></div>
        <div><dt className="text-ink-3">When it runs</dt><dd>{project.output.perWeek} {project.output.unit} a week{project.duration ? `, for ${project.duration} weeks` : ', ongoing'}</dd></div>
      </dl>

      <Section title="What it still needs">
        <ul className="space-y-3">
          {project.requirements.map((req) => {
            const share = Math.min(1, req.committed / req.needed);
            const match = me ? scoreRequirement(world, me, project, req, free) : null;
            return (
              <li key={req.id} className="obj p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3>{req.label}</h3>
                  <span className="num text-ink-2">{req.committed} of {req.needed} {req.unit}</span>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <Meter value={share} label={`${req.label} covered`} />
                  <span className="num w-10 text-right text-[0.95rem] text-ink-2">{pct(share)}</span>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-[0.92rem] text-ink-2">
                  <span>{req.contributors.length ? `${req.contributors.slice(0, 3).map((c) => (c === me?.id ? 'you' : actorName(world, c).split(' ')[0])).join(', ')}${req.contributors.length > 3 ? ` and ${req.contributors.length - 3} more` : ''}` : 'Nobody yet'}{req.tags.length ? `. Looking for ${req.tags.slice(0, 3).join(', ')}` : ''}</span>
                  {project.stage !== 'delivered' && <CommitControl world={world} project={project} req={req} />}
                </div>
                {match && match.score >= 0.5 && req.committed < req.needed && (
                  <details className="mt-2 text-[0.9rem]">
                    <summary className="cursor-pointer text-blue">Why Blue thinks this fits you ({Math.round(match.score * 100)})</summary>
                    <div className="mt-2"><Factors match={match} /></div>
                  </details>
                )}
              </li>
            );
          })}
          <li className="obj p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3>Funding</h3>
              <span className="num text-ink-2">{money(project.fundingRaised)} of {money(project.fundingGoal)}</span>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <Meter value={project.fundingGoal ? project.fundingRaised / project.fundingGoal : 1} tone="gold" label="Funding raised" />
              <span className="num w-10 text-right text-[0.95rem] text-ink-2">{pct(project.fundingGoal ? project.fundingRaised / project.fundingGoal : 1)}</span>
            </div>
            {me && fundLeft > 0 && project.stage !== 'delivered' && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <span className="text-[0.92rem] text-ink-2">A pledge in the simulation. No money moves.</span>
                <div className="flex items-center gap-2">
                  <input type="range" min={10} max={Math.min(500, fundLeft)} step={10} value={Math.min(pledge, fundLeft)} onChange={(e) => setPledge(Number(e.target.value))} className="w-28 accent-blue" aria-label="Pledge amount" />
                  <span className="num w-14 text-[1.05rem] font-semibold">{money(Math.min(pledge, fundLeft))}</span>
                  <button className="btn-secondary" onClick={() => { const before = readiness(project); if (dispatch({ type: 'pledge', projectId: project.id, dollars: Math.min(pledge, fundLeft) })) toast(`Pledged ${money(Math.min(pledge, fundLeft))} to ${project.name}`, { description: `Readiness was ${pct(before)}.` }); }}>Pledge</button>
                </div>
              </div>
            )}
          </li>
        </ul>
      </Section>

      {cfProject && me && (iAmIn || cfProject.fundingRaised !== project.fundingRaised) && (
        <div className="mt-6 rounded-[var(--radius-obj)] border border-dashed border-rule p-4 text-[0.95rem]">
          <span className="font-display font-semibold">If you had only watched: </span>
          this project would be at {pct(readiness(cfProject))} instead of {pct(r)}
          {cfProject.stage !== project.stage ? `, ${cfProject.stage} rather than ${project.stage}` : ''}
          {cfProject.producedTotal !== project.producedTotal ? `, with ${cfProject.producedTotal} ${project.output.unit} produced instead of ${project.producedTotal}` : ''}.
        </div>
      )}

      {events.length > 0 && (
        <Section title="Gatherings">
          <ul className="panel px-4">{events.map((ev) => (<EventRow key={ev.id} world={world} ev={ev} />))}</ul>
        </Section>
      )}

      <Section title="History">
        <Log entries={history} world={world} limit={8} />
      </Section>
    </div>
  );
}
