// Running costs, condition, purchasing and Community Credits.
// Called from the weekly tick in engine.ts; every money and credit movement goes
// through accounts.post, so the books always balance.

import type { World, Project, Id, ItemKey, CreditOffer, Person } from './types.ts';
import { A } from './assumptions.ts';
import { post, bal, EXT, COMMONS, FUND, STORE, link, goodsCreated, goodsDestroyed } from './accounts.ts';
import { creditLineOf } from './trust.ts';
import { heatingFactor } from './calendar.ts';
import { ITEMS } from './items.ts';
import { hops } from './geo-graph.ts';

export const STOREHOUSE_PROJECT = 'pj-storehouse';

const r10 = (x: number) => Math.round(x / 10) * 10;
const r2 = (x: number) => Math.round(x * 100) / 100;

/** Money raised for stages not yet built: held by the place, not available for running costs. */
export function earmarked(p: Project): number {
  let s = 0;
  for (const ph of p.phases)
    if (ph.status !== 'done') for (const r of ph.requirements) if (r.kind === 'funding') s += r.committed;
  return s;
}

/** Cash a place can use for running costs. */
export function cashOf(w: World, p: Project): number {
  return r2(bal(w, 'money', p.id) - earmarked(p));
}

export function runs(p: Project): boolean {
  return p.stage === 'operating' || p.stage === 'paused';
}

export function upkeepNow(w: World, p: Project): number {
  return r2(p.operation.upkeep * (p.operation.heated ? heatingFactor(w.week) : 1));
}

/** What a place expects to take in and spend in a typical week at its recent level of output. */
export function expectedNet(
  w: World,
  p: Project,
): { income: number; sponsor: number; upkeep: number; net: number } {
  const op = p.operation;
  const recent = p.output.slice(-4);
  const frac = recent.length ? recent.reduce((s, o) => s + o.fraction, 0) / recent.length : 0.8;
  const residents = p.residents.filter((r) => r.until === undefined || r.until > w.week).length;
  const income = r2(
    (op.income ? op.income.perUnit * op.capacity * frac : 0) +
      (op.rent ? op.rent * (op.housing ? Math.max(residents, Math.round(op.capacity * 0.75)) : 0) : 0),
  );
  const sponsor = op.sponsor ?? 0;
  const upkeep = upkeepNow(w, p);
  return { income, sponsor, upkeep, net: r2(income + sponsor - upkeep) };
}

/** Weeks of running costs the place can still cover; Infinity when it takes in more than it spends. */
export function runway(w: World, p: Project): number {
  const n = expectedNet(w, p).net;
  if (n >= 0) return Infinity;
  return Math.max(0, cashOf(w, p)) / -n;
}

export function conditionFactor(p: Project): number {
  if (p.operation.repairCost <= 0) return 1;
  if (p.condition >= A.conditionFull) return 1;
  if (p.condition <= A.conditionPause) return 0;
  return (p.condition - A.conditionPause) / (A.conditionFull - A.conditionPause);
}

export function arrearsBlocked(w: World, p: Project): boolean {
  return p.operation.upkeep > 0 && p.arrears > A.arrearsLimit * upkeepNow(w, p);
}

// ---- Weekly money ------------------------------------------------------------

/** Members' dues into the Cooperation Fund, recorded per neighborhood (the player separately). */
export function collectDues(w: World) {
  if (!w.policy.fund) return;
  const byHood = new Map<Id, number>();
  for (const p of w.people) {
    if (!p.dues) continue;
    if (p.isPlayer) {
      post(w, 'money', EXT, FUND, p.dues, 'dues', { by: p.id, memo: 'your weekly dues' });
      continue;
    }
    byHood.set(p.neighborhoodId, (byHood.get(p.neighborhoodId) ?? 0) + p.dues);
  }
  for (const [hood, amt] of byHood) {
    const anyone = w.people.find((x) => x.neighborhoodId === hood && !x.isPlayer && x.dues);
    post(w, 'money', EXT, FUND, amt, 'dues', {
      by: anyone?.id,
      memo: `dues from ${w.neighborhoods.find((n) => n.id === hood)?.name} members`,
    });
  }
}

/** Income from what a place produced this week. */
export function earnIncome(w: World, p: Project, amount: number) {
  const op = p.operation;
  if (op.income && amount > 0)
    post(w, 'money', EXT, p.id, r2(op.income.perUnit * amount), 'income', {
      memo: `${op.income.label.toLowerCase()}: ${amount} ${op.unit}`,
    });
  if (op.rent && op.housing) {
    const residents = p.residents.filter((r) => r.until === undefined || r.until > w.week).length;
    if (residents)
      post(w, 'money', EXT, p.id, op.rent * residents, 'rent', {
        memo: `rent from ${residents} ${residents === 1 ? 'room' : 'rooms'}`,
      });
  }
}

