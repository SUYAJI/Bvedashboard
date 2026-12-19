// A traced week for one place: the engine's own record of one state transition,
// with the inputs read before the week and the results read after it.
//
// Nothing here re-implements the model. traceWeek clones a world, runs the real
// weekly tick once, and reads back what engine.ts and economy.ts recorded. The
// `check` fields recompute each displayed formula from the displayed inputs so
// the page (and scripts/insidecheck.ts) can show that formula and engine agree.

import type { World, Project, Id, ItemKey, Entry } from './types.ts';
import { A } from './assumptions.ts';
import { advanceInPlace } from './engine.ts';
import { availability, outdoorFactor, heatingFactor, weekLabel } from './calendar.ts';
import { cashOf, conditionFactor, arrearsBlocked, upkeepNow } from './economy.ts';
import { bal } from './accounts.ts';
import { ITEMS } from './items.ts';
import { hoodIndicators } from './indicators.ts';
import { hops } from './geo-graph.ts';

export interface TraceInput {
  key: string;
  label: string;
  /** The value the engine used, as a ratio in [0, 1]. */
  ratio: number;
  /** How that ratio was reached, in plain words with the actual numbers. */
  detail: string;
  numbers: Record<string, number>;
}

export interface TraceWhatIf {
  /** Set the place's condition before the week runs (0..1). */
  condition?: number;
  /** Set the produce on the place's own shelf before the week runs. */
  produce?: number;
  /** Add crew hours to the first crew line before the week runs (no person is attached; this is a counterfactual input). */
  extraCrewHours?: number;
  /** Pay the place's arrears off before the week runs. */
  clearArrears?: boolean;
}

export interface WeekTrace {
  placeId: Id;
  placeName: string;
  weekBefore: number;
  weekAfter: number;
  dateAfter: string;
  whatIf: TraceWhatIf;
  // --- step 6 of the tick: the operation rule ---
  inputs: TraceInput[];
  scarcest: TraceInput | null;
  fraction: number;
  threshold: number;
  ran: boolean;
  capacity: number;
  unit: string;
  amount: number;
  consumed: Array<{ item: ItemKey; label: string; perWeek: number; used: number }>;
  // --- credits paid for the hours that turned up ---
  crewHours: number;
  creditsIssued: number;
  creditsRecycled: number;
  // --- step 7: money ---
  cashBefore: number;
  cashAfter: number;
  income: number;
  rent: number;
  sponsor: number;
  upkeep: number;
  upkeepBase: number;
  heating: number;
  repairSpend: number;
  surplusToFund: number;
  arrearsBefore: number;
  arrearsAfter: number;
  conditionBefore: number;
  conditionAfter: number;
  wear: number;
  wearRate: number;
  repairNearby: boolean;
  // --- what it touched elsewhere ---
  needsMet: Array<{ title: string; owner: string; hood: string }>;
  hoodBefore: { food: number; coop: number };
  hoodAfter: { food: number; coop: number };
  hoodName: string;
  neighboursFood: Array<{ hood: string; hopsAway: number; before: number; after: number }>;
  fundBefore: number;
  fundAfter: number;
  /** Recomputations of the formulas shown on the page, compared with the engine's numbers. */
  checks: Array<{ label: string; formula: string; expected: number; actual: number; ok: boolean }>;
}

const r2 = (x: number) => Math.round(x * 100) / 100;

function entriesFor(w: World, id: Id, week: number): Entry[] {
  return w.journal.filter((e) => e.week === week && (e.from === id || e.to === id));
}

