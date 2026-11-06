// The reducer: every change to the world goes through `applyAction`.
// The world is event-sourced, so a saved game is just (seed, actions[]).

import type { World, Action, Person, Posting, Project, Exchange, ExchangeKind, LogEntry, Id, Unit, Category } from './types.ts';
import { makeRng, subSeed } from './rng.ts';
import { A } from './assumptions.ts';
import { readiness, stageFor } from './world/generate.ts';
import { scoreRequirement, boardMatches, freeHoursFor, personName } from './match.ts';

const clone = <T>(x: T): T => (typeof structuredClone === 'function' ? structuredClone(x) : JSON.parse(JSON.stringify(x)));

function nextId(w: World, prefix: string): Id {
  return `${prefix}-${(w.counter++).toString(36)}`;
}

function log(w: World, kind: LogEntry['kind'], text: string, refType?: LogEntry['refType'], refId?: Id) {
  w.log.unshift({ id: nextId(w, 'log'), week: w.week, kind, text, refType, refId });
  if (w.log.length > 400) w.log.length = 400;
}

function estValue(unit: Unit | string, amount: number): number {
  if (unit === 'dollars') return amount;
  if (unit === 'hours' || unit === 'hours/week') return amount * A.shadowHourValue;
  if (unit === 'items') return amount * A.shadowItemValue;
  if (unit === 'rooms') return amount * 700;
  if (unit === 'seats') return amount * 20;
  return amount * 10;
}

function retentionFor(kind: ExchangeKind): number {
  switch (kind) {
    case 'time-to-project':
    case 'skill-swap':
    case 'space-share':
      return A.retentionTime;
    case 'item-gift':
    case 'item-to-project':
      return A.retentionGift;
    case 'money-to-project':
      return A.retentionPledge;
    case 'local-purchase':
      return A.retentionLocalPurchase;
    case 'project-output':
      return 1;
  }
}

function addExchange(w: World, e: Omit<Exchange, 'id' | 'week' | 'estValue' | 'localRetention'> & { estValue?: number }) {
  const { estValue: given, ...rest } = e;
  const estValueV = given ?? estValue(e.unit, e.amount);
  w.ledger.unshift({ id: nextId(w, 'x'), week: w.week, estValue: Math.round(estValueV), localRetention: retentionFor(e.kind), ...rest });
  if (w.ledger.length > 600) w.ledger.length = 600;
}

function playerPerson(w: World): Person | undefined {
  return w.player ? w.people.find((p) => p.id === w.player!.personId) : undefined;
}

