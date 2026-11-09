// Act II: the winter round, played on the table.
//
// The Cooperation Fund's spendable money is a tray of $10 chips. You pour them
// onto requests by pressing and holding; a dial sets the reserve the fund keeps
// back; three breakers switch the institutions on and off. "Run" clones the
// scenario world and runs the real weekly tick twelve times for your draft and
// again for the panel's, then plays both on the stage, your future in light,
// the panel's as the outer ring. Nothing here is precomputed or invented: the
// requests, the panel's draft and every consequence come from the simulation.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { scenarioWorld } from '../sim/scenarios.ts';
import { currentRound, fundAvailable, panelDraft, membersDraft } from '../sim/fund.ts';
import { preset, PRESETS, type Lines } from '../sim/drafts.ts';
import { explain, runFuture, type FutureResult, type FutureSpec } from '../sim/futures.ts';
import { weekLabel, seasonName, harvestFactor } from '../sim/calendar.ts';
import type { World, Policy, FundProposal, Id } from '../sim/types.ts';
import { futureFrames, type Frames } from './frames.ts';
import { WorldStage, type Selection } from './WorldStage.tsx';
import { BlueOrb } from './BlueOrb.tsx';
import { cue } from './audio.ts';
import { NIGHT } from './palette.ts';

const HORIZON = 12;
const CHIP = 10;
const money = (x: number) => `$${Math.round(x).toLocaleString()}`;
const HANDS = PRESETS.map((p) => (p.id === 'panel' ? { ...p, label: 'Like the panel', what: 'What seven members drawn by lot would do with today’s requests: most value to them per dollar. The real panel decides in week 12 with the state of that week.' } : p));

type Inst = 'storehouse' | 'fund' | 'credits';
const BREAKERS: Array<{ id: Inst; label: string; what: string }> = [
  { id: 'storehouse', label: 'The Storehouse', what: 'Buys produce in bulk and dispatches boxes to the kitchens.' },
  { id: 'fund', label: 'Cooperation Fund', what: 'Pools dues and decides monthly rounds. Off, and this round is never paid.' },
  { id: 'credits', label: 'Community Credits', what: 'One credit an hour for crew time; fades above twelve.' },
];

interface Key { lines: Lines; reserve: number; inst: Record<Inst, boolean> }
const keyOf = (k: Key) => `${Object.entries(k.lines).filter(([, v]) => v > 0).sort().map(([a, b]) => `${a}:${b}`).join(',')}|${k.reserve}|${k.inst.storehouse ? 1 : 0}${k.inst.fund ? 1 : 0}${k.inst.credits ? 1 : 0}`;
const total = (l: Lines) => Object.values(l).reduce((a, b) => a + b, 0);
const sameLines = (a: Lines, b: Lines) => keyOf({ lines: a, reserve: 0, inst: { storehouse: true, fund: true, credits: true } }) === keyOf({ lines: b, reserve: 0, inst: { storehouse: true, fund: true, credits: true } });

function specFor(k: Key, label: string, panelLike: boolean): FutureSpec {
  const policy: Partial<Policy> = { reserveFloor: k.reserve, storehouse: k.inst.storehouse, fund: k.inst.fund, credits: k.inst.credits };
  if (panelLike) return { id: keyOf(k), label, kind: 'panel', policy, color: NIGHT.ghost };
  return { id: keyOf(k), label, kind: 'draft', draft: { ...k.lines }, policy, color: NIGHT.lantern };
}

const yieldFrame = () => new Promise<void>((r) => setTimeout(r, 0));

/** One flying chip, drawn on the table's overlay canvas. */
interface Fly { x0: number; y0: number; x1: number; y1: number; t0: number; dur: number; back: boolean }

