// Regression check for the winter round's Run button: pressing Run while a hand
// is still being dealt must run that hand's full lines under that hand's name,
// and give the same future as the every-hand comparison. Before the fix, Run
// captured a half-dealt table and labeled it with the hand's name.
// Run: node --no-warnings scripts/roundcheck.ts
import { futureFrames } from '../src/stage/frames.ts';
import { dealStep, linesForRun, runLabel, linesKey, sameLines, total, CHIP } from '../src/stage/hand.ts';
import { runFuture, type FutureSpec } from '../src/sim/futures.ts';
import { scenarioWorld } from '../src/sim/scenarios.ts';
import { currentRound, panelDraft, membersDraft } from '../src/sim/fund.ts';
import { preset, PRESETS, type Lines } from '../src/sim/drafts.ts';

const t0 = Date.now();
let fails = 0;
const ok = (name: string, cond: boolean, detail = '') => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`);
  if (!cond) fails++;
};

// The round as the table sets it up (src/stage/Round.tsx): the money on the table
// is what the fund will hold at the decision, less the reserve floor.
const w = scenarioWorld('winter-round')!;
const round = currentRound(w)!;
const policy = { reserveFloor: w.policy.reserveFloor, storehouse: true, fund: true, credits: true };
const atDecision =
  runFuture(
    w,
    { id: 'probe', label: 'probe', kind: 'panel', policy, color: '#fff' },
    round.decidesWeek - w.week,
  ).rounds[0]?.available ?? 0;
const spendable = Math.max(0, atDecision - Math.round(atDecision * w.policy.reserveFloor));
const panel = panelDraft(w, round, spendable),
  members = membersDraft(w, round, spendable);
const ids = round.proposals.map((p) => p.id);
const hands = PRESETS.map((h) => ({
  id: h.id,
  label: h.label,
  lines: preset(h.id, round.proposals, spendable, panel, members),
}));
const totalsOf = (lines: Lines, label: string) => {
  const spec: FutureSpec = {
    id: linesKey(lines),
    label,
    kind: 'draft',
    draft: { ...lines },
    policy,
    color: '#fff',
  };
  const t = futureFrames(w, spec, 12).result.totals;
  return `${t.meals} meals / ${t.roomWeeks} room-weeks / $${Math.round(t.fundEnd)}`;
};

/** Every table state a deal passes through, from `from` to the hand's lines, including the start. */
function dealStates(from: Lines, to: Lines): { states: Lines[]; finished: boolean } {
  const states = [from];
  let cur = from;
  for (let i = 0; i < 500; i++) {
    const s = dealStep(cur, to, ids);
    if (!s) return { states, finished: sameLines(cur, to) };
    cur = s.next;
    states.push(cur);
  }
  return { states, finished: false };
}

// 1. The reported case: choose "Build for later", press Run at once.
const build = hands.find((h) => h.id === 'build')!;
const untouched: Lines = {};
const runNow = linesForRun(untouched, build.lines);
ok(
  'Run pressed at once uses the full Build for later lines',
  sameLines(runNow, build.lines),
  `${total(runNow)} of ${total(build.lines)} dollars`,
);
ok('…and is called Build for later', runLabel(runNow, build) === build.label);
const yours = totalsOf(runNow, build.label),
  compared = totalsOf(build.lines, build.label);
ok('…and gives the same future as the every-hand comparison row', yours === compared, yours);
const halfDealt = totalsOf(untouched, build.label);
ok(
  'the half-dealt table the old Run captured is a different future, so this check would have caught it',
  halfDealt !== compared,
  `${halfDealt} vs ${compared}`,
);
ok(
  'a half-dealt table is never given the hand’s name',
  runLabel(untouched, build) !== build.label,
  runLabel(untouched, build),
);

// 2. Every hand, dealt from every other hand, with Run pressed at every tick.
let states = 0,
  wrongLines = 0,
  wrongLabel = 0,
  misnamed = 0,
  overdrawn = 0,
  unfinished = 0;
for (const from of [{ id: 'empty', lines: {} as Lines }, ...hands]) {
  for (const to of hands) {
    const d = dealStates(from.lines, to.lines);
    if (!d.finished) unfinished++;
    for (const s of d.states) {
      states++;
      const l = linesForRun(s, to.lines);
      if (!sameLines(l, to.lines)) wrongLines++;
      if (runLabel(l, to) !== to.label) wrongLabel++;
      if (!sameLines(s, to.lines) && runLabel(s, to) === to.label) misnamed++;
      if (total(s) > spendable) overdrawn++;
    }
  }
}
ok(
  'every deal ends exactly on the hand’s lines',
  unfinished === 0,
  `${hands.length + 1} starting tables × ${hands.length} hands`,
);
ok('Run at any tick of a deal runs the hand’s full lines', wrongLines === 0, `${states} table states`);
ok('Run at any tick of a deal is labeled with the hand', wrongLabel === 0);
ok('no partial table ever carries a hand’s name', misnamed === 0);
ok('a deal never puts more on the table than there is to give', overdrawn === 0, `$${spendable} to give`);

// 3. Every hand run at once agrees with its row in "Run all hands".
const disagree = hands
  .filter((h) => totalsOf(linesForRun({}, h.lines), h.label) !== totalsOf(h.lines, h.label))
  .map((h) => h.label);
ok(
  'every hand pressed at once matches its every-hand row',
  disagree.length === 0,
  disagree.join(', ') || `${hands.length} hands`,
);

// 4. Tables that are not a hand are named for what they are.
const edited = {
  ...build.lines,
  [Object.keys(build.lines)[0]]: build.lines[Object.keys(build.lines)[0]] - CHIP,
};
ok(
  'a dealt hand edited by one chip is "Your draft"',
  runLabel(linesForRun(edited, null), build) === 'Your draft',
);
ok(
  'an untouched table with no hand is "Nothing allotted"',
  runLabel(linesForRun({}, null), null) === 'Nothing allotted',
);

console.log(fails ? `\n${fails} FAILED` : `\nALL OK in ${Date.now() - t0} ms`);
process.exit(fails ? 1 : 0);
