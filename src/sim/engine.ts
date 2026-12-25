// The reducer: every change to the world goes through `applyAction`.
// The world is event-sourced, so a saved game is just (seed, actions[]).
//
// Model v3 adds the cooperative economy: seasons, people stepping back, running
// costs and condition, double-entry accounts for simulated dollars and Community
// Credits, the Storehouse buying together, and the Cooperation Fund's monthly
// allocation rounds. The weekly order of events is written out in `tick`.

import type {
  World,
  Action,
  Person,
  Posting,
  Project,
  Exchange,
  ExchangeKind,
  LogEntry,
  Id,
  Unit,
  ItemKey,
  Flow,
  Agreement,
  Category,
  Proposal,
  CommunityEvent,
} from './types.ts';
import { makeRng, subSeed } from './rng.ts';
import { A } from './assumptions.ts';
import { ITEMS, ITEM_KEYS, fmtItem } from './items.ts';
import {
  instantiateProject,
  newId,
  makePerson,
  personNameFor,
  ARCHETYPE_COUNT,
  SKILL_OFFERS,
} from './world/generate.ts';
import { PROJECT_SEEDS, STOREHOUSE_ID } from './world/portland.ts';
import { PLANS } from './world/plans.ts';
import {
  scoreRequirement,
  scorePostings,
  boardMatches,
  freeHoursFor,
  totalHoursFor,
  personName,
  stockOf,
} from './match.ts';
import { openPhase, openRequirements, findRequirement, buildProgress } from './projects.ts';
import { activeEffects, buildSpeed, tableBonus, reachBonus } from './effects.ts';
import { postingGate, trustOf, coworkers } from './trust.ts';
import { isRole } from './roles.ts';
import { HOST } from './world/roster.ts';
import { canReachPlayer, canInvitePlayer, canSeePosting, placeCanSee } from './visibility.ts';
import { hops } from './geo-graph.ts';
import { snapshot } from './indicators.ts';
import {
  post,
  bal,
  link,
  groupOf,
  endGroup,
  goodsCreated,
  goodsDestroyed,
  pruneJournal,
  EXT,
  FUND,
  COMMONS,
} from './accounts.ts';
import {
  collectDues,
  earnIncome,
  placeMoney,
  completeStageGoods,
  purchaseSupplies,
  payCrew,
  recordCrewPay,
  fadeCredits,
  simRedemptions,
  redeem as redeemOffer,
  canPayCredits,
  conditionFactor,
  arrearsBlocked,
  cashOf,
  runs,
  STOREHOUSE_PROJECT,
  type CrewPay,
} from './economy.ts';
import { currentRound, decideRound, openRound, cleanDraft, fundAvailable } from './fund.ts';
import {
  availability,
  outdoorFactor,
  harvestFactor,
  plantFactor,
  needPressure,
  weekLabel,
} from './calendar.ts';

const clone = <T>(x: T): T =>
  typeof structuredClone === 'function' ? structuredClone(x) : JSON.parse(JSON.stringify(x));

function log(w: World, kind: LogEntry['kind'], text: string, refType?: LogEntry['refType'], refId?: Id) {
  w.log.unshift({ id: newId(w, 'log'), week: w.week, kind, text, refType, refId });
  if (w.log.length > 500) w.log.length = 500;
}

const OUTPUT_VALUE: Record<string, number> = {
  meals: 8,
  loans: 10,
  repairs: 25,
  seats: 20,
  hours: 25,
  trips: 15,
  meters: 20,
  households: 15,
  items: 0,
  rooms: 175,
};

function estValue(unit: Unit | string, amount: number, item?: ItemKey): number {
  if (item) return amount * ITEMS[item].value;
  if (unit === 'dollars') return amount;
  if (unit === 'hours' || unit === 'hours/week') return amount * A.shadowHourValue;
  if (unit === 'rooms') return amount * 700;
  return amount * (OUTPUT_VALUE[unit] ?? 10);
}

function retentionFor(kind: ExchangeKind): number {
  switch (kind) {
    case 'time-to-project':
    case 'skill-swap':
    case 'space-share':
    case 'project-output':
    case 'harvest':
      return A.retentionTime;
    case 'item-gift':
    case 'item-to-project':
    case 'pool-deposit':
    case 'pool-dispatch':
      return A.retentionGift;
    case 'money-to-project':
      return A.retentionPledge;
    case 'local-purchase':
      return A.retentionLocalPurchase;
  }
}

function addExchange(
  w: World,
  e: Omit<Exchange, 'id' | 'week' | 'estValue' | 'localRetention'> & { estValue?: number },
) {
  const { estValue: given, ...rest } = e;
  w.ledger.unshift({
    id: newId(w, 'x'),
    week: w.week,
    estValue: Math.round(given ?? estValue(e.unit, e.amount, e.item)),
    localRetention: retentionFor(e.kind),
    ...rest,
  });
  if (w.ledger.length > 700) w.ledger.length = 700;
}

function addFlow(w: World, f: Omit<Flow, 'week'>) {
  if (f.qty <= 0) return;
  const same = w.flows.find(
    (x) =>
      x.week === w.week &&
      x.fromId === f.fromId &&
      x.toId === f.toId &&
      x.item === f.item &&
      x.kind === f.kind,
  );
  if (same) same.qty += f.qty;
  else w.flows.push({ week: w.week, ...f });
  if (f.kind === 'hours')
    link(w, 'hours', groupOf(w, f.fromId, 'hours'), endGroup(groupOf(w, f.toId, 'hours')), f.qty);
}

function stockAdd(w: World, owner: Id, item: ItemKey, qty: number) {
  const s = (w.stock[owner] ??= {});
  s[item] = Math.max(0, Math.round(((s[item] ?? 0) + qty) * 100) / 100);
}

/** Move up to qty of an item between holders; returns what actually moved. */
function transfer(w: World, from: Id, to: Id, item: ItemKey, qty: number, fromGroup?: string): number {
  const n = Math.max(0, Math.min(stockOf(w, from, item), Math.floor(qty)));
  if (!n) return 0;
  stockAdd(w, from, item, -n);
  stockAdd(w, to, item, n);
  link(w, 'goods', fromGroup ?? groupOf(w, from, 'goods'), endGroup(groupOf(w, to, 'goods')), n);
  return n;
}

