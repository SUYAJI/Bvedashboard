// Economic rules and invariants for model v3. Run: node --no-warnings scripts/econcheck.ts
import { generateWorld } from '../src/sim/world/generate.ts';
import { applyAction } from '../src/sim/engine.ts';
import type { World, Action } from '../src/sim/types.ts';
import { sumBook, totalStock, goodsInRequirements, bal, COMMONS, FUND, EXT } from '../src/sim/accounts.ts';
import { A } from '../src/sim/assumptions.ts';
import { CREDIT_LINE_FACTOR } from '../src/sim/trust.ts';
import {
  currentRound,
  fundAvailable,
  panelDraft,
  membersDraft,
  support,
  outcomeOf,
  draftTotal,
} from '../src/sim/fund.ts';
import { scenarioWorld } from '../src/sim/scenarios.ts';
import { runFuture, explain } from '../src/sim/futures.ts';
import { migrate } from '../src/sim/store.ts';
import { harvestFactor } from '../src/sim/calendar.ts';
import { cashOf, runway } from '../src/sim/economy.ts';
import { freeHoursFor } from '../src/sim/match.ts';
import { openPhase } from '../src/sim/projects.ts';

let failures = 0;
const ok = (cond: unknown, msg: string) => {
  if (!cond) failures++;
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`);
};
const run = (w: World, actions: Action[]) => actions.reduce((x, a) => applyAction(x, a), w);
const week: Action = { type: 'advance-week' };
const t0 = performance.now();

function audit(w: World): string | null {
  const m = sumBook(w.money);
  const c = sumBook(w.credits);
  if (Math.abs(m) > 0.05) return `money does not sum to zero (${m})`;
  if (Math.abs(c) > 0.05) return `credits do not sum to zero (${c})`;
  for (const [id, v] of Object.entries(w.money))
    if (id !== EXT && v < -0.05) return `money account ${id} is negative (${v})`;
  for (const [id, v] of Object.entries(w.credits)) {
    if (id === COMMONS) continue;
    const isPerson = w.people.some((p) => p.id === id);
    if (v < (isPerson ? -A.creditLine * CREDIT_LINE_FACTOR.steward : 0) - 0.05)
      return `credit account ${id} below its floor (${v})`;
  }
  if (bal(w, 'credits', COMMONS) > 0.05) return 'the commons holds credits it did not issue';
  const tot = totalStock(w);
  const req = goodsInRequirements(w);
  const keys = new Set([...Object.keys(w.goods.created), ...Object.keys(tot), ...Object.keys(req)]);
  for (const k of keys) {
    const created = (w.goods.created as Record<string, number>)[k] ?? 0;
    const destroyed = (w.goods.destroyed as Record<string, number>)[k] ?? 0;
    const have = ((tot as Record<string, number>)[k] ?? 0) + ((req as Record<string, number>)[k] ?? 0);
    if (Math.abs(created - destroyed - have) > 0.05)
      return `goods audit fails for ${k}: created ${created} - destroyed ${destroyed} != held ${have}`;
    if (((tot as Record<string, number>)[k] ?? 0) < -0.01) return `negative stock of ${k}`;
  }
  return null;
}

// ---- 1. Books balance every week, with and without a visitor ----------------
const arrive: Action = {
  type: 'arrive',
  name: 'Sky',
  neighborhoodId: 'cully',
  skills: ['carpentry', 'cooking', 'organizing'],
  interests: ['housing', 'food'],
  schedule: ['weekend', 'weekday-eve'],
  hoursPerWeek: 8,
  budget: 'modest',
  holdings: { tools: 4, lumber: 3 },
  grows: true,
};
let firstBreak: string | null = null;
let issuedOverHours = 0;
for (const seed of [2018, 7, 99]) {
  let w = generateWorld(seed);
  if (seed === 2018) w = applyAction(w, arrive);
  const e0 = audit(w);
  if (e0 && !firstBreak) firstBreak = `seed ${seed} at generation: ${e0}`;
  for (let i = 0; i < 30; i++) {
    w = applyAction(w, week);
    const e = audit(w);
    if (e && !firstBreak) firstBreak = `seed ${seed} week ${w.week}: ${e}`;
    // Credits are created only against hours worked this week.
    const issued = w.journal
      .filter((x) => x.week === w.week && x.cat === 'credits' && x.kind === 'earned' && x.from === COMMONS)
      .reduce((s, x) => s + x.amount, 0);
    const hours = Object.entries(w.links[w.week] ?? {})
      .filter(([k]) => k.startsWith('hours|') && (k.includes('|place:') || k.endsWith('|pool:store')))
      .reduce((s, [, v]) => s + v, 0);
    if (issued > hours * A.creditPerHour + 0.5) issuedOverHours++;
  }
}
ok(
  !firstBreak,
  `money and credits sum to zero, no account below its floor, goods audit holds every week (3 seeds, 30 weeks)${firstBreak ? `: ${firstBreak}` : ''}`,
);
ok(issuedOverHours === 0, 'credits issued each week never exceed hours actually worked at places');

// ---- 2. No loops ----------------------------------------------------------------
{
  let w = applyAction(generateWorld(42), arrive);
  const me = w.player!.personId;
  const store = w.projects.find((p) => p.id === 'pj-storehouse')!;
  const keepers = store.operation.crew[0];
  const before = bal(w, 'credits', me);
  w = applyAction(w, { type: 'commit', projectId: store.id, requirementId: keepers.id, amount: 2 });
  const c = w.commitments.find((x) => x.personId === me && x.status === 'active')!;
  w = applyAction(w, { type: 'withdraw', commitmentId: c.id });
  w = applyAction(w, week);
  ok(bal(w, 'credits', me) === before, 'joining and leaving a crew before the week runs earns nothing');
  const w2 = applyAction(w, { type: 'deposit', item: 'tools', qty: 2, toId: 'org-cacoon' });
  ok(bal(w2, 'credits', me) === bal(w, 'credits', me), 'giving goods records a gift but earns no credits');
  const other = w.people.find((p) => !p.isPlayer)!;
  ok(
    applyAction(w, { type: 'give-credits', personId: other.id, credits: 5 }) === w,
    'you cannot give credits you do not have',
  );
  ok(
    applyAction(w, { type: 'fund-contribute', dollars: 0 }) === w &&
      applyAction(w, { type: 'fund-contribute', dollars: 5000 }) === w,
    'fund contributions must be between $1 and $2,000',
  );
  // Earn credits, then check a redemption moves exactly the price and nothing is created.
  // A building crew with room: hours there count from the first week.
  const target = w.projects.find(
    (p) =>
      p.stage === 'building' &&
      openPhase(p)?.requirements.some((r) => r.kind === 'crew' && r.needed - r.committed >= 1),
  )!;
  const treq = openPhase(target)!.requirements.find((r) => r.kind === 'crew' && r.needed - r.committed >= 1)!;
  let w3 = applyAction(w, { type: 'commit', projectId: target.id, requirementId: treq.id, amount: 3 });
  w3 = run(w3, [week, week, week]);
  const earned = bal(w3, 'credits', me);
  ok(
    earned > 0 && earned <= 9 * A.creditPerHour + 0.01,
    `crew hours earn credits, ${A.creditPerHour} to the hour (${earned} credits for up to 9 hours at ${target.name})`,
  );
  const offerPlace = w3.projects.find(
    (p) => p.stage === 'operating' && (p.operation.offers ?? []).some((o) => o.credits <= earned && !o.item),
  );
  if (offerPlace) {
    const o = offerPlace.operation.offers!.find((x) => x.credits <= earned && !x.item)!;
    const out = applyAction(w3, { type: 'redeem', projectId: offerPlace.id, offerKey: o.key });
    ok(
      Math.abs(bal(out, 'credits', me) - (earned - o.credits)) < 0.01 &&
        Math.abs(sumBook(out.credits)) < 0.01,
      `redeeming "${o.label}" moves exactly ${o.credits} credits`,
    );
    let spam = w3;
    for (let i = 0; i < 20; i++)
      spam = applyAction(spam, { type: 'redeem', projectId: offerPlace.id, offerKey: o.key });
    ok(bal(spam, 'credits', me) >= 0, 'repeated redemptions stop at zero and at the weekly capacity');
  }
  ok(freeHoursFor(w3, me) <= 8, 'crew commitments use up real hours');
}

// ---- 3. The Cooperation Fund -------------------------------------------------
{
  let w = applyAction(generateWorld(2018), arrive);
  const r = currentRound(w)!;
  ok(
    r && r.proposals.length >= 3,
    `round 1 opens with ${r?.proposals.length} proposals computed from places' state`,
  );
  ok(
    r.proposals.every((p) => p.amount > 0 && p.basis.length > 0),
    'every proposal states an amount and why it was put forward',
  );
  const { spendable, floor } = fundAvailable(w);
  const pd = panelDraft(w, r, spendable);
  ok(
    draftTotal(pd) <= spendable,
    `the panel's draft stays within what can be spent ($${draftTotal(pd)} of $${spendable}, $${floor} floor)`,
  );
  const s = support(w, r, pd, pd, spendable);
  ok(s.panel + s.player === s.voters, 'every voting member supports exactly one draft');
  // The panel is a sample: the draft that serves the whole membership should win against it, and doing nothing should not.
  const sw = scenarioWorld('winter-round')!;
  const sr = currentRound(sw)!;
  const sf = fundAvailable(sw);
  const spd = panelDraft(sw, sr, sf.spendable);
  const md = support(sw, sr, spd, membersDraft(sw, sr, sf.spendable), sf.spendable);
  const nothing = support(sw, sr, spd, {}, sf.spendable);
  ok(
    md.player >= md.panel,
    `a draft built for the whole membership wins against the panel's (${md.player} to ${md.panel})`,
  );
  ok(
    nothing.player < nothing.panel,
    `keeping everything loses against the panel (${nothing.player} to ${nothing.panel})`,
  );
  // A draft that tries to overspend is scaled down.
  const greedy: Record<string, number> = {};
  for (const p of r.proposals) greedy[p.id] = p.amount * 10;
  w = applyAction(w, { type: 'fund-draft', round: r.n, lines: greedy });
  ok(
    draftTotal(currentRound(w)!.playerDraft) <= spendable + 1,
    'a draft is capped at each request and at what can be spent',
  );
  // Decide the round and check the money moved where the adopted draft said.
  const fundBefore = bal(w, 'money', FUND);
  w = run(w, [week, week, week, week]);
  const decided = w.fund.rounds.find((x) => x.n === r.n)!;
  ok(
    decided.status === 'decided' && !!decided.adopted,
    `round 1 decided: ${decided.adopted} draft adopted (${decided.support ? `${decided.support.player} for yours, ${decided.support.panel} for the panel's` : 'no vote'})`,
  );
  const allocated = draftTotal(decided.allocations);
  ok(
    allocated <= (decided.available ?? 0) - (decided.floor ?? 0) + 1,
    `allocations ($${allocated}) never dip into the reserve floor`,
  );
  ok(fundBefore > 0 && currentRound(w)?.n === 2, 'the next round opens as soon as one is decided');
  const outcomes = decided.proposals.map((p) => outcomeOf(w, decided, p).status);
  ok(
    outcomes.every((s2) => ['achieved', 'in progress', 'missed', 'not funded'].includes(s2)),
    `each proposal's outcome is tracked (${outcomes.join(', ')})`,
  );
  // The fund only pays out what it holds.
  ok(bal(w, 'money', FUND) >= -0.01, 'the fund never goes below zero');
}