/** Sponsor contributions, running costs, maintenance and surplus sharing for one place. */
export function placeMoney(w: World, p: Project, repairNearby: boolean) {
  const op = p.operation;
  if (!runs(p)) return;
  if (op.sponsor)
    post(w, 'money', EXT, p.id, op.sponsor, 'sponsor', {
      by: p.orgId,
      memo: 'weekly contribution from the host organization',
    });
  // Running costs, with anything unpaid carried as arrears.
  const owe = r2(upkeepNow(w, p) + p.arrears);
  const paid = post(w, 'money', p.id, EXT, Math.min(owe, Math.max(0, cashOf(w, p))), 'upkeep', {
    memo: p.arrears > 0 ? 'running costs, including what was owed' : 'running costs',
  });
  // A place that has stopped for unpaid bills is mothballed: debts stop growing beyond the limit.
  p.arrears = r2(Math.min(Math.max(0, owe - paid), (A.arrearsLimit + 1) * upkeepNow(w, p)));
  // Wear from last week's use; slower near running repair places.
  const out = p.output[p.output.length - 1];
  if (out && out.week === w.week && op.wear > 0)
    p.condition = r2(
      Math.max(
        0,
        p.condition - op.wear * Math.max(0.3, out.fraction) * (repairNearby ? 1 - A.repairNearby : 1),
      ),
    );
  // Maintenance: spend what can be spared beyond a two-week cushion.
  if (op.repairCost > 0 && p.condition < 0.95) {
    const spare = cashOf(w, p) - 2 * upkeepNow(w, p);
    const want = (0.95 - p.condition) * op.repairCost;
    const spend = Math.min(spare, want);
    if (spend >= 15) {
      const done = post(w, 'money', p.id, EXT, spend, 'repair', { memo: 'maintenance and repairs' });
      p.condition = r2(Math.min(0.95, p.condition + done / op.repairCost));
    }
  }
  // Surplus beyond a cushion is shared with the Cooperation Fund.
  if (w.policy.fund && op.upkeep > 0) {
    const cushion = A.reserveWeeks * upkeepNow(w, p);
    const excess = cashOf(w, p) - cushion;
    if (excess > 20)
      post(w, 'money', p.id, FUND, A.surplusShare * excess, 'surplus', {
        memo: `${Math.round(A.surplusShare * 100)}% of surplus beyond ${A.reserveWeeks} weeks of running costs`,
      });
  }
}

/** When a stage is built, the money raised for it is spent, materials are used, reusable tools go back to the Storehouse. */
export function completeStageGoods(w: World, p: Project, phaseIx: number) {
  const ph = p.phases[phaseIx];
  for (const r of ph.requirements) {
    if (r.kind === 'funding' && r.committed > 0) {
      const amt = Math.min(r.committed, bal(w, 'money', p.id));
      post(w, 'money', p.id, EXT, amt, 'build-spend', {
        memo: `${ph.label.toLowerCase()}: ${r.label.toLowerCase()}`,
      });
    }
    if (r.kind === 'item' && r.item && r.committed > 0) {
      if (r.returns && w.policy.storehouse) {
        const back = Math.floor(r.committed * 0.9);
        const s = (w.stock[STORE] ??= {});
        s[r.item] = (s[r.item] ?? 0) + back;
        goodsDestroyed(w, r.item, r.committed - back);
        link(w, 'goods', `place:${p.id}`, 'pool:store', back);
        link(w, 'goods', `place:${p.id}`, 'end:used', r.committed - back);
      } else {
        goodsDestroyed(w, r.item, r.committed);
        link(w, 'goods', `place:${p.id}`, 'end:used', r.committed);
      }
    }
  }
}

/** Unit price paid outside the network. Buying together through the Storehouse is cheaper. */
export function priceOf(item: ItemKey, together: boolean): number {
  return r2(ITEMS[item].value * (together ? 1 - A.bulkDiscount : 1));
}

/** A place buys building materials outside, through the Storehouse's bulk account. The goods go straight into the stage. */
export function buy(w: World, p: Project, item: ItemKey, n: number, price: number) {
  post(w, 'money', p.id, EXT, n * price, 'purchase', {
    memo: `${n} ${ITEMS[item].unit} of ${ITEMS[item].label.toLowerCase()}, bought together`,
  });
  goodsCreated(w, item, n);
  link(w, 'goods', 'src:bought', `place:${p.id}`, n);
}

