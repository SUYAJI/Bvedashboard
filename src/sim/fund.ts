// The Cooperation Fund: pooled simulated dollars, allocated together once a month.
//
// Each round:
//   1. When it opens, places put forward proposals computed from their actual
//      state: money missing for a stage, a running-cost gap, a repair, winter food.
//   2. A panel of seven members, drawn by lot, drafts an allocation.
//   3. Any member (the visitor included) may put forward another draft.
//   4. Every voting member compares the drafts using their own priorities and
//      supports the one that serves them better. The draft with more support
//      is adopted. Ties go to the panel.
//   5. Money moves from the fund to the places, and each allocation is checked
//      later against what it was meant to achieve.
//
// Member priorities are a model, written out in `memberScore` below.

import type { World, Id, Person, FundProposal, FundRound, Project } from './types.ts';
import { A } from './assumptions.ts';
import { post, bal, FUND } from './accounts.ts';
import { makeRng, subSeed } from './rng.ts';
import { hops } from './geo-graph.ts';
import { cashOf, expectedNet, runs, upkeepNow, STOREHOUSE_PROJECT, priceOf, buy } from './economy.ts';
import { harvestFactor } from './calendar.ts';
import { openPhase, buildProgress, findRequirement } from './projects.ts';

const r10 = (x: number) => Math.round(x / 10) * 10;
const ESSENTIAL = new Set(['food', 'housing', 'care']);

