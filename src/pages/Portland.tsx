import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { usePlayer } from '../sim/store.ts';
import { neighborhoodStats, network, circulation, projectOutputs, cityCooperation, type NeighborhoodStats } from '../sim/metrics.ts';
import { readiness } from '../sim/engine.ts';
import { RIVER, COLUMBIA, CATEGORY_LABEL, LABEL_SIDE } from '../sim/world/portland.ts';
import type { World, Id, Category } from '../sim/types.ts';
import { Section, Stat, StageChip, Meter, pct, hoodName, actorName, money } from '../app/ui.tsx';
import { PostingCard } from '../app/cards.tsx';

type Tab = 'map' | 'network' | 'flows';

export function PortlandPage() {
  const { world, me } = usePlayer();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('view') as Tab) || 'map';
  const selected = params.get('hood') || me?.neighborhoodId || world.neighborhoods[0].id;
  const stats = useMemo(() => neighborhoodStats(world), [world]);
  const setTab = (t: Tab) => setParams((p) => { p.set('view', t); return p; });
  const setHood = (id: Id) => setParams((p) => { p.set('hood', id); return p; });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1>Portland</h1>
          <p className="mt-1 max-w-[60ch] text-ink-2">Twelve neighbourhoods, {world.people.length} neighbours, {world.projects.length} projects. A fictional population on recognisable ground.</p>
        </div>
        <div className="flex gap-1" role="tablist" aria-label="View">
          {(['map', 'network', 'flows'] as Tab[]).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} className="pick" aria-pressed={tab === t} onClick={() => setTab(t)}>
              {t === 'map' ? 'Map' : t === 'network' ? 'Network' : 'Flows'}
            </button>
          ))}
        </div>
      </div>

      {tab === 'map' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="panel overflow-hidden p-2 sm:p-4">
            <PortlandMap world={world} stats={stats} selected={selected} onSelect={setHood} homeId={me?.neighborhoodId} />
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 px-2 text-[0.85rem] text-ink-2">
              <span className="inline-flex items-center gap-1.5"><i className="inline-block h-3 w-3 rounded-full bg-moss" /> darker: more cooperation</span>
              <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm bg-gold" /> organising</span>
              <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm bg-blue" /> ready</span>
              <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm bg-moss" /> running</span>
              <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-full bg-plum" /> open needs</span>
            </div>
          </div>
          <HoodPanel world={world} stat={stats.find((s) => s.id === selected)!} />
        </div>
      )}
      {tab === 'network' && <NetworkView world={world} />}
      {tab === 'flows' && <FlowsView world={world} />}
    </div>
  );
}

function mossFor(c: number) {
  // paper-2 -> moss
  const t = Math.max(0, Math.min(1, (c - 0.2) / 0.75));
  const a = [227, 232, 230], b = [74, 122, 68];
  const mix = a.map((x, i) => Math.round(x + (b[i] - x) * t));
  return `rgb(${mix.join(',')})`;
}

