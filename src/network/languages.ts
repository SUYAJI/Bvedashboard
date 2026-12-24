// How the engine's records are said on the network. Offers and needs become intents, promises
// become commitments, and anything that moved becomes an event, in the Valueflows vocabulary.
import type { Agreement, Commitment, Entry, Exchange, Id, Posting, Vouch, World } from '../sim/types.ts';
import { postingVisibility } from '../sim/visibility.ts';
import {
  COHORT,
  compact,
  neighbourhoodOf,
  perspectiveOf,
  podOf,
  quantity,
  reach,
  rootFor,
  type DidOf,
  type Draft,
  type Quantity,
} from './draft.ts';

type Action = 'work' | 'transfer' | 'use' | 'produce';

export interface Intent {
  name: string;
  note: string;
  action: Action;
  /** Set on an offer. */
  provider?: string;
  /** Set on a request. */
  receiver?: string;
  resourceClassifiedAs: string[];
  resourceQuantity: Quantity;
  availability: string[];
  state: Posting['status'];
  finished: boolean;
}

interface Pledge {
  action: Action;
  provider: string;
  receiver: string;
  resourceQuantity: Quantity;
  resourceClassifiedAs: string[];
  /** The intents an agreement between two members answers. */
  satisfies?: string[];
  /** The last day it can be kept. */
  due?: number;
  state: Agreement['status'] | Commitment['status'];
  finished: boolean;
}

interface EconomicEvent {
  action: Action;
  provider?: string;
  receiver?: string;
  resourceClassifiedAs: string[];
  resourceQuantity: Quantity;
  note: string;
}

interface Vouching {
  subject: string;
  context: string;
}

const actionFor = (unit: string, resource?: Posting['resource']): Action =>
  resource === 'space' ? 'use' : unit.startsWith('hours') || resource === 'skill' ? 'work' : 'transfer';

function intent(world: World, didOf: DidOf, p: Posting): Draft {
  const root = rootFor('intent', p.id);
  const data: Intent = compact({
    name: p.title,
    note: p.detail,
    action: actionFor(p.unit, p.resource),
    provider: p.kind === 'offer' ? didOf(p.ownerId) : undefined,
    receiver: p.kind === 'need' ? didOf(p.ownerId) : undefined,
    resourceClassifiedAs: [p.category, ...p.tags],
    resourceQuantity: quantity(p.quantity, p.unit),
    availability: p.schedule ?? [],
    state: p.status,
    finished: p.status === 'fulfilled' || p.status === 'withdrawn',
  });
  return {
    language: 'intent',
    id: p.id,
    author: p.ownerId,
    week: p.createdWeek,
    data,
    spaces: reach(world, p.ownerId, postingVisibility(world, p)),
    links: [[didOf(p.ownerId)!, p.kind === 'offer' ? 'offers' : 'wants', root]],
  };
}

/** An agreement between two members: what one has promised the other. Only the two of them hold it. */
function agreement(didOf: DidOf, a: Agreement): Draft {
  const root = rootFor('commitment', a.id);
  const satisfies = [rootFor('intent', a.offerId), rootFor('intent', a.needId)];
  const data: Pledge = compact({
    action: actionFor(a.unit),
    provider: didOf(a.providerId)!,
    receiver: didOf(a.receiverId)!,
    resourceQuantity: quantity(a.quantity, a.unit),
    resourceClassifiedAs: [a.category, ...(a.item ? [a.item] : [])],
    satisfies,
    due: a.dueWeek * 7 + 7,
    state: a.status,
    finished: a.status !== 'agreed',
  });
  return {
    language: 'commitment',
    id: a.id,
    author: a.providerId,
    week: a.week,
    data,
    spaces: [perspectiveOf(a.providerId), perspectiveOf(a.receiverId)],
    links: [
      [data.provider, 'committed', root],
      ...satisfies.map((intentRoot): Draft['links'][number] => [root, 'satisfies', intentRoot]),
    ],
  };
}

/** Hours or things a member has promised a place. The place's crew can see it. */
function pledge(didOf: DidOf, c: Commitment): Draft {
  const root = rootFor('commitment', c.id);
  const data: Pledge = {
    action: actionFor(c.unit),
    provider: didOf(c.personId)!,
    receiver: didOf(c.projectId)!,
    resourceQuantity: quantity(c.amount, c.unit),
    resourceClassifiedAs: c.item ? [c.item] : [],
    state: c.status,
    finished: c.status === 'done',
  };
  return {
    language: 'commitment',
    id: c.id,
    author: c.personId,
    week: c.week,
    data,
    spaces: [perspectiveOf(c.personId), neighbourhoodOf(c.projectId)],
    links: [
      [data.provider, 'committed', root],
      [root, 'serves', data.receiver],
    ],
  };
}