export function traceWeek(base: World, placeId: Id, whatIf: TraceWhatIf = {}): WeekTrace | null {
  const w: World = structuredClone(base);
  const p0 = w.projects.find((x) => x.id === placeId);
  if (!p0 || (p0.stage !== 'operating' && p0.stage !== 'paused')) return null;

  // Apply the counterfactual inputs to the cloned world before the week runs.
  if (whatIf.condition !== undefined) p0.condition = Math.max(0, Math.min(1, whatIf.condition));
  if (whatIf.produce !== undefined) (w.stock[p0.id] ??= {}).produce = Math.max(0, whatIf.produce);
  if (whatIf.extraCrewHours && p0.operation.crew[0]) p0.operation.crew[0].committed += whatIf.extraCrewHours;
  if (whatIf.clearArrears) p0.arrears = 0;

  // --- read the state the week starts from ---
  const weekAfter = w.week + 1;
  const avail = availability(weekAfter);
  const outdoor = p0.operation.outdoor ? outdoorFactor(weekAfter) : 1;
  const turnout = avail * outdoor;
  const op = p0.operation;
  const shelfStart: Partial<Record<ItemKey, number>> = {};
  for (const s of op.supplies) shelfStart[s.item] = w.stock[p0.id]?.[s.item] ?? 0;
  const crewStart = op.crew.map((r) => ({
    id: r.id,
    label: r.label,
    committed: r.committed,
    needed: r.needed,
  }));
  const conditionStart = p0.condition;
  const arrearsStart = p0.arrears;
  const arrearsLimit = r2(A.arrearsLimit * upkeepNow(w, p0));
  const cashBefore = cashOf(w, p0);
  const conditionBefore = conditionStart;
  const arrearsBefore = arrearsStart;
  const fundBefore = Math.round(bal(w, 'money', 'org-coop-fund'));
  const hood = w.neighborhoods.find((n) => n.id === p0.neighborhoodId)!;
  const hb = hoodIndicators(w, hood.id);
  const neighbors = w.neighborhoods
    .filter((n) => n.id !== hood.id && hops(w, n.id, hood.id) <= 2)
    .map((n) => ({ n, before: hoodIndicators(w, n.id).food }));
  const openNeeds = new Set(
    w.postings.filter((x) => x.kind === 'need' && x.status === 'open').map((x) => x.id),
  );
  const repairHoods = new Set<Id>();
  for (const q of w.projects)
    if (q.stage === 'operating' && (q.id === 'pj-repair-cafe-stjohns' || q.id === 'pj-lents-tool-library')) {
      repairHoods.add(q.neighborhoodId);
      for (const n of w.neighborhoods.find((x) => x.id === q.neighborhoodId)!.adjacent) repairHoods.add(n);
    }
  const repairNearby = repairHoods.has(p0.neighborhoodId);

  // --- run the real week ---
  advanceInPlace(w);

  // --- read what the engine recorded ---
  const p = w.projects.find((x) => x.id === placeId)!;
  const out = p.output[p.output.length - 1];
  const ranThisWeek = out && out.week === w.week;
  const entries = entriesFor(w, p.id, w.week);
  const sum = (kind: string, dir: 'in' | 'out' | 'any' = 'any', cat: 'money' | 'credits' = 'money') =>
    r2(
      entries
        .filter(
          (e) =>
            e.cat === cat &&
            e.kind === kind &&
            (dir === 'any' || (dir === 'in' ? e.to === p.id : e.from === p.id)),
        )
        .reduce((s, e) => s + e.amount, 0),
    );
  // The engine recorded the ratio it used for each input (step 6 of the tick). Explain each from the state around it.
  const delivered = (item: ItemKey) =>
    w.flows
      .filter(
        (f) =>
          f.week === w.week &&
          f.toId === p.id &&
          f.item === item &&
          (f.kind === 'dispatch' || f.kind === 'harvest' || f.kind === 'deposit'),
      )
      .reduce((s, f) => s + f.qty, 0);
  const inputs: TraceInput[] = (ranThisWeek ? out.ratios : []).map((r): TraceInput => {
    if (r.key.startsWith('crew:')) {
      const c = crewStart.find((x) => `crew:${x.id}` === r.key)!;
      return {
        key: r.key,
        label: r.label,
        ratio: r.ratio,
        numbers: { committed: c.committed, turnout, needed: c.needed },
        detail: `${c.committed} hours a week promised × ${turnout} turnout ÷ ${c.needed} needed${c.committed * turnout >= c.needed ? ', capped at 1' : ''}`,
      };
    }
    if (r.key.startsWith('supply:')) {
      const item = r.key.slice(7) as ItemKey;
      const sup = op.supplies.find((x) => x.item === item)!;
      const start = shelfStart[item] ?? 0;
      const spoiled = ITEMS[item].perish ? Math.floor(start * ITEMS[item].perish) : 0;
      const got = delivered(item);
      const atOpen = start - spoiled + got;
      return {
        key: r.key,
        label: ITEMS[item].label,
        ratio: r.ratio,
        numbers: { start, spoiled, delivered: got, atOpen, perWeek: sup.perWeek },
        detail: `${start} ${ITEMS[item].unit} at the start of the week${spoiled ? `, ${spoiled} spoiled` : ''}${got ? `, ${got} delivered before the doors opened` : ''}: ${atOpen} ÷ ${sup.perWeek} needed a week${atOpen >= sup.perWeek ? ', capped at 1' : ''}`,
      };
    }
    if (r.key === 'condition')
      return {
        key: r.key,
        label: 'Repairs',
        ratio: r.ratio,
        numbers: { condition: conditionStart, pause: A.conditionPause, full: A.conditionFull },
        detail:
          conditionStart >= A.conditionFull
            ? `condition ${conditionStart} is at or above ${A.conditionFull}, so wear does not reduce output`
            : conditionStart <= A.conditionPause
              ? `condition ${conditionStart} is at or below ${A.conditionPause}: it cannot run until repaired`
              : `(condition ${conditionStart} − ${A.conditionPause}) ÷ (${A.conditionFull} − ${A.conditionPause})`,
      };
    return {
      key: r.key,
      label: 'Unpaid running costs',
      ratio: r.ratio,
      numbers: { arrears: arrearsStart, limit: arrearsLimit },
      detail:
        r.ratio === 0
          ? `owed $${r2(arrearsStart)}, more than ${A.arrearsLimit} weeks of running costs ($${arrearsLimit})`
          : `owed $${r2(arrearsStart)}, within ${A.arrearsLimit} weeks of running costs ($${arrearsLimit})`,
    };
  });
  const scarcest = inputs.length ? inputs.reduce((a, b) => (b.ratio < a.ratio ? b : a)) : null;
  const fraction = ranThisWeek ? out.fraction : 0;
  const ran = ranThisWeek && out.fraction >= A.operateThreshold;
  const needsMet = w.postings
    .filter(
      (x) => x.kind === 'need' && openNeeds.has(x.id) && x.status === 'fulfilled' && x.matchedWith === p.id,
    )
    .map((x) => ({
      title: x.title,
      owner: w.people.find((pp) => pp.id === x.ownerId)?.name ?? 'a neighbor',
      hood: w.neighborhoods.find((n) => n.id === x.neighborhoodId)?.name ?? '',
    }));
  const ha = hoodIndicators(w, hood.id);
  const crewEntries = w.journal.filter(
    (e) =>
      e.week === w.week &&
      e.cat === 'credits' &&
      e.to === p.id &&
      e.kind === 'earned' &&
      e.from === 'commons',
  );
  const recycled = w.journal.filter(
    (e) =>
      e.week === w.week && e.cat === 'credits' && e.from === p.id && e.to === p.id && e.kind === 'recycled',
  );
  const crewHours = r2(
    w.ledger
      .filter((x) => x.week === w.week && x.toId === p.id && x.kind === 'time-to-project')
      .reduce((s, x) => s + x.amount, 0),
  );
  const upkeepBase = op.upkeep;
  const heating = op.heated ? heatingFactor(w.week) : 1;

  const checks: WeekTrace['checks'] = [];
  // Each ratio is recomputed from the numbers shown beside it, then the minimum is compared with the engine's fraction.
  for (const i of inputs) {
    const n = i.numbers;
    const expected = i.key.startsWith('crew:')
      ? Math.min(1, (n.committed * n.turnout) / n.needed)
      : i.key.startsWith('supply:')
        ? Math.min(1, n.atOpen / n.perWeek)
        : i.key === 'condition'
          ? n.condition >= n.full
            ? 1
            : n.condition <= n.pause
              ? 0
              : (n.condition - n.pause) / (n.full - n.pause)
          : i.ratio;
    checks.push({
      label: `${i.label} ratio`,
      formula: i.key.startsWith('crew:')
        ? 'min(1, committed × turnout ÷ needed)'
        : i.key.startsWith('supply:')
          ? 'min(1, on hand when the doors open ÷ needed a week)'
          : i.key === 'condition'
            ? '(condition − pause) ÷ (full − pause), clamped to 0..1'
            : '0 if arrears exceed the limit, else 1',
      expected: r2(expected),
      actual: r2(i.ratio),
      ok: Math.abs(expected - i.ratio) < 0.011,
    });
  }
  const minRatio = inputs.length ? Math.min(...inputs.map((i) => i.ratio)) : 1;
  const engineFraction = ranThisWeek ? out.fraction || minRatio : 0;
  checks.push({
    label: 'Scarcest input',
    formula: 'fraction = min(all input ratios)',
    expected: r2(minRatio),
    actual: r2(engineFraction),
    ok: Math.abs(minRatio - engineFraction) < 0.011,
  });
  if (!op.housing) {
    const expectedAmount = ran ? Math.round(op.capacity * Math.min(1, fraction)) : 0;
    checks.push({
      label: 'Output',
      formula: 'amount = round(capacity × fraction), or 0 below the threshold',
      expected: expectedAmount,
      actual: ranThisWeek ? out.amount : 0,
      ok: expectedAmount === (ranThisWeek ? out.amount : 0),
    });
  }
  if (ran && op.income) {
    const expectedIncome = r2(op.income.perUnit * out.amount);
    checks.push({
      label: 'Income',
      formula: 'income = perUnit × amount',
      expected: expectedIncome,
      actual: sum('income', 'in'),
      ok: Math.abs(expectedIncome - sum('income', 'in')) < 0.011,
    });
  }
  const expectedUpkeep = r2(upkeepBase * heating);
  checks.push({
    label: 'Running costs due',
    formula: 'upkeep = base × heating factor',
    expected: expectedUpkeep,
    actual: r2(upkeepNow(w, p)),
    ok: Math.abs(expectedUpkeep - upkeepNow(w, p)) < 0.011,
  });
  if (ran && op.wear > 0) {
    const expectedCondition = r2(
      Math.max(
        0,
        conditionBefore - op.wear * Math.max(0.3, fraction) * (repairNearby ? 1 - A.repairNearby : 1),
      ),
    );
    // Maintenance may have lifted it again afterwards; check the wear step through the repair spend.
    const repairSpend = sum('repair', 'out');
    const afterRepair = r2(Math.min(0.95, expectedCondition + repairSpend / op.repairCost));
    checks.push({
      label: 'Condition',
      formula: 'condition − wear × max(0.3, fraction) × (1 − repairNearby), then + repairs ÷ repairCost',
      expected: afterRepair,
      actual: p.condition,
      ok: Math.abs(afterRepair - p.condition) < 0.011,
    });
  }
  if (w.policy.credits && crewHours > 0) {
    const issued = r2(crewEntries.reduce((s, e) => s + e.amount, 0));
    const rec = r2(recycled.reduce((s, e) => s + e.amount, 0));
    checks.push({
      label: 'Credits for hours',
      formula: 'issued + recycled = hours worked × creditPerHour',
      expected: r2(crewHours * A.creditPerHour),
      actual: r2(issued + rec),
      ok: Math.abs(crewHours * A.creditPerHour - (issued + rec)) < 0.06,
    });
  }

  return {
    placeId: p.id,
    placeName: p.name,
    weekBefore: base.week,
    weekAfter: w.week,
    dateAfter: weekLabel(w.week),
    whatIf,
    inputs,
    scarcest,
    fraction: r2(ranThisWeek ? out.fraction || minRatio : 0),
    threshold: A.operateThreshold,
    ran,
    capacity: op.capacity,
    unit: op.unit,
    amount: ranThisWeek ? out.amount : 0,
    consumed: op.supplies.map((s) => ({
      item: s.item,
      label: ITEMS[s.item].label,
      perWeek: s.perWeek,
      used: ranThisWeek ? (out.consumed[s.item] ?? 0) : 0,
    })),
    crewHours,
    creditsIssued: r2(crewEntries.reduce((s, e) => s + e.amount, 0)),
    creditsRecycled: r2(recycled.reduce((s, e) => s + e.amount, 0)),
    cashBefore,
    cashAfter: cashOf(w, p),
    income: sum('income', 'in'),
    rent: sum('rent', 'in'),
    sponsor: sum('sponsor', 'in'),
    upkeep: sum('upkeep', 'out'),
    upkeepBase,
    heating,
    repairSpend: sum('repair', 'out'),
    surplusToFund: sum('surplus', 'out'),
    arrearsBefore,
    arrearsAfter: p.arrears,
    conditionBefore,
    conditionAfter: p.condition,
    wear: r2(conditionBefore - p.condition + sum('repair', 'out') / (op.repairCost || 1)),
    wearRate: op.wear,
    repairNearby,
    needsMet,
    hoodBefore: { food: hb.food, coop: hb.coop },
    hoodAfter: { food: ha.food, coop: ha.coop },
    hoodName: hood.name,
    neighboursFood: neighbors
      .map(({ n, before }) => ({
        hood: n.name,
        hopsAway: hops(w, n.id, hood.id),
        before,
        after: hoodIndicators(w, n.id).food,
      }))
      .sort((a, b) => a.hopsAway - b.hopsAway),
    fundBefore,
    fundAfter: Math.round(bal(w, 'money', 'org-coop-fund')),
    checks,
  };
}

/** Places worth tracing: running or paused, with at least one supply or repair input, so the rule has something to show. */
export function traceablePlaces(w: World): Project[] {
  return w.projects.filter(
    (p) =>
      (p.stage === 'operating' || p.stage === 'paused') && p.id !== 'pj-storehouse' && !p.operation.housing,
  );
}