function playerPerson(w: World): Person | undefined {
  return w.player ? w.people.find((p) => p.id === w.player!.personId) : undefined;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const hoodName = (w: World, id: Id) => w.neighborhoods.find((n) => n.id === id)?.name ?? id;

function hashStr(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Common random numbers: one stream per (seed, week, purpose, entity), so alternative futures share their luck. */
function rngFor(w: World, salt: number, id: string) {
  return makeRng(subSeed(w.seed, (w.week * 1_000_003 + salt * 7919 + hashStr(id)) >>> 0));
}

// ---- Pledge matching from the Cooperation Fund ---------------------------------

/** Match a neighbor's pledge one for one, from money members set aside for it this round. */
function matchPledge(
  w: World,
  p: Project,
  req: Project['phases'][number]['requirements'][number],
  dollars: number,
): number {
  if (!w.policy.fund) return 0;
  const left = w.fund.matchPool - w.fund.matched;
  const m = Math.floor(Math.min(dollars, left, req.needed - req.committed, bal(w, 'money', FUND)));
  if (m <= 0) return 0;
  const moved = post(w, 'money', FUND, p.id, m, 'match', {
    memo: `matched a pledge to ${req.label.toLowerCase()}`,
  });
  req.committed += moved;
  w.fund.matched += moved;
  w.fund.allocatedTo[p.id] = (w.fund.allocatedTo[p.id] ?? 0) + moved;
  if (!req.contributors.includes(FUND)) req.contributors.push(FUND);
  addFlow(w, { fromId: FUND, toId: p.id, qty: moved, kind: 'pledge' });
  return moved;
}

// ---- Phases ---------------------------------------------------------------

function phaseComplete(ph: Project['phases'][number]): boolean {
  return (
    ph.requirements.every((r) => r.kind === 'crew' || r.committed >= r.needed) && ph.workDone >= ph.workNeeded
  );
}

function advancePhases(w: World, p: Project) {
  if (p.stage !== 'building') return;
  let ph = openPhase(p);
  while (ph && phaseComplete(ph)) {
    const idx = p.phases.indexOf(ph);
    completeStageGoods(w, p, idx);
    ph.status = 'done';
    ph.doneWeek = w.week;
    const crewIds = ph.requirements.filter((r) => r.kind === 'crew').map((r) => r.id);
    for (const c of w.commitments)
      if (c.status === 'active' && crewIds.includes(c.requirementId)) c.status = 'done';
    const plan = PLANS[p.spaceId];
    const zoneNames = ph.zones
      .map((z) => plan?.zones.find((x) => x.id === z)?.label.toLowerCase())
      .filter(Boolean);
    log(
      w,
      'project',
      `${p.name}: "${ph.label}" is finished${zoneNames.length ? `. Now built: ${zoneNames.join(', ')}` : ''}.`,
      'project',
      p.id,
    );
    const next = p.phases[idx + 1];
    if (next) {
      next.status = 'open';
      ph = next;
    } else {
      p.stage = 'operating';
      p.startedWeek = w.week;
      log(w, 'project', `${p.name} has opened. It runs from next week.`, 'project', p.id);
      ph = undefined;
    }
  }
}

// ---- Exchanges --------------------------------------------------------------

function exchangeAllowed(w: World, offer: Posting, need: Posting): string | null {
  if (offer.status !== 'open' || need.status !== 'open') return 'One side is no longer open.';
  const gate = postingGate(w, offer.ownerId, need.ownerId, need);
  if (gate) return gate;
  if (offer.item && stockOf(w, offer.ownerId, offer.item) <= 0) return 'They no longer hold that item.';
  return null;
}

function isHourUnit(u: Unit | string) {
  return u === 'hours' || u === 'hours/week';
}

function settleExchange(w: World, offer: Posting, need: Posting, byPlayer: boolean): Agreement | null {
  if (exchangeAllowed(w, offer, need)) return null;
  const qtyAvail = offer.item
    ? Math.min(offer.quantity, stockOf(w, offer.ownerId, offer.item))
    : offer.quantity;
  const amount = Math.max(1, Math.min(qtyAvail, need.quantity));
  const price = offer.price ?? 0;
  const immediate = offer.resource === 'item' || offer.resource === 'space';
  const ag: Agreement = {
    id: newId(w, 'ag'),
    offerId: offer.id,
    needId: need.id,
    providerId: offer.ownerId,
    receiverId: need.ownerId,
    quantity: amount,
    unit: need.unit,
    item: offer.item,
    week: w.week,
    dueWeek: immediate ? w.week : w.week + 1,
    status: immediate ? 'completed' : 'agreed',
    category: need.category,
  };
  w.agreements.push(ag);
  if (immediate) {
    w.tally.exchanges++;
    w.tally.needsMet++;
  }
  if (offer.item) {
    const moved = transfer(w, offer.ownerId, need.ownerId, offer.item, amount);
    addExchange(w, {
      fromId: offer.ownerId,
      toId: need.ownerId,
      kind: price > 0 ? 'local-purchase' : 'item-gift',
      category: need.category,
      amount: moved,
      unit: 'items',
      item: offer.item,
      estValue: price > 0 ? price : undefined,
      note: `${fmtItem(offer.item, moved)} of ${ITEMS[offer.item].label.toLowerCase()}`,
    });
    addFlow(w, { fromId: offer.ownerId, toId: need.ownerId, item: offer.item, qty: moved, kind: 'exchange' });
  } else if (offer.resource === 'space') {
    const receiver = w.people.find((p) => p.id === need.ownerId);
    if (receiver) receiver.housedAt = offer.ownerId;
    addExchange(w, {
      fromId: offer.ownerId,
      toId: need.ownerId,
      kind: price > 0 ? 'local-purchase' : 'space-share',
      category: need.category,
      amount: 1,
      unit: 'rooms',
      estValue: price > 0 ? price : undefined,
      note: offer.title.toLowerCase(),
    });
  }
  need.status = immediate ? 'fulfilled' : 'agreed';
  need.matchedWith = offer.id;
  offer.quantity = Math.max(0, offer.quantity - amount);
  if (
    offer.quantity <= 0 ||
    offer.resource === 'space' ||
    (offer.item && stockOf(w, offer.ownerId, offer.item) <= 0)
  ) {
    offer.status = immediate ? 'fulfilled' : 'agreed';
    offer.matchedWith = need.id;
  }
  const a = personName(w, offer.ownerId);
  const b = personName(w, need.ownerId);
  log(
    w,
    byPlayer ? 'you' : 'network',
    immediate
      ? `${a} and ${b} agreed and it is done: ${offer.title.toLowerCase()} for ${need.title.toLowerCase()}.`
      : `${a} and ${b} agreed: ${offer.title.toLowerCase()} for ${need.title.toLowerCase()}. It happens this week.`,
    'posting',
    need.id,
  );
  return ag;
}

function completeAgreement(w: World, ag: Agreement) {
  ag.status = 'completed';
  w.tally.exchanges++;
  w.tally.needsMet++;
  const offer = w.postings.find((p) => p.id === ag.offerId);
  const need = w.postings.find((p) => p.id === ag.needId);
  if (need) need.status = 'fulfilled';
  if (offer && offer.status === 'agreed') offer.status = offer.quantity > 0 ? 'open' : 'fulfilled';
  const isHours = isHourUnit(ag.unit);
  const budget = need?.price ?? 0;
  const inCredits =
    isHours && (offer?.price ?? 0) > 0 && budget < (offer?.price ?? 0) && offer?.acceptsCredits === true;
  const price = inCredits ? 0 : (offer?.price ?? 0);
  const me = w.player?.personId;
  const involvesMe = !!me && (ag.providerId === me || ag.receiverId === me);
  // Time swaps between people are paid in Community Credits, an hour for an hour, when the receiver can.
  if (
    isHours &&
    price === 0 &&
    canPayCredits(w, ag.receiverId, ag.quantity) &&
    w.people.some((p) => p.id === ag.providerId)
  ) {
    ag.credits = post(w, 'credits', ag.receiverId, ag.providerId, ag.quantity * A.creditPerHour, 'swap', {
      memo: offer ? offer.title.toLowerCase() : 'a time swap',
      record: true,
    });
    if (ag.credits) w.tally.creditSwaps++;
  }
  if (isHours)
    link(
      w,
      'hours',
      groupOf(w, ag.providerId, 'hours'),
      endGroup(groupOf(w, ag.receiverId, 'hours')),
      ag.quantity,
    );
  addExchange(w, {
    fromId: ag.providerId,
    toId: ag.receiverId,
    kind: price > 0 ? 'local-purchase' : 'skill-swap',
    category: ag.category,
    amount: ag.quantity,
    unit: isHours ? 'hours' : ag.unit,
    estValue: price > 0 ? price * (isHours ? ag.quantity : 1) : undefined,
    note: offer ? offer.title.toLowerCase() : 'an exchange',
  });
  const rng = rngFor(w, 41, ag.id);
  for (const [from, to] of [
    [ag.receiverId, ag.providerId],
    [ag.providerId, ag.receiverId],
  ] as const) {
    const isPerson = w.people.some((p) => p.id === from) && w.people.some((p) => p.id === to);
    const playerIsFrom = w.player?.personId === from;
    if (
      isPerson &&
      !playerIsFrom &&
      !w.vouches.some((v) => v.fromId === from && v.toId === to) &&
      rng.chance(A.vouchAfterExchange)
    ) {
      w.vouches.push({ fromId: from, toId: to, week: w.week, context: 'exchange' });
      if (w.player?.personId === to)
        log(w, 'you', `${personName(w, from)} vouched for you after your exchange.`, 'person', from);
    }
  }
  const creditNote = ag.credits
    ? ` ${ag.credits} ${ag.credits === 1 ? 'credit' : 'credits'} passed from ${personName(w, ag.receiverId)} to ${personName(w, ag.providerId)}.`
    : isHours && price === 0 && w.policy.credits
      ? ' Given as a gift.'
      : '';
  log(
    w,
    involvesMe ? 'you' : 'network',
    `${personName(w, ag.providerId)} and ${personName(w, ag.receiverId)} completed: ${offer?.title.toLowerCase() ?? 'an exchange'}.${involvesMe ? creditNote : ''}`,
    'posting',
    ag.needId,
  );
}

// ---- Gatherings the member calls --------------------------------------------

/** Whether a room has nothing else in it at that time. */
export const roomFree = (w: World, spaceId: Id, week: number, schedule: CommunityEvent['schedule']) =>
  !w.events.some((e) => e.spaceId === spaceId && e.week === week && e.schedule === schedule);

const caresAbout = (person: Person, tags: string[]) =>
  tags.some((tag) => person.skills.includes(tag) || person.interests.includes(tag as Category));

/** People of the member's pod who are free then and care about what it is for, when it is first called. */
export const firstToCome = (
  w: World,
  me: Person,
  tags: string[],
  schedule: CommunityEvent['schedule'],
): Id[] =>
  w.people
    .filter((p) => p.podId === me.podId && p.id !== me.id)
    .filter((p) => p.schedule.includes(schedule) && caresAbout(p, tags))
    .slice(0, A.firstToCome)
    .map((p) => p.id);

/** Each week until it is held, a few more people nearby hear of the member's gathering and sign up. */
function wordSpreads(w: World, me: Person | undefined) {
  for (const ev of w.events) {
    if (!me || ev.hostId !== me.id || ev.week < w.week) continue;
    const space = w.spaces.find((s) => s.id === ev.spaceId)!;
    const r = rngFor(w, 43, ev.id);
    const nearby = w.people.filter(
      (p) =>
        !ev.attendees.includes(p.id) &&
        p.schedule.includes(ev.schedule) &&
        (caresAbout(p, ev.tags) || hops(w, p.neighborhoodId, space.neighborhoodId) <= 1),
    );
    const more = Math.min(ev.capacity - ev.attendees.length, r.int(2, 5));
    ev.attendees.push(...r.sample(nearby, Math.max(0, more)).map((p) => p.id));
  }
}

// ---- Actions ----------------------------------------------------------------

export function applyAction(prev: World, action: Action): World {
  const w = clone(prev);
  const me = playerPerson(w);
  switch (action.type) {
    case 'arrive': {
      if (w.player) return prev;
      const person: Person = {
        id: newId(w, 'you'),
        name: action.name.trim() || 'You',
        role: 'Connector',
        neighborhoodId: action.neighborhoodId,
        podId: `pod-${action.neighborhoodId}`,
        bio: 'New to the network.',
        skills: action.skills,
        interests: action.interests,
        schedule: action.schedule,
        hoursPerWeek: action.hoursPerWeek,
        budget: action.budget,
        isPlayer: true,
        sharing: 'network',
        dues:
          action.budget === 'comfortable'
            ? A.duesComfortable
            : action.budget === 'modest'
              ? A.duesModest
              : A.duesTight,
        joinedWeek: w.week,
      };
      w.people.push(person);
      w.pods.find((p) => p.id === person.podId)?.memberIds.push(person.id);
      for (const [k, q] of Object.entries(action.holdings ?? {}))
        if (q && q > 0) {
          stockAdd(w, person.id, k as ItemKey, q);
          goodsCreated(w, k as ItemKey, q);
        }
      if (action.grows) w.producers.push({ ownerId: person.id, item: 'produce', perWeek: 3 });
      w.player = {
        personId: person.id,
        permissions: { skills: 'network', needs: 'pod', schedule: 'pod', budget: 'me', location: 'pod' },
        onboarded: true,
        arrivedWeek: w.week,
      };
      const hood = w.neighborhoods.find((n) => n.id === action.neighborhoodId)!;
      log(
        w,
        'you',
        `You joined the network and the ${hood.name} pod. Dues of $${person.dues} a week (simulated) make you a voting member of the Cooperation Fund.`,
        'neighborhood',
        hood.id,
      );
      return w;
    }
    case 'set-archetype': {
      if (!w.player) return prev;
      w.player.archetype = action.archetype;
      if (me && isRole(action.archetype)) me.role = action.archetype;
      return w;
    }
    case 'add-skills': {
      const fresh = [...new Set(action.skills)].filter((skill) => skill && !me?.skills.includes(skill));
      if (!me || fresh.length === 0) return prev;
      me.skills = [...me.skills, ...fresh];
      return w;
    }
    case 'set-project': {
      const title = action.title.trim();
      if (!w.player || !me || !title || w.player.project?.title === title) return prev;
      w.player.project = { title, category: action.category, tags: action.tags, week: w.week };
      // What they are working toward is something they care about, so matching leans that way.
      me.interests = [...new Set([...me.interests, action.category, ...action.tags])];
      log(w, 'you', `You named your project: ${title}.`);
      return w;
    }
    case 'meet': {
      const them = w.people.find((p) => p.id === action.personId);
      // Outside the pod it takes somebody who knows both of them.
      const through = w.people.find((p) => p.id === action.through);
      if (!w.player || !me || !them || them.id === me.id) return prev;
      if ((them.podId !== me.podId && !through) || w.player.met?.includes(them.id)) return prev;
      w.player.met = [...(w.player.met ?? []), them.id];
      log(
        w,
        'you',
        through
          ? `${through.name} introduced you to ${them.name}.`
          : `You introduced yourself to ${them.name}.`,
        'person',
        them.id,
      );
      return w;
    }
    case 'host': {
      const name = action.name.trim();
      const space = w.spaces.find((s) => s.id === action.spaceId && !s.dormant);
      if (!me || !name || !space) return prev;
      // Called for a week that has not begun, so there is time to hear of it.
      if (action.week <= w.week || action.week > w.week + A.hostWeeksAhead) return prev;
      if (!roomFree(w, space.id, action.week, action.schedule)) return prev;
      w.events.push({
        id: newId(w, 'ev'),
        name,
        kind: action.kind,
        spaceId: space.id,
        hostId: me.id,
        week: action.week,
        schedule: action.schedule,
        capacity: space.capacity,
        attendees: [me.id, ...firstToCome(w, me, action.tags, action.schedule)],
        tags: action.tags,
        detail: '',
      });
      log(w, 'you', `You called a gathering: ${name}, at ${space.name}.`, 'event', w.events.at(-1)!.id);
      return w;
    }
    case 'set-identity': {
      if (!w.player || w.player.identity === action.identity) return prev;
      w.player.identity = action.identity;
      return w;
    }
    case 'set-permission': {
      if (!w.player || !me) return prev;
      w.player.permissions[action.field] = action.level;
      for (const p of w.postings)
        if (p.ownerId === me.id && p.status === 'open')
          p.visibility = p.kind === 'need' ? w.player.permissions.needs : w.player.permissions.skills;
      me.sharing = w.player.permissions.skills;
      return w;
    }
    case 'post': {
      if (!me) return prev;
      if (action.kind === 'offer' && action.resource === 'item') {
        if (!action.item || stockOf(w, me.id, action.item) < action.quantity || action.quantity < 1)
          return prev;
      }
      const posting: Posting = {
        id: newId(w, action.kind === 'offer' ? 'o' : 'n'),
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
        item: action.item,
        visibility: action.kind === 'need' ? w.player!.permissions.needs : w.player!.permissions.skills,
        status: 'open',
        createdWeek: w.week,
      };
      w.postings.push(posting);
      log(
        w,
        'you',
        action.kind === 'offer' ? `You offered: ${action.title}.` : `You asked for: ${action.title}.`,
        'posting',
        posting.id,
      );
      return w;
    }
    case 'withdraw-posting': {
      const p = w.postings.find(
        (x) => x.id === action.postingId && me && x.ownerId === me.id && x.status === 'open',
      );
      if (!p) return prev;
      p.status = 'withdrawn';
      for (const pr of w.proposals)
        if (pr.status === 'pending' && (pr.offerId === p.id || pr.needId === p.id)) pr.status = 'expired';
      log(w, 'you', `You withdrew: ${p.title}.`, 'posting', p.id);
      return w;
    }
    case 'commit': {
      const p = w.projects.find((x) => x.id === action.projectId);
      if (!me || !p) return prev;
      const found = findRequirement(p, action.requirementId);
      if (!found || !openRequirements(p).some((x) => x.req.id === found.req.id)) return prev;
      const { req } = found;
      const remaining = req.needed - req.committed;
      if (remaining <= 0) return prev;
      const before = buildProgress(p);
      if (req.kind === 'crew') {
        const amount = Math.min(Math.floor(action.amount), remaining, freeHoursFor(w, me.id));
        if (amount < 1) return prev;
        req.committed += amount;
        if (!req.contributors.includes(me.id)) req.contributors.push(me.id);
        w.commitments.push({
          id: newId(w, 'c'),
          personId: me.id,
          projectId: p.id,
          requirementId: req.id,
          amount,
          unit: 'hours/week',
          week: w.week,
          status: 'active',
        });
        log(
          w,
          'you',
          `You joined ${p.name}: ${amount === 1 ? 'an hour' : `${amount} hours`} a week, ${req.label.toLowerCase()}. You earn ${A.creditPerHour} credits for each hour you actually work.`,
          'project',
          p.id,
        );
      } else if (req.kind === 'item') {
        const amount = Math.min(Math.floor(action.amount), remaining, stockOf(w, me.id, req.item!));
        if (amount < 1) return prev;
        stockAdd(w, me.id, req.item!, -amount);
        link(w, 'goods', groupOf(w, me.id, 'goods'), `place:${p.id}`, amount);
        req.committed += amount;
        if (!req.contributors.includes(me.id)) req.contributors.push(me.id);
        w.commitments.push({
          id: newId(w, 'c'),
          personId: me.id,
          projectId: p.id,
          requirementId: req.id,
          amount,
          unit: 'items',
          item: req.item,
          week: w.week,
          status: 'done',
        });
        addExchange(w, {
          fromId: me.id,
          toId: p.id,
          kind: 'item-to-project',
          category: req.category,
          amount,
          unit: 'items',
          item: req.item,
          note: `${fmtItem(req.item!, amount)} for ${req.label.toLowerCase()}`,
        });
        addFlow(w, { fromId: me.id, toId: p.id, item: req.item, qty: amount, kind: 'deposit' });
        log(
          w,
          'you',
          `You gave ${fmtItem(req.item!, amount)} to ${p.name}. Progress ${pct(before)} to ${pct(buildProgress(p))}.`,
          'project',
          p.id,
        );
        advancePhases(w, p);
      } else return prev;
      return w;
    }
    case 'pledge': {
      const p = w.projects.find((x) => x.id === action.projectId);
      if (!me || !p) return prev;
      const ph = openPhase(p);
      const req = ph?.requirements.find((r) => r.id === action.requirementId && r.kind === 'funding');
      if (!req) return prev;
      const dollars = Math.min(Math.floor(action.dollars), req.needed - req.committed);
      if (dollars <= 0) return prev;
      if (dollars > A.pledgeTrustLimit && trustOf(w, me.id).level === 'new') return prev;
      const before = buildProgress(p);
      const moved = post(w, 'money', EXT, p.id, dollars, 'pledge', {
        by: me.id,
        memo: `your pledge to ${req.label.toLowerCase()}`,
      });
      req.committed += moved;
      if (!req.contributors.includes(me.id)) req.contributors.push(me.id);
      addExchange(w, {
        fromId: me.id,
        toId: p.id,
        kind: 'money-to-project',
        category: p.category,
        amount: dollars,
        unit: 'dollars',
        note: `pledge to ${req.label.toLowerCase()}`,
      });
      addFlow(w, { fromId: me.id, toId: p.id, qty: dollars, kind: 'pledge' });
      const matched = matchPledge(w, p, req, dollars);
      log(
        w,
        'you',
        `You pledged $${dollars} (simulated) to ${p.name}${matched ? `, and the Cooperation Fund matched $${matched} from this month’s match pool` : ''}. Progress ${pct(before)} to ${pct(buildProgress(p))}.`,
        'project',
        p.id,
      );
      advancePhases(w, p);
      return w;
    }
    case 'back': {
      const p = w.projects.find((x) => x.id === action.projectId);
      const req =
        p && openPhase(p)?.requirements.find((r) => r.id === action.requirementId && r.kind === 'funding');
      if (!me || !p || !req || !w.policy.credits) return prev;
      const credits = Math.min(Math.floor(action.credits), req.needed - req.committed);
      // Backing comes out of what the member holds. Nobody funds a bucket on credit.
      if (credits < 1 || bal(w, 'credits', me.id) < credits) return prev;
      const before = buildProgress(p);
      const moved = post(w, 'credits', me.id, p.id, credits, 'backed', {
        by: me.id,
        memo: `backing ${req.label.toLowerCase()}`,
      });
      if (!moved) return prev;
      req.committed += moved;
      if (!req.contributors.includes(me.id)) req.contributors.push(me.id);
      addFlow(w, { fromId: me.id, toId: p.id, qty: moved, kind: 'pledge' });
      log(
        w,
        'you',
        `You put ${moved} credits into ${p.name}. Progress ${pct(before)} to ${pct(buildProgress(p))}.`,
        'project',
        p.id,
      );
      advancePhases(w, p);
      return w;
    }
    case 'earn': {
      const credits = Math.floor(action.credits);
      if (!me || !w.player || !w.policy.credits || credits < 1 || credits > A.earnLimit) return prev;
      if (w.player.earned?.includes(action.key)) return prev;
      post(w, 'credits', COMMONS, me.id, credits, 'earned', {
        by: me.id,
        memo: `taking part: ${action.key}`,
      });
      w.player.earned = [...(w.player.earned ?? []), action.key];
      if (action.learned)
        w.player.learned = [...(w.player.learned ?? []), { key: action.key, name: action.learned }];
      return w;
    }
    case 'join-cycle': {
      if (!w.player || w.player.inCycle) return prev;
      w.player.inCycle = true;
      log(w, 'you', 'You are in for this 90-day cycle.');
      return w;
    }
    case 'exchange': {
      if (!me) return prev;
      const offer = w.postings.find((p) => p.id === action.offerId && p.kind === 'offer');
      const need = w.postings.find((p) => p.id === action.needId && p.kind === 'need');
      if (!offer || !need) return prev;
      if (offer.ownerId !== me.id && need.ownerId !== me.id) return prev;
      const other = offer.ownerId === me.id ? need : offer;
      if (!canSeePosting(w, other, me.id)) return prev;
      if (exchangeAllowed(w, offer, need)) return prev;
      return settleExchange(w, offer, need, true) ? w : prev;
    }
    case 'respond': {
      const pr = w.proposals.find((x) => x.id === action.proposalId && x.status === 'pending');
      if (!pr || !me || pr.toId !== me.id) return prev;
      if (!action.accept) {
        pr.status = 'declined';
        log(
          w,
          'you',
          `You declined ${personName(w, pr.fromId)}’s ${pr.kind === 'invite' ? 'invitation' : 'proposal'}.`,
        );
        return w;
      }
      if (pr.kind === 'exchange') {
        const offer = w.postings.find((p) => p.id === pr.offerId);
        const need = w.postings.find((p) => p.id === pr.needId);
        if (!offer || !need || exchangeAllowed(w, offer, need)) {
          pr.status = 'expired';
          return w;
        }
        settleExchange(w, offer, need, true);
        pr.status = 'accepted';
        for (const o of w.proposals)
          if (
            o.status === 'pending' &&
            o.id !== pr.id &&
            (o.needId === need.id || o.offerId === offer.id) &&
            (need.status !== 'open' || offer.status !== 'open')
          )
            o.status = 'expired';
        return w;
      }
      const p = w.projects.find((x) => x.id === pr.projectId);
      const found = p && findRequirement(p, pr.requirementId!);
      if (!p || !found) return prev;
      const amount = Math.min(pr.amount ?? 2, found.req.needed - found.req.committed, freeHoursFor(w, me.id));
      if (amount < 1) {
        pr.status = 'expired';
        return w;
      }
      found.req.committed += amount;
      if (!found.req.contributors.includes(me.id)) found.req.contributors.push(me.id);
      w.commitments.push({
        id: newId(w, 'c'),
        personId: me.id,
        projectId: p.id,
        requirementId: found.req.id,
        amount,
        unit: 'hours/week',
        week: w.week,
        status: 'active',
      });
      pr.status = 'accepted';
      log(
        w,
        'you',
        `You accepted ${personName(w, pr.fromId)}’s invitation: ${amount === 1 ? 'an hour' : `${amount} hours`} a week at ${p.name}.`,
        'project',
        p.id,
      );
      return w;
    }
    case 'deposit': {
      if (!me) return prev;
      const target = action.toId;
      const isStore = target === STOREHOUSE_ID;
      if (isStore && !w.policy.storehouse) return prev;
      const p = w.projects.find((x) => x.id === target);
      if (!isStore && !p) return prev;
      if (p && !p.operation.supplies.some((s) => s.item === action.item)) return prev;
      const moved = Math.min(Math.floor(action.qty), stockOf(w, me.id, action.item));
      if (moved < 1) return prev;
      stockAdd(w, me.id, action.item, -moved);
      if (isStore) stockAdd(w, target, action.item, moved);
      else stockAdd(w, p!.id, action.item, moved);
      link(w, 'goods', groupOf(w, me.id, 'goods'), isStore ? 'pool:store' : `place:${p!.id}`, moved);
      addExchange(w, {
        fromId: me.id,
        toId: target,
        kind: 'pool-deposit',
        category: ITEMS[action.item].category,
        amount: moved,
        unit: 'items',
        item: action.item,
        note: `${fmtItem(action.item, moved)} to ${isStore ? 'the Storehouse' : p!.name}`,
      });
      addFlow(w, { fromId: me.id, toId: target, item: action.item, qty: moved, kind: 'deposit' });
      log(
        w,
        'you',
        `You brought ${fmtItem(action.item, moved)} of ${ITEMS[action.item].label.toLowerCase()} to ${isStore ? 'the Storehouse, where any project can draw on it' : `the ${p!.name} pantry`}. Goods are recorded as gifts; they do not earn credits.`,
        isStore ? 'place' : 'project',
        isStore ? 'sp-storehouse' : p!.id,
      );
      return w;
    }
    case 'vouch': {
      if (!me || action.personId === me.id) return prev;
      if (!coworkers(w, me.id).includes(action.personId)) return prev;
      if (w.vouches.some((v) => v.fromId === me.id && v.toId === action.personId)) return prev;
      w.vouches.push({ fromId: me.id, toId: action.personId, week: w.week, context: 'worked together' });
      log(w, 'you', `You vouched for ${personName(w, action.personId)}.`, 'person', action.personId);
      return w;
    }
    case 'join-event': {
      const ev = w.events.find((e) => e.id === action.eventId);
      if (
        !me ||
        !ev ||
        ev.week < w.week ||
        ev.attendees.includes(me.id) ||
        ev.attendees.length >= ev.capacity
      )
        return prev;
      ev.attendees.push(me.id);
      log(w, 'you', `You signed up for ${ev.name} (week ${ev.week + 1}).`, 'event', ev.id);
      return w;
    }
    case 'withdraw': {
      const c = w.commitments.find(
        (x) => x.id === action.commitmentId && x.status === 'active' && me && x.personId === me.id,
      );
      const p = c && w.projects.find((x) => x.id === c.projectId);
      const found = p && findRequirement(p, c!.requirementId);
      if (!c || !p || !found) return prev;
      endCommitment(w, c, found.req);
      log(w, 'you', `You stepped back from ${p.name} (${c.amount} hours a week).`, 'project', p.id);
      return w;
    }
    case 'redeem': {
      const p = w.projects.find((x) => x.id === action.projectId);
      const offer = p?.operation.offers?.find((o) => o.key === action.offerKey);
      if (!me || !p || !offer) return prev;
      if (!redeemOffer(w, me, p, offer)) return prev;
      log(
        w,
        'you',
        `You used ${offer.credits} credits at ${p.name}: ${offer.label.toLowerCase()}.${offer.item ? ` ${ITEMS[offer.item].label} from the shelves is yours.` : ''} The credits go to ${p.name}, which pays its crew with them before the commons issues new ones.`,
        'project',
        p.id,
      );
      return w;
    }
    case 'give-credits': {
      const to = w.people.find((p) => p.id === action.personId);
      const n = Math.floor(action.credits);
      if (!me || !to || to.id === me.id || !w.policy.credits || n < 1) return prev;
      if (bal(w, 'credits', me.id) < n) return prev; // you may receive help on credit, not give it away on credit
      post(w, 'credits', me.id, to.id, n, 'gift', { memo: `a gift to ${to.name}` });
      log(w, 'you', `You gave ${n} ${n === 1 ? 'credit' : 'credits'} to ${to.name}.`, 'person', to.id);
      return w;
    }
    case 'fund-contribute': {
      const d = Math.floor(action.dollars);
      if (!me || !w.policy.fund || d < 1 || d > 2000) return prev;
      post(w, 'money', EXT, FUND, d, 'contribution', { by: me.id, memo: 'your contribution (simulated)' });
      log(
        w,
        'you',
        `You put $${d} (simulated) into the Cooperation Fund. It will be allocated at the next round, with everything else in the pot.`,
      );
      return w;
    }
    case 'set-dues': {
      const d = Math.floor(action.dollars);
      if (!me || d < 0 || d > 50 || d === me.dues) return prev;
      me.dues = d;
      log(
        w,
        'you',
        d
          ? `Your dues are now $${d} a week (simulated).`
          : 'You stopped paying dues. You can still take part in rounds through the crews and sessions you join.',
      );
      return w;
    }
    case 'fund-draft': {
      const round = currentRound(w);
      if (!me || !round || round.n !== action.round || !w.policy.fund) return prev;
      if (action.lines === null) {
        if (!round.playerDraft) return prev;
        round.playerDraft = undefined;
        log(w, 'you', `You withdrew your draft for round ${round.n}.`);
        return w;
      }
      const draft = cleanDraft(round, action.lines, fundAvailable(w).spendable);
      round.playerDraft = draft;
      const total = Object.values(draft).reduce((a, b) => a + b, 0);
      log(
        w,
        'you',
        `You put forward a draft for round ${round.n}: $${total} across ${Object.keys(draft).length} ${Object.keys(draft).length === 1 ? 'request' : 'requests'}. Members compare it with the panel’s draft at the end of week ${round.decidesWeek}.`,
      );
      return w;
    }
    case 'set-policy': {
      const next = { ...w.policy, ...action.policy };
      next.reserveFloor = Math.max(0, Math.min(0.8, next.reserveFloor));
      w.policy = next;
      return w;
    }
    case 'force-draft': {
      const round = currentRound(w);
      if (!round || round.n !== action.round) return prev;
      round.forcedDraft = action.lines;
      return w;
    }
    case 'advance-week': {
      tick(w);
      return w;
    }
  }
  return prev;
}

function endCommitment(w: World, c: World['commitments'][number], req: Project['operation']['crew'][number]) {
  req.committed = Math.max(0, req.committed - c.amount);
  c.status = 'done';
  if (
    !w.commitments.some(
      (x) => x.personId === c.personId && x.requirementId === req.id && x.status === 'active',
    )
  )
    req.contributors = req.contributors.filter((id) => id !== c.personId);
}

/** Advance the world one week in place. Used by the futures lab to avoid cloning every step. */
export function advanceInPlace(w: World) {
  tick(w);
}

// ---- Weekly tick -----------------------------------------------------------

const NEW_NEEDS: Array<{
  category: Category;
  tags: string[];
  titles: string[];
  unit: Unit;
  qty: [number, number];
  budget: [number, number];
  resource: Posting['resource'];
  seasonal?: boolean;
}> = [
  {
    category: 'repair',
    tags: ['carpentry', 'building'],
    titles: ['A fence that fell in the wind', 'Shelves for a food pantry', 'A ramp for a wheelchair'],
    unit: 'hours',
    qty: [3, 8],
    budget: [0, 120],
    resource: 'skill',
  },
  {
    category: 'food',
    tags: ['produce', 'vegetables'],
    titles: ['Groceries for a family between paycheques', 'Produce for a school breakfast club'],
    unit: 'items',
    qty: [3, 6],
    budget: [0, 20],
    resource: 'item',
    seasonal: true,
  },
  {
    category: 'care',
    tags: ['childcare', 'care'],
    titles: ['Evening childcare for a night-shift worker', 'A few hours of respite care'],
    unit: 'hours/week',
    qty: [3, 6],
    budget: [0, 50],
    resource: 'time',
  },
  {
    category: 'mobility',
    tags: ['driving', 'hauling'],
    titles: ['Rides to physiotherapy', 'Help moving out before the first'],
    unit: 'hours',
    qty: [2, 5],
    budget: [0, 40],
    resource: 'skill',
  },
  {
    category: 'learning',
    tags: ['music', 'teaching'],
    titles: ['Someone to teach a kid the drums', 'Help setting up a neighborhood newsletter'],
    unit: 'hours',
    qty: [2, 4],
    budget: [0, 60],
    resource: 'skill',
  },
  {
    category: 'organizing',
    tags: ['translation', 'outreach'],
    titles: ['A translator for a school meeting', 'Flyering for a block clean-up'],
    unit: 'hours',
    qty: [2, 4],
    budget: [0, 40],
    resource: 'skill',
  },
  {
    category: 'housing',
    tags: ['room', 'housing', 'short-stay'],
    titles: [
      'A room for a student who just aged out of care',
      'Short-term housing after a fire',
      'Somewhere to stay after a hospital discharge',
      'Somewhere warm after an eviction',
    ],
    unit: 'rooms',
    qty: [1, 1],
    budget: [300, 800],
    resource: 'space',
    seasonal: true,
  },
  {
    category: 'repair',
    tags: ['tools'],
    titles: ['Borrow a ladder and a drill for a weekend', 'Borrow a pressure washer'],
    unit: 'items',
    qty: [1, 1],
    budget: [0, 20],
    resource: 'item',
  },
];

function tick(w: World) {
  const me = playerPerson(w);
  const effects = activeEffects(w);
  w.week += 1;
  w.spoiledThisWeek = 0;
  w.eatenThisWeek = 0;
  w.flows = w.flows.filter((f) => f.week >= w.week - 3);
  const summary: string[] = [];
  const avail = availability(w.week);
  const rng = (salt: number, id: string) => rngFor(w, salt, id);

  // 1. Food spoils; gardens and the farm produce, by season.
  for (const [owner, s] of Object.entries(w.stock)) {
    for (const k of ITEM_KEYS) {
      const q = s[k] ?? 0;
      const per = ITEMS[k].perish;
      if (!q || !per) continue;
      const lost = Math.floor(q * per);
      if (!lost) continue;
      s[k] = q - lost;
      goodsDestroyed(w, k, lost);
      link(w, 'goods', groupOf(w, owner, 'goods'), 'end:spoiled', lost);
      if (k === 'produce') w.spoiledThisWeek += lost;
      if (me && owner === me.id && k === 'produce')
        log(
          w,
          'you',
          `${fmtItem('produce', lost)} of your produce spoiled. The Storehouse would have sent it somewhere.`,
        );
    }
  }
  for (const pr of w.producers) {
    const f = pr.item === 'produce' ? harvestFactor(w.week) : pr.item === 'plants' ? plantFactor(w.week) : 1;
    const n = Math.round(pr.perWeek * f);
    if (n <= 0) continue;
    stockAdd(w, pr.ownerId, pr.item, n);
    goodsCreated(w, pr.item, n);
    const isOrg = pr.ownerId.startsWith('org-');
    if (!isOrg) link(w, 'goods', 'src:grown', endGroup(groupOf(w, pr.ownerId, 'goods')), n);
    addExchange(w, {
      fromId: pr.ownerId,
      toId: pr.ownerId,
      kind: 'harvest',
      category: ITEMS[pr.item].category,
      amount: n,
      unit: 'items',
      item: pr.item,
      note: 'harvest',
    });
  }
  // Households eat some of the produce they hold (grown or received) before anything is shared.
  for (const person of w.people) {
    const have = stockOf(w, person.id, 'produce');
    const eat = Math.min(have, A.householdProduce);
    if (eat <= 0) continue;
    stockAdd(w, person.id, 'produce', -eat);
    goodsDestroyed(w, 'produce', eat);
    link(w, 'goods', groupOf(w, person.id, 'goods'), 'end:eaten', eat);
    w.eatenThisWeek = (w.eatenThisWeek ?? 0) + eat;
  }
  // Surplus is shared: organizations send it on every week, simulated gardeners usually.
  for (const pr of w.producers) {
    if (me && pr.ownerId === me.id) continue;
    const isOrg = pr.ownerId.startsWith('org-');
    const keep = pr.ownerId === 'org-lents-grown' ? 4 : isOrg ? 0 : 2;
    const have = stockOf(w, pr.ownerId, pr.item);
    if (have <= keep) continue;
    if (!isOrg && !rngFor(w, 3, pr.ownerId).chance(0.6)) continue;
    const ownerHood =
      w.people.find((x) => x.id === pr.ownerId)?.neighborhoodId ??
      w.orgs.find((o) => o.id === pr.ownerId)?.neighborhoodId;
    // Without a Storehouse, growers can only give to a kitchen close enough to carry it to.
    const nearKitchen =
      !w.policy.storehouse && pr.item === 'produce' && ownerHood
        ? w.projects.find(
            (p) =>
              runs(p) &&
              p.operation.supplies.some((x) => x.item === 'produce') &&
              hops(w, p.neighborhoodId, ownerHood) <= 1,
          )
        : undefined;
    const direct = (pr.toId && w.projects.find((p) => p.id === pr.toId && runs(p))) || nearKitchen;
    let moved = 0;
    if (direct) {
      moved = Math.min(have - keep, Math.floor(have - keep));
      stockAdd(w, pr.ownerId, pr.item, -moved);
      stockAdd(w, direct.id, pr.item, moved);
      link(w, 'goods', isOrg ? 'src:grown' : groupOf(w, pr.ownerId, 'goods'), `place:${direct.id}`, moved);
    } else if (w.policy.storehouse) {
      moved = transfer(w, pr.ownerId, STOREHOUSE_ID, pr.item, have - keep, isOrg ? 'src:grown' : undefined);
    }
    if (!moved) continue;
    const target = direct ? direct.id : STOREHOUSE_ID;
    addExchange(w, {
      fromId: pr.ownerId,
      toId: target,
      kind: 'pool-deposit',
      category: ITEMS[pr.item].category,
      amount: moved,
      unit: 'items',
      item: pr.item,
      note: `${fmtItem(pr.item, moved)} of surplus`,
    });
    addFlow(w, { fromId: pr.ownerId, toId: target, item: pr.item, qty: moved, kind: 'harvest' });
  }
  // A few neighbors clear out a cupboard into the Storehouse each week.
  if (w.policy.storehouse)
    for (const person of w.people) {
      if (person.isPlayer) continue;
      const r = rngFor(w, 14, person.id);
      if (!r.chance(A.declutterChance)) continue;
      const held = ITEM_KEYS.filter((k) => !ITEMS[k].perish && stockOf(w, person.id, k) > 0);
      if (!held.length) continue;
      const item = r.pick(held);
      const moved = transfer(w, person.id, STOREHOUSE_ID, item, Math.min(2, stockOf(w, person.id, item)));
      if (!moved) continue;
      addExchange(w, {
        fromId: person.id,
        toId: STOREHOUSE_ID,
        kind: 'pool-deposit',
        category: ITEMS[item].category,
        amount: moved,
        unit: 'items',
        item,
        note: `${fmtItem(item, moved)} of ${ITEMS[item].label.toLowerCase()}`,
      });
      addFlow(w, { fromId: person.id, toId: STOREHOUSE_ID, item, qty: moved, kind: 'deposit' });
    }

  // 2. Agreements due this week are completed (time swaps pay in credits).
  for (const ag of w.agreements) if (ag.status === 'agreed' && ag.dueWeek <= w.week) completeAgreement(w, ag);

  // 3. Building work: crews put in the hours that actually turn up this week, and earn credits for them.
  for (const p of w.projects) {
    if (p.stage !== 'building') continue;
    const ph = openPhase(p);
    if (!ph) continue;
    const crewIds = ph.requirements.filter((r) => r.kind === 'crew').map((r) => r.id);
    const turnout = avail * (p.operation.outdoor ? outdoorFactor(w.week) : 1);
    let hours = 0;
    const tally: CrewPay = { issued: 0, recycled: 0 };
    for (const c of w.commitments) {
      if (c.status !== 'active' || !crewIds.includes(c.requirementId)) continue;
      const h = Math.round(c.amount * turnout * 10) / 10;
      hours += h;
      payCrew(w, p, c.personId, h, tally);
      addExchange(w, {
        fromId: c.personId,
        toId: p.id,
        kind: 'time-to-project',
        category: p.category,
        amount: h,
        unit: 'hours',
        note: ph.label.toLowerCase(),
      });
      addFlow(w, { fromId: c.personId, toId: p.id, qty: h, kind: 'hours' });
    }
    recordCrewPay(w, p, tally);
    const speed = buildSpeed(w, p.neighborhoodId, effects);
    ph.workDone = Math.min(ph.workNeeded, Math.round((ph.workDone + hours * speed) * 10) / 10);
  }

  // 4. Buying together, then the Storehouse sends pooled stock where it is needed, limited by its keepers.
  purchaseSupplies(w);
  const store = w.projects.find((p) => p.id === STOREHOUSE_PROJECT);
  if (store && w.policy.storehouse && runs(store)) {
    const keepers = store.operation.crew[0];
    const ratio =
      Math.min(1, (keepers.committed * avail) / keepers.needed) *
      conditionFactor(store) *
      (arrearsBlocked(w, store) ? 0 : 1);
    let capacity = Math.round(store.operation.capacity * ratio);
    const cap0 = capacity;
    const requests: Array<{ p: Project; item: ItemKey; want: number; build: boolean; reqId?: Id }> = [];
    for (const p of w.projects) {
      if (p.id === store.id) continue;
      if (runs(p)) {
        for (const s of p.operation.supplies) {
          const want = Math.max(0, s.perWeek * 1.5 - stockOf(w, p.id, s.item));
          if (want > 0) requests.push({ p, item: s.item, want: Math.ceil(want), build: false });
        }
      } else if (p.stage === 'building') {
        const ph = openPhase(p);
        for (const r of ph?.requirements ?? [])
          if (r.kind === 'item' && r.committed < r.needed)
            requests.push({ p, item: r.item!, want: r.needed - r.committed, build: true, reqId: r.id });
      }
    }
    // Perishables first, then running places before building ones, then a rotating order.
    requests.sort(
      (a, b) =>
        ITEMS[b.item].perish - ITEMS[a.item].perish ||
        (a.build === b.build ? hashStr(a.p.id + w.week) - hashStr(b.p.id + w.week) : a.build ? 1 : -1),
    );
    for (const r of requests) {
      if (capacity <= 0) break;
      const have = stockOf(w, STOREHOUSE_ID, r.item);
      const n = Math.floor(Math.min(have, r.want, capacity));
      if (n < 1) continue;
      stockAdd(w, STOREHOUSE_ID, r.item, -n);
      if (r.build) {
        const req = openPhase(r.p)!.requirements.find((x) => x.id === r.reqId)!;
        req.committed += n;
        if (!req.contributors.includes(STOREHOUSE_ID)) req.contributors.push(STOREHOUSE_ID);
      } else stockAdd(w, r.p.id, r.item, n);
      link(w, 'goods', 'pool:store', `place:${r.p.id}`, n);
      capacity -= n;
      addExchange(w, {
        fromId: STOREHOUSE_ID,
        toId: r.p.id,
        kind: 'pool-dispatch',
        category: ITEMS[r.item].category,
        amount: n,
        unit: 'items',
        item: r.item,
        note: `${fmtItem(r.item, n)} from the Storehouse`,
      });
      addFlow(w, { fromId: STOREHOUSE_ID, toId: r.p.id, item: r.item, qty: n, kind: 'dispatch' });
    }
    const sent = cap0 - capacity;
    store.output.push({
      week: w.week,
      amount: sent,
      fraction: ratio,
      bottleneck:
        ratio < 1
          ? arrearsBlocked(w, store)
            ? 'Unpaid running costs'
            : conditionFactor(store) < 1
              ? 'Repairs'
              : 'Keepers'
          : null,
      ratios: [{ key: `crew:${keepers.id}`, label: 'Keepers', ratio }],
      consumed: {},
      condition: store.condition,
      cash: cashOf(w, store),
    });
    if (store.output.length > 52) store.output.shift();
    store.producedTotal += sent;
    store.weeksOperating += 1;
    const tally: CrewPay = { issued: 0, recycled: 0 };
    for (const c of w.commitments)
      if (c.status === 'active' && c.requirementId === keepers.id) {
        const h = Math.round(c.amount * avail * 10) / 10;
        payCrew(w, store, c.personId, h, tally);
        addExchange(w, {
          fromId: c.personId,
          toId: store.id,
          kind: 'time-to-project',
          category: 'organizing',
          amount: h,
          unit: 'hours',
          note: 'keeping the Storehouse',
        });
        addFlow(w, { fromId: c.personId, toId: store.id, qty: h, kind: 'hours' });
      }
    recordCrewPay(w, store, tally);
  }

  // 5. Phases that are now complete close, and places open.
  for (const p of w.projects) {
    const was = p.stage;
    advancePhases(w, p);
    if (was === 'building' && p.stage === 'operating') summary.push(`${p.name} opened.`);
  }

  // 6. Operations: each running place produces in proportion to its scarcest input,
  //    including people who turn up, supplies, its physical condition and whether its bills are paid.
  for (const p of w.projects) {
    if (p.id === STOREHOUSE_PROJECT) continue;
    if (!runs(p) || p.startedWeek === w.week) continue;
    const op = p.operation;
    const turnout = avail * (op.outdoor ? outdoorFactor(w.week) : 1);
    const ratios: Array<{ key: string; label: string; ratio: number }> = [];
    for (const r of op.crew)
      ratios.push({
        key: `crew:${r.id}`,
        label: r.label,
        ratio: Math.min(1, (r.committed * turnout) / r.needed),
      });
    for (const s of op.supplies)
      ratios.push({
        key: `supply:${s.item}`,
        label: ITEMS[s.item].label,
        ratio: Math.min(1, stockOf(w, p.id, s.item) / s.perWeek),
      });
    if (op.repairCost > 0) ratios.push({ key: 'condition', label: 'Repairs', ratio: conditionFactor(p) });
    if (op.upkeep > 0)
      ratios.push({ key: 'bills', label: 'Unpaid running costs', ratio: arrearsBlocked(w, p) ? 0 : 1 });
    const min = ratios.length ? ratios.reduce((a, b) => (b.ratio < a.ratio ? b : a)) : null;
    const fraction = min ? min.ratio : 1;
    const ok = fraction >= A.operateThreshold;
    const prevStage = p.stage;
    p.stage = ok ? 'operating' : 'paused';
    if (prevStage !== p.stage)
      log(
        w,
        'project',
        ok
          ? `${p.name} is running again.`
          : `${p.name} paused this week: ${min!.key === 'bills' ? 'its running costs have gone unpaid' : min!.key === 'condition' ? 'it needs repairs before it can open' : `not enough ${min!.label.toLowerCase()}`}.`,
        'project',
        p.id,
      );
    const consumed: Partial<Record<ItemKey, number>> = {};
    let amount = 0;
    if (ok) {
      for (const s of op.supplies) {
        const used = Math.min(Math.floor(stockOf(w, p.id, s.item)), Math.round(s.perWeek * fraction));
        stockAdd(w, p.id, s.item, -used);
        consumed[s.item] = used;
        goodsDestroyed(w, s.item, used);
        link(w, 'goods', `place:${p.id}`, 'end:used', used);
      }
      const tally: CrewPay = { issued: 0, recycled: 0 };
      for (const c of w.commitments)
        if (c.status === 'active' && c.projectId === p.id && op.crew.some((r) => r.id === c.requirementId)) {
          const h = Math.round(c.amount * turnout * 10) / 10;
          payCrew(w, p, c.personId, h, tally);
          addExchange(w, {
            fromId: c.personId,
            toId: p.id,
            kind: 'time-to-project',
            category: p.category,
            amount: h,
            unit: 'hours',
            note: op.label.toLowerCase(),
          });
          addFlow(w, { fromId: c.personId, toId: p.id, qty: h, kind: 'hours' });
        }
      recordCrewPay(w, p, tally);
      if (op.housing) amount = allocateRooms(w, p);
      else amount = Math.round(op.capacity * Math.min(1, fraction));
      p.weeksOperating += 1;
      p.producedTotal += amount;
      if (!op.housing)
        addExchange(w, {
          fromId: p.id,
          toId: p.neighborhoodId,
          kind: 'project-output',
          category: op.satisfies,
          amount,
          unit: op.unit,
          note: `${amount} ${op.unit}: ${op.label.toLowerCase()}`,
        });
      earnIncome(w, p, op.housing ? 0 : amount);
      const meet = (cat: Category, n: number, label: string) => {
        const r = rngFor(w, 9, p.id + cat);
        const candidates = w.postings.filter(
          (x) =>
            x.kind === 'need' &&
            x.status === 'open' &&
            x.category === cat &&
            hops(w, x.neighborhoodId, p.neighborhoodId) <= 1 &&
            placeCanSee(w, x, p.neighborhoodId),
        );
        for (const need of r.sample(candidates, n)) {
          need.status = 'fulfilled';
          w.tally.needsMet++;
          need.matchedWith = p.id;
          log(
            w,
            me && need.ownerId === me.id ? 'you' : 'network',
            `${me && need.ownerId === me.id ? 'Your need' : `${personName(w, need.ownerId)}’s need`} (${need.title.toLowerCase()}) was met by ${label}.`,
            'posting',
            need.id,
          );
        }
      };
      if (!op.housing && op.satisfies !== 'organizing') meet(op.satisfies, fraction >= 0.6 ? 2 : 1, p.name);
      if (op.extra) meet(op.extra.satisfies, op.extra.perWeek, `the ${p.name} workshop`);
      if (op.goal && p.producedTotal >= op.goal) {
        p.stage = 'complete';
        for (const c of w.commitments) if (c.projectId === p.id && c.status === 'active') c.status = 'done';
        log(w, 'project', `${p.name} reached its goal: ${p.producedTotal} ${op.unit}.`, 'project', p.id);
        summary.push(`${p.name} finished.`);
      }
    } else if (op.housing) {
      // A paused house still has people living in it; they pay rent.
      earnIncome(w, p, 0);
    }
    p.output.push({
      week: w.week,
      amount,
      fraction: ok ? fraction : 0,
      bottleneck: min && min.ratio < 1 ? min.label : null,
      ratios,
      consumed,
      condition: p.condition,
      cash: cashOf(w, p),
    });
    if (p.output.length > 52) p.output.shift();
  }

  // 7. Money: sponsors, running costs, wear and maintenance, surplus to the fund; members' dues.
  const repairHoods = new Set<Id>();
  for (const p of w.projects)
    if (p.stage === 'operating' && (p.id === 'pj-repair-cafe-stjohns' || p.id === 'pj-lents-tool-library')) {
      repairHoods.add(p.neighborhoodId);
      for (const n of w.neighborhoods.find((x) => x.id === p.neighborhoodId)!.adjacent) repairHoods.add(n);
    }
  for (const p of w.projects) {
    const wasBlocked = arrearsBlocked(w, p);
    placeMoney(w, p, repairHoods.has(p.neighborhoodId));
    if (!wasBlocked && arrearsBlocked(w, p))
      log(
        w,
        'project',
        `${p.name} cannot pay its running costs. It owes $${Math.round(p.arrears)} and will stop until someone covers it.`,
        'project',
        p.id,
      );
  }
  collectDues(w);

  // 8. Simulated neighbors join, give and pledge. Visible progress attracts help;
  //    people who have received more than they have given are a little more willing.
  const bonus = reachBonus(w, effects);
  const free = w.people
    .filter((p) => !p.isPlayer)
    .sort((a, b) => hashStr(`${a.id}:${w.week}`) - hashStr(`${b.id}:${w.week}`));
  for (const person of free) {
    const r = rngFor(w, 1, person.id);
    const hours = freeHoursFor(w, person.id, effects);
    let best: { p: Project; reqId: Id; score: number } | null = null;
    for (const p of w.projects) {
      for (const { req } of openRequirements(p)) {
        if (req.kind === 'funding') continue;
        if (req.kind === 'crew' && hours < 1) continue;
        const m = scoreRequirement(w, person, p, req, hours, bonus);
        if (m && (!best || m.score > best.score)) best = { p, reqId: req.id, score: m.score };
      }
    }
    if (!best) continue;
    const progress = best.p.stage === 'building' ? buildProgress(best.p) : 0.8;
    const owes = w.policy.credits && bal(w, 'credits', person.id) < 0 ? 1 + A.reciprocity : 1;
    const chance =
      A.baseJoinChance *
      best.score *
      (1 + A.momentumGain * progress * 2) *
      tableBonus(w, person.neighborhoodId, effects) *
      owes;
    if (!r.chance(chance)) continue;
    const req = findRequirement(best.p, best.reqId)!.req;
    const remaining = req.needed - req.committed;
    if (remaining <= 0) continue;
    if (req.kind === 'crew') {
      const amount = Math.max(1, Math.min(remaining, r.int(1, Math.max(1, Math.min(hours, 4)))));
      req.committed += amount;
      req.contributors.push(person.id);
      w.commitments.push({
        id: newId(w, 'c'),
        personId: person.id,
        projectId: best.p.id,
        requirementId: req.id,
        amount,
        unit: 'hours/week',
        week: w.week,
        status: 'active',
      });
      w.tally.joined++;
      if (
        me &&
        w.commitments.some((c) => c.personId === me.id && c.projectId === best!.p.id && c.status === 'active')
      )
        log(
          w,
          'network',
          `${person.name} joined ${best.p.name}: ${amount === 1 ? 'an hour' : `${amount} hours`} a week, ${req.label.toLowerCase()}. You will be working together.`,
          'project',
          best.p.id,
        );
    } else {
      const amount = Math.min(remaining, stockOf(w, person.id, req.item!));
      if (amount < 1) continue;
      stockAdd(w, person.id, req.item!, -amount);
      link(w, 'goods', groupOf(w, person.id, 'goods'), `place:${best.p.id}`, amount);
      req.committed += amount;
      req.contributors.push(person.id);
      w.commitments.push({
        id: newId(w, 'c'),
        personId: person.id,
        projectId: best.p.id,
        requirementId: req.id,
        amount,
        unit: 'items',
        item: req.item,
        week: w.week,
        status: 'done',
      });
      addExchange(w, {
        fromId: person.id,
        toId: best.p.id,
        kind: 'item-to-project',
        category: req.category,
        amount,
        unit: 'items',
        item: req.item,
        note: req.label.toLowerCase(),
      });
      addFlow(w, { fromId: person.id, toId: best.p.id, item: req.item, qty: amount, kind: 'deposit' });
      log(
        w,
        'network',
        `${person.name} gave ${fmtItem(req.item!, amount)} to ${best.p.name}.`,
        'project',
        best.p.id,
      );
    }
  }
  for (const p of w.projects) {
    const ph = openPhase(p);
    const req = ph?.requirements.find((r) => r.kind === 'funding' && r.committed < r.needed);
    if (!req) continue;
    const r = rngFor(w, 4, p.id);
    const donors = w.people.filter(
      (x) =>
        !x.isPlayer &&
        x.budget !== 'tight' &&
        (x.neighborhoodId === p.neighborhoodId || x.interests.includes(p.category)),
    );
    for (let k = 0; k < A.pledgeAttempts && donors.length && req.committed < req.needed; k++) {
      if (!r.chance(A.pledgeChance * (0.5 + buildProgress(p)))) continue;
      const donor = r.pick(donors);
      const dollars = Math.min(
        req.needed - req.committed,
        donor.budget === 'comfortable' ? r.int(60, 250) : r.int(20, 90),
      );
      const moved = post(w, 'money', EXT, p.id, dollars, 'pledge', {
        by: donor.id,
        memo: `pledge to ${req.label.toLowerCase()}`,
      });
      req.committed += moved;
      if (!req.contributors.includes(donor.id)) req.contributors.push(donor.id);
      addExchange(w, {
        fromId: donor.id,
        toId: p.id,
        kind: 'money-to-project',
        category: p.category,
        amount: dollars,
        unit: 'dollars',
        note: 'pledge',
      });
      addFlow(w, { fromId: donor.id, toId: p.id, qty: dollars, kind: 'pledge' });
      const matched = matchPledge(w, p, req, dollars);
      log(
        w,
        'network',
        `${donor.name} pledged $${dollars} to ${p.name}${matched ? ` (matched with $${matched} from the fund)` : ''}.`,
        'project',
        p.id,
      );
    }
  }
  for (const p of w.projects) advancePhases(w, p);

  // 9. People step back: time, tiredness, places that keep not opening.
  //    People who have recently received something back for their credits stay a little longer.
  const gotSomethingBack = new Set<Id>();
  for (const e of w.journal)
    if (e.cat === 'credits' && (e.kind === 'redeemed' || e.kind === 'swap') && e.week >= w.week - 8)
      gotSomethingBack.add(e.from);
  let left = 0;
  for (const c of w.commitments) {
    if (c.status !== 'active' || c.unit !== 'hours/week') continue;
    const person = w.people.find((x) => x.id === c.personId);
    if (!person || person.isPlayer) continue;
    const p = w.projects.find((x) => x.id === c.projectId);
    const found = p && findRequirement(p, c.requirementId);
    if (!p || !found) continue;
    const total = totalHoursFor(w, person.id, effects);
    const used = total - freeHoursFor(w, person.id, effects);
    const crewmates = new Set(
      w.commitments
        .filter((x) => x.projectId === p.id && x.status === 'active' && x.personId !== person.id)
        .map((x) => x.personId),
    );
    const ties = w.vouches.filter((v) => v.toId === person.id && crewmates.has(v.fromId)).length >= 2;
    const gotBack = w.policy.credits && gotSomethingBack.has(person.id);
    const chance =
      A.attritionBase +
      (used > 0.8 * total ? A.attritionOverload : 0) +
      (p.stage === 'paused' ? A.attritionPaused : 0) -
      (ties ? A.attritionTies : 0) -
      (gotBack ? A.creditRetention : 0);
    if (!rngFor(w, 31, c.id).chance(Math.max(0.005, chance))) continue;
    endCommitment(w, c, found.req);
    left++;
    w.tally.steppedBack++;
    if (
      me &&
      w.commitments.some((x) => x.personId === me.id && x.projectId === p.id && x.status === 'active')
    )
      log(
        w,
        'network',
        `${person.name} stepped back from ${p.name}${p.stage === 'paused' ? ' after weeks of it not opening' : ''}.`,
        'project',
        p.id,
      );
  }

  // 10. Trust grows between people who work together.
  for (const p of w.projects) {
    const crew = w.commitments.filter(
      (c) => c.projectId === p.id && c.status === 'active' && c.unit === 'hours/week' && w.week - c.week >= 2,
    );
    const ids = [...new Set(crew.map((c) => c.personId))];
    for (const a of ids)
      for (const b of ids) {
        if (a === b || (me && a === me.id)) continue;
        if (w.vouches.some((v) => v.fromId === a && v.toId === b)) continue;
        if (!rngFor(w, 8, `${a}>${b}`).chance(A.vouchChance)) continue;
        w.vouches.push({ fromId: a, toId: b, week: w.week, context: `worked together at ${p.name}` });
        if (me && b === me.id)
          log(
            w,
            'you',
            `${personName(w, a)} vouched for you after two weeks together at ${p.name}.`,
            'person',
            a,
          );
      }
  }

  // 11. Strong pairings between simulated neighbors settle on their own sometimes,
  //     more often when the person asking can give an hour back in credits.
  for (const m of boardMatches(w, 0.55).slice(0, 12)) {
    const offer = w.postings.find((p) => p.id === m.targetId)!;
    const need = w.postings.find((p) => p.id === m.sourceId)!;
    if (me && (offer.ownerId === me.id || need.ownerId === me.id)) continue;
    if (m.gate) continue;
    const swap =
      isHourUnit(need.unit) &&
      ((offer.price ?? 0) === 0 || offer.acceptsCredits === true) &&
      canPayCredits(w, need.ownerId, need.quantity);
    if (rngFor(w, 2, m.id).chance(0.4 * m.score * (swap ? A.creditSwapBoost : 1)))
      settleExchange(w, offer, need, false);
  }

  // 12. Community Credits: neighbors use some nearby; balances above the floor fade.
  simRedemptions(w, rng);
  fadeCredits(w);

  // 13. Proposals and invitations to the player, only from people the settings allow.
  if (me) proposalsForPlayer(w, me);

  // 14. New needs appear; more for housing and food in the cold months.
  {
    const r = rngFor(w, 5, 'needs');
    const pressure = needPressure(w.week);
    let count = 1 + (r.chance(A.newNeedChance) ? 1 : 0) + (r.chance(Math.max(0, pressure - 1)) ? 1 : 0);
    const owners = w.people.filter((p) => !p.isPlayer && p.id !== HOST);
    while (count-- > 0) {
      const pool = pressure > 1.2 && r.chance(0.5) ? NEW_NEEDS.filter((t) => t.seasonal) : NEW_NEEDS;
      const t = r.pick(pool);
      const owner = r.pick(owners);
      const posting: Posting = {
        id: newId(w, 'n'),
        kind: 'need',
        ownerId: owner.id,
        ownerType: 'person',
        resource: t.resource,
        category: t.category,
        tags: t.tags,
        title: r.pick(t.titles),
        detail: 'Posted this week.',
        quantity: r.int(t.qty[0], t.qty[1]),
        unit: t.unit,
        neighborhoodId: owner.neighborhoodId,
        schedule: owner.schedule,
        price: r.int(t.budget[0], t.budget[1]),
        visibility:
          t.category === 'housing' || t.category === 'care' ? 'pod' : r.chance(0.7) ? 'network' : 'pod',
        status: 'open',
        createdWeek: w.week,
      };
      w.postings.push(posting);
      log(
        w,
        'network',
        `New need in ${hoodName(w, owner.neighborhoodId)}: ${posting.title.toLowerCase()}.`,
        'posting',
        posting.id,
      );
    }
  }

  // 14b. People offer what they can do. Most time offers will take credits.
  {
    const r = rngFor(w, 15, 'offers');
    let count = 1 + (r.chance(0.6) ? 1 : 0);
    while (count-- > 0) {
      const t = r.pick(SKILL_OFFERS);
      const fits = w.people.filter(
        (p) =>
          !p.isPlayer &&
          p.id !== HOST &&
          p.skills.some((s) => t.tags.includes(s)) &&
          !w.postings.some((q) => q.ownerId === p.id && q.kind === 'offer' && q.status === 'open'),
      );
      if (!fits.length) continue;
      const owner = r.pick(fits);
      const hourly = t.unit === 'hours' || t.unit === 'hours/week';
      w.postings.push({
        id: newId(w, 'o'),
        kind: 'offer',
        ownerId: owner.id,
        ownerType: 'person',
        resource: t.resource ?? 'skill',
        category: t.category,
        tags: t.tags,
        title: t.title,
        detail: t.detail,
        quantity: r.int(t.qty[0], t.qty[1]),
        unit: t.unit,
        neighborhoodId: owner.neighborhoodId,
        schedule: t.schedule ?? owner.schedule,
        price: r.int(t.price[0], t.price[1]),
        visibility: r.chance(0.75) ? 'network' : 'pod',
        status: 'open',
        createdWeek: w.week,
        acceptsCredits: hourly && w.policy.credits && r.chance(0.75),
      });
    }
  }

  // 15. Events: what happened last week, and what is on next week.
  runEvents(w, me);

  // 16. Success spreads.
  emerge(w);

  // 17. New people arrive, mostly through Open Kitchen nights and listening sessions.
  arrivals(w);

  // 18. Proposals that nobody answered expire, and so do offers taken by someone else.
  for (const pr of w.proposals) {
    if (pr.status !== 'pending') continue;
    if (pr.expiresWeek < w.week) pr.status = 'expired';
    else if (pr.kind === 'exchange') {
      const offer = w.postings.find((x) => x.id === pr.offerId);
      const need = w.postings.find((x) => x.id === pr.needId);
      if (!offer || !need || exchangeAllowed(w, offer, need)) pr.status = 'expired';
    }
  }

  // 19. The Cooperation Fund decides at the end of each round and opens the next.
  const round = currentRound(w);
  if (round && w.week >= round.decidesWeek) {
    const d = decideRound(
      w,
      (text) => log(w, 'effect', text),
      (p) => advancePhases(w, p),
    );
    if (d && me) {
      const mine = d.round.adopted === 'player';
      log(
        w,
        'you',
        mine
          ? `Members preferred your draft in round ${d.round.n}: ${d.round.support!.player} to ${d.round.support!.panel}.`
          : d.round.playerDraft
            ? `Round ${d.round.n}: members preferred the panel’s draft, ${d.round.support!.panel} to ${d.round.support!.player}. Your draft is kept for comparison.`
            : `Round ${d.round.n} was decided. You can put forward a draft in the next one.`,
      );
    }
    if (w.policy.fund) openRound(w);
    else round.status = 'decided';
  }

  // 20. Blue's weekly note.
  if (me) {
    const mine = w.projects.filter((p) =>
      w.commitments.some((c) => c.personId === me.id && c.projectId === p.id),
    );
    const bits: string[] = [];
    if (avail < 1) bits.push(`Holiday week: about ${Math.round(avail * 100)}% of promised hours turned up.`);
    for (const p of mine.slice(0, 3)) {
      const out = p.output[p.output.length - 1];
      if (p.stage === 'building')
        bits.push(
          `${p.name}: ${openPhase(p)?.label.toLowerCase() ?? 'building'}, ${pct(buildProgress(p))} of the way to opening.`,
        );
      else if (out?.week === w.week)
        bits.push(
          `${p.name}: ${out.amount} ${p.operation.unit}${out.bottleneck ? `, held back by ${out.bottleneck.toLowerCase()}` : ''}.`,
        );
    }
    if (left >= 4) bits.push(`${left} volunteers stepped back across the network this week.`);
    const pending = w.proposals.filter((x) => x.toId === me.id && x.status === 'pending').length;
    if (pending)
      bits.push(`${pending} ${pending === 1 ? 'proposal is' : 'proposals are'} waiting for your answer.`);
    const open = currentRound(w);
    if (open && open.decidesWeek - w.week <= 1)
      bits.push(`The Cooperation Fund decides round ${open.n} at the end of this week.`);
    log(
      w,
      'blue',
      `Blue, week ${w.week + 1} (${weekLabel(w.week)}): ${[...summary, ...bits].join(' ') || 'A quiet week. Advance again, or look for somewhere to help.'}`,
    );
  }

  pruneWorld(w);
  w.history.push(snapshot(w));
  if (w.history.length > 156) w.history.shift();
}

/** Keep the saved world small: old finished postings and agreements that do not involve the player go. */
function pruneWorld(w: World) {
  const me = w.player?.personId;
  const cutoff = w.week - 12;
  const keep = new Set<Id>();
  for (const pr of w.proposals)
    if (pr.status === 'pending') {
      if (pr.offerId) keep.add(pr.offerId);
      if (pr.needId) keep.add(pr.needId);
    }
  for (const a of w.agreements)
    if (a.status === 'agreed' || a.providerId === me || a.receiverId === me) {
      keep.add(a.offerId);
      keep.add(a.needId);
    }
  w.postings = w.postings.filter(
    (p) =>
      p.status === 'open' ||
      p.status === 'agreed' ||
      p.ownerId === me ||
      keep.has(p.id) ||
      p.createdWeek >= cutoff,
  );
  w.agreements = w.agreements.filter(
    (a) => a.status === 'agreed' || a.week >= cutoff || a.providerId === me || a.receiverId === me,
  );
  w.proposals = w.proposals.filter((p) => p.status === 'pending' || p.week >= cutoff || p.toId === me);
  w.commitments = w.commitments.filter(
    (c) => c.status === 'active' || c.week >= w.week - 26 || c.personId === me,
  );
  pruneJournal(w);
}

function arrivals(w: World) {
  if (w.people.length >= A.populationCap) return;
  const sources: Array<{ key: string; hood: Id; how: string }> = [];
  for (const p of w.projects) {
    if (p.initiative !== 'open-kitchen' || p.stage !== 'operating') continue;
    const out = p.output[p.output.length - 1];
    if (out && out.week === w.week && out.fraction >= 0.5)
      sources.push({
        key: p.id,
        hood: p.neighborhoodId,
        how: `after a few Open Kitchen nights in ${hoodName(w, p.neighborhoodId)}`,
      });
  }
  const session = w.events.find((e) => e.kind === 'listening-session' && e.week === w.week - 1);
  if (session && session.attendees.length >= 8)
    sources.push({ key: 'session', hood: 'buckman', how: 'after a listening session' });
  for (const s of sources) {
    const r = rngFor(w, 37, s.key);
    if (!r.chance(s.key === 'session' ? A.arrivalChance * 0.5 : A.arrivalChance)) continue;
    if (w.people.length >= A.populationCap) return;
    const hoodRec = w.neighborhoods.find((n) => n.id === s.hood)!;
    const hood =
      s.key === 'session'
        ? r.pick(w.neighborhoods).id
        : r.pick([hoodRec.id, hoodRec.id, ...hoodRec.adjacent]);
    const person = makePerson(
      w,
      r,
      hood,
      r.int(0, ARCHETYPE_COUNT - 1),
      personNameFor(w.seed, w.people.length + 7),
      w.week,
      false,
    );
    w.tally.arrived++;
    log(w, 'network', `${person.name} joined the network ${s.how}.`, 'person', person.id);
  }
}

function allocateRooms(w: World, p: Project): number {
  const op = p.operation;
  for (const r of p.residents)
    if (r.until !== undefined && r.until === w.week) {
      const person = w.people.find((x) => x.id === r.personId);
      if (person && person.housedAt === p.id) person.housedAt = undefined;
      log(
        w,
        'project',
        `${personName(w, r.personId)} finished a ${op.housing?.stayWeeks}-week stay at ${p.name}.`,
        'project',
        p.id,
      );
    }
  const current = () => p.residents.filter((r) => r.until === undefined || r.until > w.week);
  const vacancies = op.capacity - current().length;
  if (vacancies > 0) {
    const reach = op.housing?.stayWeeks ? 9 : 2;
    const candidates = w.postings
      .filter(
        (x) =>
          x.kind === 'need' &&
          x.status === 'open' &&
          x.category === 'housing' &&
          x.unit === 'rooms' &&
          hops(w, x.neighborhoodId, p.neighborhoodId) <= reach &&
          placeCanSee(w, x, p.neighborhoodId),
      )
      .sort(
        (a, b) =>
          (op.housing?.stayWeeks
            ? (b.tags.includes('short-stay') ? 1 : 0) - (a.tags.includes('short-stay') ? 1 : 0)
            : 0) || a.createdWeek - b.createdWeek,
      );
    let filled = 0;
    for (const need of candidates) {
      if (filled >= vacancies) break;
      const level = trustOf(w, need.ownerId).level;
      if (level === 'new') {
        if (
          w.player?.personId === need.ownerId &&
          !w.log.some((l) => l.week === w.week && l.text.startsWith('Blue: a room'))
        )
          log(
            w,
            'blue',
            `Blue: a room opened at ${p.name}, but the steward needs someone in the network to know you first. One vouch or one completed exchange is enough.`,
          );
        continue;
      }
      need.status = 'fulfilled';
      need.matchedWith = p.id;
      w.tally.needsMet++;
      const person = w.people.find((x) => x.id === need.ownerId);
      if (person) person.housedAt = p.id;
      p.residents.push({
        personId: need.ownerId,
        since: w.week,
        until: op.housing?.stayWeeks ? w.week + op.housing.stayWeeks : undefined,
      });
      filled++;
      const isMe = w.player?.personId === need.ownerId;
      log(
        w,
        isMe ? 'you' : 'project',
        `${isMe ? 'You' : personName(w, need.ownerId)} moved into ${p.name}${op.housing?.stayWeeks ? ` for up to ${op.housing.stayWeeks} weeks` : ''}. ("${need.title}")`,
        'project',
        p.id,
      );
      addExchange(w, {
        fromId: p.id,
        toId: need.ownerId,
        kind: 'space-share',
        category: 'housing',
        amount: 1,
        unit: 'rooms',
        note: `a room at ${p.name}`,
      });
    }
  }
  return current().length;
}

function proposalsForPlayer(w: World, me: Person) {
  const perms = w.player!.permissions;
  const pending = (filter: (p: Proposal) => boolean) =>
    w.proposals.filter((p) => p.status === 'pending' && p.toId === me.id && filter(p)).length;
  const mine = w.postings.filter((p) => p.ownerId === me.id && p.status === 'open');
  for (const post of mine) {
    if (pending((p) => p.offerId === post.id || p.needId === post.id) >= 2) continue;
    const complements = w.postings.filter(
      (q) => q.status === 'open' && q.kind !== post.kind && q.ownerId !== me.id && q.ownerType === 'person',
    );
    const scored = complements
      .map((q) => ({ q, m: post.kind === 'need' ? scorePostings(w, q, post) : scorePostings(w, post, q) }))
      .filter((x) => x.m && x.m.score >= 0.5 && !x.m.gate)
      .sort((a, b) => b.m!.score - a.m!.score);
    for (const { q, m } of scored.slice(0, 3)) {
      if (w.proposals.some((p) => p.fromId === q.ownerId && (p.offerId === post.id || p.needId === post.id)))
        continue;
      const reach = canReachPlayer(w, post, q.ownerId);
      if (!reach.ok) continue;
      const price = q.price ?? 0;
      if (post.kind === 'need' && price > 0) {
        const bandMax = perms.budget === 'me' ? 0 : { tight: 20, modest: 50, comfortable: 120 }[me.budget];
        if (price > Math.max(post.price ?? 0, bandMax)) continue;
      }
      let score = m!.score;
      if (perms.schedule === 'me') score *= 0.7;
      const raised = post.raisedWeek !== undefined && w.week - post.raisedWeek <= 2;
      const canPay =
        post.kind === 'need' &&
        isHourUnit(post.unit) &&
        price === 0 &&
        canPayCredits(w, me.id, post.quantity);
      const chance = A.proposalChance * score * (raised ? 2 : 1) * (canPay ? A.creditSwapBoost : 1);
      if (!rngFor(w, 12, `${post.id}:${q.id}`).chance(chance)) continue;
      const offerId = post.kind === 'need' ? q.id : post.id;
      const needId = post.kind === 'need' ? post.id : q.id;
      const from = q.ownerId;
      const reason =
        post.kind === 'need'
          ? `${personName(w, from).split(' ')[0]} can help: ${q.title.toLowerCase()}. ${m!.factors[0].note}; ${m!.factors[1].note.toLowerCase()}. They ${reach.why}.${canPay ? ` It would cost you ${post.quantity * A.creditPerHour} credits, ${A.creditPerHour} for each hour.` : ''}`
          : `${personName(w, from).split(' ')[0]} needs ${q.title.toLowerCase()} and saw your offer. ${m!.factors[1].note}. They ${reach.why}.`;
      w.proposals.push({
        id: newId(w, 'pr'),
        kind: 'exchange',
        fromId: from,
        toId: me.id,
        week: w.week,
        expiresWeek: w.week + 2,
        status: 'pending',
        reason,
        offerId,
        needId,
      });
      log(w, 'you', `${personName(w, from)} sent you a proposal about "${post.title}".`, 'person', from);
      break;
    }
  }
  if (pending((p) => p.kind === 'invite') >= 3) return;
  const hours = freeHoursFor(w, me.id);
  if (hours < 1) return;
  const invites: Array<{ p: Project; reqId: Id; score: number; label: string }> = [];
  for (const p of w.projects) {
    if (!canInvitePlayer(w, p.neighborhoodId)) continue;
    for (const { req } of openRequirements(p)) {
      if (req.kind !== 'crew') continue;
      const m = scoreRequirement(w, me, p, req, hours);
      if (m && m.score >= 0.62 && req.tags.some((t) => me.skills.includes(t)))
        invites.push({ p, reqId: req.id, score: m.score, label: req.label });
    }
  }
  invites.sort((a, b) => b.score - a.score);
  for (const inv of invites.slice(0, 2)) {
    if (
      w.proposals.some(
        (x) =>
          x.kind === 'invite' &&
          x.requirementId === inv.reqId &&
          (x.status === 'pending' || w.week - x.week < 4),
      )
    )
      continue;
    if (!rngFor(w, 13, inv.reqId).chance(0.3 * inv.score)) continue;
    const organizer =
      w.commitments.find((c) => c.projectId === inv.p.id && c.status === 'active' && c.personId !== me.id)
        ?.personId ??
      inv.p.orgId ??
      inv.p.id;
    const shared = me.skills.filter((s) => findRequirement(inv.p, inv.reqId)!.req.tags.includes(s));
    w.proposals.push({
      id: newId(w, 'pr'),
      kind: 'invite',
      fromId: organizer,
      toId: me.id,
      week: w.week,
      expiresWeek: w.week + 2,
      status: 'pending',
      projectId: inv.p.id,
      requirementId: inv.reqId,
      amount: Math.min(3, hours),
      reason: `${inv.p.name} needs ${inv.label.toLowerCase()}, and your blueprint lists ${shared.join(', ')}. They could see your skills because you share them with ${perms.skills === 'network' ? 'the network' : 'your pod'}.`,
    });
    log(w, 'you', `${personName(w, organizer)} invited you to ${inv.p.name}.`, 'project', inv.p.id);
  }
}

function runEvents(w: World, me: Person | undefined) {
  wordSpreads(w, me);
  for (const ev of w.events) {
    if (ev.week !== w.week - 1) continue;
    const r = rngFor(w, 6, ev.id);
    const newcomers = r.sample(
      w.people.filter((p) => !p.isPlayer && !ev.attendees.includes(p.id)),
      r.int(1, 4),
    );
    ev.attendees.push(...newcomers.map((p) => p.id));
    if (ev.kind === 'listening-session') {
      for (const pid of ev.attendees) {
        for (const post of w.postings)
          if (
            post.ownerId === pid &&
            post.kind === 'need' &&
            post.status === 'open' &&
            post.visibility !== 'me'
          )
            post.raisedWeek = ev.week;
      }
      if (me && ev.attendees.includes(me.id)) {
        const mine = w.postings.filter(
          (p) => p.ownerId === me.id && p.kind === 'need' && p.status === 'open' && p.raisedWeek === ev.week,
        );
        log(
          w,
          'you',
          mine.length
            ? `At the listening session you raised ${mine.map((p) => `"${p.title}"`).join(' and ')}. Everyone in the room heard it, ${ev.attendees.length - 1} people, whatever pod they are in.`
            : `You went to the listening session. Next time, post a need first and you can raise it there.`,
          'event',
          ev.id,
        );
      }
    }
    if (ev.kind === 'class') {
      const need = w.postings.find(
        (x) =>
          x.kind === 'need' &&
          x.status === 'open' &&
          x.category === 'learning' &&
          hops(w, x.neighborhoodId, w.spaces.find((s) => s.id === ev.spaceId)!.neighborhoodId) <= 1,
      );
      if (need) {
        need.status = 'fulfilled';
        log(
          w,
          'network',
          `${personName(w, need.ownerId)}’s need (${need.title.toLowerCase()}) was met at the ${ev.name.toLowerCase()}.`,
          'posting',
          need.id,
        );
      }
    }
    log(w, 'event', `${ev.name} happened with ${ev.attendees.length} people.`, 'event', ev.id);
  }
  const ensure = (key: string, make: () => Omit<CommunityEvent, 'id' | 'week' | 'attendees'>) => {
    if (w.events.some((e) => e.name === key && e.week === w.week)) return;
    const r = rngFor(w, 7, key);
    const base = make();
    const space = w.spaces.find((s) => s.id === base.spaceId)!;
    const locals = w.people.filter(
      (p) => !p.isPlayer && hops(w, p.neighborhoodId, space.neighborhoodId) <= 1,
    );
    w.events.push({
      ...base,
      id: newId(w, 'ev'),
      week: w.week,
      attendees: r.sample(locals, Math.min(base.capacity, r.int(4, 12))).map((p) => p.id),
    });
  };
  const round = currentRound(w);
  ensure('Listening session', () => ({
    name: 'Listening session',
    kind: 'listening-session',
    spaceId: 'sp-storehouse',
    hostId: 'org-cacoon',
    schedule: 'weekday-eve',
    capacity: 30,
    tags: ['organizing', 'learning'],
    detail: `An orchestrator hosts. Everyone says one thing they have and one thing they need. Whatever you raise here is heard by everyone in the room, whatever your pod settings, for two weeks.${round && round.decidesWeek === w.week + 1 ? ` This week members also settle round ${round.n} of the Cooperation Fund.` : ''}`,
  }));
  for (const p of w.projects) {
    if (p.stage !== 'operating') continue;
    if (p.initiative === 'open-kitchen')
      ensure(`${p.name} night`, () => ({
        name: `${p.name} night`,
        kind: 'open-kitchen',
        spaceId: p.spaceId,
        hostId: p.orgId ?? p.id,
        projectId: p.id,
        schedule: 'weekday-eve',
        capacity: p.operation.capacity,
        tags: ['food', 'hosting'],
        detail: 'Cooking from five, eating from seven. Bring a cutting board if you have one.',
      }));
    if (p.id === 'pj-repair-cafe-stjohns')
      ensure('Repair Cafe', () => ({
        name: 'Repair Cafe',
        kind: 'repair-cafe',
        spaceId: p.spaceId,
        hostId: p.orgId!,
        projectId: p.id,
        schedule: 'weekend',
        capacity: 40,
        tags: ['repair'],
        detail: 'Bring the broken thing. Stay while it gets fixed.',
      }));
    if (p.id === 'pj-sellwood-riverbank')
      ensure('Riverbank work party', () => ({
        name: 'Riverbank work party',
        kind: 'work-party',
        spaceId: p.spaceId,
        hostId: p.orgId!,
        projectId: p.id,
        schedule: 'weekend',
        capacity: 60,
        tags: ['land', 'outdoors'],
        detail: 'Gloves provided. Nine to noon, coffee after.',
      }));
  }
  if (w.spawned.includes('kitchen-class')) {
    const ok = w.projects.find((p) => p.id === 'pj-open-kitchen-montavilla');
    if (ok && ok.stage === 'operating')
      ensure('Kitchen skills class', () => ({
        name: 'Kitchen skills class',
        kind: 'class',
        spaceId: ok.spaceId,
        hostId: ok.orgId!,
        projectId: ok.id,
        schedule: 'weekend',
        capacity: 16,
        tags: ['food', 'learning', 'cooking'],
        detail:
          'The Open Kitchen cooks teach knife work, stocks and cooking for forty. Grew out of the Thursday crew.',
      }));
  }
  if (w.events.length > 80)
    w.events = w.events.filter((e) => e.week >= w.week - 6 || (me && e.attendees.includes(me.id)));
}

function emerge(w: World) {
  const spawn = (key: string, seedId: string, reason: string, fromId: Id, setup?: (p: Project) => void) => {
    if (w.spawned.includes(key)) return;
    const seed = PROJECT_SEEDS.find((s) => s.id === seedId)!;
    const space = w.spaces.find((s) => s.id === seed.spaceId)!;
    space.dormant = false;
    const p = instantiateProject(w, seed, rngFor(w, 21, seedId), w.week);
    p.origin = { fromProjectId: fromId, week: w.week, reason };
    setup?.(p);
    w.projects.push(p);
    w.spawned.push(key);
    log(w, 'effect', reason, 'project', p.id);
    log(
      w,
      'blue',
      `Blue: something new grew out of ${personName(w, fromId)}. ${p.name} is looking for its first crew.`,
    );
  };
  const ok = w.projects.find((p) => p.id === 'pj-open-kitchen-montavilla');
  if (ok) {
    const recent = ok.output.slice(-A.replicateWeeks);
    if (recent.length >= A.replicateWeeks && recent.every((o) => o.fraction >= 0.5)) {
      spawn(
        'ok-lents',
        'pj-open-kitchen-lents',
        `Open Kitchen: Montavilla has run well for ${A.replicateWeeks} weeks. Regulars from Lents asked the international market for its back kitchen, and Open Kitchen: Lents was proposed.`,
        ok.id,
      );
    }
    const cooks = ok.operation.crew[0]?.contributors.length ?? 0;
    if (ok.stage === 'operating' && cooks >= 4 && !w.spawned.includes('kitchen-class')) {
      w.spawned.push('kitchen-class');
      log(
        w,
        'effect',
        `With ${cooks} regular cooks, Open Kitchen: Montavilla started a weekend kitchen skills class.`,
        'project',
        ok.id,
      );
    }
  }
  const cully = w.projects.find((p) => p.id === 'pj-haus-cully');
  if (cully && cully.phases[1]?.status === 'done') {
    const widow = w.people
      .filter((p) => p.neighborhoodId === 'sellwood' && !p.isPlayer)
      .sort((a, b) => a.id.localeCompare(b.id))[0];
    spawn(
      'haus-sellwood',
      'pj-haus-sellwood',
      `After seeing the Cully house’s new porch and barn, ${widow?.name ?? 'a Sellwood neighbor'} offered two rooms of her bungalow to the HAUS network.`,
      cully.id,
      (p) => {
        const space = w.spaces.find((s) => s.id === p.spaceId)!;
        if (widow) {
          space.ownerId = widow.id;
          p.orgId = undefined;
        }
      },
    );
  }
}
