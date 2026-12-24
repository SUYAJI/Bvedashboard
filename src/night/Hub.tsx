// The hub: the eight areas of the 2025 prototype, laid over the network the guided run just
// travelled. Each tile shows a piece of what is inside it; choosing one opens a sheet beside the scene.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useWorld } from '../sim/store.ts';
import { blueprintOf, nudgesOf } from '../app/blueprint.ts';
import { useProgress } from '../app/progress.ts';
import { weekLabel } from '../sim/calendar.ts';
import { LESSONS } from '../pages/Lessons.tsx';
import type { Reach, Scene } from './scene.ts';
import { HUBS } from './scene.ts';
import { Glyph } from './glyphs.tsx';
import { Orb } from './parts.tsx';
import { sound } from './sound.ts';
import { SplitPreview, ValueSplit } from './ValueSplit.tsx';
import { episode, kitchen, markGame, me, pairings, podNames, podPeople, useNight } from './data.ts';

type Area =
  'learn' | 'connections' | 'networks' | 'creator' | 'resources' | 'projects' | 'marketplace' | 'focus';

const AREAS: Array<{ id: Area; title: string; sub: string; stop?: string }> = [
  { id: 'learn', title: 'Learn', sub: 'The Academy and the Simulator' },
  { id: 'connections', title: 'Connections', sub: 'The people in your pod', stop: 'pod' },
  { id: 'networks', title: 'Networks', sub: 'From 12 to 48 to 144', stop: 'pod' },
  { id: 'creator', title: 'Creator', sub: 'The Orchestrator Podcast', stop: 'episode' },
  { id: 'resources', title: 'Resources', sub: 'What the network has and wants' },
  { id: 'projects', title: 'Projects', sub: 'Hubs being built and run', stop: 'kitchen' },
  { id: 'marketplace', title: 'Marketplace', sub: 'Asks, offers and pairings', stop: 'match' },
  { id: 'focus', title: 'Focus', sub: 'Your 90 days' },
];
const CYCLE = ['Vision', 'Build', 'Test', 'Launch'];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Sheet({
  area,
  title,
  sub,
  onClose,
  children,
  short,
}: {
  short?: boolean;
  area: string;
  title: string;
  sub: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className={`nv-sheet-wrap${short ? ' is-short' : ''}`}>
      <button className="nv-scrim" onClick={onClose} aria-label="Close" tabIndex={-1} />
      <section className="nv-sheet" role="dialog" aria-label={title}>
        <div className="nv-sheet-head">
          <Glyph name={area} size={30} style={{ color: '#ced9ff', marginTop: 4 }} />
          <div>
            <h2>{title}</h2>
            <p>{sub}</p>
          </div>
          <button className="nv-x" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function Hub({ scene, onGuide }: { scene: Scene; onGuide: () => void }) {
  const world = useWorld();
  const night = useNight();
  const progress = useProgress();
  const player = me(world);
  const [open, setOpen] = useState<Area | null>(null);
  const [reach, setReach] = useState<Reach>(144);
  const [game, setGame] = useState(false);

  const bp = useMemo(() => blueprintOf(world, nudgesOf(progress)), [world, progress]);
  const pairs = useMemo(() => pairings(world), [world]);
  const pod = useMemo(() => podPeople(world), [world]);
  const k = useMemo(() => kitchen(world), [world]);
  const ep = useMemo(() => episode(), []);
  const postings = useMemo(() => world.postings.filter((p) => p.status === 'open'), [world]);
  const byCat = useMemo(() => {
    const m = new Map<string, { have: number; want: number }>();
    for (const p of postings) {
      const row = m.get(p.category) ?? { have: 0, want: 0 };
      row[p.kind === 'offer' ? 'have' : 'want']++;
      m.set(p.category, row);
    }
    return [...m.entries()].sort((a, b) => b[1].have + b[1].want - (a[1].have + a[1].want));
  }, [postings]);
  const haves = postings.filter((p) => p.kind === 'offer').length;
  const wants = postings.length - haves;
  const agreedCount = world.postings.filter((p) => p.ownerId === player?.id && p.status !== 'open').length;

  const path = [
    { id: 'split', title: 'Splitting a surplus', kind: 'Game', here: true },
    { id: 'local', title: 'Where money goes', kind: 'Game', to: '/learn' },
    { id: 'gifts', title: 'Blueprint: your gifts', kind: 'Game', to: '/learn' },
    ...LESSONS.map((l) => ({ id: l.id, title: l.title, kind: 'Lesson', to: `/learn/${l.id}` })),
  ];
  const done = path.filter((p) => night.games.includes(p.id)).length;
  const cycleAt = !player ? 0 : agreedCount ? 1 : 0;

  // The scene sits behind the tiles, and comes forward when Networks is open.
  useEffect(() => {
    scene.set(
      open === 'networks'
        ? {
            stage: 'pod',
            reach,
            pods: podNames(world),
            pod: pod.map((p) => p.name.split(' ')[0]),
            clear:
              window.innerWidth < 700
                ? { top: 52, bottom: window.innerHeight * 0.46 }
                : {
                    top: 40,
                    bottom: window.innerHeight - 20,
                    right:
                      window.innerWidth -
                      530 * (window.innerWidth >= 2500 ? 1.65 : window.innerWidth >= 1900 ? 1.3 : 1),
                  },
          }
        : { stage: 'hub', listening: false, clear: null },
    );
  }, [scene, open, reach, world, pod, bp]);

  const show = (a: Area | null) => {
    sound.start();
    sound.tone(a ? AREAS.findIndex((x) => x.id === a) : 0);
    setOpen(a);
  };

  const frag: Record<Area, ReactNode> = {
    learn: (
      <>
        <div>
          {done} of {path.length} done
        </div>
        {path.slice(0, 3).map((p) => (
          <div key={p.id}>{p.title}</div>
        ))}
      </>
    ),
    connections: pod.slice(0, 3).map((p) => (
      <div key={p.id}>
        {p.name.split(' ')[0]} · {p.skills.slice(0, 2).join(', ')}
      </div>
    )),
    networks: (
      <>
        <div>{world.pods.length} pods</div>
        <div>{world.people.length} neighbors</div>
        <div>{world.neighborhoods.length} neighborhoods</div>
      </>
    ),
    creator: (
      <>
        <div>Episode {ep?.number ?? 1}</div>
        <div>{ep?.title}</div>
        <div>{ep?.lines[1]?.name} and Blue</div>
      </>
    ),
    resources: (
      <>
        <div>{haves} things offered</div>
        <div>{wants} things asked for</div>
        <div>{byCat[0] ? `Most active: ${byCat[0][0]}` : ''}</div>
      </>
    ),
    projects: world.projects.slice(0, 3).map((p) => <div key={p.id}>{p.name}</div>),
    marketplace: pairs.length
      ? pairs.slice(0, 3).map((p) => (
          <div key={p.match.id}>
            {p.first} · {p.theirs.title}
          </div>
        ))
      : postings.slice(0, 3).map((p) => <div key={p.id}>{p.title}</div>),
    focus: (
      <>
        <div>{CYCLE.join(' → ')}</div>
        <div>Week of {weekLabel(world.week)}</div>
        <div>{player ? `${bp?.credits ?? 0} Community Credits` : 'Starts when you arrive'}</div>
      </>
    ),
  };

  const headline = !player ? (
    <>
      The network is open. <span>Look around, or give me three answers and I will make introductions.</span>
    </>
  ) : pairs.length ? (
    <>
      {player.name !== 'You' ? `${player.name}, ` : ''}
      {pairs.length} {pairs.length === 1 ? 'pairing is' : 'pairings are'} waiting for you.{' '}
      <span>{pairs[0].first} is the closest fit.</span>
    </>
  ) : (
    <>
      {player.name !== 'You' ? `${player.name}, you` : 'You'} are all caught up.{' '}
      <span>Agreements are kept next week.</span>
    </>
  );

  return (
    <>
      <div className="nv-note nv-mono">
        Pod 12 · Circle 48 · Network 144
        <br />
        Week of {weekLabel(world.week)}
      </div>
      <div
        className="nv-hub"
        style={
          open
            ? { pointerEvents: 'none', opacity: open === 'networks' ? 0 : 1, transition: 'opacity 0.4s' }
            : { transition: 'opacity 0.4s' }
        }
        aria-hidden={!!open}
      >
        <div className="nv-hub-in">
          <div className="nv-blue-line">
            <Orb size={62} />
            <div>
              <h2>{headline}</h2>
              <div className="nv-acts">
                {!player ? (
                  <button className="nv-btn is-main" onClick={onGuide}>
                    Guide me
                  </button>
                ) : pairs.length ? (
                  <button className="nv-btn is-main" onClick={() => show('marketplace')}>
                    See the pairings
                  </button>
                ) : (
                  <button className="nv-btn is-main" onClick={() => show('learn')}>
                    Play a learning game
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="nv-tiles">
            {AREAS.map((a) => {
              const lit = !!a.stop && night.stops.includes(a.stop);
              return (
                <button key={a.id} className={`nv-tile${lit ? ' is-lit' : ''}`} onClick={() => show(a.id)}>
                  <span className="nv-tile-top">
                    <Glyph name={a.id} size={26} />
                    {lit && <span className="nv-seen" title="You passed through here with Blue" />}
                  </span>
                  <h3>{a.title}</h3>
                  <p>{a.sub}</p>
                  <div className="nv-frag">{frag[a.id]}</div>
                </button>
              );
            })}
          </div>

          <div className="nv-more">
            <Link to={player ? '/you' : '/'} onClick={(e) => !player && (e.preventDefault(), onGuide())}>
              <Glyph name="dna" size={16} /> Blueprint DNA
            </Link>
            <button onClick={() => show('learn')}>
              <Glyph name="simulator" size={16} /> Simulator
            </button>
            <Link to="/economy">
              <Glyph name="economics" size={16} /> Economics
            </Link>
            <Link to="/portland">
              <Glyph name="map" size={16} /> Portland map
            </Link>
            <Link to="/inside">
              <Glyph name="inside" size={16} /> How it works
            </Link>
            <button onClick={onGuide}>
              <Glyph name="episode" size={16} />{' '}
              {night.guide === 'done' ? 'Replay the guide' : 'Take the guide'}
            </button>
          </div>
        </div>
      </div>

      {open === 'learn' && (
        <Sheet
          area="learn"
          title="Learn"
          sub="Nine short games and lessons, and the full simulation they explain."
          onClose={() => show(null)}
        >
          <p className="nv-mono nv-h" style={{ marginTop: 0 }}>
            Academy · {done} of {path.length} done
          </p>
          <div className="nv-rows">
            {path.map((p, i) => {
              const isDone = night.games.includes(p.id);
              const inner = (
                <>
                  <span className={`n${isDone ? ' is-done' : ''}`}>{isDone ? '✓' : i + 1}</span>
                  <span>
                    {p.title}
                    <small>{p.kind}</small>
                  </span>
                  <span className="r">{'here' in p ? <SplitPreview /> : 'Open'}</span>
                </>
              );
              return 'here' in p ? (
                <button key={p.id} className="nv-row" onClick={() => setGame(true)}>
                  {inner}
                </button>
              ) : (
                <Link key={p.id} className="nv-row" to={p.to!} onClick={() => markGame(p.id)}>
                  {inner}
                </Link>
              );
            })}
          </div>
          <p className="nv-mono nv-h">Simulator</p>
          <div className="nv-rows">
            <Link className="nv-row" to="/portland">
              <Glyph name="map" size={22} />
              <span>
                The Portland simulation
                <small>
                  {world.people.length} neighbors, {world.projects.length} places, one week at a time
                </small>
              </span>
              <span className="r">Open</span>
            </Link>
            <Link className="nv-row" to="/journey">
              <Glyph name="focus" size={22} />
              <span>
                A guided round
                <small>Decide what the Cooperation Fund pays for, then run both futures</small>
              </span>
              <span className="r">Open</span>
            </Link>
          </div>
        </Sheet>
      )}

      {open === 'connections' && (
        <Sheet
          area="connections"
          title="Connections"
          sub={`The ${pod.length} people in ${bp?.podName ?? 'the Montavilla'} pod, and what each of them brings.`}
          onClose={() => show(null)}
        >
          <div className="nv-rows">
            {pod.map((p) => (
              <Link key={p.id} className="nv-row" to={`/people/${p.id}`}>
                <span className="n">{p.name.charAt(0)}</span>
                <span>
                  {p.name}
                  <small>{p.skills.slice(0, 3).join(', ')}</small>
                </span>
                <span className="r">{p.hoursPerWeek} h/wk</span>
              </Link>
            ))}
          </div>
          {!player && (
            <div className="nv-acts">
              <button className="nv-btn is-main" onClick={onGuide}>
                Join this pod
              </button>
            </div>
          )}
        </Sheet>
      )}

      {open === 'networks' && (
        <Sheet
          short
          area="networks"
          title="Networks"
          sub="Pods stay small so people know each other. Pods join into circles, and circles into a network."
          onClose={() => show(null)}
        >
          <div className="nv-seg" role="group" aria-label="How far to look">
            {([12, 48, 144] as Reach[]).map((r) => (
              <button
                key={r}
                aria-pressed={reach === r}
                onClick={() => (setReach(r), sound.tone(r === 12 ? 0 : r === 48 ? 4 : 7))}
              >
                {r}
              </button>
            ))}
          </div>
          <p className="nv-p" style={{ marginTop: 16 }}>
            {reach === 12
              ? 'A pod is three to twelve people within a walk of each other. Small enough that everyone knows everyone.'
              : reach === 48
                ? 'Four pods make a circle of up to 48. Close enough to share a truck, a kitchen or a Saturday.'
                : 'Twelve pods make a network of up to 144. Past that, a network splits and a new one starts.'}
          </p>
          <p className="nv-mono nv-h">In this simulation</p>
          <div className="nv-rows">
            {podNames(world).map((n, i) => (
              <div key={n} className="nv-row">
                <span className="n">{i + 1}</span>
                <span>{n}</span>
                <span className="r">{i === 0 ? 'Your pod' : i < 4 ? 'Your circle' : 'Network'}</span>
              </div>
            ))}
          </div>
        </Sheet>
      )}

      {open === 'creator' && ep && (
        <Sheet
          area="creator"
          title="Creator"
          sub="The Orchestrator Podcast: episodes written from the network’s own week, that stop and ask you."
          onClose={() => show(null)}
        >
          <div className="nv-rows">
            <Link className="nv-row" to={`/listen/${ep.id}`}>
              <Glyph name="episode" size={24} />
              <span>
                Episode {ep.number}: {ep.title}
                <small>
                  {ep.lines
                    .map((l) => l.name)
                    .filter((n, i, a) => a.indexOf(n) === i)
                    .join(', ')}{' '}
                  and two more voices
                </small>
              </span>
              <span className="r">Listen</span>
            </Link>
          </div>
          <p className="nv-mono nv-h">How it opens</p>
          <ul className="nv-lines">
            {ep.lines.slice(0, 2).map((l) => (
              <li key={l.text}>
                <b className="nv-mono">{l.name}</b>
                {l.text}
              </li>
            ))}
          </ul>
        </Sheet>
      )}

      {open === 'resources' && (
        <Sheet
          area="resources"
          title="Resources"
          sub="The Community Resource Tree: everything on offer and everything asked for, by kind."
          onClose={() => show(null)}
        >
          <p className="nv-mono nv-h" style={{ marginTop: 0 }}>
            {haves} have · {wants} want
          </p>
          {byCat.slice(0, 9).map(([cat, n]) => {
            const max = Math.max(...byCat.map((x) => x[1].have + x[1].want));
            return (
              <div className="nv-bar" key={cat}>
                <span>{cap(cat)}</span>
                <span className="nv-mono">
                  {n.have} have · {n.want} want
                </span>
                <i style={{ display: 'flex', gap: 2, background: 'none' }}>
                  <span style={{ width: `${(n.have / max) * 100}%`, background: '#8ea8ff' }} />
                  <span style={{ width: `${(n.want / max) * 100}%`, background: 'rgba(255,255,255,0.4)' }} />
                </i>
              </div>
            );
          })}
          <div className="nv-acts">
            <Link className="nv-btn" to="/exchange">
              Open every ask and offer
            </Link>
          </div>
        </Sheet>
      )}

      {open === 'projects' && (
        <Sheet
          area="projects"
          title="Projects"
          sub="A network builds four kinds of hub. Each project moves through the same 90 days."
          onClose={() => show(null)}
        >
          <div className="nv-rows">
            {HUBS.map((h) => (
              <div key={h.id} className="nv-row">
                <Glyph name={h.id} size={24} style={{ color: h.color }} />
                <span>{h.name}</span>
                {h.id === 'kitchen' && k && <span className="r">{cap(k.stage)}</span>}
              </div>
            ))}
          </div>
          <p className="nv-mono nv-h">Places in this network</p>
          <div className="nv-rows">
            {world.projects.map((p) => (
              <Link key={p.id} className="nv-row" to={`/places/${p.id}`}>
                <span>
                  {p.name}
                  <small>{p.summary}</small>
                </span>
                <span className="r">{cap(p.stage)}</span>
              </Link>
            ))}
          </div>
        </Sheet>
      )}

      {open === 'marketplace' && (
        <Sheet
          area="marketplace"
          title="Marketplace"
          sub="Have, Want, Agree. Blue proposes a pairing; nothing moves until both people say yes."
          onClose={() => show(null)}
        >
          {player ? (
            <>
              <p className="nv-mono nv-h" style={{ marginTop: 0 }}>
                Blue’s pairings for you
              </p>
              {pairs.length ? (
                <div className="nv-rows">
                  {pairs.map((p) => (
                    <Link key={p.match.id} className="nv-row" to="/match">
                      <span className="n">{p.first.charAt(0)}</span>
                      <span>
                        {p.side === 'need'
                          ? `${p.first} has: ${p.theirs.title}`
                          : `${p.first} wants: ${p.theirs.title}`}
                        <small>
                          {p.near ? 'In your pod' : p.hood} · {Math.round(p.match.score * 100)}% fit
                        </small>
                      </span>
                      <span className="r">See</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="nv-p">Nothing new this week. Agreements are kept when the week turns.</p>
              )}
            </>
          ) : (
            <div className="nv-acts" style={{ marginTop: 0, marginBottom: 6 }}>
              <button className="nv-btn is-main" onClick={onGuide}>
                Get pairings of my own
              </button>
            </div>
          )}
          <p className="nv-mono nv-h">Open right now</p>
          <div className="nv-rows">
            {postings.slice(0, 6).map((p) => (
              <div key={p.id} className="nv-row">
                <span>
                  {p.title}
                  <small>{cap(p.category)}</small>
                </span>
                <span className="r">{p.kind === 'offer' ? 'Have' : 'Want'}</span>
              </div>
            ))}
          </div>
          <div className="nv-acts">
            <Link className="nv-btn" to="/exchange">
              Open the whole board
            </Link>
          </div>
        </Sheet>
      )}

      {open === 'focus' && (
        <Sheet
          area="focus"
          title="Focus"
          sub="One thing at a time, on a 90 day cycle: Vision, Build, Test, Launch."
          onClose={() => show(null)}
        >
          <div className="nv-cycle">
            {CYCLE.map((c, i) => (
              <div key={c} className={i === cycleAt ? 'is-on' : ''}>
                {c}
              </div>
            ))}
          </div>
          <p className="nv-mono nv-h">Your next step</p>
          <p className="nv-p">
            {!player
              ? 'Tell Blue what you can give and what you need. That takes three answers.'
              : pairs.length
                ? `Answer ${pairs[0].first}. Blue paired you because ${pairs[0].side === 'need' ? `${pairs[0].first} has what you asked for` : `${pairs[0].first} needs what you offered`}.`
                : 'Give two hours at a hub near you. Hours given there earn Community Credits.'}
          </p>
          <div className="nv-acts" style={{ marginTop: 4 }}>
            {!player ? (
              <button className="nv-btn is-main" onClick={onGuide}>
                Guide me
              </button>
            ) : pairs.length ? (
              <Link className="nv-btn is-main" to="/match">
                See the pairing
              </Link>
            ) : (
              <Link className="nv-btn is-main" to="/places">
                Find a hub
              </Link>
            )}
          </div>
          {player && bp && (
            <>
              <p className="nv-mono nv-h">Where you stand</p>
              <div className="nv-rows">
                <div className="nv-row">
                  <span>Blueprint DNA</span>
                  <span className="r">{bp.roles.join(' · ')}</span>
                </div>
                <div className="nv-row">
                  <span>Community Credits</span>
                  <span className="r">{bp.credits} earned</span>
                </div>
                <div className="nv-row">
                  <span>Agreements made</span>
                  <span className="r">{agreedCount}</span>
                </div>
              </div>
            </>
          )}
        </Sheet>
      )}

      {game && <ValueSplit onClose={() => setGame(false)} onComplete={() => markGame('split')} />}
    </>
  );
}
