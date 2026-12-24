import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { usePlayer, useSim } from '../sim/store.ts';
import { replayFrames } from '../stage/frames.ts';
import { WorldStage } from '../stage/WorldStage.tsx';
import { network, circulation } from '../sim/metrics.ts';
import {
  INDICATOR_KEYS,
  INDICATOR_LABEL,
  INDICATOR_HELP,
  cityIndicator,
  type IndicatorKey,
} from '../sim/indicators.ts';
import { activeEffects } from '../sim/effects.ts';
import { canSeePosting } from '../sim/visibility.ts';
import { projectsAt, buildProgress, lastOutput } from '../sim/projects.ts';
import { RIVER } from '../sim/world/portland.ts';
import type { World, Id } from '../sim/types.ts';
import {
  Atlas,
  AtlasLegend,
  rampColor,
  ECON_LAYERS,
  ECON_LAYER_INFO,
  isEcon,
  type MapLayer,
} from '../app/Atlas.tsx';
import { Stat, StageChip, pct, hoodName, actorName, money, AvatarStack, Spark, Avatar } from '../app/ui.tsx';
import { PostingCard, EventRow } from '../app/cards.tsx';
import { smoothLine } from '../app/geo.ts';

type Tab = 'map' | 'network';

export function PortlandPage() {
  const { world, me } = usePlayer();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const tab: Tab = params.get('view') === 'network' ? 'network' : 'map';
  const layerParam = params.get('layer') as MapLayer | null;
  const layer: MapLayer =
    layerParam && (isEcon(layerParam) || (INDICATOR_KEYS as readonly string[]).includes(layerParam))
      ? layerParam
      : 'coop';
  const selected = params.get('hood') || me?.neighborhoodId || 'montavilla';
  const requestedWeek = Number(params.get('week') ?? world.week);
  const viewWeek = Number.isInteger(requestedWeek)
    ? Math.max(0, Math.min(world.week, requestedWeek))
    : world.week;
  const snap = world.history.find((h) => h.week === viewWeek) ?? world.history[world.history.length - 1];
  const set = (k: string, v: string | null) =>
    setParams(
      (p) => {
        if (v === null) p.delete(k);
        else p.set(k, v);
        return p;
      },
      { replace: true },
    );
  const [flows, setFlows] = useState(true);
  const effects = activeEffects(world);
  const { seed, actions, version } = useSim();
  // Every week of this visitor's own history, replayed from the saved actions.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const frames = useMemo(() => replayFrames(seed, actions), [seed, version]);
  const stageLayer: IndicatorKey = isEcon(layer) ? 'coop' : layer;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1>Portland</h1>
          <p className="mt-1 max-w-[62ch] text-ink-2">
            Your timeline is separate from the prerecorded scenario on Home. At Week {world.week + 1}, there
            are {world.people.length} invented neighbors and {world.projects.length} places across twelve
            neighborhoods.
          </p>
          {!me && (
            <p className="mt-1 text-ink-2">
              <Link to="/arrive" className="underline underline-offset-4">
                Arrive in Portland
              </Link>{' '}
              to start advancing your timeline.
            </p>
          )}
        </div>
        <div className="flex gap-1" role="tablist" aria-label="View">
          {(['map', 'network'] as Tab[]).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              className="pick"
              aria-pressed={tab === t}
              onClick={() => set('view', t)}
            >
              {t === 'map' ? 'Map' : 'Network'}
            </button>
          ))}
        </div>
      </div>

      {tab === 'map' && (
        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(340px,1fr)]">
          <div>
            <div
              className="mb-3 flex flex-wrap items-center gap-1.5"
              role="radiogroup"
              aria-label="Color the map by"
            >
              {INDICATOR_KEYS.map((k) => (
                <button
                  key={k}
                  role="radio"
                  aria-checked={layer === k}
                  className="pick"
                  aria-pressed={layer === k}
                  onClick={() => set('layer', k)}
                >
                  {INDICATOR_LABEL[k]}
                </button>
              ))}
              <span className="mx-1 h-5 w-px bg-rule" aria-hidden="true" />
              {ECON_LAYERS.map((k) => (
                <button
                  key={k}
                  role="radio"
                  aria-checked={layer === k}
                  className="pick"
                  aria-pressed={layer === k}
                  onClick={() => set('layer', k)}
                >
                  {ECON_LAYER_INFO[k].label}
                </button>
              ))}
            </div>
            {isEcon(layer) ? (
              <div className="panel overflow-hidden p-2 sm:p-3">
                <Atlas
                  w={world}
                  layer={layer}
                  snap={snap}
                  selectedHood={selected}
                  onHood={(id) => set('hood', id)}
                  onPlace={(id) => navigate(`/places/${id}`)}
                  showFlows={flows && viewWeek === world.week}
                  homeId={me?.neighborhoodId}
                />
              </div>
            ) : (
              <WorldStage
                className="stage-inset"
                key={`${seed}:${frames.worlds.length}`}
                frames={frames}
                startIndex={viewWeek}
                layer={stageLayer}
                timelineLabel="Your timeline"
                weekSeconds={3.5}
                height="clamp(360px, 60vh, 720px)"
                playerId={me?.id}
                onWeek={(i) =>
                  set('week', i === frames.worlds.length - 1 ? null : String(frames.worlds[i].week))
                }
                onSelect={(sel) => {
                  if (sel?.type === 'hood') set('hood', sel.id);
                }}
                idleCaption={
                  frames.worlds.length > 1
                    ? 'Your first week. Press play to replay what happened since.'
                    : me
                      ? 'Use Next week in the header to advance your city.'
                      : 'Arrive in Portland to advance your city.'
                }
              />
            )}
            <div className="mt-3 flex flex-col gap-3">
              {isEcon(layer) && (
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex flex-1 items-center gap-3 text-[0.92rem]">
                    <span className="font-display font-medium whitespace-nowrap">Week {viewWeek + 1}</span>
                    <input
                      type="range"
                      min={0}
                      max={world.week}
                      value={viewWeek}
                      onChange={(e) =>
                        set('week', Number(e.target.value) === world.week ? null : e.target.value)
                      }
                      className="w-full accent-blue"
                      aria-label="Replay the map week by week"
                      disabled={world.week === 0}
                    />
                  </label>
                  {viewWeek !== world.week ? (
                    <button className="btn-quiet" onClick={() => set('week', null)}>
                      Back to now
                    </button>
                  ) : (
                    <label className="flex items-center gap-2 text-[0.9rem] text-ink-2">
                      <input
                        type="checkbox"
                        checked={flows}
                        onChange={(e) => setFlows(e.target.checked)}
                        className="accent-blue"
                      />{' '}
                      This week&rsquo;s flows
                    </label>
                  )}
                </div>
              )}
              <AtlasLegend layer={layer} w={world} />
              <p className="text-[0.86rem] text-ink-3">
                {isEcon(layer) ? (
                  <>
                    {ECON_LAYER_INFO[layer].label}: {ECON_LAYER_INFO[layer].help}{' '}
                    <Link to="/economy" className="underline">
                      How the economy works
                    </Link>
                    {viewWeek !== world.week &&
                      ` · Week ${viewWeek + 1}. Place markers show the current week.`}
                  </>
                ) : (
                  <>
                    {INDICATOR_LABEL[layer]}: {INDICATOR_HELP[layer]} City average{' '}
                    {pct(cityIndicator(snap, layer))} in Week {viewWeek + 1}.
                  </>
                )}
              </p>
            </div>
            {effects.length > 0 && (
              <div className="mt-6">
                <div className="font-display text-[0.95rem] font-semibold">
                  Running places changing the city
                </div>
                <ul className="mt-2 grid gap-3 sm:grid-cols-2">
                  {effects.map((e) => {
                    const src = world.projects.find((p) => p.id === e.sourceId)!;
                    return (
                      <li key={e.id} className="text-[0.92rem]">
                        <div className="font-display font-medium">{e.label}</div>
                        <div className="text-ink-2">
                          From{' '}
                          <Link to={`/places/${src.spaceId}`} className="underline-offset-4 hover:underline">
                            {src.name}
                          </Link>
                          {e.hoods.length
                            ? `, in ${e.hoods.map((h) => hoodName(world, h)).join(', ')}`
                            : ', across the city'}
                          .
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
          <HoodDrawer w={world} hoodId={selected} layer={isEcon(layer) ? 'coop' : layer} />
        </div>
      )}
      {tab === 'network' && <NetworkView w={world} />}
    </div>
  );
}

function HoodDrawer({ w, hoodId, layer }: { w: World; hoodId: Id; layer: IndicatorKey }) {
  const hood = w.neighborhoods.find((n) => n.id === hoodId)!;
  const pod = w.pods.find((p) => p.neighborhoodId === hoodId)!;
  const me = w.player?.personId;
  const now = w.history[w.history.length - 1].hoods[hoodId];
  const series = (k: IndicatorKey) => w.history.map((h) => h.hoods[hoodId]?.[k] ?? 0);
  const places = w.spaces.filter((s) => !s.dormant && s.neighborhoodId === hoodId);
  const allNeeds = w.postings.filter(
    (p) => p.kind === 'need' && p.status === 'open' && p.neighborhoodId === hoodId,
  );
  const visible = me
    ? allNeeds.filter((p) => canSeePosting(w, p, me))
    : allNeeds.filter((p) => p.visibility === 'network');
  const events = w.events.filter(
    (e) => e.week >= w.week && w.spaces.find((s) => s.id === e.spaceId)?.neighborhoodId === hoodId,
  );
  const isMine = me && w.people.find((p) => p.id === me)?.neighborhoodId === hoodId;
  return (
    <aside className="panel p-5">
      <div className="text-[0.88rem] text-ink-3">
        {hood.quadrant} Portland{isMine ? ', your neighborhood' : ''}
      </div>
      <h2 className="mt-0.5">{hood.name}</h2>
      <p className="mt-1 text-[0.98rem] text-ink-2">{hood.character}</p>

      <ul className="mt-5 grid grid-cols-2 gap-x-5 gap-y-3">
        {INDICATOR_KEYS.map((k) => (
          <li key={k} className={k === layer ? 'col-span-2' : ''}>
            <div className="flex items-baseline justify-between gap-2">
              <span className={`text-[0.88rem] ${k === layer ? 'font-display font-semibold' : 'text-ink-2'}`}>
                {INDICATOR_LABEL[k]}
              </span>
              <span className="num text-[0.95rem] font-semibold">{pct(now[k])}</span>
            </div>
            <Spark
              values={series(k)}
              w={k === layer ? 300 : 130}
              h={k === layer ? 36 : 20}
              tone={rampColor(k, 0.9)}
            />
          </li>
        ))}
      </ul>

      <div className="mt-6 border-t border-rule pt-4">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-display font-semibold">{pod.name}</span>
          <span className="text-[0.86rem] text-ink-3">meets {pod.meets}</span>
        </div>
        <div className="mt-2 flex items-center gap-3">
          <AvatarStack w={w} ids={pod.memberIds} max={9} size={28} />
        </div>
        {pod.stewardId && (
          <p className="mt-2 text-[0.9rem] text-ink-2">
            Steward:{' '}
            <Link to={`/people/${pod.stewardId}`} className="underline-offset-4 hover:underline">
              {actorName(w, pod.stewardId)}
            </Link>
            , the most vouched-for member.
          </p>
        )}
      </div>

      {places.length > 0 && (
        <div className="mt-5 border-t border-rule pt-4">
          <div className="font-display font-semibold">Places</div>
          <ul className="mt-2 space-y-2">
            {places.map((s) => {
              const p = projectsAt(w, s.id)[0];
              return (
                <li key={s.id} className="flex items-center gap-3">
                  <Link
                    to={`/places/${s.id}`}
                    className="min-w-0 flex-1 font-display font-medium leading-tight underline-offset-4 hover:underline"
                  >
                    {p?.name ?? s.name}
                  </Link>
                  {p && <StageChip stage={p.stage} />}
                  {p && (
                    <span className="num w-20 text-right text-[0.88rem] text-ink-2">
                      {p.stage === 'building'
                        ? pct(buildProgress(p))
                        : `${lastOutput(p)?.amount ?? 0} ${p.operation.unit}`}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="mt-5 border-t border-rule pt-4">
        <div className="font-display font-semibold">Open needs</div>
        {visible.length ? (
          <div className="mt-2 space-y-2">
            {visible.slice(0, 3).map((p) => (
              <PostingCard key={p.id} world={w} posting={p} compact />
            ))}
          </div>
        ) : (
          <p className="mt-1 text-[0.95rem] text-ink-2">None you can see.</p>
        )}
        {allNeeds.length > visible.length && (
          <p className="mt-2 text-[0.88rem] text-ink-3">
            {allNeeds.length - visible.length} more {allNeeds.length - visible.length === 1 ? 'is' : 'are'}{' '}
            shared only within the {pod.name}.
          </p>
        )}
        {visible.length > 3 && (
          <Link to={`/exchange?hood=${hoodId}`} className="btn-quiet mt-1">
            All {visible.length} here
          </Link>
        )}
      </div>

      {events.length > 0 && (
        <div className="mt-5 border-t border-rule pt-4">
          <div className="font-display font-semibold">Coming up</div>
          <ul className="divide-y divide-rule">
            {events.slice(0, 3).map((ev) => (
              <EventRow key={ev.id} world={w} ev={ev} />
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}

function hashJitter(id: string, k: number) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) ^ k;
  return ((h >>> 0) % 1000) / 1000 - 0.5;
}

function NetworkView({ w }: { w: World }) {
  const net = useMemo(() => network(w), [w]);
  const [hover, setHover] = useState<Id | null>(null);
  const pos = useMemo(() => {
    const m = new Map<Id, { x: number; y: number }>();
    for (const n of net.nodes) {
      const h = w.neighborhoods.find((x) => x.id === n.neighborhoodId)!;
      const spread = n.kind === 'project' || n.kind === 'org' ? 4 : 13;
      m.set(n.id, { x: h.x + hashJitter(n.id, 1) * spread, y: h.y + hashJitter(n.id, 2) * spread });
    }
    return m;
  }, [net, w]);
  const hoverNode = hover ? net.nodes.find((n) => n.id === hover) : null;
  const hoverEdges = hover ? net.edges.filter((e) => e.source === hover || e.target === hover) : [];
  const color = { commit: '#7fd6a6', exchange: '#f2c879', vouch: '#7de3f4', event: '#5b6676' } as const;
  return (
    <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,1fr)]">
      <div className="panel p-2 sm:p-4">
        <svg
          viewBox="0 0 100 100"
          className="block h-auto w-full"
          role="img"
          aria-label="Who is connected to whom through work, exchanges, vouches and events"
        >
          <path d={smoothLine(RIVER)} fill="none" stroke="#14222e" strokeWidth="3" strokeLinecap="round" />
          {net.edges.map((e) => {
            const a = pos.get(e.source);
            const b = pos.get(e.target);
            if (!a || !b) return null;
            const lit = hover && (e.source === hover || e.target === hover);
            return (
              <line
                key={`${e.source}|${e.target}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={lit ? '#f4f6fa' : color[e.kind]}
                strokeOpacity={hover ? (lit ? 0.9 : 0.08) : 0.3}
                strokeWidth={Math.min(1, 0.18 + e.weight * 0.1)}
              />
            );
          })}
          {net.nodes.map((n) => {
            const p = pos.get(n.id)!;
            const r =
              n.kind === 'project'
                ? 2.1
                : n.kind === 'org'
                  ? 1.6
                  : n.kind === 'you'
                    ? 1.8
                    : 0.7 + Math.min(1.3, n.degree * 0.08);
            const fill =
              n.kind === 'you'
                ? '#7de3f4'
                : n.kind === 'project'
                  ? '#7fd6a6'
                  : n.kind === 'org'
                    ? '#f4f6fa'
                    : '#11161f';
            return (
              <g
                key={n.id}
                onMouseEnter={() => setHover(n.id)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(n.id)}
                onBlur={() => setHover(null)}
                tabIndex={0}
                aria-label={n.label}
              >
                {n.kind === 'project' ? (
                  <rect
                    x={p.x - r}
                    y={p.y - r}
                    width={r * 2}
                    height={r * 2}
                    fill={fill}
                    stroke="#11161f"
                    strokeWidth="0.4"
                  />
                ) : (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={r}
                    fill={fill}
                    stroke="#f4f6fa"
                    strokeWidth={n.kind === 'you' ? 0 : 0.3}
                  />
                )}
                {(n.kind === 'project' || n.kind === 'you') && (
                  <text
                    x={p.x}
                    y={n.kind === 'you' ? p.y + r + 2.4 : p.y - r - 1}
                    textAnchor="middle"
                    fontSize={n.kind === 'you' ? 2.3 : 1.9}
                    fontFamily="Bricolage Grotesque, sans-serif"
                    fontWeight="600"
                    fill={n.kind === 'you' ? '#7de3f4' : '#f4f6fa'}
                    stroke="#11161f"
                    strokeWidth="0.8"
                    paintOrder="stroke"
                    strokeLinejoin="round"
                  >
                    {n.kind === 'you' ? 'You' : n.label.replace(/^.*?: /, '')}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 px-2 text-[0.84rem] text-ink-2">
          <span className="inline-flex items-center gap-1.5">
            <i className="inline-block h-[2px] w-4 bg-moss" /> working together
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="inline-block h-[2px] w-4 bg-gold" /> exchange
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="inline-block h-[2px] w-4 bg-blue" /> vouch
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="inline-block h-[2px] w-4 bg-ink-3" /> met at a gathering
          </span>
        </div>
      </div>
      <div className="panel p-5">
        <h2>The cooperation graph</h2>
        <p className="mt-1 text-ink-2">
          Every crew, exchange, vouch and shared gathering draws a line. Resilience is redundancy: how many
          different people stand behind each crew.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <Stat value={net.nodes.length} label="people, groups and places connected" />
          <Stat value={net.edges.length} label="connections" />
          <Stat
            value={net.components}
            label={net.components === 1 ? 'network, all one piece' : 'separate clusters'}
          />
          <Stat value={net.redundancy} label="people per crew" hint="average, where anyone has signed up" />
        </div>
        <div className="mt-5 min-h-[7rem] rounded-[var(--radius-obj)] bg-paper p-3 text-[0.92rem]">
          {hoverNode ? (
            <div>
              <div className="flex items-center gap-2">
                <Avatar w={w} id={hoverNode.id} size={24} link={false} />
                <span className="font-display font-semibold">{hoverNode.label}</span>
              </div>
              <div className="mt-1 text-ink-2">
                {hoodName(w, hoverNode.neighborhoodId)}. {hoverNode.degree} connections.
              </div>
              <ul className="mt-1 text-ink-2">
                {hoverEdges.slice(0, 6).map((e) => (
                  <li key={`${e.source}|${e.target}`}>
                    {e.kind === 'commit'
                      ? 'works on'
                      : e.kind === 'exchange'
                        ? 'exchanged with'
                        : e.kind === 'vouch'
                          ? 'vouch with'
                          : 'met at a gathering of'}{' '}
                    {actorName(w, e.source === hoverNode.id ? e.target : e.source)}
                  </li>
                ))}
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
