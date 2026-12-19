// Alternative futures: run the same world forward under different choices and
// compare. Every future shares the same random draws (common random numbers,
// see rngFor in engine.ts), so differences between futures come from the choices,
// not from luck.

import type { World, Id, Policy, FundRound, LogEntry } from './types.ts';
import { advanceInPlace } from './engine.ts';
import { currentRound } from './fund.ts';
import { cityIndicator } from './indicators.ts';

export interface FutureSpec {
  id: string;
  label: string;
  kind: 'panel' | 'draft' | 'policy';
  draft?: Record<Id, number>;
  /** Kept back on top of the floor, for display. */
  policy?: Partial<Policy>;
  color: string;
  note?: string;
}

export interface WeekMetrics {
  week: number;
  meals: number;
  rooms: number;
  repairs: number;
  care: number;
  running: number;
  paused: number;
  fund: number;
  creditsOut: number;
  needsMet: number;
  exchanges: number;
  participation: number;
  coop: number;
  spoiled: number;
  people: number;
  steppedBack: number;
}

export interface ProjectTrack {
  id: Id;
  name: string;
  weeks: Array<{
    week: number;
    stage: string;
    fraction: number;
    bottleneck: string | null;
    progress?: number;
  }>;
}

export interface FutureResult {
  spec: FutureSpec;
  series: WeekMetrics[];
  tracks: ProjectTrack[];
  rounds: FundRound[];
  events: LogEntry[];
  totals: {
    meals: number;
    roomWeeks: number;
    repairs: number;
    care: number;
    runningWeeks: number;
    pausedWeeks: number;
    needsMet: number;
    exchanges: number;
    spoiled: number;
    fundEnd: number;
    steppedBack: number;
  };
}

export const METRICS: Array<{
  key: keyof WeekMetrics;
  label: string;
  unit: string;
  better: 'up' | 'down';
  kind: 'measured' | 'indicator';
}> = [
  { key: 'meals', label: 'Meals shared', unit: 'meals a week', better: 'up', kind: 'measured' },
  { key: 'rooms', label: 'Rooms lived in', unit: 'rooms', better: 'up', kind: 'measured' },
  { key: 'running', label: 'Places running', unit: 'places', better: 'up', kind: 'measured' },
  { key: 'fund', label: 'Fund balance', unit: 'simulated $', better: 'up', kind: 'measured' },
  { key: 'needsMet', label: 'Needs met so far', unit: 'needs', better: 'up', kind: 'measured' },
  { key: 'repairs', label: 'Repairs and tool loans', unit: 'a week', better: 'up', kind: 'measured' },
  { key: 'creditsOut', label: 'Credits held', unit: 'credits', better: 'up', kind: 'measured' },
  { key: 'coop', label: 'Cooperation index', unit: 'index', better: 'up', kind: 'indicator' },
];

const sumOut = (w: World, pred: (unit: string) => boolean) =>
  w.projects.reduce((s, p) => {
    const o = p.output[p.output.length - 1];
    return s + (o && o.week === w.week && pred(p.operation.unit) ? o.amount : 0);
  }, 0);

function measure(w: World, base: World): WeekMetrics {
  const h = w.history[w.history.length - 1];
  return {
    week: w.week,
    meals: h.meals,
    rooms: h.housed,
    repairs: sumOut(w, (u) => u === 'repairs' || u === 'loans'),
    care: sumOut(w, (u) => u === 'hours'),
    running: h.running ?? 0,
    paused: h.paused ?? 0,
    fund: h.fund ?? 0,
    creditsOut: h.creditsOut ?? 0,
    needsMet: w.tally.needsMet - base.tally.needsMet,
    exchanges: w.tally.exchanges - base.tally.exchanges,
    participation: Math.round(cityIndicator(h, 'participation') * 100),
    coop: Math.round(cityIndicator(h, 'coop') * 100),
    spoiled: h.spoiled,
    people: h.people ?? w.people.length,
    steppedBack: w.tally.steppedBack - base.tally.steppedBack,
  };
}