export function PortlandMap({ world, stats, selected, onSelect, homeId, compact = false }: { world: World; stats: NeighborhoodStats[]; selected?: Id; onSelect?: (id: Id) => void; homeId?: Id; compact?: boolean }) {
  const path = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
  return (
    <svg viewBox="0 0 100 100" className="block h-auto w-full" role="img" aria-label="Map of Portland neighbourhoods in the simulation">
      <defs>
        <pattern id="dots" width="3" height="3" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="0.22" fill="#c4cfcb" />
        </pattern>
      </defs>
      <rect width="100" height="100" fill="url(#dots)" />
      <path d={path(COLUMBIA)} fill="none" stroke="#a9c6d8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d={path(RIVER)} fill="none" stroke="#a9c6d8" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d={path(RIVER)} fill="none" stroke="#7ea7c0" strokeWidth="0.5" strokeDasharray="1 1.5" strokeLinecap="round" />
      {/* adjacency as faint threads */}
      {world.neighborhoods.flatMap((n) => n.adjacent.filter((a) => a > n.id).map((a) => {
        const o = world.neighborhoods.find((x) => x.id === a)!;
        return <line key={`${n.id}-${a}`} x1={n.x} y1={n.y} x2={o.x} y2={o.y} stroke="#cfd7d5" strokeWidth="0.35" />;
      }))}
      {world.neighborhoods.map((n) => {
        const s = stats.find((x) => x.id === n.id)!;
        const r = 3.2 + s.participation * 2;
        const projects = world.projects.filter((p) => p.neighborhoodId === n.id);
        const isHome = homeId === n.id;
        return (
          <g
            key={n.id}
            className="map-hood"
            role={onSelect ? 'button' : undefined}
            tabIndex={onSelect ? 0 : -1}
            aria-label={`${n.name}: ${s.openNeeds} open needs, ${projects.length} projects`}
            aria-selected={selected === n.id}
            onClick={() => onSelect?.(n.id)}
            onKeyDown={(e) => { if (onSelect && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onSelect(n.id); } }}
          >
            {isHome && <circle cx={n.x} cy={n.y} r={r + 2.2} fill="none" stroke="#1e5bd6" strokeWidth="0.7" strokeDasharray="1.2 0.8" />}
            <circle className="hood-fill" cx={n.x} cy={n.y} r={r} fill={mossFor(s.cooperation)} stroke="#1f2b29" strokeWidth="0.6" />
            {projects.map((p, i) => {
              const ang = -Math.PI / 2 + (i / Math.max(1, projects.length)) * Math.PI * 2;
              const px = n.x + Math.cos(ang) * (r + 1.6), py = n.y + Math.sin(ang) * (r + 1.6);
              const fill = p.stage === 'active' || p.stage === 'delivered' ? '#4a7a44' : p.stage === 'ready' ? '#1e5bd6' : '#c58a1b';
              return <rect key={p.id} x={px - 0.9} y={py - 0.9} width="1.8" height="1.8" fill={fill} stroke="#fff" strokeWidth="0.3" />;
            })}
            {s.openNeeds > 0 && (
              <g>
                <circle cx={n.x + r * 0.8} cy={n.y - r * 0.8} r="1.7" fill="#6f3f7a" stroke="#fff" strokeWidth="0.35" />
                <text x={n.x + r * 0.8} y={n.y - r * 0.8 + 0.65} textAnchor="middle" fontSize="1.9" fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fill="#fff">{s.openNeeds}</text>
              </g>
            )}
            {(() => {
              const side = LABEL_SIDE[n.id] ?? 'below';
              const fs = compact ? 2.4 : 2.7;
              const lx = side === 'left' ? n.x - r - 1.2 : side === 'right' ? n.x + r + 1.2 : n.x;
              const ly = side === 'above' ? n.y - r - 1.4 : side === 'below' ? n.y + r + fs + 0.6 : n.y + fs * 0.35;
              const anchor = side === 'left' ? 'end' : side === 'right' ? 'start' : 'middle';
              return <text x={lx} y={ly} textAnchor={anchor} fontSize={fs} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="600" fill="#1f2b29" stroke="#eef1f0" strokeWidth="0.9" paintOrder="stroke" strokeLinejoin="round">{n.name}</text>;
            })()}
          </g>
        );
      })}
      <text x="2" y="97.5" fontSize="2.2" fontFamily="Source Serif 4, serif" fill="#7c8a88">Approximate geography. Everyone on it is invented.</text>
    </svg>
  );
}

