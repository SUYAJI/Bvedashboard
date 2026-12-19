// Beats: the events of one simulated week, read from the records the engine
// wrote (flows, journal, ledger, log, output records, stage changes) and given
// a time within the week's playback. No beat exists without a record behind it;
// scripts/stagecheck.ts verifies the quantities against the journal and flows.
import type { World, Id, ItemKey } from '../sim/types.ts';
import { ITEMS } from '../sim/items.ts';
import { A } from '../sim/assumptions.ts';

export type Category = 'hours' | 'goods' | 'money' | 'credits' | 'state' | 'people';

export type BeatKind =
  | 'harvest'
  | 'deposit'
  | 'dispatch'
  | 'supply'
  | 'purchase'
  | 'spoiled'
  | 'hours'
  | 'output'
  | 'credits'
  | 'income'
  | 'sponsor'
  | 'upkeep'
  | 'repair'
  | 'allocation'
  | 'pledge'
  | 'dues'
  | 'surplus'
  | 'match'
  | 'join'
  | 'gift'
  | 'leave'
  | 'arrived'
  | 'need-met'
  | 'exchange'
  | 'finished'
  | 'opened'
  | 'paused'
  | 'resumed'
  | 'emerged'
  | 'round'
  | 'gathering'
  | 'blue';

export interface Beat {
  id: string;
  kind: BeatKind;
  cat: Category;
  /** Start and end as fractions of the week's playback. */
  t0: number;
  t1: number;
  from?: Id;
  to?: Id;
  qty?: number;
  item?: ItemKey;
  /** Caption, when the beat is worth saying. */
  text?: string;
  /** 0 silent, 1 ticker, 2 caption, 3 moment (listed and jumped to). */
  importance: 0 | 1 | 2 | 3;
  refType?: 'project' | 'person' | 'neighborhood' | 'round';
  refId?: Id;
}

/** Phase windows within a week, in playback fractions. Order follows the engine's tick. */
export const PHASES = {
  goodsIn: [0.0, 0.16],
  dispatch: [0.1, 0.32],
  hours: [0.24, 0.54],
  output: [0.48, 0.68],
  money: [0.56, 0.74],
  credits: [0.62, 0.8],
  people: [0.72, 0.9],
  state: [0.84, 1.0],
} as const;

const spread = (win: readonly [number, number], i: number, n: number, dur = 0.5) => {
  const [a, b] = win;
  const slot = (b - a) * (1 - dur);
  const t0 = a + (n > 1 ? (slot * i) / (n - 1) : slot / 2);
  return [t0, Math.min(b, t0 + (b - a) * dur)] as [number, number];
};

const name = (w: World, id: Id) =>
  w.projects.find((p) => p.id === id)?.name ??
  w.people.find((p) => p.id === id)?.name ??
  w.orgs.find((o) => o.id === id)?.name ??
  (id === 'org-coop-fund' ? 'the Cooperation Fund' : id === 'org-cacoon' ? 'the Storehouse' : id);

const hoodName = (w: World, id: Id) => w.neighborhoods.find((n) => n.id === id)?.name ?? id;

