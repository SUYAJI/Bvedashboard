// Checks for the "Inside the simulation" section: the traced week agrees with the
// engine, the source map points at real code, and the illustrative figures the
// section quotes are reproduced from the model. Run: node --no-warnings scripts/insidecheck.ts
import { readFileSync } from 'node:fs';
import { scenarioWorld } from '../src/sim/scenarios.ts';
import { traceWeek, traceablePlaces } from '../src/sim/trace.ts';
import { SOURCES } from '../src/inside/sources.ts';
import { generateWorld } from '../src/sim/world/generate.ts';
import { applyAction } from '../src/sim/engine.ts';
import { sumBook } from '../src/sim/accounts.ts';

const t0 = Date.now();
let fails = 0;
const ok = (name: string, cond: boolean, detail = '') => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`);
  if (!cond) fails++;
};

// 1. Every traceable place in the scenario traces, and every recomputed formula agrees with the engine.
const w = scenarioWorld('winter-round')!;
let traced = 0,
  checks = 0;
for (const p of traceablePlaces(w)) {
  for (const whatIf of [
    {},
    { condition: 0.95 },
    { produce: 0 },
    { extraCrewHours: 6 },
    { clearArrears: true },
  ]) {
    const t = traceWeek(w, p.id, whatIf);
    if (!t) continue;
    traced++;
    for (const c of t.checks) {
      checks++;
      if (!c.ok)
        ok(`trace ${p.id} ${JSON.stringify(whatIf)} ${c.label}`, false, `${c.expected} vs ${c.actual}`);
    }
  }
}
ok('traces agree with the engine', fails === 0, `${traced} traces, ${checks} recomputed formulas`);

// 2. The trace is deterministic and does not touch the world it was given.
const before = JSON.stringify(w);
const a = traceWeek(w, 'pj-open-kitchen-montavilla')!;
const b = traceWeek(w, 'pj-open-kitchen-montavilla')!;
ok('trace is deterministic', JSON.stringify(a) === JSON.stringify(b));
ok('trace leaves the world untouched', JSON.stringify(w) === before);

// 3. What-ifs change the inputs they claim to change.
const c95 = traceWeek(w, 'pj-open-kitchen-montavilla', { condition: 0.95 })!;
ok(
  'condition what-if lifts the repairs ratio to 1',
  c95.inputs.find((i) => i.key === 'condition')!.ratio === 1 && c95.amount >= a.amount,
  `${a.amount} -> ${c95.amount} meals`,
);

// 4. The source map points at lines that contain the named symbol.
let bad = 0;
for (const s of SOURCES) {
  const lines = readFileSync(s.file, 'utf8').split('\n');
  const line = lines[s.line - 1] ?? '';
  if (!line.includes(s.symbol)) {
    bad++;
    console.log(
      `     ${s.id}: ${s.file}:${s.line} does not contain "${s.symbol}" (found: ${line.trim().slice(0, 60)})`,
    );
  }
}
ok('source map is current', bad === 0, `${SOURCES.length} references`);

// 5. Accounting holds through a long run with no visitor (the figure the section quotes).
let seedsOk = 0;
const runs: Array<{ seed: number; running: number; paused: number; unbuilt: number; meals: number }> = [];
for (const seed of [2018, 7, 99, 4242, 1234]) {
  let x = generateWorld(seed);
  let balanced = true;
  for (let i = 0; i < 26; i++) {
    x = applyAction(x, { type: 'advance-week' });
    if (sumBook(x.money) !== 0 || sumBook(x.credits) !== 0) balanced = false;
  }
  if (balanced) seedsOk++;
  const s = x.history[x.history.length - 1];
  runs.push({
    seed,
    running: s.running ?? 0,
    paused: s.paused ?? 0,
    unbuilt: x.projects.filter((p) => p.stage === 'building').length,
    meals: s.meals,
  });
}
ok('books balance every week across 5 seeds × 26 weeks', seedsOk === 5);
console.log(
  '     outcomes without a visitor:',
  runs
    .map(
      (r) =>
        `seed ${r.seed}: ${r.running} running, ${r.paused} paused, ${r.unbuilt} still building, ${r.meals} meals/wk`,
    )
    .join('; '),
);

console.log(fails ? `\n${fails} FAILED` : `\nALL OK in ${Date.now() - t0} ms`);
process.exit(fails ? 1 : 0);
