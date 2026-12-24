// The futures lab: face a real allocation decision, build alternatives, run them
// forward on the same world with the same luck, and see why they differ.

import { explainFutureComparison } from '../sim/explain.ts';
import { ExplanationView } from '../app/Explain.tsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { usePlayer, dispatch } from '../sim/store.ts';
import type { World, FundProposal, Id } from '../sim/types.ts';
import { currentRound, fundAvailable, panelDraft, membersDraft, support, draftTotal } from '../sim/fund.ts';
import {
  runFuture,
  explain,
  METRICS,
  type FutureSpec,
  type FutureResult,
  type WeekMetrics,
} from '../sim/futures.ts';
import { SCENARIOS, scenarioWorld, EXPERIMENTS } from '../sim/scenarios.ts';
import { weekLabel } from '../sim/calendar.ts';
import { LineChart, Tabs, BasisTag } from '../app/econ-ui.tsx';
import { Section, Empty, money, Orb } from '../app/ui.tsx';
import { Vessel } from './Economy.tsx';
import { preset, cleanLines, PRESETS, type Lines } from '../sim/drafts.ts';

const COLORS = ['#f4f6fa', '#7de3f4', '#f2c879', '#b9a8ff', '#7fd6a6'];
const KIND_LABEL: Record<string, string> = {
  build: 'Finish a stage',
  materials: 'Buy materials',
  operate: 'Running costs',
  repair: 'Repairs',
  'winter-food': 'Winter food',
  match: 'Pledge matching',
};

export function FuturesPage() {
  const { world, me } = usePlayer();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'institutions' ? 'institutions' : 'decision';
  const ownRound = currentRound(world);
  const scenarioId = params.get('scenario') ?? (me && ownRound ? 'world' : SCENARIOS[0].id);
  const scenario = SCENARIOS.find((s) => s.id === scenarioId);
  const base: World | null = scenarioId === 'world' ? world : scenarioWorld(scenarioId);
  const setMode = (id: string) => {
    const next = new URLSearchParams(params);
    next.set('scenario', id);
    setParams(next, { replace: true });
  };
  const setTab = (t: string) => {
    const next = new URLSearchParams(params);
    if (t === 'institutions') next.set('tab', 'institutions');
    else next.delete('tab');
    setParams(next, { replace: true });
  };
  const modes = [
    ...(me && ownRound ? [{ id: 'world', label: `Your world: round ${ownRound.n}` }] : []),
    ...SCENARIOS.map((s) => ({ id: s.id, label: `Scenario: ${s.title.toLowerCase()}` })),
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          label="What to explore"
          value={tab}
          onChange={setTab}
          options={[
            { id: 'decision', label: 'An allocation decision' },
            { id: 'institutions', label: 'What each institution adds' },
          ]}
        />
        <Tabs label="Which world" value={scenarioId} onChange={setMode} options={modes} />
      </div>
      {!base ? (
        <Empty title="Nothing to explore">That scenario does not exist.</Empty>
      ) : tab === 'institutions' ? (
        <Institutions key={`${scenarioId}-${base.week}`} base={base} />
      ) : (
        <Decision
          key={`${scenarioId}-${base.week}-${currentRound(base)?.n}`}
          base={base}
          own={scenarioId === 'world'}
          scenario={scenario}
        />
      )}
    </div>
  );
}

function useRunner() {
  const [results, setResults] = useState<Record<string, FutureResult>>({});
  const [running, setRunning] = useState<string | null>(null);
  const queue = useRef<Array<() => void>>([]);
  const run = (base: World, specs: FutureSpec[], weeks: number) => {
    setResults({});
    let i = 0;
    const step = () => {
      if (i >= specs.length) {
        setRunning(null);
        return;
      }
      const spec = specs[i++];
      setRunning(`${spec.label} (${i} of ${specs.length})`);
      setTimeout(() => {
        const r = runFuture(base, spec, weeks);
        setResults((prev) => ({ ...prev, [spec.id]: r }));
        step();
      }, 16);
    };
    queue.current = [];
    step();
  };
  return { results, running, run };
}