/** Run one future. Clones the world once and advances it in place. */
/** onWeek, when given, receives the world after each week (read-only; clone it if you keep it). */
export function runFuture(
  base: World,
  spec: FutureSpec,
  weeks: number,
  onWeek?: (w: World) => void,
): FutureResult {
  const w: World = structuredClone(base);
  if (spec.policy) w.policy = { ...w.policy, ...spec.policy };
  const round = currentRound(w);
  if (round) {
    if (spec.kind === 'draft' && spec.draft) round.forcedDraft = spec.draft;
    if (spec.kind === 'panel') {
      round.forcedDraft = undefined;
      round.playerDraft = undefined;
    }
  }
  const startLog = w.log[0]?.id;
  const series: WeekMetrics[] = [];
  const tracks = new Map<Id, ProjectTrack>();
  const decidedBefore = new Set(w.fund.rounds.filter((r) => r.status === 'decided').map((r) => r.n));
  for (let i = 0; i < weeks; i++) {
    advanceInPlace(w);
    onWeek?.(w);
    series.push(measure(w, base));
    for (const p of w.projects) {
      let t = tracks.get(p.id);
      if (!t) tracks.set(p.id, (t = { id: p.id, name: p.name, weeks: [] }));
      const o = p.output[p.output.length - 1];
      const ran = o && o.week === w.week;
      const open = p.phases.find((ph) => ph.status === 'open');
      t.weeks.push({
        week: w.week,
        stage: p.stage,
        fraction: ran ? o.fraction : 0,
        bottleneck: ran ? o.bottleneck : null,
        progress: p.stage === 'building' && open ? undefined : undefined,
      });
    }
  }
  const events: LogEntry[] = [];
  for (const e of w.log) {
    if (e.id === startLog) break;
    if (e.kind === 'project' || e.kind === 'effect') events.push(e);
  }
  const t = (k: keyof WeekMetrics) => series.reduce((s, m) => s + (m[k] as number), 0);
  const last = series[series.length - 1];
  return {
    spec,
    series,
    tracks: [...tracks.values()],
    rounds: w.fund.rounds.filter((r) => r.status === 'decided' && !decidedBefore.has(r.n)),
    events: events.reverse(),
    totals: {
      meals: t('meals'),
      roomWeeks: t('rooms'),
      repairs: t('repairs'),
      care: t('care'),
      runningWeeks: t('running'),
      pausedWeeks: t('paused'),
      needsMet: last?.needsMet ?? 0,
      exchanges: last?.exchanges ?? 0,
      spoiled: t('spoiled'),
      fundEnd: last?.fund ?? 0,
      steppedBack: last?.steppedBack ?? 0,
    },
  };
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * Why two futures differ, in plain sentences, most consequential first.
 * Derived only from the two runs' records: allocations, each place's weekly
 * record and bottlenecks, and the later rounds.
 */
/** Lower-case a label such as "The panel’s draft" or "Your choice" where it falls mid-sentence. */
export function midCase(text: string, labels: string[]) {
  let out = text;
  for (const l of labels) {
    if (!/^(The|Your) /.test(l)) continue;
    const low = l[0].toLowerCase() + l.slice(1);
    out = out
      .split(l)
      .map((part, i, arr) =>
        i === arr.length - 1
          ? part
          : part +
            (i === 0 && part === '' ? l : /[.!?]\s*$/.test(part) || (i === 0 && part === '') ? l : low),
      )
      .join('');
  }
  return out;
}

export function explain(a: FutureResult, b: FutureResult, base: World): string[] {
  const out: Array<{ score: number; text: string }> = [];
  const A = a.spec.label;
  const B = b.spec.label;
  // 1. The first round's money.
  const ra = a.rounds[0];
  const rb = b.rounds[0];
  const allocated = (r?: (typeof a.rounds)[number]) =>
    Object.values(r?.allocations ?? {}).reduce((x, y) => x + y, 0);
  const noFund = (f: FutureResult) => f.spec.policy?.fund === false;
  if (ra && (noFund(b) || noFund(a))) {
    const [withF, wl, nl] = noFund(b) ? [ra, A, B] : [rb, B, A];
    if (withF)
      out.push({
        score: 50,
        text: `In ${wl}, round ${withF.n} sent $${allocated(withF)} to places. ${nl} had no fund to allocate from.`,
      });
  } else if (ra && rb) {
    const props = ra.proposals;
    const diffs: string[] = [];
    for (const p of props) {
      const x = ra.allocations?.[p.id] ?? 0;
      const y = rb.allocations?.[p.id] ?? 0;
      if (Math.abs(x - y) >= 20) diffs.push(`${p.purpose}: $${x} in ${A}, $${y} in ${B}`);
    }
    if (diffs.length)
      out.push({
        score: 50,
        text: `Round ${ra.n} split the money differently. ${diffs.slice(0, 4).join('; ')}.`,
      });
  }
  // 2. Places whose weeks diverged.
  for (const ta of a.tracks) {
    const tb = b.tracks.find((x) => x.id === ta.id);
    if (!tb) {
      const opened = ta.weeks.find((x) => x.stage === 'operating');
      if (opened)
        out.push({
          score: 30,
          text: `${ta.name} only exists in ${A}: it grew out of a place that did better there.`,
        });
      continue;
    }
    const runA = ta.weeks.filter((x) => x.fraction > 0).length;
    const runB = tb.weeks.filter((x) => x.fraction > 0).length;
    const openA = ta.weeks.find((x) => x.stage !== 'building');
    const openB = tb.weeks.find((x) => x.stage !== 'building');
    const name = ta.name;
    if (openA && !openB)
      out.push({
        score: 40 + runA,
        text: `${name} opened in week ${openA.week} in ${A} and was still being built at the end of ${B}.`,
      });
    else if (openB && !openA)
      out.push({
        score: 40 + runB,
        text: `${name} opened in week ${openB.week} in ${B} and was still being built at the end of ${A}.`,
      });
    else if (openA && openB && openA.week !== openB.week)
      out.push({
        score: 20 + Math.abs(openA.week - openB.week) * 3,
        text: `${name} opened in week ${openA.week} in ${A} and week ${openB.week} in ${B}.`,
      });
    if (Math.abs(runA - runB) >= 2) {
      const [worse, wl, better, bl] = runA < runB ? [ta, A, tb, B] : [tb, B, ta, A];
      const first = worse.weeks.find((x, i) => x.fraction === 0 && better.weeks[i]?.fraction > 0);
      const why = first
        ? (worse.weeks.slice(worse.weeks.indexOf(first)).find((x) => x.bottleneck)?.bottleneck ??
          worse.weeks.find((x) => x.bottleneck)?.bottleneck)
        : null;
      out.push({
        score: Math.abs(runA - runB) * 4,
        text: `${name} ran ${plural(Math.max(runA, runB), 'week')} in ${bl} but ${plural(Math.min(runA, runB), 'week')} in ${wl}${first ? `, stopping from week ${first.week}` : ''}${why ? ` (held back by ${why.toLowerCase()})` : ''}.`,
      });
    }
  }
  // 3. Later rounds that diverged because the first one did.
  for (let i = 1; i < Math.min(a.rounds.length, b.rounds.length); i++) {
    const x = a.rounds[i];
    const y = b.rounds[i];
    const fx = Object.values(x.allocations ?? {}).reduce((s, v) => s + v, 0);
    const fy = Object.values(y.allocations ?? {}).reduce((s, v) => s + v, 0);
    if (Math.abs((x.available ?? 0) - (y.available ?? 0)) >= 100 || Math.abs(fx - fy) >= 150) {
      out.push({
        score: 15,
        text: `By round ${x.n} the fund held $${Math.round(x.available ?? 0)} in ${A} and $${Math.round(y.available ?? 0)} in ${B}, so it allocated $${fx} and $${fy}. Choices made in one round change what the next can do.`,
      });
      break;
    }
  }
  // 4. Totals.
  const dm = a.totals.meals - b.totals.meals;
  if (Math.abs(dm) >= 40)
    out.push({
      score: Math.abs(dm) / 20,
      text: `${dm > 0 ? A : B} shared ${Math.abs(dm)} more meals over the ${a.series.length} weeks.`,
    });
  const dr = a.totals.roomWeeks - b.totals.roomWeeks;
  if (Math.abs(dr) >= 2)
    out.push({
      score: Math.abs(dr) * 2,
      text: `${dr > 0 ? A : B} housed people for ${Math.abs(dr)} more room-weeks.`,
    });
  const df = a.totals.fundEnd - b.totals.fundEnd;
  if (Math.abs(df) >= 150)
    out.push({
      score: Math.abs(df) / 100,
      text: `${df > 0 ? A : B} ended with $${Math.abs(df)} more in the fund, held for whatever comes next.`,
    });
  const ds = a.totals.steppedBack - b.totals.steppedBack;
  if (Math.abs(ds) >= 3) {
    const [more, other] = ds > 0 ? [a, b] : [b, a];
    const drift = more.totals.pausedWeeks > other.totals.pausedWeeks;
    out.push({
      score: Math.abs(ds),
      text: `${plural(Math.abs(ds), 'more volunteer')} stepped back in ${more.spec.label}.${drift ? ` It also had ${more.totals.pausedWeeks - other.totals.pausedWeeks} more place-weeks paused, and crews drift from places that keep not opening.` : ''}`,
    });
  }
  if (!out.length)
    out.push({
      score: 0,
      text: `Over ${a.series.length} weeks the two futures came out nearly the same. Small allocations can be absorbed by what places already had; the difference may show later, or not at all.`,
    });
  void base;
  return out.sort((x, y) => y.score - x.score).map((x) => midCase(x.text, [A, B]));
}