export function applyAction(prev: World, action: Action): World {
  const w = clone(prev);
  switch (action.type) {
    case 'arrive': {
      if (w.player) return prev;
      const person: Person = {
        id: nextId(w, 'you'),
        name: action.name.trim() || 'You',
        neighborhoodId: action.neighborhoodId,
        bio: 'New to the network.',
        skills: action.skills,
        interests: action.interests,
        schedule: action.schedule,
        hoursPerWeek: action.hoursPerWeek,
        budget: action.budget,
        isPlayer: true,
      };
      w.people.push(person);
      w.player = {
        personId: person.id,
        permissions: { skills: 'network', needs: 'pod', schedule: 'pod', budget: 'me', location: 'pod' },
        onboarded: true,
        arrivedWeek: w.week,
      };
      const hood = w.neighborhoods.find((n) => n.id === action.neighborhoodId)!;
      log(w, 'you', `You joined the network in ${hood.name}.`, 'neighborhood', hood.id);
      log(w, 'blue', `Blue: Welcome. I can see ${w.projects.filter((p) => p.neighborhoodId === hood.id || hood.adjacent.includes(p.neighborhoodId)).length} projects within a neighbourhood of you.`);
      return w;
    }
    case 'set-archetype': {
      if (!w.player) return prev;
      w.player.archetype = action.archetype;
      return w;
    }
    case 'set-permission': {
      if (!w.player) return prev;
      w.player.permissions[action.field] = action.level;
      return w;
    }
    case 'post': {
      const me = playerPerson(w);
      if (!me) return prev;
      const posting: Posting = {
        id: nextId(w, action.kind === 'offer' ? 'o' : 'n'),
        kind: action.kind,
        ownerId: me.id,
        ownerType: 'person',
        resource: action.resource,
        category: action.category,
        tags: action.tags,
        title: action.title,
        detail: action.detail ?? '',
        quantity: action.quantity,
        unit: action.unit,
        neighborhoodId: me.neighborhoodId,
        schedule: action.schedule ?? me.schedule,
        price: action.price ?? 0,
        status: 'open',
        createdWeek: w.week,
      };
      w.postings.push(posting);
      log(w, 'you', action.kind === 'offer' ? `You offered: ${action.title}.` : `You asked for: ${action.title}.`, 'posting', posting.id);
      return w;
    }
    case 'commit': {
      const me = playerPerson(w);
      const pj = w.projects.find((p) => p.id === action.projectId);
      const req = pj?.requirements.find((r) => r.id === action.requirementId);
      if (!me || !pj || !req) return prev;
      const isHours = req.unit === 'hours/week';
      const amount = Math.max(1, Math.min(action.amount, req.needed - req.committed, isHours ? freeHoursFor(w, me.id) : Infinity));
      if (!(amount > 0)) return prev;
      const before = readiness(pj);
      req.committed += amount;
      if (!req.contributors.includes(me.id)) req.contributors.push(me.id);
      w.commitments.push({ id: nextId(w, 'c'), personId: me.id, projectId: pj.id, requirementId: req.id, amount, unit: req.unit, week: w.week, status: 'active' });
      if (req.resource === 'item') {
        addExchange(w, { fromId: me.id, toId: pj.id, kind: 'item-to-project', category: req.category, amount, unit: req.unit, note: `${amount} ${req.unit} toward ${req.label.toLowerCase()}` });
      } else if (req.unit === 'hours') {
        addExchange(w, { fromId: me.id, toId: pj.id, kind: 'time-to-project', category: req.category, amount, unit: 'hours', note: `${amount} hours of ${req.label.toLowerCase()}` });
      }
      const prevStage = pj.stage;
      pj.stage = stageFor(pj);
      const after = readiness(pj);
      log(w, 'you', `You committed ${amount} ${req.unit} to ${pj.name} (${req.label.toLowerCase()}). Readiness ${pct(before)} to ${pct(after)}.`, 'project', pj.id);
      if (pj.stage !== prevStage) log(w, 'project', `${pj.name} is now ${pj.stage}.`, 'project', pj.id);
      return w;
    }
    case 'withdraw': {
      const c = w.commitments.find((x) => x.id === action.commitmentId && x.status === 'active');
      const pj = c && w.projects.find((p) => p.id === c.projectId);
      const req = pj?.requirements.find((r) => r.id === c!.requirementId);
      if (!c || !pj || !req) return prev;
      req.committed = Math.max(0, req.committed - c.amount);
      c.status = 'done';
      if (!w.commitments.some((x) => x.personId === c.personId && x.requirementId === req.id && x.status === 'active')) {
        req.contributors = req.contributors.filter((id) => id !== c.personId);
      }
      if (pj.stage !== 'active' && pj.stage !== 'delivered') pj.stage = stageFor(pj);
      log(w, 'you', `You withdrew ${c.amount} ${c.unit} from ${pj.name}.`, 'project', pj.id);
      return w;
    }
    case 'pledge': {
      const me = playerPerson(w);
      const pj = w.projects.find((p) => p.id === action.projectId);
      if (!me || !pj || !(action.dollars > 0)) return prev;
      const dollars = Math.min(action.dollars, Math.max(0, pj.fundingGoal - pj.fundingRaised));
      if (dollars <= 0) return prev;
      const before = readiness(pj);
      pj.fundingRaised += dollars;
      addExchange(w, { fromId: me.id, toId: pj.id, kind: 'money-to-project', category: pj.category, amount: dollars, unit: 'dollars', note: 'pledge' });
      const prevStage = pj.stage;
      pj.stage = stageFor(pj);
      log(w, 'you', `You pledged $${dollars} to ${pj.name}. Readiness ${pct(before)} to ${pct(readiness(pj))}.`, 'project', pj.id);
      if (pj.stage !== prevStage) log(w, 'project', `${pj.name} is now ${pj.stage}.`, 'project', pj.id);
      return w;
    }
    case 'exchange': {
      const offer = w.postings.find((p) => p.id === action.offerId && p.kind === 'offer' && p.status === 'open');
      const need = w.postings.find((p) => p.id === action.needId && p.kind === 'need' && p.status === 'open');
      if (!offer || !need) return prev;
      settleExchange(w, offer, need, true);
      return w;
    }
    case 'join-event': {
      const me = playerPerson(w);
      const ev = w.events.find((e) => e.id === action.eventId);
      if (!me || !ev || ev.attendees.includes(me.id) || ev.attendees.length >= ev.capacity) return prev;
      ev.attendees.push(me.id);
      log(w, 'you', `You signed up for ${ev.name} (week ${ev.week + 1}).`, 'event', ev.id);
      return w;
    }
    case 'advance-week': {
      tick(w);
      return w;
    }
  }
  return prev;
}