function Decision({
  base,
  own,
  scenario,
}: {
  base: World;
  own: boolean;
  scenario?: (typeof SCENARIOS)[number];
}) {
  const round = currentRound(base);
  const f = fundAvailable(base);
  const panel = useMemo(
    () => (round ? panelDraft(base, round, f.spendable) : {}),
    [base, round, f.spendable],
  );
  const members = useMemo(
    () => (round ? membersDraft(base, round, f.spendable) : {}),
    [base, round, f.spendable],
  );
  // Arriving from a listening session or the guided journey: start from the listener's choice.
  const fromDraft =
    !own && typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('draft') : null;
  const fromPreset = fromDraft && PRESETS.some((p) => p.id === fromDraft) ? fromDraft : null;
  const [lines, setLines] = useState<Lines>(() =>
    round?.playerDraft && own
      ? { ...round.playerDraft }
      : fromPreset && round
        ? preset(fromPreset, round.proposals, f.spendable, panel, members)
        : { ...panel },
  );
  const [presetId, setPresetId] = useState<string>(
    round?.playerDraft && own ? 'mine' : (fromPreset ?? 'panel'),
  );
  const [horizon, setHorizon] = useState(scenario?.horizon ?? 12);
  const [futures, setFutures] = useState<FutureSpec[]>(() => {
    if (!round) return [];
    const list: FutureSpec[] = [{ id: 'panel', label: 'Panel’s draft', kind: 'panel', color: COLORS[0] }];
    const ess = preset('essentials', round.proposals, f.spendable, panel);
    if (JSON.stringify(ess) !== JSON.stringify(panel))
      list.push({ id: 'essentials', label: 'Essentials first', kind: 'draft', draft: ess, color: COLORS[1] });
    list.push({
      id: 'build',
      label: 'Build for later',
      kind: 'draft',
      draft: preset('build', round.proposals, f.spendable, panel),
      color: COLORS[2],
    });
    if (fromPreset && fromPreset !== 'panel') {
      const label = `Your choice: ${PRESETS.find((p) => p.id === fromPreset)!.label.toLowerCase()}`;
      const already = list.find((x) => x.id === fromPreset);
      if (already) already.label = label;
      else
        list.push({
          id: `listen-${fromPreset}`,
          label,
          kind: 'draft',
          draft: preset(fromPreset, round.proposals, f.spendable, panel, members),
          color: COLORS[3],
        });
    }
    return list;
  });
  const { results, running, run } = useRunner();
  const [metric, setMetric] = useState<keyof WeekMetrics>('meals');
  const [cmp, setCmp] = useState<[string, string]>([
    'panel',
    futures.find((x) => x.id.startsWith('listen-'))?.id ??
      futures.find((x) => x.id === fromPreset)?.id ??
      futures[1]?.id ??
      'panel',
  ]);

  // Arriving with a choice already made: run the comparison straight away (it is computation only, no sound).
  useEffect(() => {
    if (fromPreset && round && futures.length >= 2) run(base, futures, horizon);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!round)
    return (
      <Empty title="No allocation round is open">The Cooperation Fund is switched off in this world.</Empty>
    );
  const total = draftTotal(lines);
  const over = total > f.spendable;
  const s = support(base, round, panel, lines, f.spendable);
  const ready = futures.every((x) => results[x.id]);
  const res = futures.map((x) => results[x.id]).filter(Boolean) as FutureResult[];

  const setLine = (id: string, v: number) => {
    setPresetId('custom');
    setLines((prev) => ({ ...prev, [id]: Math.max(0, Math.round(v / 10) * 10) }));
  };
  const usePreset = (id: string) => {
    setPresetId(id);
    setLines(preset(id, round.proposals, f.spendable, panel, members));
  };
  const addFuture = () => {
    if (futures.length >= 5) {
      toast('Up to five futures at once', { description: 'Remove one to add another.' });
      return;
    }
    const same = futures.find(
      (x) =>
        JSON.stringify(cleanLines(x.kind === 'panel' ? panel : (x.draft ?? {}))) ===
        JSON.stringify(cleanLines(lines)),
    );
    if (same) {
      toast(`Same as “${same.label}”`, {
        description:
          'That allocation is already in the comparison. Change a line to make a different future.',
      });
      return;
    }
    const used = new Set(futures.map((x) => x.color));
    const color = COLORS.find((c) => !used.has(c)) ?? COLORS[futures.length % COLORS.length];
    const name =
      PRESETS.find((p) => p.id === presetId)?.label ??
      `Your draft ${String.fromCharCode(65 + futures.filter((x) => x.id.startsWith('mine')).length)}`;
    const id = `mine-${Date.now()}`;
    setFutures((prev) => [...prev, { id, label: name, kind: 'draft', draft: { ...lines }, color }]);
    setCmp(['panel', id]);
  };
  const submit = (draft: Lines | undefined) => {
    if (!draft) return;
    if (dispatch({ type: 'fund-draft', round: round.n, lines: draft }))
      toast(`Your draft is in round ${round.n}`, {
        description: `Members compare it with the panel’s at the end of week ${round.decidesWeek}.`,
      });
  };

  return (
    <div className="mt-6">
      <div className="panel p-5">
        <div className="font-display text-[0.9rem] text-ink-3">
          {own
            ? `Your world, week ${base.week + 1} (${weekLabel(base.week)})`
            : `${scenario?.title} · ${scenario?.when}`}
        </div>
        <h2 className="mt-1">{own ? `Round ${round.n}: what should the fund pay for?` : scenario?.title}</h2>
        <p className="mt-2 max-w-[70ch] text-ink-2">
          {own
            ? `The fund holds ${money(f.balance)}. After the ${Math.round(base.policy.reserveFloor * 100)}% floor, about ${money(f.spendable)} can be spent, against ${money(round.proposals.reduce((x, p) => x + p.amount, 0))} of requests. Build a draft, run it forward against others, and put the one you believe in to the members.`
            : scenario?.question}
        </p>
        {!own && (
          <p className="mt-1 text-[0.88rem] text-ink-3">
            {scenario?.setup} Exploration only: nothing here changes your own world.
          </p>
        )}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_230px]">
        <div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                className="pick"
                aria-pressed={presetId === p.id}
                title={p.what}
                onClick={() => usePreset(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[0.88rem] text-ink-3">
            {PRESETS.find((p) => p.id === presetId)?.what ?? 'Your own allocation. Drag any line.'}
          </p>
          <ul className="mt-3 space-y-2">
            {round.proposals.map((p) => {
              const v = lines[p.id] ?? 0;
              return (
                <li key={p.id} className="obj p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="font-display font-semibold leading-snug">{p.purpose}</div>
                      <div className="text-[0.86rem] text-ink-3">
                        {KIND_LABEL[p.kind]}
                        {p.essential ? ' · essential' : ''} &middot; {p.basis}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="num font-semibold">
                        {money(v)} <span className="font-normal text-ink-3">of {money(p.amount)}</span>
                      </div>
                      <div className="text-[0.8rem] text-ink-3">panel: {money(panel[p.id] ?? 0)}</div>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={p.amount}
                    step={10}
                    value={v}
                    onChange={(e) => setLine(p.id, Number(e.target.value))}
                    className="mt-2 w-full accent-[#7fd6a6]"
                    aria-label={`Allocation to ${p.purpose}`}
                  />
                </li>
              );
            })}
          </ul>
        </div>
        <aside className="lg:sticky lg:top-[90px] lg:self-start">
          <div className="panel p-4">
            <Vessel balance={f.balance} floor={f.floor} spend={Math.min(total, f.spendable)} />
            <div
              className={`mt-2 text-center font-display text-[0.92rem] ${over ? 'text-plum' : 'text-ink-2'}`}
            >
              {over
                ? `Over by ${money(total - f.spendable)}: members would scale it down`
                : `${money(f.spendable - total)} kept beyond the floor`}
            </div>
            <div className="mt-3 border-t border-rule pt-3 text-[0.9rem]">
              <div className="font-display font-semibold">If members chose now</div>
              {JSON.stringify(cleanLines(lines)) === JSON.stringify(cleanLines(panel)) ? (
                <div className="mt-1 text-ink-2">
                  This is the panel&rsquo;s draft. Change a line to see whether members would prefer yours.
                </div>
              ) : (
                <>
                  <div className="mt-1 flex h-2.5 overflow-hidden rounded-full bg-paper-2">
                    <div className="bg-blue" style={{ width: `${(s.player / s.voters) * 100}%` }} />
                  </div>
                  <div className="mt-1 text-ink-2">
                    <span className="num">{s.player}</span> for this draft,{' '}
                    <span className="num">{s.panel}</span> for the panel&rsquo;s <BasisTag k="assumed" />
                  </div>
                </>
              )}
              <p className="mt-1 text-[0.82rem] leading-snug text-ink-3">
                Each member compares the two by what they care about: essentials, their own neighborhood,
                places they work at, and how much they want kept back.
              </p>
            </div>
            <button className="btn-secondary mt-3 w-full" onClick={addFuture}>
              Add as a future
            </button>
            {own && (
              <button className="btn-primary mt-2 w-full" onClick={() => submit(lines)}>
                Put this draft to members
              </button>
            )}
          </div>
        </aside>
      </div>

      <Section
        title="Futures to compare"
        lead="Each future starts from the same week with the same luck. The only difference is the allocation; later rounds are decided by the panel in every future."
      >
        <div className="flex flex-wrap items-center gap-2">
          {futures.map((x) => (
            <span
              key={x.id}
              className="inline-flex items-center gap-2 rounded-full border border-rule bg-card py-1 pl-3 pr-1 font-display text-[0.9rem]"
            >
              <i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: x.color }} />{' '}
              {x.label}
              {x.id !== 'panel' && (
                <button
                  className="rounded-full px-2 text-ink-3 hover:bg-paper-2"
                  aria-label={`Remove ${x.label}`}
                  onClick={() => setFutures((prev) => prev.filter((y) => y.id !== x.id))}
                >
                  &times;
                </button>
              )}
            </span>
          ))}
          <span className="ml-auto inline-flex items-center gap-2">
            <Tabs
              label="How far ahead"
              value={String(horizon)}
              onChange={(v) => setHorizon(Number(v))}
              options={[
                { id: '8', label: '8 weeks' },
                { id: '12', label: '12 weeks' },
                { id: '16', label: '16 weeks' },
              ]}
            />
            <button
              className="btn-primary"
              disabled={!!running || futures.length < 2}
              onClick={() => run(base, futures, horizon)}
            >
              {running ? 'Running…' : ready && res.length ? 'Run again' : 'Run the futures'}
            </button>
          </span>
        </div>
        {running && (
          <p className="mt-2 text-[0.9rem] text-ink-3" aria-live="polite">
            Running {running}
          </p>
        )}
      </Section>

      {res.length >= 2 && !running && (
        <Results
          base={base}
          res={res}
          metric={metric}
          setMetric={setMetric}
          cmp={cmp}
          setCmp={setCmp}
          own={own}
          onSubmit={submit}
        />
      )}
      {!res.length && !running && (
        <p className="mt-4 text-ink-3">
          {futures.length < 2
            ? 'Add at least one draft of your own, then run the futures.'
            : 'Run the futures to see where each draft leads.'}
        </p>
      )}
    </div>
  );
}

