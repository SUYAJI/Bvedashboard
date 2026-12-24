// The step-by-step demo: one scenario, one decision, one parameter,
// the actual simulation run forward, consequences across the network, a
// comparison of every choice under the same dice, and the reasons.
//
// Everything is computed when you press the button: runFuture clones the
// scenario world and runs the real weekly tick. Nothing is precomputed.
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { scenarioWorld, SCENARIOS } from '../sim/scenarios.ts';
import { currentRound, fundAvailable, panelDraft, membersDraft } from '../sim/fund.ts';
import { preset, PRESETS, type Lines } from '../sim/drafts.ts';
import { runFuture, explain, type FutureResult, type FutureSpec } from '../sim/futures.ts';
import { weekLabel, seasonName, harvestFactor } from '../sim/calendar.ts';
import { cashOf, runway } from '../sim/economy.ts';
import { openPhase } from '../sim/projects.ts';
import type { World, Policy } from '../sim/types.ts';
import { BasisTag } from '../app/econ-ui.tsx';

const SCENARIO = SCENARIOS[0];
const HORIZON = 12;
const CHOICES = PRESETS.filter((p) => p.id !== 'even');
const INSTITUTIONS: Array<{ id: string; label: string; policy: Partial<Policy> }> = [
  { id: 'all', label: 'All three institutions', policy: {} },
  { id: 'no-store', label: 'Without the Storehouse', policy: { storehouse: false } },
  { id: 'no-fund', label: 'Without the Cooperation Fund', policy: { fund: false } },
  { id: 'no-credits', label: 'Without Community Credits', policy: { credits: false } },
];

const money = (x: number) => `$${Math.round(x).toLocaleString()}`;
const fmt = (x: number) => Math.round(x).toLocaleString();

interface RunKey {
  choice: string;
  reserve: number;
  inst: string;
}
const keyOf = (k: RunKey) => `${k.choice}|${k.reserve}|${k.inst}`;

function specFor(w: World, k: RunKey, label: string, color: string): FutureSpec {
  const inst = INSTITUTIONS.find((i) => i.id === k.inst)!;
  const policy: Partial<Policy> = { ...inst.policy, reserveFloor: k.reserve };
  const round = currentRound(w)!;
  const balance = fundAvailable(w).balance;
  const spendable = Math.max(0, balance - Math.round(balance * k.reserve));
  if (k.choice === 'panel') return { id: keyOf(k), label, kind: 'panel', policy, color };
  const panel = panelDraft(w, round, spendable);
  const members = membersDraft(w, round, spendable);
  return {
    id: keyOf(k),
    label,
    kind: 'draft',
    draft: preset(k.choice, round.proposals, spendable, panel, members),
    policy,
    color,
  };
}

/** Let the browser paint between futures. */
const yieldFrame = () => new Promise<void>((r) => setTimeout(r, 0));