export function weekBeats(prev: World | undefined, cur: World): Beat[] {
  const k = cur.week;
  const out: Beat[] = [];
  let n = 0;
  const add = (b: Omit<Beat, 'id'>) => {
    out.push({ id: `${k}-${n++}`, ...b });
  };
  const flows = cur.flows.filter((f) => f.week === k);
  const journal = cur.journal.filter((e) => e.week === k);

  // 1. Goods in: harvest and deposits.
  const goodsIn = flows.filter((f) => f.kind === 'harvest' || f.kind === 'deposit');
  goodsIn.forEach((f, i) => {
    const [t0, t1] = spread(PHASES.goodsIn, i, goodsIn.length);
    add({
      kind: f.kind as BeatKind,
      cat: 'goods',
      t0,
      t1,
      from: f.fromId,
      to: f.toId,
      qty: f.qty,
      item: f.item,
      importance: f.kind === 'harvest' && f.qty >= 10 ? 1 : 0,
      text:
        f.kind === 'harvest'
          ? `${f.qty} ${ITEMS[f.item!].unit} of ${ITEMS[f.item!].label.toLowerCase()} came in to ${name(cur, f.toId)}`
          : undefined,
    });
  });
  const snap = cur.history[cur.history.length - 1];
  if (snap && snap.week === k && snap.spoiled > 0)
    add({
      kind: 'spoiled',
      cat: 'goods',
      t0: 0.02,
      t1: 0.12,
      to: 'org-cacoon',
      qty: snap.spoiled,
      importance: snap.spoiled >= 8 ? 1 : 0,
      text: `${snap.spoiled} boxes of produce spoiled this week`,
    });

  // 2. Dispatch, supply and purchases.
  const disp = flows.filter((f) => f.kind === 'dispatch' || f.kind === 'supply');
  disp.forEach((f, i) => {
    const [t0, t1] = spread(PHASES.dispatch, i, disp.length);
    add({
      kind: f.kind as BeatKind,
      cat: 'goods',
      t0,
      t1,
      from: f.fromId,
      to: f.toId,
      qty: f.qty,
      item: f.item,
      importance: f.qty >= 10 ? 1 : 0,
      text: `The Storehouse sent ${f.qty} ${ITEMS[f.item!].unit} of ${ITEMS[f.item!].label.toLowerCase()} to ${name(cur, f.toId)}`,
    });
  });
  journal
    .filter((e) => e.cat === 'money' && e.kind === 'purchase')
    .forEach((e, i, arr) => {
      const [t0, t1] = spread(PHASES.dispatch, i, arr.length);
      add({
        kind: 'purchase',
        cat: 'money',
        t0,
        t1,
        from: e.from,
        to: 'ext',
        qty: e.amount,
        importance: 1,
        text: `The Storehouse bought supplies together: $${Math.round(e.amount)}`,
      });
    });

  // 3. Hours: people to places. One beat per flow, grouped so a place's crew arrives together.
  const hours = flows
    .filter((f) => f.kind === 'hours')
    .sort((a, b) => (a.toId < b.toId ? -1 : a.toId > b.toId ? 1 : 0));
  hours.forEach((f, i) => {
    const [t0, t1] = spread(PHASES.hours, i, hours.length, 0.55);
    add({ kind: 'hours', cat: 'hours', t0, t1, from: f.fromId, to: f.toId, qty: f.qty, importance: 0 });
  });
  const hoursByPlace = new Map<Id, number>();
  for (const f of hours) hoursByPlace.set(f.toId, (hoursByPlace.get(f.toId) ?? 0) + f.qty);
  const totalHours = [...hoursByPlace.values()].reduce((a, b) => a + b, 0);
  if (totalHours > 0)
    add({
      kind: 'hours',
      cat: 'hours',
      t0: PHASES.hours[0],
      t1: PHASES.hours[1],
      qty: totalHours,
      importance: 1,
      text: `${Math.round(totalHours)} hours given across ${hoursByPlace.size} places`,
    });

  // 4. Output: each running place's production this week.
  const outs = cur.projects
    .filter((p) => p.output.length && p.output[p.output.length - 1].week === k)
    .map((p) => ({ p, o: p.output[p.output.length - 1] }));
  outs.forEach(({ p, o }, i) => {
    const [t0, t1] = spread(PHASES.output, i, outs.length, 0.6);
    const unit = p.operation.unit;
    add({
      kind: 'output',
      cat: 'state',
      t0,
      t1,
      to: p.id,
      qty: o.amount,
      importance: o.amount > 0 && (unit === 'meals' || unit === 'rooms') ? 1 : 0,
      refType: 'project',
      refId: p.id,
      text:
        o.amount > 0
          ? `${p.name}: ${o.amount} ${unit}${o.fraction < 1 && o.bottleneck ? `, held back by ${o.bottleneck.toLowerCase()}` : ''}`
          : `${p.name} could not run: ${o.bottleneck?.toLowerCase() ?? 'short of an input'}`,
    });
  });
  // Needs met by places (from the log, which names them).
  cur.log
    .filter((l) => l.week === k && l.kind === 'network' && / was met by /.test(l.text))
    .forEach((l, i, arr) => {
      const [t0, t1] = spread(PHASES.output, i, arr.length);
      add({
        kind: 'need-met',
        cat: 'people',
        t0,
        t1,
        to: l.refId,
        importance: 1,
        text: l.text.replace(/\.$/, ''),
        refType: 'project',
        refId: l.refId,
      });
    });

  // 5. Money at places and the fund.
  const money = journal.filter(
    (e) => e.cat === 'money' && ['income', 'sponsor', 'upkeep', 'repair', 'rent'].includes(e.kind),
  );
  money.forEach((e, i) => {
    const [t0, t1] = spread(PHASES.money, i, money.length, 0.5);
    const kind = (e.kind === 'rent' ? 'income' : e.kind) as BeatKind;
    add({
      kind,
      cat: 'money',
      t0,
      t1,
      from: e.from,
      to: e.to,
      qty: e.amount,
      importance: e.kind === 'repair' && e.amount >= 30 ? 1 : 0,
      text:
        e.kind === 'repair' ? `${name(cur, e.from)} spent $${Math.round(e.amount)} on repairs` : undefined,
    });
  });
  const toFund = journal.filter(
    (e) => e.cat === 'money' && ['dues', 'surplus', 'contribution'].includes(e.kind),
  );
  toFund.forEach((e, i) => {
    const [t0, t1] = spread(PHASES.credits, i, toFund.length, 0.5);
    add({
      kind: e.kind as BeatKind,
      cat: 'money',
      t0,
      t1,
      from: e.kind === 'dues' && e.by ? e.by : e.from,
      to: e.to,
      qty: e.amount,
      importance: e.kind === 'surplus' ? 1 : 0,
      text:
        e.kind === 'surplus'
          ? `${name(cur, e.from)} sent $${Math.round(e.amount)} of surplus to the fund`
          : undefined,
    });
  });
  const pledges = flows.filter((f) => f.kind === 'pledge');
  pledges.forEach((f, i) => {
    const [t0, t1] = spread(PHASES.credits, i, pledges.length);
    add({
      kind: 'pledge',
      cat: 'money',
      t0,
      t1,
      from: f.fromId,
      to: f.toId,
      qty: f.qty,
      importance: 1,
      text: `${name(cur, f.fromId)} pledged $${Math.round(f.qty)} to ${name(cur, f.toId)}`,
    });
  });
  journal
    .filter((e) => e.cat === 'money' && e.kind === 'match')
    .forEach((e, i, arr) => {
      const [t0, t1] = spread(PHASES.credits, i, arr.length);
      add({
        kind: 'match',
        cat: 'money',
        t0,
        t1,
        from: e.from,
        to: e.to,
        qty: e.amount,
        importance: 1,
        text: `The fund matched a pledge to ${name(cur, e.to)} with $${Math.round(e.amount)}`,
      });
    });

  // 6. Credits: a credit per hour goes back to each person who worked (the rule; the journal totals per place confirm it).
  const credited = hours.filter((f) => cur.policy.credits);
  credited.forEach((f, i) => {
    const [t0, t1] = spread(PHASES.credits, i, credited.length, 0.55);
    add({
      kind: 'credits',
      cat: 'credits',
      t0,
      t1,
      from: f.toId,
      to: f.fromId,
      qty: f.qty * A.creditPerHour,
      importance: 0,
    });
  });
  const issued = journal
    .filter((e) => e.cat === 'credits' && e.kind === 'earned' && e.from === 'commons')
    .reduce((s, e) => s + e.amount, 0);
  const recycled = journal
    .filter((e) => e.cat === 'credits' && e.kind === 'recycled')
    .reduce((s, e) => s + e.amount, 0);
  if (issued + recycled > 0)
    add({
      kind: 'credits',
      cat: 'credits',
      t0: PHASES.credits[0],
      t1: PHASES.credits[1],
      qty: issued + recycled,
      importance: 1,
      text: `${Math.round(issued + recycled)} credits paid for hours: ${Math.round(recycled)} recycled by places, ${Math.round(issued)} issued by the commons`,
    });
  const redeemed = journal.filter((e) => e.cat === 'credits' && e.kind === 'redeemed');
  redeemed.forEach((e, i) => {
    const [t0, t1] = spread(PHASES.credits, i, redeemed.length);
    add({ kind: 'exchange', cat: 'credits', t0, t1, from: e.from, to: e.to, qty: e.amount, importance: 0 });
  });

  // 7. People: joins, gifts, leaving, arrivals, exchanges.
  const joins = cur.commitments.filter(
    (c) => c.week === k && c.status === 'active' && (!prev || !prev.commitments.some((x) => x.id === c.id)),
  );
  joins.forEach((c, i) => {
    const [t0, t1] = spread(PHASES.people, i, joins.length, 0.5);
    const isItem = c.unit !== 'hours/week';
    add({
      kind: isItem ? 'gift' : 'join',
      cat: isItem ? 'goods' : 'people',
      t0,
      t1,
      from: c.personId,
      to: c.projectId,
      qty: c.amount,
      item: c.item,
      importance: 1,
      refType: 'project',
      refId: c.projectId,
      text: isItem
        ? `${name(cur, c.personId)} gave ${c.amount} ${c.item ? ITEMS[c.item].unit : ''} of ${c.item ? ITEMS[c.item].label.toLowerCase() : 'things'} to ${name(cur, c.projectId)}`
        : `${name(cur, c.personId)} joined ${name(cur, c.projectId)}, ${c.amount} ${c.amount === 1 ? 'hour' : 'hours'} a week`,
    });
  });
  if (prev) {
    const left = cur.commitments.filter(
      (c) =>
        c.status === 'done' &&
        prev.commitments.some((x) => x.id === c.id && x.status === 'active') &&
        c.unit === 'hours/week',
    );
    left.forEach((c, i) => {
      const [t0, t1] = spread(PHASES.people, i, left.length, 0.5);
      add({
        kind: 'leave',
        cat: 'people',
        t0,
        t1,
        from: c.projectId,
        to: c.personId,
        qty: c.amount,
        importance: 1,
        refType: 'project',
        refId: c.projectId,
        text: `${name(cur, c.personId)} stepped back from ${name(cur, c.projectId)}`,
      });
    });
  }
  const arrived = cur.people.filter(
    (p) => p.joinedWeek === k && (!prev || !prev.people.some((x) => x.id === p.id)),
  );
  arrived.forEach((p, i) => {
    const [t0, t1] = spread(PHASES.people, i, arrived.length);
    add({
      kind: 'arrived',
      cat: 'people',
      t0,
      t1,
      to: p.id,
      importance: 2,
      refType: 'person',
      refId: p.id,
      text: `${p.name} joined the network in ${hoodName(cur, p.neighborhoodId)}`,
    });
  });
  const swaps = cur.ledger.filter(
    (x) => x.week === k && (x.kind === 'skill-swap' || x.kind === 'item-gift' || x.kind === 'space-share'),
  );
  swaps.forEach((x, i) => {
    const [t0, t1] = spread(PHASES.people, i, swaps.length);
    add({
      kind: 'exchange',
      cat: 'people',
      t0,
      t1,
      from: x.fromId,
      to: x.toId,
      qty: x.amount,
      importance: 1,
      text: `${name(cur, x.fromId)} and ${name(cur, x.toId)}: ${x.note.replace(/\.$/, '')}`,
    });
  });

  // 8. State: stages finished, places opened, paused, resumed, emerged, the fund round, gatherings.
  const state: Array<Omit<Beat, 'id' | 't0' | 't1'>> = [];
  for (const p of cur.projects) {
    const before = prev?.projects.find((x) => x.id === p.id);
    for (const ph of p.phases)
      if (ph.doneWeek === k && ph.status === 'done')
        state.push({
          kind: 'finished',
          cat: 'state',
          to: p.id,
          importance: 2,
          refType: 'project',
          refId: p.id,
          text: `${p.name}: “${ph.label}” is finished`,
        });
    if (!before) {
      if (prev)
        state.push({
          kind: 'emerged',
          cat: 'state',
          to: p.id,
          importance: 3,
          refType: 'project',
          refId: p.id,
          text: `Something new: ${p.name} is looking for a crew`,
        });
      continue;
    }
    if (before.stage === 'building' && p.stage === 'operating')
      state.push({
        kind: 'opened',
        cat: 'state',
        to: p.id,
        importance: 3,
        refType: 'project',
        refId: p.id,
        text: `${p.name} has opened`,
      });
    else if (before.stage === 'operating' && p.stage === 'paused')
      state.push({
        kind: 'paused',
        cat: 'state',
        to: p.id,
        importance: 2,
        refType: 'project',
        refId: p.id,
        text: `${p.name} paused: ${p.output[p.output.length - 1]?.bottleneck?.toLowerCase() ?? 'short of an input'}`,
      });
    else if (before.stage === 'paused' && p.stage === 'operating')
      state.push({
        kind: 'resumed',
        cat: 'state',
        to: p.id,
        importance: 2,
        refType: 'project',
        refId: p.id,
        text: `${p.name} is running again`,
      });
  }
  const round = cur.fund.rounds.find(
    (r) =>
      r.status === 'decided' &&
      r.decidesWeek === k &&
      (!prev || prev.fund.rounds.find((x) => x.n === r.n)?.status !== 'decided'),
  );
  if (round) {
    const allocs = journal.filter((e) => e.cat === 'money' && e.kind === 'allocation');
    const total = Object.values(round.allocations ?? {}).reduce((s, v) => s + v, 0);
    const toPlaces = allocs.reduce((s, e) => s + e.amount, 0);
    const places = new Set(allocs.map((e) => e.to)).size;
    const matchPool = Math.max(0, total - toPlaces);
    state.push({
      kind: 'round',
      cat: 'money',
      from: 'org-coop-fund',
      importance: 3,
      refType: 'round',
      refId: String(round.n),
      qty: total,
      text: `Round ${round.n} decided: $${Math.round(toPlaces)} to ${places} ${places === 1 ? 'place' : 'places'}${matchPool > 0 ? `, $${Math.round(matchPool)} set aside to match pledges` : ''}${round.adopted === 'player' ? ', your draft' : round.adopted === 'forced' ? ', the draft you chose' : ', the panel’s draft'}`,
    });
    allocs.forEach((e) =>
      state.push({
        kind: 'allocation',
        cat: 'money',
        from: e.from,
        to: e.to,
        qty: e.amount,
        importance: 1,
        refType: 'project',
        refId: e.to,
        text: `$${Math.round(e.amount)} to ${name(cur, e.to)}`,
      }),
    );
  }
  cur.log
    .filter((l) => l.week === k && l.kind === 'event')
    .forEach((l) =>
      state.push({
        kind: 'gathering',
        cat: 'people',
        importance: 1,
        text: l.text.replace(/\.$/, ''),
        refType: 'project',
        refId: l.refId,
      }),
    );
  cur.log
    .filter((l) => l.week === k && l.kind === 'effect')
    .forEach((l) =>
      state.push({
        kind: 'blue',
        cat: 'state',
        importance: 2,
        text: l.text.replace(/\.$/, ''),
        refType: l.refType === 'project' ? 'project' : undefined,
        refId: l.refId,
      }),
    );
  state.forEach((b, i) => {
    const [t0, t1] = spread(PHASES.state, i, state.length, 0.6);
    add({ ...b, t0, t1 });
  });

  return out;
}

/** The week's headline: the most important beats, in time order, for the caption track. */
export function captions(beats: Beat[], min: 1 | 2 | 3 = 1): Beat[] {
  return beats
    .filter((b) => b.text && b.importance >= min)
    .sort((a, b) => a.t0 - b.t0 || b.importance - a.importance);
}

/** Moments across a run of frames: importance-3 beats, for the jump list. */
export function moments(worlds: World[]): Array<{ week: number; beat: Beat }> {
  const out: Array<{ week: number; beat: Beat }> = [];
  for (let i = 1; i < worlds.length; i++)
    for (const b of weekBeats(worlds[i - 1], worlds[i]))
      if (b.importance === 3) out.push({ week: worlds[i].week, beat: b });
  return out;
}