function Results({
  base,
  res,
  metric,
  setMetric,
  cmp,
  setCmp,
  own,
  onSubmit,
}: {
  base: World;
  res: FutureResult[];
  metric: keyof WeekMetrics;
  setMetric: (m: keyof WeekMetrics) => void;
  cmp: [string, string];
  setCmp: (c: [string, string]) => void;
  own: boolean;
  onSubmit: (d: Lines | undefined) => void;
}) {
  const m = METRICS.find((x) => x.key === metric)!;
  const a = res.find((x) => x.spec.id === cmp[0]) ?? res[0];
  const b =
    res.find((x) => x.spec.id === cmp[1] && x.spec.id !== a.spec.id) ??
    res.find((x) => x.spec.id !== a.spec.id)!;
  const blueX = useMemo(() => explainFutureComparison(base, a, b), [a, b, base]);
  const rows: Array<{
    label: string;
    get: (r: FutureResult) => number;
    fmt?: (v: number) => string;
    better: 'up' | 'down';
  }> = [
    { label: 'Meals shared', get: (r) => r.totals.meals, better: 'up' },
    { label: 'Room-weeks lived in', get: (r) => r.totals.roomWeeks, better: 'up' },
    { label: 'Repairs and tool loans', get: (r) => r.totals.repairs, better: 'up' },
    { label: 'Care hours covered', get: (r) => r.totals.care, better: 'up' },
    { label: 'Place-weeks running', get: (r) => r.totals.runningWeeks, better: 'up' },
    { label: 'Place-weeks stopped', get: (r) => r.totals.pausedWeeks, better: 'down' },
    { label: 'Needs met', get: (r) => r.totals.needsMet, better: 'up' },
    { label: 'Volunteers who stepped back', get: (r) => r.totals.steppedBack, better: 'down' },
    { label: 'Produce spoiled (boxes)', get: (r) => r.totals.spoiled, better: 'down' },
    { label: 'Fund at the end', get: (r) => r.totals.fundEnd, fmt: (v) => money(v), better: 'up' },
  ];
  const differing = base.projects.length
    ? res[0].tracks.filter((t) =>
        res.some(
          (r) =>
            JSON.stringify(
              r.tracks.find((x) => x.id === t.id)?.weeks.map((x) => [x.stage, Math.round(x.fraction * 4)]),
            ) !== JSON.stringify(t.weeks.map((x) => [x.stage, Math.round(x.fraction * 4)])),
        ),
      )
    : [];
  const extra = res.flatMap((r) => r.tracks).filter((t) => !res[0].tracks.some((x) => x.id === t.id));
  const shownTracks = [
    ...differing,
    ...extra.filter((t, i, arr) => arr.findIndex((x) => x.id === t.id) === i),
  ];
  return (
    <>
      <Section title="How they unfold" lead="Pick what to watch. Hover the chart to read each week.">
        <div className="panel p-4">
          <Tabs
            label="Measure"
            value={metric}
            onChange={setMetric}
            options={METRICS.map((x) => ({ id: x.key, label: x.label }))}
          />
          <div className="mt-2 text-[0.88rem] text-ink-3">
            {m.label}, {m.unit}. <BasisTag k={m.kind === 'indicator' ? 'indicator' : 'measured'} />
          </div>
          <div className="mt-2">
            <LineChart
              xs={res[0].series.map((x) => x.week)}
              series={res.map((r) => ({
                id: r.spec.id,
                label: r.spec.label,
                color: r.spec.color,
                values: r.series.map((x) => x[metric] as number),
              }))}
              format={m.key === 'fund' ? (v) => `$${Math.round(v)}` : undefined}
              xLabel={(x) => `${weekLabel(x)}`}
            />
          </div>
        </div>
      </Section>

      <Section title="Totals over the period">
        <div className="panel overflow-x-auto p-4">
          <table className="w-full min-w-[520px] text-[0.92rem]">
            <thead>
              <tr className="text-left font-display text-[0.84rem]">
                <th className="py-1 pr-3 font-medium text-ink-3">Measure</th>
                {res.map((r) => (
                  <th key={r.spec.id} className="py-1 pr-3 text-right font-medium">
                    <i
                      className="mr-1 inline-block h-2 w-2 rounded-full"
                      style={{ background: r.spec.color }}
                    />
                    {r.spec.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const vals = res.map(row.get);
                const best = row.better === 'up' ? Math.max(...vals) : Math.min(...vals);
                const spread = Math.max(...vals) - Math.min(...vals);
                return (
                  <tr key={row.label} className="border-t border-rule/70">
                    <td className="py-1.5 pr-3">{row.label}</td>
                    {vals.map((v, i) => (
                      <td
                        key={i}
                        className={`num py-1.5 pr-3 text-right ${spread > 0 && v === best ? 'font-semibold text-ink' : 'text-ink-2'}`}
                      >
                        {row.fmt ? row.fmt(v) : v}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-[0.84rem] text-ink-3">
            Bold marks the best value in each row. No single future is best on every row; that is the
            decision. <BasisTag k="measured" />
          </p>
        </div>
      </Section>

      <Section
        title="Why they differ"
        lead="Blue explains from the two runs’ own records: the money, each place’s weekly record and what held it back, and the rounds that followed."
      >
        <div className="panel p-4">
          <div className="flex flex-wrap items-center gap-2 text-[0.92rem]">
            Compare
            <select
              className="field w-auto"
              value={a.spec.id}
              onChange={(e) => setCmp([e.target.value, b.spec.id])}
              aria-label="First future"
            >
              {res.map((r) => (
                <option key={r.spec.id} value={r.spec.id}>
                  {r.spec.label}
                </option>
              ))}
            </select>
            with
            <select
              className="field w-auto"
              value={b.spec.id}
              onChange={(e) => setCmp([a.spec.id, e.target.value])}
              aria-label="Second future"
            >
              {res
                .filter((r) => r.spec.id !== a.spec.id)
                .map((r) => (
                  <option key={r.spec.id} value={r.spec.id}>
                    {r.spec.label}
                  </option>
                ))}
            </select>
          </div>
          <div className="mt-4 flex items-start gap-3">
            <Orb size={28} />
            <div className="min-w-0 flex-1">
              <ExplanationView x={blueX} />
            </div>
          </div>
        </div>
      </Section>

      {shownTracks.length > 0 && (
        <Section
          title="Place by place, week by week"
          lead="Only places whose weeks went differently are shown. Each row is one future."
        >
          <div className="panel overflow-x-auto p-4">
            <TrackLegend />
            <div className="mt-3 space-y-4">
              {shownTracks.slice(0, 8).map((t) => (
                <div key={t.id}>
                  <div className="font-display text-[0.95rem] font-semibold">{t.name}</div>
                  <div className="mt-1 space-y-1">
                    {res.map((r) => {
                      const tr = r.tracks.find((x) => x.id === t.id);
                      return (
                        <div key={r.spec.id} className="flex items-center gap-2">
                          <i
                            className="inline-block h-2 w-2 shrink-0 rounded-full"
                            style={{ background: r.spec.color }}
                            title={r.spec.label}
                          />
                          <div className="flex gap-[2px]">
                            {r.series.map((wk) => {
                              const cell = tr?.weeks.find((x) => x.week === wk.week);
                              return (
                                <span
                                  key={wk.week}
                                  title={
                                    cell
                                      ? `${weekLabel(wk.week)}: ${cell.stage}${cell.fraction ? `, ${Math.round(cell.fraction * 100)}%` : ''}${cell.bottleneck ? `, short of ${cell.bottleneck.toLowerCase()}` : ''}`
                                      : 'Not yet proposed'
                                  }
                                  className="inline-block h-4 w-4 rounded-[3px]"
                                  style={{ background: cellColor(cell) }}
                                />
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Section>
      )}

      {own && (
        <Section
          title="Make it real"
          lead="Put one of these drafts to the members of your world's current round. They compare it with the panel's draft when the round closes. You can change it until then."
        >
          <div className="flex flex-wrap gap-2">
            {res
              .filter((r) => r.spec.kind === 'draft')
              .map((r) => (
                <button key={r.spec.id} className="btn-secondary" onClick={() => onSubmit(r.spec.draft)}>
                  <i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: r.spec.color }} />{' '}
                  Put &ldquo;{r.spec.label}&rdquo; forward
                </button>
              ))}
            <Link to="/economy/fund" className="btn-quiet">
              See the round
            </Link>
          </div>
        </Section>
      )}
    </>
  );
}

function cellColor(cell?: { stage: string; fraction: number }) {
  if (!cell) return '#0e1219';
  if (cell.stage === 'building') return '#2b2313';
  if (cell.stage === 'complete') return '#2a3340';
  if (cell.stage === 'paused' || cell.fraction === 0) return '#b98cc2';
  if (cell.fraction >= 0.9) return '#7fd6a6';
  if (cell.fraction >= 0.5) return '#9cba95';
  return '#d9b062';
}

function TrackLegend() {
  const items: Array<[string, string]> = [
    ['#2b2313', 'Being built'],
    ['#7fd6a6', 'Running fully'],
    ['#9cba95', 'Running, short of something'],
    ['#d9b062', 'Barely running'],
    ['#b98cc2', 'Stopped'],
    ['#2a3340', 'Finished its goal'],
    ['#0e1219', 'Does not exist yet'],
  ];
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[0.82rem] text-ink-2">
      {items.map(([c, l]) => (
        <span key={l} className="inline-flex items-center gap-1.5">
          <i className="inline-block h-3 w-3 rounded-[3px] border border-rule" style={{ background: c }} />{' '}
          {l}
        </span>
      ))}
    </div>
  );
}

function Institutions({ base }: { base: World }) {
  const { results, running, run } = useRunner();
  const [weeks, setWeeks] = useState(16);
  const specs: FutureSpec[] = useMemo(
    () => [
      { id: 'all', label: 'As designed', kind: 'panel', color: COLORS[0] },
      ...EXPERIMENTS.map((e, i) => ({
        id: e.id,
        label: e.label,
        kind: 'policy' as const,
        policy: e.policy,
        color: COLORS[i + 1],
      })),
    ],
    [],
  );
  useEffect(() => {
    run(base, specs, weeks);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, weeks]);
  const res = specs.map((s) => results[s.id]).filter(Boolean) as FutureResult[];
  const baseline = results.all;
  const rows: Array<{
    label: string;
    get: (r: FutureResult) => number;
    better: 'up' | 'down';
    fmt?: (v: number) => string;
  }> = [
    { label: 'Meals shared', get: (r) => r.totals.meals, better: 'up' },
    { label: 'Room-weeks lived in', get: (r) => r.totals.roomWeeks, better: 'up' },
    { label: 'Place-weeks running', get: (r) => r.totals.runningWeeks, better: 'up' },
    { label: 'Needs met', get: (r) => r.totals.needsMet, better: 'up' },
    { label: 'Time swaps and exchanges', get: (r) => r.totals.exchanges, better: 'up' },
    { label: 'Volunteers who stepped back', get: (r) => r.totals.steppedBack, better: 'down' },
    { label: 'Produce spoiled (boxes)', get: (r) => r.totals.spoiled, better: 'down' },
  ];
  return (
    <div className="mt-6">
      <div className="panel p-5">
        <h2>What does each institution add?</h2>
        <p className="mt-2 max-w-[70ch] text-ink-2">
          The same world, the same people and the same luck, run {weeks} weeks forward four times: as
          designed, and with one of the three institutions switched off. This is the most direct way to see
          what the Storehouse, the Cooperation Fund and Community Credits each contribute in this model, and
          where they contribute little.
        </p>
        <div className="mt-3 flex items-center gap-3">
          <Tabs
            label="How far ahead"
            value={String(weeks)}
            onChange={(v) => setWeeks(Number(v))}
            options={[
              { id: '12', label: '12 weeks' },
              { id: '16', label: '16 weeks' },
              { id: '24', label: '24 weeks' },
            ]}
          />
          {running && (
            <span className="text-[0.9rem] text-ink-3" aria-live="polite">
              Running {running}
            </span>
          )}
        </div>
      </div>
      {res.length === specs.length && baseline && (
        <>
          <div className="panel mt-5 overflow-x-auto p-4">
            <table className="w-full min-w-[620px] text-[0.92rem]">
              <thead>
                <tr className="text-left font-display text-[0.84rem]">
                  <th className="py-1 pr-3 font-medium text-ink-3">Over {weeks} weeks</th>
                  {res.map((r) => (
                    <th key={r.spec.id} className="py-1 pr-3 text-right font-medium">
                      <i
                        className="mr-1 inline-block h-2 w-2 rounded-full"
                        style={{ background: r.spec.color }}
                      />
                      {r.spec.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label} className="border-t border-rule/70">
                    <td className="py-1.5 pr-3">{row.label}</td>
                    {res.map((r) => {
                      const v = row.get(r);
                      const d = v - row.get(baseline);
                      const worse = row.better === 'up' ? d < 0 : d > 0;
                      return (
                        <td key={r.spec.id} className="num py-1.5 pr-3 text-right">
                          {v}
                          {r.spec.id !== 'all' && d !== 0 && (
                            <span className={`ml-1 text-[0.82rem] ${worse ? 'text-plum' : 'text-moss'}`}>
                              ({d > 0 ? '+' : ''}
                              {d})
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[0.84rem] text-ink-3">
              Differences are against &ldquo;As designed&rdquo;. Purple is worse, green is better.{' '}
              <BasisTag k="measured" />
            </p>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {EXPERIMENTS.map((e) => {
              const r = results[e.id];
              const why = explain(baseline, r, base).slice(0, 3);
              return (
                <article key={e.id} className="obj p-4">
                  <h3>{e.label}</h3>
                  <p className="mt-1 text-[0.9rem] text-ink-3">{e.what}</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.92rem] text-ink-2">
                    {why.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
          <Ranking res={res} baseline={baseline} />
        </>
      )}
    </div>
  );
}

/** Which institution mattered most in this run, computed from the run, not asserted. */
function Ranking({ res, baseline }: { res: FutureResult[]; baseline: FutureResult }) {
  const rel = (a: number, b: number) => (b ? Math.abs(a - b) / Math.max(1, Math.abs(b)) : 0);
  const scored = res
    .filter((r) => r.spec.id !== 'all')
    .map((r) => ({
      r,
      score:
        rel(r.totals.meals, baseline.totals.meals) +
        rel(r.totals.roomWeeks, baseline.totals.roomWeeks) +
        rel(r.totals.runningWeeks, baseline.totals.runningWeeks) +
        rel(r.totals.needsMet, baseline.totals.needsMet),
    }))
    .sort((a, b) => b.score - a.score);
  if (scored.length < 2) return null;
  const most = scored[0];
  const least = scored[scored.length - 1];
  return (
    <p className="mt-4 max-w-[72ch] text-[0.95rem] text-ink-2">
      In this run, switching off{' '}
      <b className="font-display">{most.r.spec.label.replace('Without ', '').replace('the ', 'the ')}</b>{' '}
      changed the most, and switching off{' '}
      <b className="font-display">{least.r.spec.label.replace('Without ', '')}</b> the least. These are the
      model&rsquo;s answers under its stated assumptions; a real pilot would be needed to know whether the
      same holds anywhere.
    </p>
  );
}