function HoodPanel({ world, stat }: { world: World; stat: NeighborhoodStats }) {
  const hood = world.neighborhoods.find((n) => n.id === stat.id)!;
  const projects = world.projects.filter((p) => p.neighborhoodId === hood.id);
  const needs = world.postings.filter((p) => p.kind === 'need' && p.status === 'open' && p.neighborhoodId === hood.id);
  const offers = world.postings.filter((p) => p.kind === 'offer' && p.status === 'open' && p.neighborhoodId === hood.id);
  const orgs = world.orgs.filter((o) => o.neighborhoodId === hood.id);
  const spaces = world.spaces.filter((s) => s.neighborhoodId === hood.id);
  const cats = Object.entries(stat.needsByCategory).sort((a, b) => b[1] - a[1]);
  return (
    <div className="panel p-5">
      <h2>{hood.name}</h2>
      <p className="mt-1 text-ink-2">{hood.character}</p>
      <div className="mt-4 grid grid-cols-3 gap-4">
        <Stat value={pct(stat.cooperation)} label="cooperation" hint="participation, readiness, needs met" />
        <Stat value={`${stat.participating}/${stat.people}`} label="taking part" />
        <Stat value={stat.openNeeds} label="open needs" hint={cats.length ? cats.slice(0, 2).map(([c, n]) => `${CATEGORY_LABEL[c as Category].toLowerCase()} ${n}`).join(', ') : undefined} />
      </div>
      {projects.length > 0 && (
        <div className="mt-5">
          <h3>Projects</h3>
          <ul className="mt-2 space-y-2">
            {projects.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <Link to={`/projects/${p.id}`} className="min-w-0 flex-1 font-display font-medium leading-tight hover:underline">{p.name}</Link>
                <StageChip stage={p.stage} />
                <div className="w-24"><Meter value={readiness(p)} label={`${p.name} readiness`} /></div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {(orgs.length > 0 || spaces.length > 0) && (
        <div className="mt-5 text-[0.95rem] text-ink-2">
          {orgs.map((o) => (<p key={o.id}><strong className="font-display font-medium text-ink">{o.name}.</strong> {o.mission}</p>))}
          {spaces.map((s) => (<p key={s.id} className="mt-1"><strong className="font-display font-medium text-ink">{s.name}.</strong> {s.story}</p>))}
        </div>
      )}
      {(needs.length > 0 || offers.length > 0) && (
        <div className="mt-5">
          <h3>On the board here</h3>
          <div className="mt-2 space-y-2">
            {[...needs, ...offers].slice(0, 4).map((p) => (<PostingCard key={p.id} world={world} posting={p} compact />))}
          </div>
          <Link to={`/exchange?hood=${hood.id}`} className="btn-quiet mt-2">All {needs.length + offers.length} in {hood.name}</Link>
        </div>
      )}
    </div>
  );
}

function hashJitter(id: string, k: number) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) ^ k;
  return ((h >>> 0) % 1000) / 1000 - 0.5;
}

function NetworkView({ world }: { world: World }) {
  const net = useMemo(() => network(world), [world]);
  const [hover, setHover] = useState<Id | null>(null);
  const pos = useMemo(() => {
    const m = new Map<Id, { x: number; y: number }>();
    for (const n of net.nodes) {
      const h = world.neighborhoods.find((x) => x.id === n.neighborhoodId)!;
      const spread = n.kind === 'project' || n.kind === 'org' ? 4 : 13;
      m.set(n.id, { x: h.x + hashJitter(n.id, 1) * spread, y: h.y + hashJitter(n.id, 2) * spread });
    }
    return m;
  }, [net, world]);
  const hoverNode = hover ? net.nodes.find((n) => n.id === hover) : null;
  const hoverEdges = hover ? net.edges.filter((e) => e.source === hover || e.target === hover) : [];
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="panel p-2 sm:p-4">
        <svg viewBox="0 0 100 100" className="block h-auto w-full" role="img" aria-label="Who is connected to whom through commitments, exchanges and events">
          <path d={RIVER.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')} fill="none" stroke="#dbe5ea" strokeWidth="3" strokeLinecap="round" />
          {net.edges.map((e) => {
            const a = pos.get(e.source)!, b = pos.get(e.target)!;
            const lit = hover && (e.source === hover || e.target === hover);
            return <line key={`${e.source}|${e.target}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={lit ? '#1e5bd6' : e.kind === 'commit' ? '#4a7a44' : e.kind === 'exchange' ? '#c58a1b' : '#9aa7a4'} strokeOpacity={hover ? (lit ? 0.9 : 0.12) : 0.45} strokeWidth={Math.min(1.2, 0.25 + e.weight * 0.12)} />;
          })}
          {net.nodes.map((n) => {
            const p = pos.get(n.id)!;
            const r = n.kind === 'project' ? 2.2 : n.kind === 'org' ? 1.8 : n.kind === 'you' ? 1.8 : 0.9 + Math.min(1.4, n.degree * 0.12);
            const fill = n.kind === 'you' ? '#1e5bd6' : n.kind === 'project' ? '#4a7a44' : n.kind === 'org' ? '#1f2b29' : '#ffffff';
            return (
              <g key={n.id} onMouseEnter={() => setHover(n.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(n.id)} onBlur={() => setHover(null)} tabIndex={0} aria-label={n.label} style={{ cursor: 'default' }}>
                {n.kind === 'project' ? <rect x={p.x - r} y={p.y - r} width={r * 2} height={r * 2} fill={fill} stroke="#fff" strokeWidth="0.4" /> : <circle cx={p.x} cy={p.y} r={r} fill={fill} stroke="#1f2b29" strokeWidth={n.kind === 'you' ? 0 : 0.35} />}
                {(n.kind === 'project' || n.kind === 'you') && <text x={p.x} y={n.kind === 'you' ? p.y + r + 2.4 : p.y - r - 1} textAnchor="middle" fontSize={n.kind === 'you' ? 2.3 : 2} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="600" fill={n.kind === 'you' ? '#1e5bd6' : '#1f2b29'} stroke="#ffffff" strokeWidth="0.8" paintOrder="stroke" strokeLinejoin="round">{n.kind === 'you' ? 'You' : n.label.replace(/:.*$/, '')}</text>}
              </g>
            );
          })}
        </svg>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 px-2 text-[0.85rem] text-ink-2">
          <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm bg-moss" /> project</span>
          <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-full bg-ink" /> organisation</span>
          <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-full border border-ink bg-white" /> neighbour</span>
          <span className="inline-flex items-center gap-1.5"><i className="inline-block h-[2px] w-4 bg-moss" /> commitment</span>
          <span className="inline-flex items-center gap-1.5"><i className="inline-block h-[2px] w-4 bg-gold" /> exchange</span>
          <span className="inline-flex items-center gap-1.5"><i className="inline-block h-[2px] w-4 bg-ink-3" /> met at an event</span>
        </div>
      </div>
      <div className="panel p-5">
        <h2>The cooperation graph</h2>
        <p className="mt-1 text-ink-2">Every commitment, exchange and shared event draws a line. Resilience is redundancy: how many different people stand behind each thing a project needs.</p>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <Stat value={net.nodes.length} label="people, groups and projects connected" />
          <Stat value={net.edges.length} label="connections" />
          <Stat value={net.components} label={net.components === 1 ? 'network, all one piece' : 'separate clusters'} />
          <Stat value={net.redundancy} label="people per project need" hint="average, where anyone has committed" />
        </div>
        <div className="mt-5 min-h-[7rem] rounded-[var(--radius-obj)] bg-paper p-3 text-[0.95rem]">
          {hoverNode ? (
            <div>
              <div className="font-display font-semibold">{hoverNode.label}</div>
              <div className="text-ink-2">{hoodName(world, hoverNode.neighborhoodId)}. {hoverNode.degree} connections.</div>
              <ul className="mt-1 text-ink-2">
                {hoverEdges.slice(0, 6).map((e) => (<li key={`${e.source}|${e.target}`}>{e.kind === 'commit' ? 'committed to' : e.kind === 'exchange' ? 'exchanged with' : 'met at an event'} {actorName(world, e.source === hoverNode.id ? e.target : e.source)}</li>))}
                {hoverEdges.length > 6 && <li>and {hoverEdges.length - 6} more</li>}
              </ul>
            </div>
          ) : (
            <span className="text-ink-3">Hover or focus a node to see its connections.</span>
          )}
        </div>
      </div>
    </div>
  );
}

function FlowsView({ world }: { world: World }) {
  const circ = useMemo(() => circulation(world, world.player?.personId), [world]);
  const outputs = projectOutputs(world);
  const coop = cityCooperation(world);
  const recent = world.ledger.filter((x) => x.kind !== 'project-output').slice(0, 10);
  const kindLabel: Record<string, string> = { 'time-to-project': 'hours to projects', 'item-to-project': 'things to projects', 'money-to-project': 'pledges', 'skill-swap': 'skill swaps', 'item-gift': 'things shared', 'local-purchase': 'paid locally', 'space-share': 'space shared' };
  return (
    <div className="mt-6 space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="panel p-4"><Stat value={money(circ.totalValue)} label="value in circulation, all weeks" hint="model estimate at shadow prices" /></div>
        <div className="panel p-4"><Stat value={pct(circ.totalValue ? circ.totalRetained / circ.totalValue : 0)} label="kept in the neighbourhoods" hint="weighted by exchange type" /></div>
        <div className="panel p-4"><Stat value={circ.hoursTotal} label="hours given, all weeks" hint={`${circ.hoursThisWeek} this week`} /></div>
        <div className="panel p-4"><Stat value={pct(coop)} label="city cooperation index" hint="mean of the twelve neighbourhoods" /></div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="panel p-5">
          <h2>Week by week</h2>
          <p className="mt-1 text-[0.95rem] text-ink-2">Estimated value moved each week, and the part the model assumes stays local.</p>
          <div className="mt-3 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={circ.series.map((s) => ({ ...s, label: `W${s.week + 1}` }))} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                <XAxis dataKey="label" tick={{ fontSize: 12, fontFamily: 'Bricolage Grotesque' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fontFamily: 'Bricolage Grotesque' }} axisLine={false} tickLine={false} width={44} tickFormatter={(v) => `$${v >= 1000 ? `${Math.round(v / 100) / 10}k` : v}`} />
                <Tooltip cursor={{ fill: '#e3e8e6' }} contentStyle={{ borderRadius: 10, border: '1px solid #cfd7d5', fontFamily: 'Source Serif 4' }} formatter={(v: number, name: string) => [`$${v.toLocaleString()}`, name === 'value' ? 'Moved' : 'Kept local']} />
                <Bar dataKey="value" fill="#cfd7d5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="retained" fill="#4a7a44" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[0.9rem] text-ink-2">
            {Object.entries(circ.byKind).sort((a, b) => b[1] - a[1]).map(([k, v]) => (<li key={k}><span className="num text-ink">{money(v)}</span> {kindLabel[k] ?? k}</li>))}
          </ul>
        </div>
        <div className="panel p-5">
          <h2>What projects produced</h2>
          {outputs.length ? (
            <ul className="mt-3 space-y-2">
              {outputs.map((o) => (<li key={o.projectId} className="flex items-baseline justify-between gap-3"><Link to={`/projects/${o.projectId}`} className="font-display font-medium hover:underline">{o.name}</Link><span className="num text-[1.1rem] font-semibold">{o.total} <span className="font-body text-[0.85rem] font-normal text-ink-2">{o.unit}</span></span></li>))}
            </ul>
          ) : (
            <p className="mt-2 text-ink-2">Nothing is running yet. A project starts when four fifths of what it asked for is committed.</p>
          )}
          <h3 className="mt-6">Recent exchanges</h3>
          <ul className="mt-2 space-y-1.5 text-[0.93rem] text-ink-2">
            {recent.map((x) => (<li key={x.id}><span className="text-ink-3">W{x.week + 1}</span> {actorName(world, x.fromId)} to {actorName(world, x.toId)}: {x.note}. <span className="num text-ink">{money(x.estValue)}</span></li>))}
            {!recent.length && <li>Nothing yet.</li>}
          </ul>
        </div>
      </div>
      <p className="text-[0.92rem] text-ink-3">Shadow prices: an hour is counted at $25 and a shared item at $18 so that time, things and money can sit on one scale. Nobody is paid these amounts. Every assumption is on the <Link to="/learn/model" className="underline">model page</Link>.</p>
    </div>
  );
}