function pct(x: number) {
  return `${Math.round(x * 100)}%`;
}

function settleExchange(w: World, offer: Posting, need: Posting, byPlayer: boolean) {
  const amount = Math.min(offer.quantity, need.quantity);
  const price = offer.price ?? 0;
  const kind: ExchangeKind = price > 0 ? 'local-purchase' : offer.resource === 'item' ? 'item-gift' : offer.resource === 'space' ? 'space-share' : 'skill-swap';
  const value = price > 0 ? price * (offer.unit === 'hours' || offer.unit === 'hours/week' ? amount : 1) : undefined;
  addExchange(w, { fromId: offer.ownerId, toId: need.ownerId, kind, category: need.category, amount, unit: need.unit, estValue: value, note: `${offer.title} for ${need.title.toLowerCase()}` });
  need.status = 'fulfilled';
  need.matchedWith = offer.id;
  offer.quantity -= amount;
  if (offer.quantity <= 0 || offer.resource === 'space' || offer.unit === 'rooms') {
    offer.status = 'fulfilled';
    offer.matchedWith = need.id;
  }
  const a = personName(w, offer.ownerId);
  const b = personName(w, need.ownerId);
  log(w, byPlayer ? 'you' : 'network', `${a} and ${b} agreed: ${offer.title.toLowerCase()} for ${need.title.toLowerCase()}.`, 'posting', need.id);
}

// ---- Weekly tick -----------------------------------------------------------

const NEW_NEEDS: Array<{ category: Category; tags: string[]; titles: string[]; unit: Unit; qty: [number, number]; budget: [number, number] }> = [
  { category: 'repair', tags: ['carpentry', 'building'], titles: ['A fence that fell in the wind', 'Shelves for a food pantry', 'A ramp for a wheelchair'], unit: 'hours', qty: [3, 8], budget: [0, 120] },
  { category: 'food', tags: ['produce', 'vegetables'], titles: ['Groceries for a family between paycheques', 'Produce for a school breakfast club'], unit: 'items', qty: [10, 25], budget: [0, 20] },
  { category: 'care', tags: ['childcare', 'care'], titles: ['Evening childcare for a night-shift worker', 'A few hours of respite care'], unit: 'hours/week', qty: [3, 6], budget: [0, 50] },
  { category: 'mobility', tags: ['driving', 'hauling'], titles: ['Rides to physiotherapy', 'Help moving out before the first'], unit: 'hours', qty: [2, 5], budget: [0, 40] },
  { category: 'learning', tags: ['music', 'teaching', 'web'], titles: ['Someone to teach a kid the drums', 'Help setting up a neighbourhood newsletter'], unit: 'hours', qty: [2, 4], budget: [0, 60] },
  { category: 'organizing', tags: ['translation', 'outreach'], titles: ['A translator for a school meeting', 'Flyering for a block clean-up'], unit: 'hours', qty: [2, 4], budget: [0, 40] },
  { category: 'housing', tags: ['room', 'housing'], titles: ['A room for a student who just aged out of care', 'Short-term housing after a fire'], unit: 'rooms', qty: [1, 1], budget: [400, 800] },
];