function hashStr(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function currentRound(w: World): FundRound | undefined {
  const r = w.fund.rounds[w.fund.rounds.length - 1];
  return r && r.status === 'open' ? r : undefined;
}

export function lastDecided(w: World): FundRound | undefined {
  for (let i = w.fund.rounds.length - 1; i >= 0; i--)
    if (w.fund.rounds[i].status === 'decided') return w.fund.rounds[i];
  return undefined;
}

/** What the fund could allocate if the round were decided now. */
export function fundAvailable(w: World): { balance: number; floor: number; spendable: number } {
  const balance = Math.round(Math.max(0, bal(w, 'money', FUND)));
  const floor = Math.round(balance * w.policy.reserveFloor);
  return { balance, floor, spendable: Math.max(0, balance - floor) };
}

/** Proposals come from the state of the places, not from a script. */
export function generateProposals(w: World, n: number): FundProposal[] {
  const out: FundProposal[] = [];
  const decides = w.week + A.roundWeeks;
  const id = (s: string) => `fp-${n}-${s}`;
  for (const p of w.projects) {
    const essential = ESSENTIAL.has(p.category) || ESSENTIAL.has(p.operation.satisfies);
    if (p.stage === 'building') {
      const ph = openPhase(p);
      for (const r of ph?.requirements ?? []) {
        if (r.kind !== 'funding') continue;
        const gap = r.needed - r.committed;
        if (gap < 50) continue;
        out.push({
          id: id(`${p.id}-${r.id}`),
          round: n,
          projectId: p.id,
          kind: 'build',
          requirementId: r.id,
          amount: r10(Math.min(gap, 1500)),
          essential,
          purpose: `${r.label} for "${ph!.label}"`,
          intent: `Finish "${ph!.label}" by week ${decides + 8}`,
          basis: `$${r.committed} of $${r.needed} raised. The stage cannot finish without it.`,
        });
      }
    }
    if (p.stage === 'building' && w.policy.storehouse) {
      // Materials nobody in the network holds any more can be bought, if members choose to pay for them.
      const ph = openPhase(p);
      for (const r of ph?.requirements ?? []) {
        if (r.kind !== 'item' || !r.item || r.committed >= r.needed) continue;
        const gap = r.needed - r.committed;
        const pooled = w.stock['org-cacoon']?.[r.item] ?? 0;
        const held = w.people.reduce((s, x) => s + (w.stock[x.id]?.[r.item!] ?? 0), 0);
        if (pooled >= gap || held >= gap * 2) continue;
        out.push({
          id: id(`${p.id}-${r.id}-buy`),
          round: n,
          projectId: p.id,
          kind: 'materials',
          requirementId: r.id,
          amount: r10(Math.max(20, gap * priceOf(r.item, true))),
          essential,
          purpose: `Buy ${gap} ${r.label.toLowerCase()} for "${ph!.label}"`,
          intent: `Finish "${ph!.label}" by week ${decides + 8}`,
          basis: `${r.committed} of ${r.needed} given so far; the Storehouse has ${pooled} and few people hold any.`,
        });
      }
    }
    if (runs(p) && p.operation.upkeep > 0) {
      const { net } = expectedNet(w, p);
      const cash = cashOf(w, p);
      const weeks = net < 0 ? Math.max(0, cash) / -net : Infinity;
      if (net < 0 && weeks < 10) {
        const amount = r10(Math.max(100, Math.min(1500, -net * 10 - Math.max(0, cash) + p.arrears)));
        out.push({
          id: id(`${p.id}-op`),
          round: n,
          projectId: p.id,
          kind: 'operate',
          amount,
          essential,
          purpose: `Running costs for ${p.name}`,
          intent: `Keep ${p.name} running through week ${decides + 8}`,
          basis: `Takes in $${Math.round(-net)} a week less than it costs to run; ${weeks < 1 ? 'no' : Math.floor(weeks)} ${Math.floor(weeks) === 1 ? 'week' : 'weeks'} of cash left${p.arrears > 0 ? `, $${Math.round(p.arrears)} owed` : ''}.`,
        });
      }
    }
    if (runs(p) && p.operation.repairCost > 0 && p.condition < 0.6) {
      out.push({
        id: id(`${p.id}-fix`),
        round: n,
        projectId: p.id,
        kind: 'repair',
        amount: r10(p.operation.repairCost * (0.95 - p.condition)),
        essential,
        purpose: `Repairs at ${p.name}`,
        intent: `Bring ${p.name} back into good repair within four weeks`,
        basis: `Condition ${Math.round(p.condition * 100)}%. Below ${Math.round(A.conditionPause * 100)}% it cannot run at all.`,
      });
    }
  }
  // Winter food: the kitchens' produce needs against what the farm will send.
  const store = w.projects.find((p) => p.id === STOREHOUSE_PROJECT);
  const kitchens = w.projects.filter(
    (p) => runs(p) && p.operation.supplies.some((s) => s.item === 'produce'),
  );
  if (store && runs(store) && kitchens.length && w.policy.storehouse) {
    const demand = kitchens.reduce(
      (s, k) => s + (k.operation.supplies.find((x) => x.item === 'produce')?.perWeek ?? 0),
      0,
    );
    let hf = 0;
    for (let k = 1; k <= 6; k++) hf += harvestFactor(w.week + k) / 6;
    const farm = w.producers.filter((x) => x.item === 'produce').reduce((s, x) => s + x.perWeek, 0) * 0.55;
    const short = Math.max(0, demand - farm * hf);
    if (short >= 6) {
      const amount = r10(Math.min(1500, short * 6 * priceOf('produce', true)));
      out.push({
        id: id('winter-food'),
        round: n,
        projectId: STOREHOUSE_PROJECT,
        kind: 'winter-food',
        amount,
        essential: true,
        purpose: 'Produce for the kitchens, bought together',
        intent: 'Keep the kitchens supplied with produce for the next eight weeks',
        basis: `The kitchens use ${demand} boxes a week; the gardens and farm will send about ${Math.round(farm * hf)}. Short by about ${Math.round(short)} a week.`,
      });
    }
  }
  out.push({
    id: id('match'),
    round: n,
    projectId: FUND,
    kind: 'match',
    amount: A.matchPool,
    essential: false,
    purpose: 'Match neighbors’ pledges one for one',
    intent: 'Double what neighbors pledge to stages this month',
    basis: 'Matching encourages small pledges. It competes with every other request.',
  });
  // Keep it to a decidable number: essentials first, then the most advanced.
  out.sort(
    (a, b) =>
      Number(b.essential) - Number(a.essential) ||
      (a.kind === 'match' ? 1 : 0) - (b.kind === 'match' ? 1 : 0) ||
      a.amount - b.amount,
  );
  const capped = out.filter((x) => x.kind !== 'match').slice(0, 7);
  capped.push(out.find((x) => x.kind === 'match')!);
  return capped;
}

/** Members who take part in deciding: dues payers and anyone active in the last eight weeks. */
export function voters(w: World): Person[] {
  return w.people.filter(
    (p) =>
      !p.isPlayer &&
      (p.dues > 0 ||
        w.commitments.some((c) => c.personId === p.id && c.status === 'active') ||
        w.events.some((e) => e.week >= w.week - 8 && e.attendees.includes(p.id))),
  );
}

/** How much a member values a proposal being fully funded. */
export function memberScore(w: World, m: Person, prop: FundProposal): number {
  if (prop.kind === 'match') return 1 + (m.budget !== 'tight' ? 0.6 : 0);
  const p = w.projects.find((x) => x.id === prop.projectId);
  if (!p) return 1;
  let s = 1;
  if (prop.essential) s += 1;
  // Winter food reaches the people who eat at the kitchens, not the Storehouse's street.
  const near =
    prop.kind === 'winter-food'
      ? w.projects
          .filter((k) => runs(k) && k.operation.supplies.some((x) => x.item === 'produce'))
          .map((k) => k.neighborhoodId)
      : [p.neighborhoodId];
  const h = Math.min(...near.map((n) => hops(w, m.neighborhoodId, n)), 9);
  s += h === 0 ? 1.2 : h === 1 ? 0.6 : 0;
  if (m.interests.includes(p.category)) s += 0.5;
  if (w.commitments.some((c) => c.personId === m.id && c.projectId === p.id && c.status === 'active'))
    s += 0.8;
  if ((prop.kind === 'operate' || prop.kind === 'repair') && (p.stage === 'paused' || p.arrears > 0))
    s += 0.6;
  if (prop.kind === 'build' && buildProgress(p) > 0.6) s += 0.4;
  if (prop.kind === 'winter-food') s += 0.4;
  return s;
}

/** How strongly a member wants money kept in reserve (0..4). A fixed trait per person. */
export function prudence(m: Person): number {
  return ((hashStr(m.id) % 1000) / 1000) * 4;
}

/**
 * A member's satisfaction with a draft. Each dollar toward something they value
 * counts, with diminishing returns (the first hundred dollars to a request
 * matter more than the tenth), and money kept in reserve counts for the prudent.
 */
const gain = (dollars: number) => Math.pow(Math.max(0, dollars) / 100, 0.6);

export function utility(
  w: World,
  m: Person,
  round: FundRound,
  draft: Record<Id, number>,
  spendable: number,
): number {
  let u = 0;
  let spent = 0;
  for (const prop of round.proposals) {
    const a = Math.min(draft[prop.id] ?? 0, prop.amount);
    spent += a;
    u += memberScore(w, m, prop) * gain(a);
  }
  const kept = Math.max(0, spendable - spent);
  return u + prudence(m) * 0.5 * gain(kept);
}

/**
 * The panel's draft. The seven panel members allocate ten dollars at a time to
 * whichever request (or the reserve) adds most to their combined satisfaction,
 * using the same utility every member votes with. Because returns diminish,
 * this spreads money, but not evenly: it follows what the panel values.
 */
export function panelDraft(w: World, round: FundRound, spendable: number): Record<Id, number> {
  const panel = round.panel.map((id) => w.people.find((p) => p.id === id)).filter(Boolean) as Person[];
  return allocateFor(w, round, spendable, panel);
}

/** The draft that would satisfy the whole membership most, by the same method. The panel is a sample and can differ from it. */
export function membersDraft(w: World, round: FundRound, spendable: number): Record<Id, number> {
  return allocateFor(w, round, spendable, voters(w));
}

function allocateFor(w: World, round: FundRound, spendable: number, panel: Person[]): Record<Id, number> {
  if (!panel.length) return {};
  const value = new Map(
    round.proposals.map((prop) => [prop.id, panel.reduce((s, m) => s + memberScore(w, m, prop), 0)]),
  );
  const prudent = panel.reduce((s, m) => s + prudence(m) * 0.5, 0);
  const step = 10;
  const out: Record<Id, number> = {};
  let kept = Math.floor(spendable / step) * step;
  while (kept >= step) {
    let best: FundProposal | null = null;
    let bestGain = 0;
    for (const prop of round.proposals) {
      const a = out[prop.id] ?? 0;
      if (a + step > prop.amount) continue;
      const g = value.get(prop.id)! * (gain(a + step) - gain(a));
      if (g > bestGain) {
        bestGain = g;
        best = prop;
      }
    }
    const loss = prudent * (gain(kept) - gain(kept - step));
    if (!best || bestGain <= loss) break;
    out[best.id] = (out[best.id] ?? 0) + step;
    kept -= step;
  }
  return out;
}

export function draftTotal(d: Record<Id, number> | undefined): number {
  return Object.values(d ?? {}).reduce((a, b) => a + b, 0);
}

/** Count how many voting members prefer each draft. The visitor votes for their own. */
export function support(
  w: World,
  round: FundRound,
  panel: Record<Id, number>,
  player0: Record<Id, number>,
  spendable: number,
): { panel: number; player: number; voters: number } {
  const player = cleanDraft(round, player0, spendable);
  let a = 0;
  let b = 1;
  const vs = voters(w);
  for (const m of vs) {
    const ua = utility(w, m, round, panel, spendable);
    const ub = utility(w, m, round, player, spendable);
    if (ub > ua + 1e-9) b++;
    else a++;
  }
  return { panel: a, player: b, voters: vs.length + 1 };
}

export function openRound(w: World) {
  const n = w.fund.rounds.length + 1;
  const rng = makeRng(subSeed(w.seed, 900_001 + n));
  const pool = voters(w);
  const panel = rng.sample(pool, Math.min(7, pool.length)).map((p) => p.id);
  w.fund.rounds.push({
    n,
    opensWeek: w.week,
    decidesWeek: w.week + A.roundWeeks,
    proposals: generateProposals(w, n),
    panel,
    status: 'open',
  });
}

/** Normalize a draft: only this round's proposals, no line above its request, total within what can be spent. */
export function cleanDraft(
  round: FundRound,
  lines: Record<Id, number>,
  spendable: number,
): Record<Id, number> {
  const out: Record<Id, number> = {};
  for (const prop of round.proposals) {
    const v = Math.round(Math.max(0, Math.min(prop.amount, lines[prop.id] ?? 0)));
    if (v > 0) out[prop.id] = v;
  }
  const total = draftTotal(out);
  if (total > spendable && total > 0) {
    const k = spendable / total;
    for (const key of Object.keys(out)) out[key] = Math.floor(out[key] * k);
  }
  return out;
}

export interface Decision {
  round: FundRound;
  lines: Array<{ prop: FundProposal; amount: number }>;
}

/** Decide the open round and move the money. Returns what happened for the log. */
export function decideRound(
  w: World,
  log: (text: string, refId?: Id) => void,
  advance: (p: Project) => void,
): Decision | null {
  const round = currentRound(w);
  if (!round || w.week < round.decidesWeek) return null;
  if (!w.policy.fund) {
    round.status = 'decided';
    round.allocations = {};
    return null;
  }
  // Unused pledge-match money is released back into the pot.
  const used = w.fund.matched;
  w.fund.matchPool = 0;
  w.fund.matched = 0;
  const { balance, floor, spendable } = fundAvailable(w);
  round.available = balance;
  round.floor = floor;
  const pd = panelDraft(w, round, spendable);
  round.panelDraft = pd;
  let chosen = pd;
  if (round.forcedDraft) {
    chosen = cleanDraft(round, round.forcedDraft, spendable);
    round.adopted = 'forced';
  } else if (round.playerDraft) {
    const mine = cleanDraft(round, round.playerDraft, spendable);
    round.support = support(w, round, pd, mine, spendable);
    if (round.support.player > round.support.panel) {
      chosen = mine;
      round.adopted = 'player';
    } else round.adopted = 'panel';
  } else round.adopted = 'panel';
  const lines: Decision['lines'] = [];
  const allocations: Record<Id, number> = {};
  for (const prop of round.proposals) {
    let amt = chosen[prop.id] ?? 0;
    if (amt <= 0) continue;
    if (prop.kind === 'build') {
      const p = w.projects.find((x) => x.id === prop.projectId);
      const req = p && prop.requirementId ? findRequirement(p, prop.requirementId)?.req : undefined;
      if (!p || !req || openPhase(p)?.requirements.every((r) => r.id !== req.id)) continue;
      amt = Math.min(amt, req.needed - req.committed);
      if (amt <= 0) continue;
      const moved = post(w, 'money', FUND, p.id, amt, 'allocation', {
        memo: `round ${round.n}: ${prop.purpose}`,
      });
      req.committed += moved;
      if (!req.contributors.includes(FUND)) req.contributors.push(FUND);
      allocations[prop.id] = moved;
      w.fund.allocatedTo[p.id] = (w.fund.allocatedTo[p.id] ?? 0) + moved;
      advance(p);
    } else if (prop.kind === 'materials') {
      const p = w.projects.find((x) => x.id === prop.projectId);
      const req = p && prop.requirementId ? findRequirement(p, prop.requirementId)?.req : undefined;
      if (!p || !req || !req.item || openPhase(p)?.requirements.every((r) => r.id !== req.id)) continue;
      const price = priceOf(req.item, true);
      const n = Math.min(req.needed - req.committed, Math.floor(amt / price));
      if (n < 1) continue;
      const moved = post(w, 'money', FUND, p.id, n * price, 'allocation', {
        memo: `round ${round.n}: ${prop.purpose}`,
      });
      buy(w, p, req.item, n, price);
      req.committed += n;
      if (!req.contributors.includes(FUND)) req.contributors.push(FUND);
      allocations[prop.id] = moved;
      w.fund.allocatedTo[p.id] = (w.fund.allocatedTo[p.id] ?? 0) + moved;
      advance(p);
    } else if (prop.kind === 'match') {
      w.fund.matchPool = Math.min(amt, bal(w, 'money', FUND));
      allocations[prop.id] = w.fund.matchPool;
    } else {
      const p = w.projects.find((x) => x.id === prop.projectId);
      if (!p) continue;
      const moved = post(w, 'money', FUND, p.id, amt, 'allocation', {
        memo: `round ${round.n}: ${prop.purpose}`,
      });
      allocations[prop.id] = moved;
      w.fund.allocatedTo[p.id] = (w.fund.allocatedTo[p.id] ?? 0) + moved;
    }
    lines.push({ prop, amount: allocations[prop.id] });
  }
  round.allocations = allocations;
  round.status = 'decided';
  round.matchUsedBefore = used;
  const total = draftTotal(allocations);
  const who =
    round.adopted === 'player'
      ? `Your draft was adopted (${round.support!.player} of ${round.support!.voters} members preferred it)`
      : round.adopted === 'forced'
        ? 'The draft being explored was applied'
        : round.support
          ? `The panel’s draft was adopted (${round.support.panel} of ${round.support.voters} preferred it to yours)`
          : 'The panel’s draft was adopted';
  log(
    `Cooperation Fund, round ${round.n}: ${who}. $${total} allocated across ${lines.length} ${lines.length === 1 ? 'request' : 'requests'}, $${Math.round(bal(w, 'money', FUND) - w.fund.matchPool)} kept.`,
  );
  return { round, lines };
}

export type OutcomeStatus = 'achieved' | 'in progress' | 'missed' | 'not funded';

/** Was the proposal's intent met? Checked against the place's actual record. */
export function outcomeOf(
  w: World,
  round: FundRound,
  prop: FundProposal,
): { status: OutcomeStatus; note: string } {
  const funded = round.allocations?.[prop.id] ?? 0;
  const from = round.decidesWeek + 1;
  const window = prop.kind === 'repair' || prop.kind === 'match' ? 4 : 8;
  const to = round.decidesWeek + window;
  const elapsed = Math.max(0, Math.min(w.week, to) - from + 1);
  const p = w.projects.find((x) => x.id === prop.projectId);
  const prefix = funded > 0 ? '' : 'Not funded. ';
  if (prop.kind === 'match') {
    const next = w.fund.rounds.find((r) => r.n === round.n + 1);
    const usedAmt = next?.status === 'decided' ? (next.matchUsedBefore ?? 0) : w.fund.matched;
    if (!funded) return { status: 'not funded', note: 'Pledges were not matched this month.' };
    if (next?.status !== 'decided')
      return { status: 'in progress', note: `$${Math.round(usedAmt)} of $${funded} used so far.` };
    return {
      status: usedAmt >= funded * 0.5 ? 'achieved' : 'missed',
      note: `$${Math.round(usedAmt)} of $${funded} was used to match pledges.`,
    };
  }
  if (!p) return { status: funded ? 'in progress' : 'not funded', note: '' };
  if (prop.kind === 'build' || prop.kind === 'materials') {
    const ph = p.phases.find((x) => x.requirements.some((r) => r.id === prop.requirementId));
    if (ph?.status === 'done' && (ph.doneWeek ?? 0) <= to)
      return funded > 0
        ? { status: 'achieved', note: `"${ph.label}" was finished in week ${ph.doneWeek}.` }
        : {
            status: 'not funded',
            note: `Not funded, and "${ph.label}" was finished anyway in week ${ph.doneWeek}.`,
          };
    if (w.week < to)
      return {
        status: funded ? 'in progress' : 'not funded',
        note: `${prefix}${Math.round(buildProgress(p) * 100)}% of the way to opening.`,
      };
    return {
      status: funded ? 'missed' : 'not funded',
      note: `${prefix}The stage was not finished by week ${to}.`,
    };
  }
  const recs = p.output.filter((o) => o.week >= from && o.week <= to);
  if (prop.kind === 'operate') {
    const ran = recs.filter((o) => o.fraction > 0).length;
    if (!elapsed)
      return {
        status: funded ? 'in progress' : 'not funded',
        note: `${prefix}Decided in week ${round.decidesWeek}.`,
      };
    const note = `${prefix}Ran ${ran} of ${recs.length || elapsed} weeks since.`;
    if (w.week < to) return { status: funded ? 'in progress' : 'not funded', note };
    return {
      status: ran >= 0.75 * window ? (funded ? 'achieved' : 'not funded') : funded ? 'missed' : 'not funded',
      note,
    };
  }
  if (prop.kind === 'repair') {
    const best = Math.max(p.condition, ...recs.map((o) => o.condition ?? 0));
    const note = `${prefix}Condition now ${Math.round(p.condition * 100)}%.`;
    if (best >= 0.75) return { status: funded ? 'achieved' : 'not funded', note };
    return {
      status: w.week < to ? (funded ? 'in progress' : 'not funded') : funded ? 'missed' : 'not funded',
      note,
    };
  }
  // winter food
  const kitchens = w.projects.filter((k) => k.operation.supplies.some((s) => s.item === 'produce'));
  const ratios = kitchens.flatMap((k) =>
    k.output
      .filter((o) => o.week >= from && o.week <= to)
      .map((o) => o.ratios.find((r) => r.key === 'supply:produce')?.ratio ?? 0),
  );
  const avg = ratios.length ? ratios.reduce((a, b) => a + b, 0) / ratios.length : 0;
  const note = `${prefix}Kitchens had ${Math.round(avg * 100)}% of the produce they needed on average.`;
  if (w.week < to) return { status: funded ? 'in progress' : 'not funded', note };
  return {
    status: avg >= 0.6 ? (funded ? 'achieved' : 'not funded') : funded ? 'missed' : 'not funded',
    note,
  };
}

export function upkeepNote(w: World, p: Project): string {
  const n = expectedNet(w, p);
  return `$${Math.round(n.income + n.sponsor)} in, $${Math.round(upkeepNow(w, p))} out a week`;
}