/**
 * The Storehouse buys staples and produce for running kitchens when pooled stock
 * cannot cover them, as far as its cash allows. Without the Storehouse, each
 * kitchen buys its own shortfall at full price.
 */
export function purchaseSupplies(w: World): number {
  const kitchens = w.projects.filter(
    (p) => runs(p) && p.operation.supplies.some((s) => s.item === 'produce' || s.item === 'staples'),
  );
  let spent = 0;
  if (w.policy.storehouse) {
    const store = w.projects.find((p) => p.id === STOREHOUSE_PROJECT);
    if (!store || !runs(store)) return 0;
    for (const item of ['staples', 'produce'] as ItemKey[]) {
      const demand = kitchens.reduce(
        (s, k) =>
          s +
          Math.max(
            0,
            (k.operation.supplies.find((x) => x.item === item)?.perWeek ?? 0) - (w.stock[k.id]?.[item] ?? 0),
          ),
        0,
      );
      const shortfall = Math.ceil(demand - (w.stock[STORE]?.[item] ?? 0));
      if (shortfall <= 0) continue;
      const price = priceOf(item, true);
      const affordable = Math.floor(Math.max(0, cashOf(w, store) - 2 * upkeepNow(w, store)) / price);
      const n = Math.min(shortfall, affordable);
      if (n < 1) continue;
      spent += post(w, 'money', store.id, EXT, n * price, 'purchase', {
        memo: `${n} ${ITEMS[item].unit} of ${ITEMS[item].label.toLowerCase()}, bought together`,
      });
      const s = (w.stock[STORE] ??= {});
      s[item] = (s[item] ?? 0) + n;
      goodsCreated(w, item, n);
      link(w, 'goods', 'src:bought', 'pool:store', n);
    }
  } else {
    for (const k of kitchens)
      for (const sup of k.operation.supplies) {
        if (sup.item !== 'produce' && sup.item !== 'staples') continue;
        const shortfall = Math.ceil(sup.perWeek - (w.stock[k.id]?.[sup.item] ?? 0));
        if (shortfall <= 0) continue;
        const price = priceOf(sup.item, false);
        const affordable = Math.floor(Math.max(0, cashOf(w, k) - 2 * upkeepNow(w, k)) / price);
        const n = Math.min(shortfall, affordable);
        if (n < 1) continue;
        spent += post(w, 'money', k.id, EXT, n * price, 'purchase', {
          memo: `${n} ${ITEMS[sup.item].unit} of ${ITEMS[sup.item].label.toLowerCase()}, bought alone at full price`,
        });
        const ks = (w.stock[k.id] ??= {});
        ks[sup.item] = (ks[sup.item] ?? 0) + n;
        goodsCreated(w, sup.item, n);
        link(w, 'goods', 'src:bought', `place:${k.id}`, n);
      }
  }
  return spent;
}

// ---- Community Credits -------------------------------------------------------

export interface CrewPay {
  issued: number;
  recycled: number;
}

/**
 * Pay a person credits for hours worked at a place. The place pays first from
 * credits it has taken in (recycled); the commons issues the rest. Credits are
 * only ever created here, against hours actually worked.
 */
export function payCrew(w: World, p: Project, personId: Id, hours: number, tally: CrewPay) {
  if (!w.policy.credits || hours <= 0) return;
  const credits = r2(hours * A.creditPerHour);
  const own = Math.max(0, bal(w, 'credits', p.id));
  const recycled = Math.min(own, credits);
  const issue = r2(credits - recycled);
  if (issue > 0) {
    post(w, 'credits', COMMONS, p.id, issue, 'earned', {
      memo: `issued for hours at ${p.name}`,
      record: false,
    });
    tally.issued += issue;
  }
  tally.recycled += recycled;
  const isPlayer = w.player?.personId === personId;
  post(w, 'credits', p.id, personId, credits, 'earned', {
    memo: `${hours} ${hours === 1 ? 'hour' : 'hours'} at ${p.name}`,
    record: isPlayer,
  });
}

export function recordCrewPay(w: World, p: Project, tally: CrewPay) {
  if (tally.issued > 0)
    w.journal.push({
      week: w.week,
      cat: 'credits',
      from: COMMONS,
      to: p.id,
      amount: r2(tally.issued),
      kind: 'earned',
      memo: `issued for hours worked at ${p.name}`,
    });
  if (tally.recycled > 0)
    w.journal.push({
      week: w.week,
      cat: 'credits',
      from: p.id,
      to: p.id,
      amount: r2(tally.recycled),
      kind: 'recycled',
      memo: `paid to the crew from credits ${p.name} had taken in`,
    });
}

