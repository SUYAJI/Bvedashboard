// The living world: a canvas night model of Portland that plays the simulation
// week by week from real frames, with a transport, captions, moments and an
// inspection card. Everything drawn comes from the frames' own records.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { World, Id } from '../sim/types.ts';
import type { IndicatorKey } from '../sim/indicators.ts';
import { INDICATOR_LABEL } from '../sim/indicators.ts';
import { weekLabel, seasonName } from '../sim/calendar.ts';
import { cashOf } from '../sim/economy.ts';
import { bal } from '../sim/accounts.ts';
import type { Frames } from './frames.ts';
import { weekBeats, captions, moments as findMoments, type Beat } from './beats.ts';
import { geometryFor } from './geometry.ts';
import { drawGround, drawScene, fitView, hitTest, toPx, type RenderState } from './render.ts';
import { NIGHT } from './palette.ts';
import { cue, useSound } from './audio.ts';
import { BlueOrb } from './BlueOrb.tsx';

export type Selection = { type: 'place' | 'hood' | 'person'; id: Id } | null;

export interface WorldStageProps {
  frames: Frames;
  /** A second run to compare, aligned by week number. */
  ghost?: Frames;
  startIndex?: number;
  autoplay?: boolean;
  /** Seconds per week at 1×. */
  weekSeconds?: number;
  layer?: IndicatorKey;
  className?: string;
  /** Height of the stage area (CSS). */
  height?: string;
  controls?: boolean;
  captionsOn?: boolean;
  /** Called when the week changes (after each week completes or on scrub). */
  onWeek?: (index: number, world: World) => void;
  onSelect?: (sel: Selection, world: World) => void;
  /** Render something over the stage (title card etc.). */
  overlay?: ReactNode;
  loop?: boolean;
  playerId?: Id;
  /** Show the per-place inspector inside the stage. */
  inspector?: boolean;
  /** Pace presets */
  paces?: number[];
  id?: string;
  marks?: Record<Id, number>;
  pulse?: Id[];
  /** Extra content inside the stage frame (readouts). */
  children?: ReactNode;
  /** Called with the hovered place, for linking the table to the map. */
  onHover?: (sel: Selection) => void;
  /** Caption to show when there is nothing to say yet (first frame). */
  idleCaption?: string;
  /** Visible context for the week stamp when a page has its own timeline. */
  timelineLabel?: string;
}

const PACES = [0.5, 1, 2, 4];