// ---- 4. Futures ------------------------------------------------------------------
{
  const base = run(applyAction(generateWorld(2018), arrive), [week, week]);
  const snapshot = JSON.stringify(base);
  const r = currentRound(base)!;
  const reserve = { id: 'keep', label: 'Keep it', kind: 'draft' as const, draft: {}, color: '#000' };
  const panel = { id: 'panel', label: 'Panel', kind: 'panel' as const, color: '#111' };
  const allIn: Record<string, number> = {};
  for (const p of r.proposals) allIn[p.id] = p.amount;
  const spend = { id: 'spend', label: 'Spend it', kind: 'draft' as const, draft: allIn, color: '#222' };
  const t = performance.now();
  const a = runFuture(base, panel, 12);
  const a2 = runFuture(base, panel, 12);
  const b = runFuture(base, reserve, 12);
  const c = runFuture(base, spend, 12);
  const ms = performance.now() - t;
  ok(JSON.stringify(a.series) === JSON.stringify(a2.series), 'the same future run twice is identical');
  ok(JSON.stringify(base) === snapshot, 'running futures does not touch the real world');
  ok(
    JSON.stringify(a.series) !== JSON.stringify(b.series),
    'keeping everything in reserve leads somewhere different from the panel’s draft',
  );
  const why = explain(a, b, base);
  ok(why.length >= 1, `the difference is explained (${why.length} reasons): ${why[0]}`);
  ok(b.totals.fundEnd > a.totals.fundEnd, 'a future that spends nothing ends with more in the fund');
  console.log(
    '   futures:',
    [a, b, c]
      .map(
        (f) =>
          `${f.spec.label}: meals ${f.totals.meals}, room-weeks ${f.totals.roomWeeks}, fund $${f.totals.fundEnd}`,
      )
      .join(' | '),
    `(${Math.round(ms)} ms for 4 futures)`,
  );
  ok(ms < 6000, 'four 12-week futures run in a few seconds');
  // Institutions experiment.
  const noStore = runFuture(
    base,
    { id: 'ns', label: 'No Storehouse', kind: 'policy', policy: { storehouse: false }, color: '#333' },
    16,
  );
  const withStore = runFuture(base, { id: 'ws', label: 'With', kind: 'panel', color: '#444' }, 16);
  ok(
    noStore.totals.spoiled > withStore.totals.spoiled && noStore.totals.meals < withStore.totals.meals,
    `without the Storehouse more food spoils (${noStore.totals.spoiled} vs ${withStore.totals.spoiled}) and fewer meals are shared (${noStore.totals.meals} vs ${withStore.totals.meals})`,
  );
}