function hashStr(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Common random numbers: each decision gets its own stream keyed by (seed, week, entity),
 *  so a player's actions change outcomes only through the state they change, never by
 *  shifting a shared random sequence. This is what makes the counterfactual replay fair. */
function rngFor(w: World, salt: number, id: string) {
  return makeRng(subSeed(w.seed, (w.week * 1_000_003 + salt * 7919 + hashStr(id)) >>> 0));
}

function tick(w: World) {
  const me = playerPerson(w);
  w.week += 1;
  const summary: string[] = [];

  // 1. Hours flow from active commitments into projects.
  for (const c of w.commitments) {
    if (c.status !== 'active' || c.unit !== 'hours/week') continue;
    const pj = w.projects.find((p) => p.id === c.projectId)!;
    addExchange(w, { fromId: c.personId, toId: pj.id, kind: 'time-to-project', category: pj.category, amount: c.amount, unit: 'hours', note: 'weekly hours' });
  }

  // 2. Simulated neighbours join projects. Momentum: readier projects attract more.
  //    Order is fixed per week (not per action) so that who moves first does not depend on the player.
  const freePeople = w.people
    .filter((p) => !p.isPlayer && freeHoursFor(w, p.id) > 0)
    .sort((a, b) => hashStr(`${a.id}:${w.week}`) - hashStr(`${b.id}:${w.week}`));
  for (const person of freePeople) {
    const rng = rngFor(w, 1, person.id);
    const free = freeHoursFor(w, person.id);
    let best: { pj: Project; reqId: Id; score: number } | null = null;
    for (const pj of w.projects) {
      if (pj.stage === 'delivered') continue;
      for (const req of pj.requirements) {
        if (req.contributors.includes(person.id)) continue;
        const m = scoreRequirement(w, person, pj, req, free);
        if (m && (!best || m.score > best.score)) best = { pj, reqId: req.id, score: m.score };
      }
    }
    if (!best) continue;
    const r = readiness(best.pj);
    const p = A.baseJoinChance * best.score * (1 + A.momentumGain * r * 2);
    if (!rng.chance(p)) continue;
    const req = best.pj.requirements.find((x) => x.id === best!.reqId)!;
    const remaining = req.needed - req.committed;
    if (remaining <= 0) continue;
    const isWeekly = req.unit === 'hours/week';
    const amount = isWeekly ? Math.max(1, Math.min(remaining, rng.int(1, Math.max(1, Math.min(free, 4))))) : req.unit === 'hours' ? Math.min(remaining, rng.int(1, 3)) : Math.min(remaining, rng.int(2, 8));
    const before = readiness(best.pj);
    req.committed += amount;
    req.contributors.push(person.id);
    w.commitments.push({ id: nextId(w, 'c'), personId: person.id, projectId: best.pj.id, requirementId: req.id, amount, unit: req.unit, week: w.week, status: 'active' });
    if (req.resource === 'item') addExchange(w, { fromId: person.id, toId: best.pj.id, kind: 'item-to-project', category: req.category, amount, unit: req.unit, note: req.label.toLowerCase() });
    const prevStage = best.pj.stage;
    if (best.pj.stage !== 'active') best.pj.stage = stageFor(best.pj);
    log(w, 'network', `${person.name} committed ${amount} ${req.unit} to ${best.pj.name}${me && best.pj.requirements.some((q) => q.contributors.includes(me.id)) ? ', a project you are part of' : ''}. Readiness ${pct(before)} to ${pct(readiness(best.pj))}.`, 'project', best.pj.id);
    if (best.pj.stage !== prevStage) log(w, 'project', `${best.pj.name} is now ${best.pj.stage}.`, 'project', best.pj.id);
  }

  // 3. Board matches between simulated people settle on their own sometimes.
  for (const m of boardMatches(w, 0.6).slice(0, 6)) {
    const offer = w.postings.find((p) => p.id === m.targetId)!;
    const need = w.postings.find((p) => p.id === m.sourceId)!;
    if (offer.status !== 'open' || need.status !== 'open') continue;
    if (me && (offer.ownerId === me.id || need.ownerId === me.id)) continue; // the player's matches wait for the player
    if (rngFor(w, 2, m.id).chance(0.3 * m.score)) settleExchange(w, offer, need, false);
  }

  // 4. Projects start, operate, produce and finish.
  for (const pj of w.projects) {
    if (pj.stage === 'delivered') continue;
    const rng = rngFor(w, 3, pj.id);
    const r = readiness(pj);
    if (pj.stage !== 'active' && r >= A.readyThreshold) {
      pj.stage = 'active';
      pj.startedWeek = w.week;
      log(w, 'project', `${pj.name} started operating this week.`, 'project', pj.id);
      summary.push(`${pj.name} started.`);
    } else if (pj.stage !== 'active') {
      pj.stage = stageFor(pj);
    }
    if (pj.stage === 'active') {
      pj.weeksActive += 1;
      const produced = Math.round(pj.output.perWeek * Math.min(1.1, r));
      pj.producedTotal += produced;
      addExchange(w, { fromId: pj.id, toId: pj.neighborhoodId, kind: 'project-output', category: pj.output.satisfies, amount: produced, unit: pj.output.unit, estValue: estValue(pj.output.unit === 'meals' ? 'items' : pj.output.unit === 'hours' ? 'hours' : 'seats', produced), note: `${produced} ${pj.output.unit}: ${pj.output.label.toLowerCase()}` });
      const hood = w.neighborhoods.find((n) => n.id === pj.neighborhoodId)!;
      const satisfiable = w.postings.filter((p) => p.kind === 'need' && p.status === 'open' && p.category === pj.output.satisfies && (p.neighborhoodId === hood.id || hood.adjacent.includes(p.neighborhoodId)) && (!me || p.ownerId !== me.id));
      for (const need of rng.sample(satisfiable, 1)) {
        need.status = 'fulfilled';
        need.matchedWith = pj.id;
        log(w, 'network', `${personName(w, need.ownerId)}\u2019s need (${need.title.toLowerCase()}) was met by ${pj.name}.`, 'posting', need.id);
      }
      if (pj.duration > 0 && pj.weeksActive >= pj.duration) {
        pj.stage = 'delivered';
        for (const c of w.commitments) if (c.projectId === pj.id) c.status = 'done';
        log(w, 'project', `${pj.name} is complete: ${pj.producedTotal} ${pj.output.unit} in all.`, 'project', pj.id);
        summary.push(`${pj.name} finished.`);
      }
    }
  }

  // 4b. Neighbours with room in their budget pledge small amounts to projects that are moving.
  for (const pj of w.projects) {
    if (pj.stage === 'delivered' || pj.fundingRaised >= pj.fundingGoal) continue;
    const rng = rngFor(w, 4, pj.id);
    const r = readiness(pj);
    if (!rng.chance(A.pledgeChance * (0.4 + r))) continue;
    const donors = w.people.filter((p) => !p.isPlayer && p.budget !== 'tight' && (p.neighborhoodId === pj.neighborhoodId || p.interests.includes(pj.category)));
    if (!donors.length) continue;
    const donor = rng.pick(donors);
    const dollars = Math.min(pj.fundingGoal - pj.fundingRaised, donor.budget === 'comfortable' ? rng.int(40, 150) : rng.int(15, 60));
    const before = readiness(pj);
    pj.fundingRaised += dollars;
    addExchange(w, { fromId: donor.id, toId: pj.id, kind: 'money-to-project', category: pj.category, amount: dollars, unit: 'dollars', note: 'pledge' });
    if (pj.stage !== 'active') pj.stage = stageFor(pj);
    const afterP = readiness(pj);
    log(w, 'network', `${donor.name} pledged $${dollars} to ${pj.name}${pct(afterP) !== pct(before) ? `. Readiness ${pct(before)} to ${pct(afterP)}` : ''}.`, 'project', pj.id);
  }

  // 5. New needs appear.
  {
    const rng = rngFor(w, 5, 'needs');
    const newNeeds = 1 + (rng.chance(A.newNeedChance) ? 1 : 0);
    for (let k = 0; k < newNeeds; k++) {
      const t = rng.pick(NEW_NEEDS);
      const owner = rng.pick(w.people.filter((p) => !p.isPlayer));
      const posting: Posting = {
        id: nextId(w, 'n'), kind: 'need', ownerId: owner.id, ownerType: 'person', resource: t.unit === 'items' ? 'item' : t.unit === 'rooms' ? 'space' : 'skill', category: t.category, tags: t.tags,
        title: rng.pick(t.titles), detail: 'Posted at this week\u2019s listening session.', quantity: rng.int(t.qty[0], t.qty[1]), unit: t.unit, neighborhoodId: owner.neighborhoodId, schedule: owner.schedule,
        price: rng.int(t.budget[0], t.budget[1]), status: 'open', createdWeek: w.week,
      };
      w.postings.push(posting);
      log(w, 'network', `New need in ${w.neighborhoods.find((n) => n.id === owner.neighborhoodId)!.name}: ${posting.title.toLowerCase()}.`, 'posting', posting.id);
    }
  }

  // 6. Events that happened this week connect people; recurring ones roll forward.
  for (const ev of w.events) {
    if (ev.week === w.week - 1) {
      const rng = rngFor(w, 6, ev.id);
      const newcomers = rng.sample(w.people.filter((p) => !p.isPlayer && !ev.attendees.includes(p.id)), rng.int(1, 4));
      ev.attendees.push(...newcomers.map((p) => p.id));
      log(w, 'event', `${ev.name} happened with ${ev.attendees.length} people.`, 'event', ev.id);
      if (me && ev.attendees.includes(me.id)) summary.push(`You went to ${ev.name}.`);
    }
  }
  const recurring = w.events.filter((e) => e.week === w.week - 1 && (e.kind === 'listening-session' || e.kind === 'open-kitchen' || e.kind === 'work-party'));
  for (const ev of recurring) {
    const already = w.events.some((e) => e.name === ev.name && e.week >= w.week);
    if (already) continue;
    const rng = rngFor(w, 7, ev.id);
    w.events.push({ ...ev, id: nextId(w, 'ev'), week: w.week + (ev.kind === 'work-party' ? 1 : 0), attendees: rng.sample(ev.attendees.filter((a) => !me || a !== me.id), Math.ceil(ev.attendees.length / 2)) });
  }
  if (w.events.length > 60) w.events = w.events.filter((e) => e.week >= w.week - 6);

  // 7. Blue's weekly note.
  if (me) {
    const mine = w.projects.filter((p) => p.requirements.some((r) => r.contributors.includes(me.id)));
    const bits: string[] = [];
    if (mine.length) bits.push(`Your ${mine.length === 1 ? 'project' : 'projects'}: ${mine.map((p) => `${p.name} at ${pct(readiness(p))}`).join('; ')}.`);
    const openNeeds = w.postings.filter((p) => p.kind === 'need' && p.status === 'open' && p.neighborhoodId === me.neighborhoodId).length;
    bits.push(`${openNeeds} open ${openNeeds === 1 ? 'need' : 'needs'} in your neighbourhood.`);
    log(w, 'blue', `Blue, week ${w.week + 1}: ${[...summary, ...bits].join(' ')}`);
  }
}

export { readiness, stageFor };