/** Balances above the floor slowly return to the commons; places return what they cannot use. */
export function fadeCredits(w: World) {
  if (!w.policy.credits) return;
  let faded = 0;
  for (const p of w.people) {
    const b = bal(w, 'credits', p.id);
    if (b <= A.demurrageFloor) continue;
    const f = r2((b - A.demurrageFloor) * A.demurrage);
    if (f < 0.01) continue;
    faded += post(w, 'credits', p.id, COMMONS, f, 'expired', {
      memo: 'balance above the floor fades back to the commons',
      record: p.isPlayer === true,
    });
  }
  if (faded > 0)
    w.journal.push({
      week: w.week,
      cat: 'credits',
      from: 'people',
      to: COMMONS,
      amount: r2(faded),
      kind: 'expired',
      memo: 'balances above the floor faded back to the commons',
    });
  for (const pj of w.projects) {
    const b = bal(w, 'credits', pj.id);
    if (b > A.placeCreditCap)
      post(w, 'credits', pj.id, COMMONS, b - A.placeCreditCap, 'retired', {
        memo: `${pj.name} returned credits it could not use`,
      });
  }
}

export function offersAt(w: World, p: Project): CreditOffer[] {
  if (!w.policy.credits || p.stage !== 'operating') return [];
  return p.operation.offers ?? [];
}

export function usesThisWeek(w: World, p: Project, key: string): number {
  const u = p.offerUses[key];
  return u && u.week === w.week ? u.n : 0;
}

/** Why a person cannot redeem an offer right now, or null if they can. */
export function redeemBlock(w: World, personId: Id, p: Project, offer: CreditOffer): string | null {
  if (!w.policy.credits) return 'Credits are switched off in this experiment.';
  if (p.stage !== 'operating') return `${p.name} is not running this week.`;
  if (usesThisWeek(w, p, offer.key) >= offer.perWeek) return 'All taken this week. Spare capacity only.';
  if (bal(w, 'credits', personId) < offer.credits) return `Needs ${offer.credits} credits.`;
  if (offer.item && (w.stock[STORE]?.[offer.item] ?? 0) < 1) return 'Nothing spare on the shelves.';
  return null;
}

export function redeem(w: World, person: Person, p: Project, offer: CreditOffer): boolean {
  if (redeemBlock(w, person.id, p, offer)) return false;
  const moved = post(w, 'credits', person.id, p.id, offer.credits, 'redeemed', {
    memo: offer.label.toLowerCase(),
    record: true,
  });
  if (!moved) return false;
  w.tally.redemptions++;
  const u = p.offerUses[offer.key];
  p.offerUses[offer.key] = { week: w.week, n: (u && u.week === w.week ? u.n : 0) + 1 };
  if (offer.item) {
    const s = w.stock[STORE]!;
    s[offer.item] = (s[offer.item] ?? 0) - 1;
    const mine = (w.stock[person.id] ??= {});
    mine[offer.item] = (mine[offer.item] ?? 0) + 1;
    link(w, 'goods', 'pool:store', `end:hood:${person.neighborhoodId}`, 1);
  }
  return true;
}

/** Simulated neighbors with credits sometimes use them nearby. */
export function simRedemptions(
  w: World,
  rngFor: (salt: number, id: string) => { chance: (p: number) => boolean; pick: <T>(a: readonly T[]) => T },
) {
  if (!w.policy.credits) return;
  for (const person of w.people) {
    if (person.isPlayer) continue;
    const b = bal(w, 'credits', person.id);
    if (b < 6) continue;
    const rng = rngFor(33, person.id);
    if (!rng.chance(A.simRedeemChance)) continue;
    const options: Array<{ p: Project; o: CreditOffer }> = [];
    for (const p of w.projects) {
      if (p.stage !== 'operating' || hops(w, person.neighborhoodId, p.neighborhoodId) > 1) continue;
      for (const o of offersAt(w, p))
        if (!redeemBlock(w, person.id, p, o) && b - o.credits >= 2 * A.creditPerHour) options.push({ p, o });
    }
    if (!options.length) continue;
    const pick = rng.pick(options);
    redeem(w, person, pick.p, pick.o);
  }
}

/** Can the receiver of a time swap pay for it in credits? */
export function canPayCredits(w: World, receiverId: Id, hours: number): boolean {
  if (!w.policy.credits) return false;
  if (!w.people.some((p) => p.id === receiverId)) return false;
  return bal(w, 'credits', receiverId) - hours * A.creditPerHour >= -creditLineOf(w, receiverId);
}

export function creditsOutstanding(w: World): number {
  return r2(-bal(w, 'credits', COMMONS));
}

export { r10 };