export function Demo({ embedded = false }: { embedded?: boolean }) {
  const w = useMemo(() => scenarioWorld(SCENARIO.id)!, []);
  const round = currentRound(w)!;
  const fund = fundAvailable(w);
  const [choice, setChoice] = useState<string>('essentials');
  const [reserve, setReserve] = useState<number>(w.policy.reserveFloor);
  const [inst, setInst] = useState<string>('all');
  const [results, setResults] = useState<Record<string, FutureResult>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [ranAll, setRanAll] = useState(false);
  const resultsRef = useRef(results);
  resultsRef.current = results;

  const spendable = Math.max(0, fund.balance - Math.round(fund.balance * reserve));
  const draftLines: Lines = useMemo(() => {
    const panel = panelDraft(w, round, spendable);
    const members = membersDraft(w, round, spendable);
    return preset(choice, round.proposals, spendable, panel, members);
  }, [w, round, spendable, choice]);
  const draftTotal = Object.values(draftLines).reduce((a, b) => a + b, 0);

  const mine: RunKey = { choice, reserve, inst };
  const base: RunKey = { choice: 'panel', reserve: w.policy.reserveFloor, inst: 'all' };
  const mineRes = results[keyOf(mine)];
  const baseRes = results[keyOf(base)];

  async function run(keys: RunKey[], label: string) {
    setBusy(label);
    await yieldFrame();
    const next = { ...resultsRef.current };
    for (const k of keys) {
      if (next[keyOf(k)]) continue;
      const name =
        k.choice === 'panel' && k.inst === 'all' && k.reserve === w.policy.reserveFloor
          ? 'The panel’s draft'
          : `${CHOICES.find((c) => c.id === k.choice)?.label ?? k.choice}${k.reserve !== w.policy.reserveFloor ? `, ${Math.round(k.reserve * 100)}% reserve` : ''}${k.inst !== 'all' ? `, ${INSTITUTIONS.find((i) => i.id === k.inst)!.label.toLowerCase()}` : ''}`;
      next[keyOf(k)] = runFuture(w, specFor(w, k, name, '#7de3f4'), HORIZON);
      setResults({ ...next });
      await yieldFrame();
    }
    setBusy(null);
  }

  const runMine = () => run([base, mine], 'Running twelve weeks, twice');
  const allKeys = (): RunKey[] => {
    const out: RunKey[] = [];
    for (const k of [base, ...CHOICES.map((c) => ({ choice: c.id, reserve, inst }))])
      if (!out.some((x) => keyOf(x) === keyOf(k))) out.push(k);
    return out;
  };
  const runAll = async () => {
    await run(allKeys(), `Running ${allKeys().length} futures`);
    setRanAll(true);
  };

  // Scenario facts, read from the world.
  const kitchen = w.projects.find((p) => p.id === 'pj-open-kitchen-montavilla')!;
  const duplex = w.projects.find((p) => p.id === 'pj-haus-kenton')!;
  const bungalow = w.projects.find((p) => p.id === 'pj-haus-sellwood')!;
  const bungalowFunding = openPhase(bungalow)?.requirements.find((r) => r.kind === 'funding');
  const kitchenOut = kitchen.output[kitchen.output.length - 1];
  const duplexRunway = runway(w, duplex);
  const asks = round.proposals.reduce((s, p) => s + p.amount, 0);

  return (
    <div className={embedded ? '' : 'max-w-[72rem]'}>
      {!embedded && (
        <header className="pb-6">
          <div className="eyebrow">Try the model</div>
          <h1 className="mt-2">{SCENARIO.title}</h1>
        </header>
      )}

      <Step
        n={1}
        title="The situation"
        aside={
          <span className="text-[0.85rem] text-ink-3">
            seed {w.seed} · {weekLabel(w.week)} · the same world every time
          </span>
        }
      >
        <p className="max-w-[66ch] text-[1.05rem]">
          It is {weekLabel(w.week)} in an invented Portland, and {seasonName(w.week + 1)} is setting in: next
          week the farm and gardens will produce {Math.round(harvestFactor(w.week + 1) * 100)}% of a full
          harvest. The Cooperation Fund holds {money(fund.balance)} and decides at the end of week{' '}
          {round.decidesWeek + 1} what to pay for. {round.proposals.length} requests ask for {money(asks)} in
          total. Each request was computed from a place’s own state, not written by hand.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          <li className="obj p-3.5">
            <div className="font-display font-semibold">The Montavilla kitchen</div>
            <p className="mt-1 text-[0.92rem] text-ink-2">
              Served {kitchenOut?.amount ?? 0} of {kitchen.operation.capacity} meals last week
              {kitchenOut?.bottleneck ? `, held back by ${kitchenOut.bottleneck.toLowerCase()}` : ''}.
              Condition {Math.round(kitchen.condition * 100)}%. Cash {money(cashOf(w, kitchen))}.
            </p>
          </li>
          <li className="obj p-3.5">
            <div className="font-display font-semibold">The Kenton duplex</div>
            <p className="mt-1 text-[0.92rem] text-ink-2">
              Two rooms, {duplex.residents.filter((r) => r.until === undefined || r.until > w.week).length}{' '}
              lived in. Heating has raised its running costs; at this rate its cash lasts{' '}
              {duplexRunway === Infinity ? 'indefinitely' : `about ${Math.round(duplexRunway)} weeks`}.
            </p>
          </li>
          <li className="obj p-3.5">
            <div className="font-display font-semibold">The Sellwood bungalow</div>
            <p className="mt-1 text-[0.92rem] text-ink-2">
              A second HAUS house,{' '}
              {bungalowFunding
                ? `${money(bungalowFunding.committed)} of ${money(bungalowFunding.needed)} raised for ${bungalowFunding.label.toLowerCase()}`
                : 'waiting on its paperwork'}
              . Until that stage is done nobody can live there.
            </p>
          </li>
        </ul>
        <p className="mt-3 text-[0.9rem] text-ink-3">
          All figures <BasisTag k="measured" /> from the scenario world. The people, places and money are
          simulated.
        </p>
      </Step>

      <Step n={2} title="Decide, and set one parameter">
        <p className="max-w-[66ch] text-ink-2">
          Choose how this round’s money is split. Then move the reserve floor, the one policy number the fund
          has: how much it must keep back before anything is allocated.
        </p>
        <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label="Allocation">
          {CHOICES.map((c) => (
            <button
              key={c.id}
              role="radio"
              aria-checked={choice === c.id}
              className="pick"
              aria-pressed={choice === c.id}
              onClick={() => setChoice(c.id)}
              title={c.what}
            >
              {c.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[0.9rem] text-ink-2">{CHOICES.find((c) => c.id === choice)?.what}</p>
        <div className="mt-4 grid gap-5 md:grid-cols-[minmax(0,1fr)_300px]">
          <table className="w-full text-[0.9rem]">
            <thead>
              <tr className="text-left text-ink-3">
                <th className="py-1 pr-2 font-display font-medium">Request</th>
                <th className="py-1 pr-2 text-right font-display font-medium">Asks</th>
                <th className="py-1 text-right font-display font-medium">
                  {choice === 'panel' ? 'Panel gives' : 'You give'}
                </th>
              </tr>
            </thead>
            <tbody>
              {round.proposals.map((p) => (
                <tr key={p.id} className="border-t border-rule">
                  <td className="py-1.5 pr-2">
                    {p.purpose}
                    {p.essential && <span className="chip chip-gray ml-1.5">essential</span>}
                  </td>
                  <td className="num py-1.5 pr-2 text-right text-ink-2">{money(p.amount)}</td>
                  <td
                    className={`num py-1.5 text-right ${(draftLines[p.id] ?? 0) > 0 ? 'font-semibold' : 'text-ink-3'}`}
                  >
                    {money(draftLines[p.id] ?? 0)}
                  </td>
                </tr>
              ))}
              <tr className="border-t border-ink/40">
                <td className="py-1.5 pr-2 font-display font-medium">Total</td>
                <td className="num py-1.5 pr-2 text-right text-ink-2">{money(asks)}</td>
                <td className="num py-1.5 text-right font-semibold">
                  {money(draftTotal)} <span className="font-normal text-ink-3">of {money(spendable)}</span>
                </td>
              </tr>
            </tbody>
          </table>
          <div className="obj p-4">
            <label className="block text-[0.92rem]">
              <span className="flex justify-between">
                <span>Reserve floor</span>
                <span className="num">{Math.round(reserve * 100)}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={0.6}
                step={0.05}
                className="mt-1 w-full accent-blue"
                value={reserve}
                onChange={(e) => setReserve(Number(e.target.value))}
                aria-label="Reserve floor"
              />
              <span className="text-[0.82rem] text-ink-3">
                keeps {money(Math.round(fund.balance * reserve))} back, leaves {money(spendable)} to allocate;
                the model’s default is {Math.round(w.policy.reserveFloor * 100)}%
              </span>
            </label>
            <label className="mt-4 block text-[0.92rem]">
              <span>Institutions in play</span>
              <select
                className="field mt-1"
                value={inst}
                onChange={(e) => setInst(e.target.value)}
                aria-label="Institutions"
              >
                {INSTITUTIONS.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.label}
                  </option>
                ))}
              </select>
              <span className="text-[0.82rem] text-ink-3">switch one off to see what it was doing</span>
            </label>
          </div>
        </div>
      </Step>

      <Step
        n={3}
        title="Run the simulation"
        aside={
          mineRes && (
            <span className="text-[0.85rem] text-ink-3">
              {HORIZON} weeks, {w.people.length} people, every rule in play
            </span>
          )
        }
      >
        <p className="max-w-[66ch] text-ink-2">
          This runs the real weekly step {HORIZON} times on a copy of the scenario world with your allocation
          forced into round {round.n}, and once more with the panel’s draft and the default settings, using
          the same random draws, so the only difference is the choice.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button className="btn-primary" onClick={runMine} disabled={!!busy}>
            {busy ? busy + '…' : mineRes ? 'Run again' : `Run ${HORIZON} weeks`}
          </button>
          {mineRes && (
            <span className="text-[0.9rem] text-ink-2">
              Done. {mineRes.rounds.length} fund rounds decided along the way.
            </span>
          )}
        </div>
      </Step>

      {mineRes && baseRes && (
        <Step n={4} title="What followed, across the network">
          <Observe mine={mineRes} base={baseRes} />
        </Step>
      )}

      {mineRes && baseRes && (
        <Step
          n={5}
          title="Compare every choice under the same dice"
          aside={
            !ranAll && (
              <button className="btn-secondary" onClick={runAll} disabled={!!busy}>
                {busy ? busy + '…' : `Run all ${CHOICES.length}`}
              </button>
            )
          }
        >
          {ranAll ? (
            <Compare results={results} keys={allKeys()} mine={mine} base={base} />
          ) : (
            <p className="text-ink-2">
              Run the other allocations from the same world. Each gets the same twelve weeks of luck, so
              differences are consequences of the split
              {reserve !== w.policy.reserveFloor || inst !== 'all' ? ' and of your parameter settings' : ''}.
            </p>
          )}
        </Step>
      )}

      {mineRes && baseRes && (
        <Step n={6} title="Why they differ">
          <Why mine={mineRes} base={baseRes} world={w} choice={choice} />
        </Step>
      )}
    </div>
  );
}

function Step({
  n,
  title,
  children,
  aside,
}: {
  n: number;
  title: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="grid gap-4 border-t border-rule py-8 first:border-t-0 md:grid-cols-[72px_minmax(0,1fr)]">
      <div className="num text-[2rem] font-semibold leading-none text-ink-3 md:pt-1">
        {String(n).padStart(2, '0')}
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="!text-[1.5rem]">{title}</h2>
          {aside}
        </div>
        <div className="mt-3">{children}</div>
      </div>
    </section>
  );
}

function Observe({ mine, base }: { mine: FutureResult; base: FutureResult }) {
  const rows: Array<{
    label: string;
    a: number;
    b: number;
    unit: string;
    better: 'up' | 'down';
    fmt?: (x: number) => string;
  }> = [
    {
      label: 'Meals shared',
      a: mine.totals.meals,
      b: base.totals.meals,
      unit: 'over 12 weeks',
      better: 'up',
    },
    {
      label: 'Rooms lived in',
      a: mine.totals.roomWeeks,
      b: base.totals.roomWeeks,
      unit: 'room-weeks',
      better: 'up',
    },
    {
      label: 'Places running',
      a: mine.totals.runningWeeks,
      b: base.totals.runningWeeks,
      unit: 'place-weeks',
      better: 'up',
    },
    {
      label: 'Places paused',
      a: mine.totals.pausedWeeks,
      b: base.totals.pausedWeeks,
      unit: 'place-weeks',
      better: 'down',
    },
    {
      label: 'Needs met',
      a: mine.totals.needsMet,
      b: base.totals.needsMet,
      unit: 'since the start',
      better: 'up',
    },
    {
      label: 'People who stepped back',
      a: mine.totals.steppedBack,
      b: base.totals.steppedBack,
      unit: 'since the start',
      better: 'down',
    },
    {
      label: 'Produce spoiled',
      a: mine.totals.spoiled,
      b: base.totals.spoiled,
      unit: 'boxes',
      better: 'down',
    },
    {
      label: 'Fund at the end',
      a: mine.totals.fundEnd,
      b: base.totals.fundEnd,
      unit: 'simulated $',
      better: 'up',
      fmt: money,
    },
  ];
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div>
        <div className="eyebrow">Totals: your choice against the panel’s</div>
        <ul className="mt-2 divide-y divide-rule">
          {rows.map((r) => {
            const d = r.a - r.b;
            const good = d === 0 ? null : d > 0 === (r.better === 'up');
            const f = r.fmt ?? fmt;
            return (
              <li
                key={r.label}
                className="grid grid-cols-[1fr_auto_auto] items-baseline gap-x-3 py-2 text-[0.95rem]"
              >
                <span>
                  {r.label} <span className="text-[0.82rem] text-ink-3">{r.unit}</span>
                </span>
                <span className="num text-right">
                  {f(r.a)} <span className="text-ink-3">vs {f(r.b)}</span>
                </span>
                <span
                  className={`num w-16 text-right text-[0.9rem] ${d === 0 ? 'text-ink-3' : good ? 'text-blue' : 'text-ink'}`}
                >
                  {d === 0 ? 'same' : `${d > 0 ? '+' : '−'}${f(Math.abs(d))}`}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-[0.85rem] text-ink-3">
          All <BasisTag k="measured" /> from the two futures. Blue marks a difference in the direction most
          people would want; it is not a verdict.
        </p>
      </div>
      <div>
        <div className="eyebrow">Every place, week by week, in your future</div>
        <Tracks res={mine} other={base} />
      </div>
    </div>
  );
}

function Tracks({ res, other }: { res: FutureResult; other: FutureResult }) {
  return (
    <ul className="mt-2 space-y-1.5">
      {res.tracks.map((t) => {
        const o = other.tracks.find((x) => x.id === t.id);
        const diff = o
          ? t.weeks.filter(
              (wk, i) =>
                wk.stage !== o.weeks[i]?.stage || Math.abs(wk.fraction - (o.weeks[i]?.fraction ?? 0)) > 0.05,
            ).length
          : 0;
        return (
          <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-[0.85rem]">
            <span className="truncate" title={t.name}>
              {t.name}
              {diff > 0 && <span className="ml-1.5 text-[0.75rem] text-blue">{diff} wk differ</span>}
            </span>
            <span
              className="flex gap-[2px]"
              aria-label={t.weeks.map((wk) => `${wk.stage} ${Math.round(wk.fraction * 100)}%`).join(', ')}
            >
              {t.weeks.map((wk, i) => {
                const bg =
                  wk.stage === 'building'
                    ? 'repeating-linear-gradient(135deg,#11261c 0 2px,#11161f 2px 4px)'
                    : wk.stage === 'paused'
                      ? '#161c27'
                      : wk.stage === 'complete'
                        ? '#252d3a'
                        : `rgba(30,91,214,${0.15 + 0.85 * wk.fraction})`;
                return (
                  <i
                    key={i}
                    className="block h-4 w-3 rounded-[2px] border border-rule"
                    style={{ background: bg }}
                    title={`week ${wk.week + 1}: ${wk.stage}${wk.bottleneck ? `, ${wk.bottleneck.toLowerCase()}` : ''} ${Math.round(wk.fraction * 100)}%`}
                  />
                );
              })}
            </span>
          </li>
        );
      })}
      <li className="pt-1 text-[0.78rem] text-ink-3">
        blue depth = fraction of capacity · hatched = being built · gray = paused
      </li>
    </ul>
  );
}

function Compare({
  results,
  keys,
  mine,
  base,
}: {
  results: Record<string, FutureResult>;
  keys: RunKey[];
  mine: RunKey;
  base: RunKey;
}) {
  const cols: Array<{
    label: string;
    get: (r: FutureResult) => number;
    better: 'up' | 'down';
    fmt?: (x: number) => string;
  }> = [
    { label: 'Meals', get: (r) => r.totals.meals, better: 'up' },
    { label: 'Room-weeks', get: (r) => r.totals.roomWeeks, better: 'up' },
    { label: 'Running', get: (r) => r.totals.runningWeeks, better: 'up' },
    { label: 'Paused', get: (r) => r.totals.pausedWeeks, better: 'down' },
    { label: 'Stepped back', get: (r) => r.totals.steppedBack, better: 'down' },
    { label: 'Fund end', get: (r) => r.totals.fundEnd, better: 'up', fmt: money },
  ];
  const rows = keys.map((k) => ({ k, r: results[keyOf(k)] })).filter((x) => x.r);
  const best = cols.map((c) => {
    const vals = rows.map((x) => c.get(x.r));
    return c.better === 'up' ? Math.max(...vals) : Math.min(...vals);
  });
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-[0.9rem]">
        <thead>
          <tr className="text-left text-ink-3">
            <th className="py-1 pr-2 font-display font-medium">Allocation</th>
            {cols.map((c) => (
              <th key={c.label} className="py-1 pl-2 text-right font-display font-medium">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ k, r }) => {
            const isMine = keyOf(k) === keyOf(mine);
            const isBase = keyOf(k) === keyOf(base);
            return (
              <tr key={keyOf(k)} className={`border-t border-rule ${isMine ? 'bg-blue-tint/50' : ''}`}>
                <td className="py-1.5 pr-2">
                  {r.spec.label}
                  {isMine && <span className="chip chip-blue ml-1.5">yours</span>}
                  {isBase && !isMine && <span className="chip chip-gray ml-1.5">baseline</span>}
                </td>
                {cols.map((c, i) => {
                  const v = c.get(r);
                  const f = c.fmt ?? fmt;
                  return (
                    <td
                      key={c.label}
                      className={`num py-1.5 pl-2 text-right ${v === best[i] ? 'font-semibold' : ''}`}
                    >
                      {f(v)}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 text-[0.85rem] text-ink-3">
        Bold is the best value in each column. No allocation wins every column; that is the point of the
        exercise, not a flaw in it. The panel’s draft is the baseline under the default settings even when
        yours changed the reserve or an institution.
      </p>
    </div>
  );
}

function Why({
  mine,
  base,
  world,
  choice,
}: {
  mine: FutureResult;
  base: FutureResult;
  world: World;
  choice: string;
}) {
  const lines = useMemo(() => explain(mine, base, world), [mine, base, world]);
  return (
    <div>
      <ol className="max-w-[72ch] list-decimal space-y-2 pl-5 text-[0.97rem]">
        {lines.slice(0, 6).map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ol>
      <p className="mt-3 max-w-[66ch] text-[0.9rem] text-ink-2">
        These sentences are generated from the two futures’ own records: which round sent money where, which
        stage finished when, how much each place produced. They are <BasisTag k="measured" />; the rules that
        produced them are the assumptions on the{' '}
        <Link to="/inside" className="text-blue underline">
          Inside
        </Link>{' '}
        page.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link to="/inside#trace" className="btn-secondary">
          Trace one week of this world
        </Link>
        <Link to={`/economy/futures?scenario=${SCENARIO.id}&from=${choice}`} className="btn-secondary">
          Open in the futures lab
        </Link>
        <Link to="/listen/winter-round" className="btn-secondary">
          Hear the neighbors argue it
        </Link>
        <Link to="/arrive" className="btn-quiet">
          Arrive and take part yourself
        </Link>
      </div>
    </div>
  );
}
