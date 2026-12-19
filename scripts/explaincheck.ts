// Checks that Blue's explanations are grounded: every number Blue states
// resolves to the same value in the world it describes, every sentence shows
// those numbers, and explanations of futures match the futures' own records.
// Also checks the podcast chapter and the guided journey's scenario.
//   node --no-warnings scripts/explaincheck.ts

import { generateWorld } from '../src/sim/world/generate.ts';
import { applyAction } from '../src/sim/engine.ts';
import type { World, Action } from '../src/sim/types.ts';
import {
  explainPlace,
  explainFundRound,
  explainCredits,
  explainWeek,
  explainPerson,
  explainFutureComparison,
  verify,
  type Explanation,
} from '../src/sim/explain.ts';
import { scenarioWorld } from '../src/sim/scenarios.ts';
import { runFuture } from '../src/sim/futures.ts';
import { currentRound } from '../src/sim/fund.ts';
import { chapterFor, type Segment } from '../src/sim/podcast.ts';

let failures = 0;
const ok = (cond: unknown, msg: string) => {
  if (!cond) failures++;
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`);
};
const run = (w: World, n: number) => {
  for (let i = 0; i < n; i++) w = applyAction(w, { type: 'advance-week' });
  return w;
};
const arrive: Action = {
  type: 'arrive',
  name: 'Sky Test',
  neighborhoodId: 'cully',
  skills: ['carpentry', 'cooking', 'music'],
  interests: ['food', 'housing', 'arts'],
  schedule: ['weekday-eve', 'weekend'],
  hoursPerWeek: 8,
  budget: 'modest',
  holdings: { tools: 4, lumber: 3 },
  grows: true,
};
const t0 = performance.now();

// 1. Every explainer, across seeds and weeks, verifies against its world.
let checked = 0;
let claims = 0;
const kinds = new Set<string>();
const problems: string[] = [];
for (const seed of [2018, 7, 99]) {
  let w = applyAction(generateWorld(seed), arrive);
  for (const weeks of [0, 3, 9, 17]) {
    w = run(w, weeks - (w.week ?? 0) > 0 ? weeks - w.week : 0);
    const xs: Array<Explanation | null> = [
      ...w.projects.map((p) => explainPlace(w, p.id, w.player!.personId)),
      explainFundRound(w),
      explainCredits(w, w.player!.personId),
      explainWeek(w),
      explainPerson(w, w.people[3].id),
    ];
    for (const x of xs) {
      if (!x) continue;
      checked++;
      claims += x.claims.length;
      for (const c of x.claims) kinds.add(c.kind);
      problems.push(...verify(w, x).map((p) => `seed ${seed} week ${w.week}: ${p}`));
      if (!x.claims.length) problems.push(`${x.id} has no claims`);
      for (const c of x.claims)
        if (/\{\d+\}|NaN|undefined/.test(c.text))
          problems.push(`${x.id}: unfilled or broken text: ${c.text}`);
    }
  }
}
ok(
  problems.length === 0,
  `${checked} explanations with ${claims} claims verify against their worlds${problems.length ? `:\n  ${problems.slice(0, 6).join('\n  ')}` : ''}`,
);
ok(
  ['observed', 'assumption', 'recommendation', 'uncertain'].every((k) => kinds.has(k)),
  `all four kinds of claim are used (${[...kinds].join(', ')})`,
);

// 2. A stale explanation is caught: after the world moves on, verification fails where values changed.
{
  let w = run(applyAction(generateWorld(2018), arrive), 6);
  const running = w.projects.find((p) => p.stage === 'operating')!;
  const x = explainPlace(w, running.id)!;
  w = run(w, 3);
  ok(
    verify(w, x).length > 0,
    `an explanation from week 7 no longer verifies in week 10 (${verify(w, x).length} stale values found)`,
  );
}

// 3. Futures: the comparison's numbers are the futures' own totals.
{
  const base = scenarioWorld('winter-round')!;
  const r = currentRound(base)!;
  const a = runFuture(base, { id: 'panel', label: 'Panel', kind: 'panel', color: '#000' }, 12);
  const b = runFuture(base, { id: 'keep', label: 'Keep it', kind: 'draft', draft: {}, color: '#111' }, 12);
  const x = explainFutureComparison(base, a, b);
  const pr = verify(base, x, { panel: a, keep: b });
  ok(
    pr.length === 0,
    `futures comparison verifies against both futures' records${pr.length ? `: ${pr[0]}` : ''}`,
  );
  ok(
    x.claims[0].text.includes(String(a.totals.meals)) && x.claims[0].text.includes(String(b.totals.meals)),
    `meals stated (${a.totals.meals} and ${b.totals.meals}) are the futures' totals`,
  );
  ok(r.proposals.length > 0, `the winter round scenario opens with ${r.proposals.length} requests`);
}

// 4. The scenario and chapter are reproducible, and the chapter's numbers come from the scenario world.
{
  const a = scenarioWorld('winter-round')!;
  const b = scenarioWorld('winter-round')!;
  ok(JSON.stringify(a) === JSON.stringify(b), 'the winter round scenario is the same world every time');
  const ch = chapterFor(a);
  const pr = ch.segments.flatMap((s: Segment) => (s.evidence ?? []).map((e) => ({ s, e })));
  const bad = pr.filter(({ e }) => {
    const x: Explanation = {
      id: 'chapter',
      title: '',
      asOfWeek: a.week,
      actions: [],
      claims: [{ kind: 'observed', text: e.shown ?? '', evidence: [e.ev] }],
    };
    return verify(a, x).length > 0;
  });
  ok(
    pr.length >= 5 && bad.length === 0,
    `the chapter cites ${pr.length} figures from the scenario world and all of them check${bad.length ? `; first bad: ${bad[0].e.ev.label}` : ''}`,
  );
  ok(
    ch.segments.every((s) => s.text.length > 0 && !/\{\d+\}|NaN|undefined/.test(s.text)),
    `all ${ch.segments.length} segments have complete text`,
  );
  ok(
    new Set(ch.segments.map((s) => s.id)).size === ch.segments.length,
    'segment ids are unique, so links to a segment are stable',
  );
  const kitchen = a.projects.find((p) => p.id === 'pj-open-kitchen-montavilla')!;
  const low = kitchen.output.at(-1)!.ratios.reduce((x, y) => (y.ratio < x.ratio ? y : x));
  ok(
    /repair/i.test(low.label) && kitchen.condition < 1,
    `the narrative holds: the kitchen's scarcest input in the scenario is ${low.label.toLowerCase()}, as the cook says`,
  );
  ok(
    ch.segments.some((s) => s.moment),
    `${ch.segments.filter((s) => s.moment).length} interactive moments`,
  );
}

console.log(`\n${failures ? `${failures} FAILED` : 'ALL OK'} in ${Math.round(performance.now() - t0)} ms`);
process.exit(failures ? 1 : 0);