export function Round({ id = 'round' }: { id?: string }) {
  const w = useMemo(() => scenarioWorld('winter-round')!, []);
  const round = currentRound(w)!;
  const fund = fundAvailable(w);
  const props = round.proposals;
  const placeOf = (p: FundProposal) => w.projects.find((x) => x.id === p.projectId);

  const [reserve, setReserve] = useState<number>(w.policy.reserveFloor);
  const [inst, setInst] = useState<Record<Inst, boolean>>({ storehouse: true, fund: true, credits: true });
  // The fund keeps collecting dues until the decision in week 12, so the money on
  // the table is what it will hold then. That is found by running the weeks
  // between now and the decision; it does not depend on the draft.
  const atDecision = useMemo(() => {
    const r = runFuture(w, specFor({ lines: {}, reserve, inst }, 'probe', true), round.decidesWeek - w.week).rounds[0];
    return r?.available ?? fund.balance;
  }, [w, round, reserve, inst, fund.balance]);
  const spendable = Math.max(0, atDecision - Math.round(atDecision * reserve));
  const panel = useMemo(() => panelDraft(w, round, spendable), [w, round, spendable]);
  const members = useMemo(() => membersDraft(w, round, spendable), [w, round, spendable]);
  const [lines, setLines] = useState<Lines>({});
  const allotted = total(lines);
  const left = spendable - allotted;
  const [hot, setHot] = useState<Id | null>(null);
  const [hand, setHand] = useState<string>('yours');

  // When the reserve changes, the tray shrinks or grows: trim lines that no longer fit.
  useEffect(() => {
    setLines((l) => {
      let over = total(l) - spendable;
      if (over <= 0) return l;
      const next = { ...l };
      for (const [k, v] of Object.entries(next).sort((a, b) => b[1] - a[1])) {
        if (over <= 0) break;
        const take = Math.min(v, Math.ceil(over / CHIP) * CHIP);
        next[k] = v - take; over -= take;
      }
      return next;
    });
  }, [spendable]);

  // --- the table's chip flights ---
  const tableRef = useRef<HTMLDivElement>(null);
  const flyCanvas = useRef<HTMLCanvasElement>(null);
  const flies = useRef<Fly[]>([]);
  const trayRef = useRef<HTMLDivElement>(null);
  const bowlRefs = useRef<Record<Id, HTMLButtonElement | null>>({});
  const raf = useRef(0);
  const reduceMotion = useMemo(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, []);

  const tick = useCallback(() => {
    const c = flyCanvas.current, table = tableRef.current;
    if (!c || !table) return;
    const r = table.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(r.width * dpr) || c.height !== Math.round(r.height * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
    const ctx = c.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, r.width, r.height);
    const now = performance.now();
    flies.current = flies.current.filter((f) => now - f.t0 < f.dur);
    for (const f of flies.current) {
      const k = (now - f.t0) / f.dur;
      const e = 1 - Math.pow(1 - k, 3);
      const x = f.x0 + (f.x1 - f.x0) * e;
      const lift = Math.sin(k * Math.PI) * 42;
      const y = f.y0 + (f.y1 - f.y0) * e - lift;
      ctx.fillStyle = f.back ? 'rgba(227, 212, 155, 0.55)' : NIGHT.money;
      ctx.beginPath(); ctx.ellipse(x, y, 9, 5.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1; ctx.stroke();
    }
    if (flies.current.length) raf.current = requestAnimationFrame(tick); else raf.current = 0;
  }, []);

  const fly = useCallback((toId: Id, back: boolean) => {
    if (reduceMotion) return;
    const table = tableRef.current, tray = trayRef.current, bowl = bowlRefs.current[toId];
    if (!table || !tray || !bowl) return;
    const tr = table.getBoundingClientRect(), a = tray.getBoundingClientRect(), b = bowl.getBoundingClientRect();
    const from = [a.left - tr.left + a.width * (0.3 + Math.random() * 0.4), a.top - tr.top + a.height * 0.5];
    const to = [b.left - tr.left + b.width * 0.5, b.top - tr.top + b.height * 0.36];
    flies.current.push(back ? { x0: to[0], y0: to[1], x1: from[0], y1: from[1], t0: performance.now(), dur: 420, back } : { x0: from[0], y0: from[1], x1: to[0], y1: to[1], t0: performance.now(), dur: 380, back });
    if (!raf.current) raf.current = requestAnimationFrame(tick);
  }, [reduceMotion, tick]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // --- pouring ---
  const stateRef = useRef({ lines, spendable, props });
  stateRef.current = { lines, spendable, props };
  const pour = useCallback((pid: Id, dir: 1 | -1): boolean => {
    const { lines, spendable, props } = stateRef.current;
    const p = props.find((x) => x.id === pid)!;
    const cur = lines[pid] ?? 0;
    const left = spendable - total(lines);
    if (dir > 0 && (left < CHIP || cur >= p.amount)) return false;
    if (dir < 0 && cur <= 0) return false;
    setLines({ ...lines, [pid]: cur + dir * CHIP });
    setHand('yours');
    fly(pid, dir < 0);
    cue('pour');
    return true;
  }, [fly]);

  const hold = useRef<{ timer: number; n: number } | null>(null);
  const startHold = (pid: Id, dir: 1 | -1) => (e: React.PointerEvent) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    stopHold();
    if (!pour(pid, dir)) return;
    const step = () => {
      const h = hold.current; if (!h) return;
      h.n++;
      if (!pour(pid, dir)) { stopHold(); return; }
      const delay = Math.max(45, 170 - h.n * 14);
      h.timer = window.setTimeout(step, delay);
    };
    hold.current = { timer: window.setTimeout(step, 320), n: 0 };
  };
  const stopHold = () => { if (hold.current) { clearTimeout(hold.current.timer); hold.current = null; } };
  useEffect(() => { const up = () => stopHold(); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); return () => { window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); }; }, []);

  // --- hands (presets) ---
  const dealTimer = useRef(0);
  const deal = (kind: string) => {
    const target = preset(kind, props, spendable, panel, members);
    setHand(kind);
    cue('tap');
    clearInterval(dealTimer.current);
    if (reduceMotion) { setLines(target); return; }
    // move chips a few at a time so the table visibly re-deals
    dealTimer.current = window.setInterval(() => {
      const l = stateRef.current.lines;
      let moved = false;
      const next = { ...l };
      // first take back what's over, then pour what's missing
      for (const p of props) {
        const have = next[p.id] ?? 0, want = target[p.id] ?? 0;
        if (have > want) { next[p.id] = have - CHIP * Math.min(3, (have - want) / CHIP); fly(p.id, true); moved = true; }
      }
      if (!moved) for (const p of props) {
        const have = next[p.id] ?? 0, want = target[p.id] ?? 0;
        if (have < want) { next[p.id] = have + CHIP * Math.min(3, (want - have) / CHIP); fly(p.id, false); moved = true; }
      }
      if (!moved) { clearInterval(dealTimer.current); return; }
      setLines(next);
      cue('pour');
    }, 70);
  };
  useEffect(() => () => clearInterval(dealTimer.current), []);

  // --- running ---
  const [runs, setRuns] = useState<Record<string, { frames: Frames; result: FutureResult }>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [mineKey, setMineKey] = useState<string | null>(null);
  const [baseKey, setBaseKey] = useState<string | null>(null);
  const [playIndex, setPlayIndex] = useState(0);
  const [compared, setCompared] = useState<Array<{ key: string; label: string }> | null>(null);
  const runsRef = useRef(runs); runsRef.current = runs;

  const baseOf = (): Key => ({ lines: {}, reserve: w.policy.reserveFloor, inst: { storehouse: true, fund: true, credits: true } });
  const ensure = async (k: Key, label: string, panelLike: boolean) => {
    const id = panelLike ? `panel|${keyOf(k)}` : keyOf(k);
    if (runsRef.current[id]) return id;
    await yieldFrame();
    const r = futureFrames(w, specFor(k, label, panelLike), HORIZON);
    runsRef.current = { ...runsRef.current, [id]: r };
    setRuns(runsRef.current);
    return id;
  };

  const myKey: Key = { lines, reserve, inst };
  const myLabel = hand === 'yours' ? (allotted === 0 ? 'Nothing allotted' : 'Your draft') : (HANDS.find((h) => h.id === hand)?.label ?? 'Your draft');
  const run = async () => {
    setBusy('Running twelve weeks, twice');
    cue('run');
    const b = await ensure(baseOf(), 'The panel’s draft', true);
    const m = await ensure(myKey, myLabel, false);
    setBaseKey(b); setMineKey(m); setPlayIndex(0); setBusy(null);
    document.getElementById(`${id}-stage`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const compareAll = async () => {
    setBusy(`Running ${HANDS.length} futures`);
    const out: Array<{ key: string; label: string }> = [];
    for (const h of HANDS) {
      const k: Key = { lines: preset(h.id, props, spendable, panel, members), reserve, inst };
      const key = await ensure(k, h.label, false);
      out.push({ key, label: h.label });
      setCompared(out.slice());
    }
    setBusy(null);
  };

  const mine = mineKey ? runs[mineKey] : undefined;
  const base = baseKey ? runs[baseKey] : undefined;
  const idle = !mine;
  const why = useMemo(() => (mine && base ? explain(mine.result, base.result, w) : []), [mine, base, w]);
  // Lines paid below what was poured: a build stage that needed less by the decision.
  const trimmed = useMemo(() => {
    const r = mine?.result.rounds[0]; const d = mine?.result.spec.draft; if (!r || !d) return [];
    return Object.entries(d).filter(([k, v]) => (r.allocations?.[k] ?? 0) < v).map(([k, v]) => { const p = props.find((x) => x.id === k)!; return { name: placeOf(p)?.name ?? k, poured: v, paid: r.allocations?.[k] ?? 0 }; });
  }, [mine, props]);
  const sameAsPanel = sameLines(lines, panel) && reserve === w.policy.reserveFloor && inst.storehouse && inst.fund && inst.credits;

  // marks: funded share per place
  const marks = useMemo(() => {
    const m: Record<Id, number> = {};
    for (const p of props) m[p.projectId] = Math.max(m[p.projectId] ?? 0, (lines[p.id] ?? 0) / p.amount);
    return m;
  }, [props, lines]);
  const hotPlace = hot ? props.find((p) => p.id === hot)?.projectId : undefined;

  // the stage's frames: the week-9 city while deciding, the two futures once run
  const idleFrames = useMemo<Frames>(() => ({ worlds: [w], label: 'Now' }), [w]);
  const stageKey = mineKey ?? 'idle';

  // readout from the series up to the played week
  const upTo = (r: FutureResult | undefined, i: number) => {
    if (!r) return null;
    const s = r.series.slice(0, Math.max(0, i));
    const last = s[s.length - 1];
    return { meals: s.reduce((a, x) => a + x.meals, 0), rooms: s.reduce((a, x) => a + x.rooms, 0), running: last?.running ?? 0, paused: last?.paused ?? 0, fund: last?.fund ?? fund.balance, needs: last?.needsMet ?? 0 };
  };
  const rm = upTo(mine?.result, playIndex), rb = upTo(base?.result, playIndex);

  const asks = props.reduce((s, p) => s + p.amount, 0);

  return (
    <section className="round" id={id} aria-labelledby={`${id}-title`}>
      <header className="round-head">
        <div className="eyebrow-night">Act II · the winter round · seed {w.seed}, {weekLabel(w.week)}</div>
        <h2 id={`${id}-title`}>{props.length} requests. {money(spendable)} to give. <span>Your hand.</span></h2>
        <p>
          It is week {w.week + 1}, {seasonName(w.week + 1)} setting in; next week the gardens give {Math.round(harvestFactor(w.week + 1) * 100)}% of a full harvest. The Cooperation Fund holds {money(fund.balance)} today and, with dues still arriving, {money(atDecision)} when it decides at the end of week {round.decidesWeek + 1}; it keeps {Math.round(reserve * 100)}% back. The requests ask for {money(asks)} between them, each written from the place's own state. Pour, dial, switch, then run the real twelve weeks and watch what follows.
        </p>
      </header>

      <div id={`${id}-stage`} className="round-stage">
        <WorldStage
          key={stageKey}
          frames={mine ? mine.frames : idleFrames}
          ghost={mine && base && mineKey !== baseKey ? base.frames : undefined}
          autoplay={!!mine}
          weekSeconds={3.2}
          height="clamp(380px, 62vh, 700px)"
          controls={!!mine}
          captionsOn
          marks={idle ? marks : undefined}
          pulse={hotPlace ? [hotPlace] : undefined}
          onWeek={(i) => setPlayIndex(i)}
          onHover={(s: Selection) => { if (s?.type === 'place') { const p = props.find((x) => x.projectId === s.id); setHot(p?.id ?? null); } else setHot(null); }}
          loop={false}
          idleCaption={mine ? undefined : `Week ${w.week + 1}. The winter round is open; ${props.length} places are asking. The rings show how much of each request you have met.`}
        >
          {idle && <div className="stage-note">Requests sit as open rings. They fill as you pour.</div>}
        </WorldStage>
        {mine && rm && (
            <div className="readout" aria-live="polite">
              <div className="readout-head"><span style={{ color: NIGHT.lantern }}>{mine.result.spec.label}</span>{rb && mineKey !== baseKey && <span style={{ color: NIGHT.ghost }}>panel’s draft</span>}</div>
              <Dial label="Meals shared" a={rm.meals} b={rb?.meals} two={mineKey !== baseKey} />
              <Dial label="Room-weeks" a={rm.rooms} b={rb?.rooms} two={mineKey !== baseKey} />
              <Dial label="Places running" a={rm.running} b={rb?.running} two={mineKey !== baseKey} />
              <Dial label="Fund balance" a={rm.fund} b={rb?.fund} two={mineKey !== baseKey} money />
              <div className="readout-foot">{playIndex === 0 ? 'before the round' : `after ${playIndex} ${playIndex === 1 ? 'week' : 'weeks'}`}</div>
            </div>
          )}
      </div>

      <div className="table" ref={tableRef}>
        <canvas ref={flyCanvas} className="table-fly" aria-hidden />

        <div className="table-main">
          <div className="bowls">
            {props.map((p) => {
              const pj = placeOf(p);
              const have = lines[p.id] ?? 0;
              const share = have / p.amount;
              const name = p.kind === 'match' ? 'Matching pledges' : p.kind === 'winter-food' ? 'Winter produce' : pj?.name ?? p.projectId;
              return (
                <div key={p.id} className={`bowl ${hot === p.id ? 'is-hot' : ''} ${share >= 1 ? 'is-full' : ''}`} onPointerEnter={() => setHot(p.id)} onPointerLeave={() => setHot((h) => (h === p.id ? null : h))}>
                  <button
                    ref={(el) => { bowlRefs.current[p.id] = el; }}
                    className="bowl-cup"
                    onPointerDown={startHold(p.id, 1)}
                    onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === '+' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pour(p.id, 1); } if (e.key === 'ArrowDown' || e.key === '-') { e.preventDefault(); pour(p.id, -1); } }}
                    aria-label={`${name}: ${money(have)} of ${money(p.amount)}. Press and hold to pour; arrow keys change by ten dollars.`}
                    title="Press and hold to pour"
                  >
                    <svg viewBox="0 0 100 100" aria-hidden>
                      <circle cx="50" cy="50" r="42" className="bowl-ring" />
                      <circle cx="50" cy="50" r="42" className="bowl-fill" style={{ strokeDasharray: `${2 * Math.PI * 42}`, strokeDashoffset: `${2 * Math.PI * 42 * (1 - Math.min(1, share))}` }} />
                      {Array.from({ length: Math.min(40, have / CHIP) }, (_, i) => {
                        const col = i % 8, row = Math.floor(i / 8);
                        return <ellipse key={i} cx={22 + col * 8} cy={74 - row * 5.5} rx="5.2" ry="3.1" className="bowl-chip" />;
                      })}
                    </svg>
                    <span className="bowl-amt">{money(have)}</span>
                    <span className="bowl-ask">of {money(p.amount)}</span>
                  </button>
                  <button className="bowl-back" onPointerDown={startHold(p.id, -1)} aria-label={`Take back from ${name}`} title="Hold to take back" disabled={have <= 0}>↩</button>
                  <div className="bowl-name">{name}</div>
                  <div className="bowl-kind">{p.kind === 'operate' ? 'running costs' : p.kind === 'build' ? 'a stage of a build' : p.kind === 'winter-food' ? 'produce for the kitchens' : p.kind === 'match' ? 'pledge matching' : p.kind}{p.essential && <em> · essential</em>}</div>
                  <div className="bowl-basis">{p.basis}</div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="table-side">
          <div className="tray" ref={trayRef} aria-live="polite">
            <div className="tray-label">Unallotted</div>
            <div className="tray-amt">{money(Math.max(0, left))}</div>
            <div className="tray-chips" aria-hidden>
              {Array.from({ length: Math.min(180, Math.max(0, left) / CHIP) }, (_, i) => <i key={i} style={{ left: `${(i % 15) * 6.6}%`, bottom: `${Math.floor(i / 15) * 6}px` }} />)}
            </div>
            <div className="tray-vault">{money(atDecision)} at the decision · {money(atDecision - spendable)} kept back</div>
          </div>

          <Knob value={reserve} onChange={(v) => { setReserve(v); cue('tap'); }} />

          <div className="breakers" role="group" aria-label="Institutions">
            {BREAKERS.map((b) => (
              <button key={b.id} className={`breaker ${inst[b.id] ? 'is-on' : ''}`} aria-pressed={inst[b.id]} onClick={() => { setInst((s) => ({ ...s, [b.id]: !s[b.id] })); cue(inst[b.id] ? 'pause' : 'tap'); }} title={b.what}>
                <span className="breaker-switch"><i /></span>
                <span className="breaker-label">{b.label}<small>{inst[b.id] ? 'on' : 'off'}</small></span>
              </button>
            ))}
          </div>

          <div className="hands" role="group" aria-label="Deal a hand">
            <div className="hands-label">Deal a hand</div>
            {HANDS.map((h) => (
              <button key={h.id} className={`hand ${hand === h.id ? 'is-on' : ''}`} onClick={() => deal(h.id)} title={h.what}>{h.label}</button>
            ))}
          </div>

          <button className="run" onClick={run} disabled={!!busy}>
            <span>{busy ?? 'Run twelve weeks'}</span>
            <small>{sameAsPanel ? 'your draft matches the panel’s' : 'yours against the panel’s, same dice'}</small>
          </button>
          {!inst.fund && <p className="table-warn">With the fund switched off, the round is never decided and nothing you pour is paid. The run shows what the network does on dues and credits alone.</p>}
        </aside>
      </div>

      {mine && base && (
        <div className="aftermath">
          <div className="aftermath-why">
            <div className="why-head"><BlueOrb size={34} speaking /> <div><div className="eyebrow-night">Blue reads the two futures</div><h3>Why they differ</h3></div></div>
            {mineKey === baseKey ? (
              <p>Your draft is the panel's draft, so there is one future here. Change a line and run again to see a second one.</p>
            ) : (
              <>
                {trimmed.length > 0 && <p className="why-note">{trimmed.map((t) => `${t.name} was paid ${money(t.paid)} of the ${money(t.poured)} you poured: by the decision in week ${round.decidesWeek + 1}, that was all the stage still needed.`).join(' ')} The rest stayed in the fund.</p>}
                <ol className="why-list">{why.map((t, i) => <li key={i}>{t}</li>)}</ol>
              </>
            )}
            <p className="why-foot">
              Every line above is read from the two runs' records. <Link to="/inside/demo">The same decision as a step-by-step table</Link>, <Link to="/inside#trace">trace a week yourself</Link>, or <Link to="/economy/futures">take a draft into the futures lab</Link>.
            </p>
          </div>
          <div className="aftermath-compare">
            <div className="eyebrow-night">Every hand, same dice</div>
            {!compared ? (
              <button className="btn-light" onClick={compareAll} disabled={!!busy}>{busy ?? `Run all ${HANDS.length} hands`}</button>
            ) : (
              <Ladder rows={[{ key: mineKey!, label: mine.result.spec.label.startsWith('Your') || mine.result.spec.label.startsWith('Nothing') ? mine.result.spec.label : `${mine.result.spec.label} (yours)` }, ...compared.filter((c) => c.key !== mineKey)]} runs={runs} onPick={(k) => { setBaseKey(k); setPlayIndex(0); }} baseKey={baseKey!} />
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function Dial({ label, a, b, two, money: isMoney }: { label: string; a: number; b?: number; two: boolean; money?: boolean }) {
  const f = (x: number) => (isMoney ? money(x) : Math.round(x).toLocaleString());
  const d = two && b !== undefined ? a - b : 0;
  return (
    <div className="readout-row">
      <span className="readout-label">{label}</span>
      <span className="readout-a">{f(a)}</span>
      {two && b !== undefined && <span className={`readout-d ${d > 0 ? 'up' : d < 0 ? 'down' : ''}`}>{d === 0 ? '=' : `${d > 0 ? '+' : '−'}${f(Math.abs(d))}`}</span>}
    </div>
  );
}

/** A rotary knob for the reserve floor: 0 to 50% in steps of 5. Drag around it or use the arrow keys. */
function Knob({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef(false);
  const steps = 10; // 0..50%
  const idx = Math.round(value * 100 / 5);
  const ang = -135 + (idx / steps) * 270;
  const set = (i: number) => { const v = Math.max(0, Math.min(steps, i)) * 5 / 100; if (v !== value) onChange(v); };
  const fromPointer = (e: PointerEvent | React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    let a = (Math.atan2(dy, dx) * 180) / Math.PI + 90; // 0 at top
    if (a > 180) a -= 360;
    a = Math.max(-135, Math.min(135, a));
    set(Math.round(((a + 135) / 270) * steps));
  };
  useEffect(() => {
    const mv = (e: PointerEvent) => { if (drag.current) fromPointer(e); };
    const up = () => { drag.current = false; };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    return () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
  });
  return (
    <div className="knob-wrap">
      <div className="tray-label">Reserve floor</div>
      <div
        ref={ref}
        className="knob"
        role="slider"
        tabIndex={0}
        aria-valuemin={0}
        aria-valuemax={50}
        aria-valuenow={Math.round(value * 100)}
        aria-valuetext={`${Math.round(value * 100)} percent kept back`}
        aria-label="Reserve floor"
        onPointerDown={(e) => { drag.current = true; fromPointer(e); }}
        onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); set(idx + 1); } if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); set(idx - 1); } }}
      >
        <svg viewBox="0 0 100 100" aria-hidden>
          {Array.from({ length: steps + 1 }, (_, i) => { const a = ((-135 + (i / steps) * 270) * Math.PI) / 180; return <line key={i} x1={50 + Math.sin(a) * 44} y1={50 - Math.cos(a) * 44} x2={50 + Math.sin(a) * 48} y2={50 - Math.cos(a) * 48} className={i <= idx ? 'knob-tick is-on' : 'knob-tick'} />; })}
          <circle cx="50" cy="50" r="34" className="knob-body" />
          <g style={{ transform: `rotate(${ang}deg)`, transformOrigin: '50px 50px' }}>
            <line x1="50" y1="24" x2="50" y2="36" className="knob-pointer" />
          </g>
        </svg>
        <span className="knob-val">{Math.round(value * 100)}%</span>
      </div>
      <div className="knob-foot">kept back for next month</div>
    </div>
  );
}

function Ladder({ rows, runs, onPick, baseKey }: { rows: Array<{ key: string; label: string }>; runs: Record<string, { frames: Frames; result: FutureResult }>; onPick: (k: string) => void; baseKey: string }) {
  const items = rows.map((r) => ({ ...r, t: runs[r.key]?.result.totals })).filter((r) => r.t);
  const max = Math.max(1, ...items.map((r) => r.t!.meals));
  const sorted = items.slice().sort((a, b) => b.t!.meals - a.t!.meals);
  return (
    <div className="ladder">
      <div className="ladder-cols"><span>meals over 12 weeks</span><span>room-weeks</span><span>fund at end</span></div>
      {sorted.map((r) => (
        <button key={r.key} className={`ladder-row ${r.key === baseKey ? 'is-ghost' : ''}`} onClick={() => onPick(r.key)} title="Set as the outer ring on the stage">
          <span className="ladder-label">{r.label}</span>
          <span className="ladder-bar"><i style={{ width: `${(r.t!.meals / max) * 100}%` }} /><b>{r.t!.meals.toLocaleString()}</b></span>
          <span className="ladder-num">{r.t!.roomWeeks}</span>
          <span className="ladder-num">{money(r.t!.fundEnd)}</span>
        </button>
      ))}
      <div className="ladder-foot">Pick a row to play it as the outer ring against yours.</div>
    </div>
  );
}