const MOVED: Record<Exchange['kind'], Action> = {
  'time-to-project': 'work',
  'skill-swap': 'work',
  'item-to-project': 'transfer',
  'money-to-project': 'transfer',
  'item-gift': 'transfer',
  'local-purchase': 'transfer',
  'pool-deposit': 'transfer',
  'pool-dispatch': 'transfer',
  'space-share': 'use',
  harvest: 'produce',
  'project-output': 'produce',
};

/** Something that moved. It is said by whoever gave it, and held by both sides. */
function event(
  world: World,
  didOf: DidOf,
  id: string,
  week: number,
  from: Id,
  to: Id,
  rest: Omit<EconomicEvent, 'provider' | 'receiver'>,
  shared: string[] = [],
): Draft | null {
  const parties = [from, to].filter((party) => didOf(party));
  if (!parties.length) return null;
  const root = rootFor('event', id);
  const places = parties.filter((party) => world.projects.some((p) => p.id === party)).map(neighbourhoodOf);
  return {
    language: 'event',
    id,
    author: parties[0],
    week,
    data: compact({ ...rest, provider: didOf(from), receiver: didOf(to) }),
    spaces: [...new Set([...parties.map(perspectiveOf), ...places, ...shared])],
    links: [
      ...(didOf(from) ? [[didOf(from)!, 'gave', root] as Draft['links'][number]] : []),
      ...(didOf(to) ? [[didOf(to)!, 'received', root] as Draft['links'][number]] : []),
    ],
  };
}

const moved = (world: World, didOf: DidOf, x: Exchange) =>
  event(world, didOf, x.id, x.week, x.fromId, x.toId, {
    action: MOVED[x.kind],
    resourceClassifiedAs: [x.category, ...(x.item ? [x.item] : [])],
    resourceQuantity: quantity(x.amount, x.unit),
    note: x.note,
  });

/** Credits moving between accounts. The whole cohort can read its own ledger. */
function credited(world: World, didOf: DidOf, entries: Entry[]): Array<Draft | null> {
  const seen = new Map<number, number>();
  return entries
    .filter((entry) => entry.cat === 'credits')
    .map((entry) => {
      const nth = seen.get(entry.week) ?? 0;
      seen.set(entry.week, nth + 1);
      return event(
        world,
        didOf,
        `credit-${entry.week}-${nth}`,
        entry.week,
        entry.from,
        entry.to,
        {
          action: 'transfer',
          resourceClassifiedAs: ['community-credit', entry.kind],
          resourceQuantity: quantity(entry.amount, 'credits'),
          note: entry.memo,
        },
        [COHORT],
      );
    });
}

function vouch(world: World, didOf: DidOf, v: Vouch): Draft {
  const pod = podOf(world, v.fromId);
  const data: Vouching = { subject: didOf(v.toId)!, context: v.context };
  return {
    language: 'vouch',
    id: `${v.fromId}-${v.toId}`,
    author: v.fromId,
    week: v.week,
    data,
    spaces: [perspectiveOf(v.fromId), ...(pod ? [pod] : [])],
    links: [[didOf(v.fromId)!, 'vouches', data.subject]],
  };
}

/** Everything the world has to say this turn, apart from its tokens. */
export function describeWorld(world: World, didOf: DidOf): Draft[] {
  const known = (id: Id) => Boolean(didOf(id));
  // One member can vouch for another more than once. The first time is the one that is said.
  const vouches = new Map<string, Vouch>();
  for (const v of world.vouches) {
    const pair = `${v.fromId}-${v.toId}`;
    if (!vouches.has(pair) && known(v.fromId) && known(v.toId)) vouches.set(pair, v);
  }
  return [
    ...world.postings.filter((p) => known(p.ownerId)).map((p) => intent(world, didOf, p)),
    ...world.agreements
      .filter((a) => known(a.providerId) && known(a.receiverId))
      .map((a) => agreement(didOf, a)),
    ...world.commitments.filter((c) => known(c.personId) && known(c.projectId)).map((c) => pledge(didOf, c)),
    ...world.ledger.map((x) => moved(world, didOf, x)),
    ...credited(world, didOf, world.journal),
    ...[...vouches.values()].map((v) => vouch(world, didOf, v)),
  ].filter((draft): draft is Draft => draft !== null);
}