export function WorldStage(props: WorldStageProps) {
  const {
    frames,
    ghost,
    startIndex = 0,
    autoplay = false,
    weekSeconds = 4,
    layer = 'coop',
    controls = true,
    captionsOn = true,
    loop = false,
    inspector = true,
  } = props;
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const groundRef = useRef<HTMLCanvasElement | null>(null);
  const groundKey = useRef<string>('');
  const [size, setSize] = useState({ w: 0, h: 0 });
  const reduceMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  // playback clock lives in refs; React state mirrors what the UI shows
  const clock = useRef({
    index: Math.min(startIndex, frames.worlds.length - 1),
    phase: 1,
    playing: autoplay && !reduceMotion,
    pace: 1,
    last: 0,
    t: 0,
  });
  const [index, setIndex] = useState(clock.current.index);
  const [playing, setPlaying] = useState(clock.current.playing);
  const [pace, setPace] = useState(1);
  const [phaseUI, setPhaseUI] = useState(1);
  const [hover, setHover] = useState<Selection>(null);
  const [selected, setSelected] = useState<Selection>(null);
  const [sound, setSoundOn] = useSound();
  const spoken = useRef<Set<string>>(new Set());

  const cur = frames.worlds[index];
  const prev = index > 0 ? frames.worlds[index - 1] : undefined;
  const geometry = useMemo(() => geometryFor(cur), [cur]);
  const beats = useMemo(() => (prev ? weekBeats(prev, cur) : []), [prev, cur]);
  const caps = useMemo(() => captions(beats, 1), [beats]);
  const momentList = useMemo(() => findMoments(frames.worlds), [frames]);
  const ghostWorld = ghost?.worlds.find((w) => w.week === cur.week);

  // keep refs in sync for the draw loop
  const stateRef = useRef({ cur, prev, beats, geometry, hover, selected, ghostWorld, layer });
  stateRef.current = { cur, prev, beats, geometry, hover, selected, ghostWorld, layer };

  // size
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect;
      setSize({ w: Math.round(r.width), h: Math.round(r.height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const goTo = useCallback(
    (i: number, phase = 1) => {
      const c = clock.current;
      c.index = Math.max(0, Math.min(frames.worlds.length - 1, i));
      c.phase = phase;
      setIndex(c.index);
      setPhaseUI(phase);
      spoken.current.clear();
      props.onWeek?.(c.index, frames.worlds[c.index]);
    },
    [frames, props],
  );

  const play = useCallback(
    (on: boolean) => {
      const c = clock.current;
      if (on && frames.worlds.length < 2) return;
      const previousIndex = c.index;
      if (on && c.index >= frames.worlds.length - 1 && c.phase >= 1) {
        c.index = 0;
        c.phase = 0;
        setIndex(0);
      }
      if (on && c.phase >= 1) {
        c.index = Math.min(frames.worlds.length - 1, c.index + 1);
        c.phase = 0;
        setIndex(c.index);
        spoken.current.clear();
      }
      c.playing = on;
      c.last = 0;
      setPlaying(on);
      if (c.index !== previousIndex) propsRef.current.onWeek?.(c.index, frames.worlds[c.index]);
    },
    [frames],
  );

  // Draw only while on screen: two stages on one page should not both burn frames.
  const visible = useRef(true);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([e]) => {
        visible.current = e.isIntersecting;
      },
      { threshold: 0.02 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // the loop
  useEffect(() => {
    let raf = 0;
    const tick = (now: number) => {
      const c = clock.current;
      const canvas = canvasRef.current;
      if (!canvas || size.w === 0) {
        raf = requestAnimationFrame(tick);
        return;
      }
      if (!visible.current && !c.playing) {
        c.last = 0;
        raf = requestAnimationFrame(tick);
        return;
      }
      const dt = c.last ? Math.min(0.1, (now - c.last) / 1000) : 0;
      c.last = now;
      c.t += dt;
      if (c.playing) {
        c.phase += dt / (weekSeconds / c.pace);
        if (c.phase >= 1) {
          c.phase = 1;
          if (c.index < frames.worlds.length - 1) {
            c.index += 1;
            c.phase = 0;
            spoken.current.clear();
            setIndex(c.index);
            props.onWeek?.(c.index, frames.worlds[c.index]);
            if (sound) cue('week');
          } else if (loop) {
            c.index = 0;
            c.phase = 0;
            setIndex(0);
          } else {
            c.playing = false;
            setPlaying(false);
          }
        }
        // throttle UI phase updates
        if (Math.abs(c.phase - phaseUIRef.current) > 0.02) {
          phaseUIRef.current = c.phase;
          setPhaseUI(c.phase);
        }
      }
      // sound cues on important beats
      if (sound && c.playing) {
        for (const b of stateRef.current.beats) {
          if (b.importance >= 2 && c.phase >= b.t0 && !spoken.current.has(b.id)) {
            spoken.current.add(b.id);
            cue(
              b.kind === 'opened' || b.kind === 'emerged'
                ? 'open'
                : b.kind === 'round'
                  ? 'round'
                  : b.kind === 'paused'
                    ? 'pause'
                    : 'note',
            );
          }
        }
      }
      draw(canvas, c.phase, c.t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, weekSeconds, frames, loop, sound]);
  const phaseUIRef = useRef(1);
  const propsRef = useRef(props);
  propsRef.current = props;

  function draw(canvas: HTMLCanvasElement, phase: number, t: number) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const { cur, prev, beats, geometry, hover, selected, ghostWorld, layer } = stateRef.current;
    if (canvas.width !== size.w * dpr || canvas.height !== size.h * dpr) {
      canvas.width = size.w * dpr;
      canvas.height = size.h * dpr;
    }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const v = fitView(size.w, size.h);
    // ground cache
    const key = `${cur.week}|${layer}|${size.w}x${size.h}|${dpr}`;
    if (groundKey.current !== key || !groundRef.current) {
      const gcan = groundRef.current ?? document.createElement('canvas');
      gcan.width = size.w * dpr;
      gcan.height = size.h * dpr;
      const g2 = gcan.getContext('2d')!;
      g2.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawGround(g2, v, cur, geometry, layer);
      groundRef.current = gcan;
      groundKey.current = key;
    }
    ctx.drawImage(groundRef.current, 0, 0, size.w, size.h);
    const rs: RenderState = {
      cur,
      prev,
      beats,
      phase,
      clock: t,
      layer,
      hover,
      selected,
      ghost: ghostWorld,
      reduceMotion,
      playerId: props.playerId,
      marks: propsRef.current.marks,
      pulse: propsRef.current.pulse,
    };
    drawScene(ctx, v, geometry, rs);
  }

  // pointer
  const onMove = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    const v = fitView(size.w, size.h);
    const hit = hitTest(
      v,
      stateRef.current.geometry,
      stateRef.current.cur,
      e.clientX - r.left,
      e.clientY - r.top,
    );
    setHover((h) => {
      if (h?.id === hit?.id && h?.type === hit?.type) return h;
      propsRef.current.onHover?.(hit);
      return hit;
    });
  };
  const onClick = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    const v = fitView(size.w, size.h);
    const hit = hitTest(
      v,
      stateRef.current.geometry,
      stateRef.current.cur,
      e.clientX - r.left,
      e.clientY - r.top,
    );
    const next = hit && selected?.id === hit.id ? null : hit;
    setSelected(next);
    props.onSelect?.(next, stateRef.current.cur);
    if (next && sound) cue('tap');
  };

  // keyboard
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === ' ') {
      e.preventDefault();
      play(!clock.current.playing);
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goTo(clock.current.index + 1);
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo(clock.current.index - 1);
    }
  };

  // caption: the latest caption whose time has come
  const liveCaption = useMemo(() => {
    const p = phaseUI;
    const due = caps.filter((b) => b.t0 <= p + 0.001);
    const best = due.length
      ? due.reduce((a, b) =>
          b.importance > a.importance && b.t0 >= a.t0 - 0.15
            ? b
            : b.t0 > a.t0 && b.importance >= a.importance
              ? b
              : a,
        )
      : undefined;
    return best;
  }, [caps, phaseUI]);

  const v = fitView(size.w, size.h);
  const hoodLabels =
    size.w > 0
      ? cur.neighborhoods.map((n) => {
          const [x, y] = toPx(v, geometry.hoodCentre[n.id] ?? [n.x, n.y]);
          return { id: n.id, name: n.name, x, y };
        })
      : [];
  const total = frames.worlds.length - 1;
  const progress = total > 0 ? (index - 1 + phaseUI) / total : 1;

  return (
    <div className={`stage ${props.className ?? ''}`} id={props.id}>
      <div
        ref={wrapRef}
        className="stage-canvas"
        style={{ height: props.height ?? 'clamp(360px, 62vh, 760px)' }}
        tabIndex={0}
        onKeyDown={onKey}
        role="img"
        aria-label={`Simulated Portland, week ${cur.week + 1}, ${weekLabel(cur.week)}. ${cur.projects.filter((p) => p.stage === 'operating').length} places running.`}
      >
        <canvas
          ref={canvasRef}
          style={{ width: size.w, height: size.h, display: 'block' }}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
          onPointerUp={onClick}
        />
        {/* neighborhood labels */}
        {hoodLabels.map((l) => (
          <span
            key={l.id}
            className={`stage-hood ${hover?.id === l.id || selected?.id === l.id ? 'is-hot' : ''}`}
            style={{ left: l.x, top: l.y }}
          >
            {l.name}
          </span>
        ))}
        {/* place name on hover */}
        {hover?.type === 'place' &&
          (() => {
            const pos = geometry.placePos[hover.id];
            if (!pos) return null;
            const [x, y] = toPx(v, pos);
            const p = cur.projects.find((q) => q.id === hover.id);
            return (
              <span className="stage-tip" style={{ left: x, top: y - 3.2 * v.scale }}>
                {p?.name}
              </span>
            );
          })()}
        {/* week stamp */}
        <div className="stage-stamp">
          {props.timelineLabel && <div className="eyebrow-night mb-1">{props.timelineLabel}</div>}
          <div className="stage-stamp-week">Week {cur.week + 1}</div>
          <div className="stage-stamp-date">
            {weekLabel(cur.week)} · {seasonName(cur.week)}
          </div>
        </div>
        {/* caption */}
        {captionsOn && (
          <div className="stage-caption" aria-live="polite">
            <BlueOrb size={28} speaking={!!liveCaption && playing} />
            <span className="stage-caption-text">
              {liveCaption?.text ??
                (index === 0
                  ? (props.idleCaption ?? 'The city before anything has happened. Press play.')
                  : playing
                    ? ''
                    : 'Paused. Step with ← → or press play.')}
            </span>
          </div>
        )}
        {/* ghost legend */}
        {ghostWorld && (
          <div className="stage-legend">
            <i style={{ borderColor: NIGHT.ghost }} /> outer ring: {ghost?.label}
          </div>
        )}
        {props.children}
        {props.overlay}
        {inspector && selected && (
          <Inspector
            sel={selected}
            world={cur}
            prev={prev}
            beats={beats}
            ghost={ghostWorld}
            onClose={() => setSelected(null)}
          />
        )}
      </div>

      {controls && (
        <div className="stage-transport">
          <button
            className="stage-play"
            onClick={() => play(!playing)}
            disabled={total === 0}
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? (
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <rect x="3" y="2" width="4.5" height="14" rx="1" fill="currentColor" />
                <rect x="10.5" y="2" width="4.5" height="14" rx="1" fill="currentColor" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <path d="M4 2.5v13l11-6.5z" fill="currentColor" />
              </svg>
            )}
          </button>
          <button
            className="stage-step"
            onClick={() => goTo(index - 1)}
            aria-label="Previous week"
            disabled={index <= 0}
          >
            ‹
          </button>
          <button
            className="stage-step"
            onClick={() => goTo(index + 1)}
            aria-label="Next week"
            disabled={index >= total}
          >
            ›
          </button>
          <div className="stage-scrub" role="group" aria-label="Weeks">
            <input
              type="range"
              min={0}
              max={total}
              step={1}
              value={index}
              onChange={(e) => {
                play(false);
                goTo(Number(e.target.value));
              }}
              aria-label="Week"
            />
            <div
              className="stage-scrub-fill"
              style={{ width: `${Math.max(0, Math.min(1, progress)) * 100}%` }}
            />
            {momentList.map((m) => {
              const i = frames.worlds.findIndex((w) => w.week === m.week);
              return (
                <button
                  key={m.beat.id}
                  className="stage-moment"
                  style={{ left: `${(i / total) * 100}%` }}
                  title={`Week ${m.week + 1}: ${m.beat.text}`}
                  aria-label={`Jump to week ${m.week + 1}: ${m.beat.text}`}
                  onClick={() => {
                    play(false);
                    goTo(i, 1);
                  }}
                />
              );
            })}
          </div>
          <div className="stage-pace" role="radiogroup" aria-label="Pace">
            {(props.paces ?? PACES).map((p) => (
              <button
                key={p}
                role="radio"
                aria-checked={pace === p}
                className={pace === p ? 'is-on' : ''}
                onClick={() => {
                  clock.current.pace = p;
                  setPace(p);
                }}
              >
                {p}×
              </button>
            ))}
          </div>
          <button
            className={`stage-sound ${sound ? 'is-on' : ''}`}
            onClick={() => setSoundOn(!sound)}
            aria-pressed={sound}
            aria-label={sound ? 'Sound on' : 'Sound off'}
            title="Soft sound cues on important moments"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M2 6h3l4-3v10l-4-3H2z" fill="currentColor" />
              {sound && (
                <path
                  d="M11 5.5a3.5 3.5 0 010 5M12.5 3.5a6 6 0 010 9"
                  stroke="currentColor"
                  fill="none"
                  strokeWidth="1.2"
                />
              )}
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}

function Inspector({
  sel,
  world,
  prev,
  beats,
  ghost,
  onClose,
}: {
  sel: NonNullable<Selection>;
  world: World;
  prev?: World;
  beats: Beat[];
  ghost?: World;
  onClose: () => void;
}) {
  if (sel.type === 'hood') {
    const n = world.neighborhoods.find((x) => x.id === sel.id);
    const snap = world.history[world.history.length - 1]?.hoods[sel.id];
    const before = prev?.history[prev.history.length - 1]?.hoods[sel.id];
    if (!n || !snap) return null;
    const keys: IndicatorKey[] = ['coop', 'food', 'housing', 'repair', 'care', 'participation', 'trust'];
    const people = world.people.filter((p) => p.neighborhoodId === n.id).length;
    const places = world.projects.filter((p) => p.neighborhoodId === n.id);
    return (
      <aside className="stage-inspect" aria-label={`${n.name}`}>
        <button className="stage-inspect-close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <div className="eyebrow-night">
          {n.quadrant} Portland · {people} people · {places.length} places
        </div>
        <h3>{n.name}</h3>
        <ul className="stage-ind">
          {keys.map((k) => {
            const vNow = snap[k] ?? 0;
            const d = before ? vNow - (before[k] ?? 0) : 0;
            return (
              <li key={k}>
                <span>{INDICATOR_LABEL[k]}</span>
                <i>
                  <b style={{ width: `${Math.round(vNow * 100)}%` }} />
                </i>
                <span className="num">
                  {Math.round(vNow * 100)}%
                  {Math.abs(d) >= 0.005 && (
                    <small className={d > 0 ? 'up' : 'down'}>
                      {' '}
                      {d > 0 ? '+' : ''}
                      {Math.round(d * 100)}
                    </small>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="stage-inspect-note">
          Indicators, not measurements of people’s lives.{' '}
          <Link to="/inside#rules">How they are computed</Link>.
        </p>
      </aside>
    );
  }
  const p = world.projects.find((x) => x.id === sel.id);
  if (!p) return null;
  const o = p.output[p.output.length - 1];
  const ran = o && o.week === world.week;
  const mine = beats.filter((b) => b.to === p.id || b.from === p.id);
  const hoursIn = Math.round(
    mine.filter((b) => b.kind === 'hours' && b.from).reduce((s, b) => s + (b.qty ?? 0), 0),
  );
  const goodsIn = mine.filter(
    (b) =>
      (b.kind === 'dispatch' || b.kind === 'deposit' || b.kind === 'harvest' || b.kind === 'gift') &&
      b.to === p.id,
  );
  const moneyIn = Math.round(
    mine
      .filter((b) => ['income', 'sponsor', 'allocation', 'pledge', 'match'].includes(b.kind) && b.to === p.id)
      .reduce((s, b) => s + (b.qty ?? 0), 0),
  );
  const moneyOut = Math.round(
    mine
      .filter((b) => ['upkeep', 'repair', 'surplus', 'purchase'].includes(b.kind) && b.from === p.id)
      .reduce((s, b) => s + (b.qty ?? 0), 0),
  );
  const creditsOut = Math.round(
    mine.filter((b) => b.kind === 'credits' && b.from === p.id).reduce((s, b) => s + (b.qty ?? 0), 0),
  );
  const joined = mine.filter((b) => b.kind === 'join').length;
  const left = mine.filter((b) => b.kind === 'leave').length;
  const gp = ghost?.projects.find((x) => x.id === p.id);
  const go = gp?.output[gp.output.length - 1];
  return (
    <aside className="stage-inspect" aria-label={p.name}>
      <button className="stage-inspect-close" onClick={onClose} aria-label="Close">
        ×
      </button>
      <div className="eyebrow-night">
        {p.stage === 'operating'
          ? 'Running'
          : p.stage === 'paused'
            ? 'Paused'
            : p.stage === 'building'
              ? 'Being built'
              : 'Complete'}{' '}
        · {world.neighborhoods.find((n) => n.id === p.neighborhoodId)?.name}
      </div>
      <h3>{p.name}</h3>
      {p.stage === 'operating' || p.stage === 'paused' ? (
        <div className="stage-inspect-big">
          <span className="num">{ran ? o.amount : 0}</span>{' '}
          <span>
            {p.operation.unit} this week
            {ran && o.fraction < 1 && o.bottleneck ? `, held back by ${o.bottleneck.toLowerCase()}` : ''}
          </span>
        </div>
      ) : p.stage === 'building' ? (
        <div className="stage-inspect-big">
          <span className="num">{Math.round(p.phases.filter((x) => x.status === 'done').length)}</span>{' '}
          <span>
            of {p.phases.length} stages done · {p.phases.find((x) => x.status === 'open')?.label ?? ''}
          </span>
        </div>
      ) : null}
      <dl className="stage-kv">
        <div>
          <dt>Hours in</dt>
          <dd className="num">{hoursIn}</dd>
        </div>
        <div>
          <dt>Credits paid</dt>
          <dd className="num">{creditsOut}</dd>
        </div>
        <div>
          <dt>Money in / out</dt>
          <dd className="num">
            ${moneyIn} / ${moneyOut}
          </dd>
        </div>
        <div>
          <dt>Cash</dt>
          <dd className="num">${Math.round(cashOf(world, p))}</dd>
        </div>
        {p.operation.repairCost > 0 && (
          <div>
            <dt>Condition</dt>
            <dd className="num">{Math.round(p.condition * 100)}%</dd>
          </div>
        )}
        {goodsIn.length > 0 && (
          <div>
            <dt>Goods in</dt>
            <dd>{goodsIn.map((b) => `${b.qty} ${b.item ?? ''}`).join(', ')}</dd>
          </div>
        )}
        {joined || left ? (
          <div>
            <dt>Crew</dt>
            <dd>
              {joined ? `+${joined}` : ''}
              {joined && left ? ' ' : ''}
              {left ? `−${left}` : ''}
            </dd>
          </div>
        ) : null}
        {gp && (
          <div>
            <dt>In {ghost ? 'the other future' : ''}</dt>
            <dd>
              {gp.stage === 'operating'
                ? `${go && go.week === gp.output[gp.output.length - 1]?.week ? go.amount : 0} ${gp.operation.unit}`
                : gp.stage}
            </dd>
          </div>
        )}
      </dl>
      <div className="stage-inspect-links">
        <Link to={`/places/${p.spaceId}`}>Open the place</Link>
        <Link to="/inside#trace">Trace a week</Link>
      </div>
    </aside>
  );
}

export function fundBalance(w: World) {
  return Math.round(bal(w, 'money', 'org-coop-fund'));
}