// ---- 5. Balance: outcomes vary with conditions --------------------------------
{
  const rows: string[] = [];
  let prosper = 0;
  let struggle = 0;
  let notAll = 0;
  const different = new Set<string>();
  for (const seed of [2018, 7, 99, 4242, 1234]) {
    let w = generateWorld(seed);
    for (let i = 0; i < 24; i++) w = applyAction(w, week);
    const running = w.projects.filter((p) => p.stage === 'operating');
    const healthy = running.filter((p) => runway(w, p) >= 8 || cashOf(w, p) > 300);
    const troubled = w.projects.filter(
      (p) => p.stage === 'paused' || p.stage === 'building' || p.arrears > 0,
    );
    if (healthy.length >= 3) prosper++;
    if (troubled.length >= 1) struggle++;
    if (running.length < w.projects.length) notAll++;
    different.add(w.projects.map((p) => p.stage[0]).join(''));
    rows.push(
      `${seed}: ${running.length} running, ${healthy.length} healthy, ${troubled.length} struggling or unbuilt`,
    );
  }
  console.log('   ' + rows.join('\n   '));
  ok(prosper === 5, 'in every seed some places prosper without the visitor');
  ok(
    struggle === 5 && notAll === 5,
    'in every seed some places struggle or are not yet built, without the visitor',
  );
  ok(different.size >= 3, `different seeds produce different patterns (${different.size} distinct of 5)`);
}

// ---- 6. Seasons and migration ---------------------------------------------------
ok(harvestFactor(10) < harvestFactor(0), 'December harvests less than October');
{
  const old = {
    seed: 7,
    actions: [
      arrive,
      { type: 'advance-week' },
      { type: 'set-permission', field: 'needs', level: 'network' },
      { type: 'commit', projectId: 'x', requirementId: 'y', amount: 2 },
    ] as Action[],
  };
  const m = migrate(old)!;
  ok(
    m.seed === 7 && m.actions.length === 2 && m.actions[0].type === 'arrive' && !!m.notice,
    'a save from model v2 keeps the profile and settings, restarts the world, and explains why',
  );
  const replayed = m.actions.reduce((w, a) => applyAction(w, a), generateWorld(m.seed));
  ok(!!replayed.player && replayed.week === 0, 'the migrated save replays cleanly under the new model');
}

console.log(failures ? `\n${failures} FAILED` : `\nALL OK in ${Math.round(performance.now() - t0)} ms`);
process.exit(failures ? 1 : 0);
