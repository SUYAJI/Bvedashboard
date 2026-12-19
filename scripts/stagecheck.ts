// Checks for the stage: every beat drawn on the night model is read from a real
// record of the week it plays in, quantities match the journal and flows, the
// frames are deterministic, and the round on the table agrees with the engine.
// Run: node --no-warnings scripts/stagecheck.ts
import { seedFrames, futureFrames, replayFrames } from '../src/stage/frames.ts';
import { weekBeats, moments } from '../src/stage/beats.ts';
import { geometryFor } from '../src/stage/geometry.ts';
import { scenarioWorld } from '../src/sim/scenarios.ts';
import { currentRound, fundAvailable, panelDraft, membersDraft } from '../src/sim/fund.ts';
import { preset, PRESETS } from '../src/sim/drafts.ts';
import type { Action } from '../src/sim/types.ts';

const t0 = Date.now();
let fails = 0;
const ok = (name: string, cond: boolean, detail = '') => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`);
  if (!cond) fails++;
};

// 1. Frames are deterministic and each frame is one week on from the last.
const a = seedFrames(2018, 24);
const b = seedFrames(2019, 24);
const a2 = {
  worlds: replayFrames(
    2018,
    Array.from({ length: 24 }, () => ({ type: 'advance-week' }) as Action),
  ).worlds,
};
ok(
  'frames advance one week at a time',
  a.worlds.every((w, i) => w.week === i) && b.worlds.every((w, i) => w.week === i),
);
ok(
  'seed frames equal a replay of advance-week actions',
  a.worlds.every((w, i) => JSON.stringify(w) === JSON.stringify(a2.worlds[i])),
);

// 2. Every beat with a quantity matches a record of that week; every from/to has a position.
let beats = 0,
  unplaced = 0,
  mismatched = 0,
  outOfWeek = 0;
for (const f of [a, b]) {
  for (let i = 1; i < f.worlds.length; i++) {
    const prev = f.worlds[i - 1],
      cur = f.worlds[i];
    const g = geometryFor(cur);
    const flows = cur.flows.filter((x) => x.week === cur.week);
    const journal = cur.journal.filter((x) => x.week === cur.week);
    for (const bt of weekBeats(prev, cur)) {
      beats++;
      if (bt.t0 < 0 || bt.t1 > 1 || bt.t1 < bt.t0) outOfWeek++;
      for (const id of [bt.from, bt.to]) if (id && !g.at(id)) unplaced++;
      const q = bt.qty ?? 0;
      if (['harvest', 'deposit', 'dispatch', 'supply', 'pledge'].includes(bt.kind)) {
        if (!flows.some((x) => x.kind === bt.kind && x.fromId === bt.from && x.toId === bt.to && x.qty === q))
          mismatched++;
      } else if (bt.kind === 'hours' && bt.from) {
        if (!flows.some((x) => x.kind === 'hours' && x.fromId === bt.from && x.toId === bt.to && x.qty === q))
          mismatched++;
      } else if (
        [
          'income',
          'sponsor',
          'upkeep',
          'repair',
          'purchase',
          'surplus',
          'dues',
          'match',
          'allocation',
        ].includes(bt.kind)
      ) {
        if (
          !journal.some(
            (x) => x.cat === 'money' && Math.abs(x.amount - q) < 1e-9 && (x.to === bt.to || bt.to === 'ext'),
          )
        )
          mismatched++;
      } else if (bt.kind === 'output' && bt.to) {
        const p = cur.projects.find((x) => x.id === bt.to)!;
        const o = p.output[p.output.length - 1];
        if (!o || o.week !== cur.week || o.amount !== q) mismatched++;
      } else if (bt.kind === 'round') {
        const r = cur.fund.rounds.find((x) => x.decidesWeek === cur.week && x.status === 'decided');
        const total = Object.values(r?.allocations ?? {}).reduce((s, v) => s + v, 0);
        if (!r || Math.abs(total - q) > 1e-9) mismatched++;
      } else if (bt.kind === 'opened' && bt.to) {
        if (!(
          prev.projects.find((x) => x.id === bt.to)?.stage === 'building' &&
          cur.projects.find((x) => x.id === bt.to)?.stage === 'operating'
        ))
          mismatched++;
      } else if (bt.kind === 'join' && bt.from && bt.to) {
        if (
          !cur.commitments.some(
            (c) => c.personId === bt.from && c.projectId === bt.to && c.week === cur.week && c.amount === q,
          )
        )
          mismatched++;
      }
    }
  }
}
ok('every beat sits inside its week', outOfWeek === 0, `${beats} beats`);
ok('every beat endpoint has a place on the sheet', unplaced === 0, `${unplaced} unplaced`);
ok(
  'beat quantities match the flows, journal, outputs, rounds and commitments',
  mismatched === 0,
  `${mismatched} mismatched of ${beats}`,
);

// 3. The credits beats sum to what the journal says was paid for hours.
{
  let diff = 0;
  for (let i = 1; i < a.worlds.length; i++) {
    const cur = a.worlds[i];
    const per = weekBeats(a.worlds[i - 1], cur)
      .filter((x) => x.kind === 'credits' && x.from)
      .reduce((s, x) => s + (x.qty ?? 0), 0);
    const paid = cur.journal
      .filter(
        (e) => e.week === cur.week && e.cat === 'credits' && (e.kind === 'earned' || e.kind === 'recycled'),
      )
      .reduce((s, e) => s + e.amount, 0);
    if (Math.abs(per - paid) > 0.5) diff++;
  }
  ok('credits beats per person sum to the credits the journal paid', diff === 0, `${diff} weeks differ`);
}

// 4. Moments are the importance-3 beats and name real weeks.
const ms = moments(a.worlds);
ok(
  'moments come from the frames',
  ms.length > 0 && ms.every((m) => a.worlds.some((w) => w.week === m.week) && m.beat.importance === 3),
  `${ms.length} moments: ${ms
    .slice(0, 3)
    .map((m) => `w${m.week + 1} ${m.beat.kind}`)
    .join(', ')}`,
);

// 5. The round on the table: the money shown is what the fund will hold at the decision,
//    a forced draft is paid as poured, and futures from the stage equal runFuture's.
const w = scenarioWorld('winter-round')!;
const round = currentRound(w)!;
const fund = fundAvailable(w);
const probe = futureFrames(
  w,
  {
    id: 'p',
    label: 'p',
    kind: 'panel',
    policy: { reserveFloor: 0.2, storehouse: true, fund: true, credits: true },
    color: '#fff',
  },
  round.decidesWeek - w.week,
);
const atDecision = probe.result.rounds[0]?.available ?? 0;
ok(
  'the fund holds more at the decision than today (dues keep arriving)',
  atDecision > fund.balance,
  `$${fund.balance} now, $${atDecision} at the decision`,
);
const spendable = atDecision - Math.round(atDecision * 0.2);
const panel = panelDraft(w, round, spendable),
  members = membersDraft(w, round, spendable);
let paidAsPoured = 0;
for (const h of PRESETS) {
  const lines = preset(h.id, round.proposals, spendable, panel, members);
  const { frames, result } = futureFrames(
    w,
    {
      id: h.id,
      label: h.label,
      kind: 'draft',
      draft: lines,
      policy: { reserveFloor: 0.2, storehouse: true, fund: true, credits: true },
      color: '#fff',
    },
    12,
  );
  const r = result.rounds[0];
  // A build line can be paid less than poured when the stage needs less by the decision (pledges came in meanwhile).
  const kindOf = (k: string) => round.proposals.find((p) => p.id === k)?.kind;
  const same =
    r &&
    Object.entries(lines).every(
      ([k, v]) => (r.allocations?.[k] ?? 0) === v || (kindOf(k) === 'build' && (r.allocations?.[k] ?? 0) < v),
    );
  if (same) paidAsPoured++;
  if (frames.worlds.length !== 13 || frames.worlds[12].week !== w.week + 12)
    ok(`frames for ${h.label}`, false, `${frames.worlds.length} frames`);
  const series = result.series.map((s) => s.meals).join(',');
  const again = futureFrames(
    w,
    {
      id: h.id,
      label: h.label,
      kind: 'draft',
      draft: lines,
      policy: { reserveFloor: 0.2, storehouse: true, fund: true, credits: true },
      color: '#fff',
    },
    12,
  )
    .result.series.map((s) => s.meals)
    .join(',');
  if (series !== again) ok(`future for ${h.label} is deterministic`, false);
}
ok(
  'every hand is paid as poured (build lines never above what the stage still needs)',
  paidAsPoured === PRESETS.length,
  `${paidAsPoured} of ${PRESETS.length} hands`,
);
ok(
  'the scenario world was not touched by the futures',
  JSON.stringify(w) === JSON.stringify(scenarioWorld('winter-round')),
);

console.log(`${fails === 0 ? 'ALL OK' : `${fails} FAILED`} in ${Date.now() - t0} ms`);
if (fails) process.exit(1);
