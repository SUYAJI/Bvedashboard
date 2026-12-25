// Under the surface of one card: what was said on the network to make it, how those records are
// linked, who holds a copy, and the credits that moved. Every signature shown is checked here,
// against the key its author's identifier names.
import { bal, sumBook } from '../../sim/accounts.ts';
import { creditLineOf } from '../../sim/trust.ts';
import type { Category, Entry, Id, Match } from '../../sim/types.ts';
import { firstDayOf } from '../cycle.ts';
import { COHORT, neighbourhoodOf, perspectiveOf, rootFor } from '../draft.ts';
import type { Engine } from '../engine.ts';
import { expressionText, linkText, revisionOf, rootOf, type Expression, type Link } from '../expression.ts';
import { verify } from '../keys.ts';
import { creditIds } from '../languages.ts';
import { agentByDid, agentOf, headOf } from '../network.ts';
import { inceptionText } from '../agent.ts';
import { balanceOf } from '../fuel.ts';
import { hostingOf } from '../holo.ts';
import type { Dat } from '../resource-tree.ts';
import { rank } from '../intelligence.ts';
import { allowed, allowedGoal, readGoal, rulesFor, SOCIAL_DNA_NAME } from '../social-dna.ts';
import type { Question } from '../synergy.ts';
import { trustOf } from '../../sim/trust.ts';
import { memberAgent } from './member.ts';

type Proof = 'verified' | 'unsigned' | 'failed';

interface TraceExpression {
  address: string;
  /** What kind of record it is, in plain words. */
  kind: string;
  author: string;
  did: string;
  day: number;
  revision: number;
  replaces?: string;
  fields: Array<{ label: string; value: string }>;
  proof: Proof;
}

interface TraceLink {
  source: string;
  predicate: string;
  target: string;
  author: string;
  day: number;
  /** The names of the spaces that hold a copy. */
  spaces: string[];
  proof: Proof;
}

interface TraceSpace {
  name: string;
  kind: 'Perspective' | 'Neighborhood pod' | 'Place' | 'Community cohort';
  /** How many people hold a copy. */
  people: number;
  /** The member is one of them. */
  yours: boolean;
  /** For a shared space: whose devices hold it, how much there is, and what its members pay for that. */
  hosting?: { hosts: string[]; bytes: number; perDay: number };
}

interface TraceCredit {
  day: number;
  from: string;
  to: string;
  amount: number;
  kind: string;
  memo: string;
}

export interface Trace {
  subject: string;
  title: string;
  /** One sentence on what this is, in plain words. */
  about: string;
  expressions: TraceExpression[];
  links: TraceLink[];
  /** How many more there are than are shown. */
  more: { expressions: number; links: number; credits: number };
  spaces: TraceSpace[];
  credits: TraceCredit[];
  /** The member's own account, where the card is about credits, and what every account comes to. */
  ledger: { balance?: number; limit?: number; total: number } | null;
  /** The member's two fuels, where the card is about them. */
  fuel: { synergy: number; hosting: number } | null;
  /** The way a question travelled and what was paid for it. */
  path: {
    asked: string;
    state: Question['state'];
    hops: Array<{ from: string; to: string; tie: string }>;
    reached: number;
    staked: number;
    paid: Array<{ to: string; fuel: number }>;
    returned: number;
  } | null;
  /** The Social DNA rule that decides it: the goal asked, whether it held, and the lines of the program. */
  rule: { name: string; goal: string; reading: string; holds: boolean; lines: string[] } | null;
  /** Why Blue brought it: the reasons behind the match, and the tokens it would draw on. */
  match: { reasons: Array<{ label: string; note: string; share: number }>; tokens: string[] } | null;
}

const SHOWN = { expressions: 8, links: 12, credits: 8 };

const KIND: Record<Expression['language'], string> = {
  intent: 'Intent',
  commitment: 'Commitment',
  event: 'Economic event',
  vouch: 'Vouch',
  dat: 'Resource token',
};

const LABEL: Record<string, string> = {
  name: 'Says',
  note: 'Note',
  action: 'Action',
  provider: 'From',
  receiver: 'To',
  proposedTo: 'Proposed to',
  resourceQuantity: 'Amount',
  resourceClassifiedAs: 'Filed under',
  availability: 'When',
  satisfies: 'Answers',
  due: 'Due by day',
  state: 'State',
  subject: 'About',
  context: 'Because',
  kind: 'Kind',
  sector: 'Sector',
  owner: 'Owner',
  quantity: 'Amount',
  containedIn: 'Held in',
  spent: 'Spent',
};

/** What a subject gathers before anything is read: the records at its centre and what to call it. */
interface Scope {
  title: string;
  about: string;
  roots: string[];
  /** A record that leads, whatever its age: the offer everything else here answers. */
  lead?: string;
  /** The card is about the member themselves, so the record that establishes their key comes first. */
  inception?: boolean;
  /** Credit entries, each with the id of the event that says it. */
  entries?: Array<{ entry: Entry; id: string }>;
  ledger?: Trace['ledger'];
  fuel?: boolean;
  question?: Question;
  /** The rule to check: who would give what kind of help to whom. */
  rule?: { giver: Id; receiver: Id; category: Category };
  /** The id of the engine's match for this card, when Blue brought it. */
  matchOf?: (match: Match) => boolean;
}

const WHEN: Record<string, string> = {
  'weekday-day': 'weekday days',
  'weekday-eve': 'weekday evenings',
  weekend: 'weekends',
};

/** A quantity in words: "1 seat", "2 hours a week". */
export function amount(n: number, unit: string): string {
  const [what, per] = unit.split('/');
  const one = what.endsWith('s') ? what.slice(0, -1) : what;
  return `${n} ${n === 1 ? one : what}${per ? ` a ${per}` : ''}`.trim();
}

const short = (did: string) => `${did.slice(0, 14)}\u2026${did.slice(-4)}`;

export async function selectTrace(engine: Engine, subject: string): Promise<Trace | null> {
  const { network, world, today } = engine;
  const me = memberAgent(engine);
  const scope = scopeOf(engine, subject);
  if (!scope) return null;

  const nameOf = (end: string): string => {
    if (end.startsWith('did:')) return agentByDid(network, end)?.name ?? short(end);
    return end;
  };
  const text = (value: unknown): string => {
    if (typeof value === 'string') return WHEN[value] ?? nameOf(value);
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (Array.isArray(value)) return value.map(text).join(', ');
    if (value && typeof value === 'object') {
      const q = value as { hasNumericalValue?: number; hasUnit?: string };
      if (q.hasNumericalValue !== undefined) return amount(q.hasNumericalValue, q.hasUnit ?? '');
    }
    return String(value);
  };
  const proofOf = async (did: string, message: string, signature: string): Promise<Proof> =>
    signature === '' ? 'unsigned' : (await verify(did, message, signature)) ? 'verified' : 'failed';

  const roots = new Set(scope.roots);
  const leads = (e: Expression) => Number(rootOf(e.address) === scope.lead);
  const said = network.expressions
    .filter((e) => roots.has(rootOf(e.address)))
    .reverse()
    .sort((a, b) => leads(b) - leads(a));
  const shown = SHOWN.expressions - (scope.inception ? 1 : 0);
  const records = await Promise.all(
    said.slice(0, shown).map(async (e): Promise<TraceExpression> => ({
      address: e.address,
      kind: KIND[e.language],
      author: nameOf(e.author),
      did: short(e.author),
      day: e.at,
      revision: revisionOf(e.address),
      replaces: e.supersedes,
      fields: Object.entries(e.data as object)
        .filter(
          ([key, value]) => key !== 'finished' && value !== '' && !(Array.isArray(value) && !value.length),
        )
        .map(([key, value]) => ({ label: LABEL[key] ?? key, value: text(value) })),
      proof: await proofOf(e.author, expressionText(e), e.proof.signature),
    })),
  );

  const expressions = scope.inception ? [await inceptionOf(engine), ...records] : records;

  // The same link is copied into every space that shares it. It is shown once, with where it sits.
  const byTriple = new Map<string, { link: Link; spaces: Set<string> }>();
  for (const link of network.links) {
    if (!roots.has(link.source) && !roots.has(link.target)) continue;
    const key = `${link.source} ${link.predicate} ${link.target}`;
    if (!byTriple.has(key)) byTriple.set(key, { link, spaces: new Set() });
    byTriple.get(key)!.spaces.add(link.space);
  }
  const triples = [...byTriple.values()].reverse();
  const spaceName = (space: string) =>
    network.neighbourhoods.find((n) => n.id === space)?.name ??
    `${agentOf(network, space.replace('perspective://', ''))?.name ?? 'Someone'}: own perspective`;
  const links = await Promise.all(
    triples.slice(0, SHOWN.links).map(async ({ link, spaces }): Promise<TraceLink> => ({
      source: nameOf(link.source),
      predicate: link.predicate,
      target: nameOf(link.target),
      author: nameOf(link.author),
      day: link.at,
      spaces: [...spaces].map(spaceName),
      proof: await proofOf(link.author, linkText(link), link.proof.signature),
    })),
  );

  const held = [...new Set(triples.flatMap(({ spaces }) => [...spaces]))];
  const own = held.filter((space) => space.startsWith('perspective://'));
  // Two people's own perspectives are named. More than that are counted.
  const perspectives: TraceSpace[] =
    own.length > 2
      ? [
          {
            name: `${own.length} own perspectives, one each`,
            kind: 'Perspective',
            people: own.length,
            yours: own.includes(perspectiveOf(me.id)),
          },
        ]
      : own.map((space) => ({
          name: spaceName(space),
          kind: 'Perspective',
          people: 1,
          yours: space === perspectiveOf(me.id),
        }));
  const hosting = hostingOf(network);
  const account = (id: string) => agentOf(network, id)?.name ?? id;
  const shared = held
    .flatMap((space): TraceSpace[] => {
      const n = network.neighbourhoods.find((hood) => hood.id === space);
      if (!n) return [];
      const people = n.members.filter((did) => agentByDid(network, did)?.kind === 'member');
      const held = hosting.find((h) => h.space === n.id);
      return [
        {
          name: n.name,
          kind: n.scale === 'pod' ? 'Neighborhood pod' : n.scale === 'place' ? 'Place' : 'Community cohort',
          people: people.length,
          yours: n.members.includes(me.did),
          hosting: held && {
            hosts: held.hosts.map((id) => account(id)),
            bytes: held.bytes,
            perDay: held.perDay,
          },
        },
      ];
    })
    .sort((x, y) => x.people - y.people || (x.name < y.name ? -1 : 1));
  const spaces = [...perspectives, ...shared];

  const entries = [...(scope.entries ?? [])].reverse();
  return {
    subject,
    title: scope.title,
    about: scope.about,
    expressions,
    links,
    more: {
      expressions: Math.max(0, said.length - records.length),
      links: Math.max(0, triples.length - links.length),
      credits: Math.max(0, entries.length - SHOWN.credits),
    },
    spaces,
    credits: entries.slice(0, SHOWN.credits).map(({ entry, id }) => ({
      // The day its event was said. One the week's turn made and has not said yet shows as today.
      day: headOf(network, rootFor('event', id))?.at ?? Math.min(today, firstDayOf(entry.week)),
      from: account(entry.from),
      to: account(entry.to),
      amount: entry.amount,
      kind: entry.kind,
      memo: entry.memo ?? '',
    })),
    ledger: scope.ledger ?? (entries.length ? { total: sumBook(world.credits) + 0 } : null),
    fuel: scope.fuel
      ? { synergy: balanceOf(engine.synergy.fuel, me.id), hosting: balanceOf(engine.hosting, me.id) }
      : null,
    path: scope.question
      ? {
          asked: scope.question.text,
          state: scope.question.state,
          hops: scope.question.hops.map((hop) => ({
            from: account(hop.from),
            to: account(hop.to),
            tie: hop.tie,
          })),
          reached: scope.question.reached,
          staked: scope.question.staked,
          paid: scope.question.paid.map((p) => ({ to: account(p.to), fuel: p.fuel })),
          returned: scope.question.returned,
        }
      : null,
    rule: await ruleOf(engine, scope),
    match: matchOf(engine, scope),
  };
}

const partyOf = (engine: Engine, id: Id) => ({
  trust: trustOf(engine.world, id).level,
  pod: engine.world.people.find((p) => p.id === id)?.podId,
});

/** The rule that decides a card, asked of the Social DNA now. A question keeps the answer it was given. */
async function ruleOf(engine: Engine, scope: Scope): Promise<Trace['rule']> {
  const asked = scope.question?.rule;
  const category = scope.rule?.category ?? scope.question?.category;
  if (!category || (!asked && !scope.rule)) return null;
  const isPerson = (id: Id) => engine.world.people.some((p) => p.id === id);
  if (scope.rule && !(isPerson(scope.rule.giver) && isPerson(scope.rule.receiver))) return null;
  const [giver, receiver] = scope.rule
    ? [partyOf(engine, scope.rule.giver), partyOf(engine, scope.rule.receiver)]
    : [];
  const goal = asked?.goal ?? allowedGoal(giver!, receiver!, category);
  const holds = asked?.holds ?? (await allowed(giver!, receiver!, category));
  return { name: SOCIAL_DNA_NAME, goal, reading: readGoal(goal), holds, lines: rulesFor(category) };
}

function matchOf(engine: Engine, scope: Scope): Trace['match'] {
  if (!scope.matchOf) return null;
  const ranked = rank(engine, memberAgent(engine).id).ranked.find((r) => scope.matchOf!(r.match));
  return ranked ? { reasons: ranked.reasons, tokens: ranked.tokens } : null;
}

/** Which records a card stands on. A subject is the kind of thing, a colon, and the engine's id for it. */
function scopeOf(engine: Engine, subject: string): Scope | null {
  const { network, world } = engine;
  const me = memberAgent(engine);
  const at = subject.indexOf(':');
  const [kind, id] = at < 0 ? [subject, ''] : [subject.slice(0, at), subject.slice(at + 1)];
  const first = (agentId: string) => {
    const agent = agentOf(network, agentId);
    return agent?.kind === 'member' ? agent.name.split(' ')[0] : (agent?.name ?? 'Someone');
  };
  const credits = creditIds(world.journal);
  const eventsFor = (wanted: (entry: Entry) => boolean) => credits.filter(({ entry }) => wanted(entry));

  switch (kind) {
    case 'post': {
      const posting = world.postings.find((p) => p.id === id);
      if (!posting) return null;
      const agreements = world.agreements.filter((a) => a.offerId === id || a.needId === id);
      const other = agreements.flatMap((a) => [a.offerId, a.needId]).filter((p) => p !== id);
      const who = posting.ownerId === me.id ? 'Your' : `${first(posting.ownerId)}’s`;
      return {
        title: posting.title,
        about: `${who} ${posting.kind === 'offer' ? 'offer' : 'request'}, as the network holds it${agreements.length ? ', with the agreement that answers it' : ''}.`,
        roots: [
          rootFor('intent', id),
          ...other.map((p) => rootFor('intent', p)),
          ...agreements.map((a) => rootFor('commitment', a.id)),
        ],
        question: engine.synergy.questions.find((q) => q.id === `q-${id}`),
        rule:
          posting.ownerId === me.id || posting.item
            ? undefined
            : posting.kind === 'offer'
              ? { giver: posting.ownerId, receiver: me.id, category: posting.category }
              : { giver: me.id, receiver: posting.ownerId, category: posting.category },
        matchOf: (match) => match.targetId === id || match.sourceId === id,
      };
    }
    case 'gathering': {
      const event = world.events.find((e) => e.id === id);
      if (!event) return null;
      // The host's offer of places, then the newest promises to be there, the member's own first.
      const going = [...event.attendees].reverse().sort((a, b) => Number(b === me.id) - Number(a === me.id));
      return {
        title: event.name,
        about: `${first(event.hostId)} offers ${event.capacity} places to the whole cohort, and each person going has said so themselves.`,
        roots: [rootFor('intent', id), ...going.map((p) => rootFor('commitment', `${id}-${p}`))],
        lead: rootFor('intent', id),
        matchOf: (match) => match.kind === 'event' && match.targetId === id,
      };
    }
    case 'proposal': {
      const proposal = world.proposals.find((p) => p.id === id);
      if (!proposal) return null;
      const joined = world.commitments.filter(
        (c) => c.personId === me.id && c.projectId === proposal.projectId && c.week >= proposal.week,
      );
      return {
        title: `${first(proposal.fromId)}’s invitation`,
        about: `Sent from ${first(proposal.fromId)} to you. Only the two of you hold it${joined.length ? ', and your yes is a commitment the place’s crew can read' : ''}.`,
        roots: [rootFor('intent', id), ...joined.map((c) => rootFor('commitment', c.id))],
      };
    }
    case 'place': {
      const [projectId] = id.split('/');
      const project = world.projects.find((p) => p.id === projectId);
      if (!project) return null;
      const moved = eventsFor((e) => e.to === projectId || e.from === projectId);
      const crew = world.commitments.filter((c) => c.projectId === projectId && c.status === 'active');
      return {
        title: project.name,
        about:
          'A place is an agent with its own key. Its crew’s commitments are shared in its own neighbourhood, and credits that reach it are on the cohort’s ledger.',
        roots: [
          ...moved.map(({ id: eventId }) => rootFor('event', eventId)),
          ...crew.map((c) => rootFor('commitment', c.id)),
        ],
        entries: moved,
        matchOf: (match) => match.kind === 'project' && match.targetId === projectId,
      };
    }
    case 'question': {
      const question = engine.synergy.questions.find((q) => q.id === id);
      if (!question) return null;
      const mine = question.asker === me.id;
      const agreement = world.agreements.findLast(
        (a) => mine && a.receiverId === me.id && a.providerId === question.answerer,
      );
      return {
        title: `“${question.text.replace(/[.!?]+$/, '')}”`,
        about: `A question ${mine ? 'you' : first(question.asker)} sent round the cohort. It travels through people who know each other, and SynergyFuel is paid only if the pod’s rules allow the answer.`,
        roots: [
          rootFor('intent', id.slice(2)),
          ...(agreement ? [rootFor('commitment', agreement.id), rootFor('intent', agreement.offerId)] : []),
        ],
        question,
        fuel: mine,
      };
    }
    case 'vouch': {
      const about = agentOf(network, id);
      if (!about) return null;
      const vouches = world.vouches.filter((v) => v.toId === id);
      return {
        title: `Vouches for ${about.name}`,
        about: vouches.length
          ? `Each vouch is one member’s signed word that ${first(id)} kept theirs. A pod reads them to decide how far someone is trusted.`
          : `Nobody has vouched for ${first(id)} yet. A vouch is one member’s signed word that another kept theirs, and a pod reads them to decide how far someone is trusted.`,
        roots: vouches.map((v) => rootFor('vouch', `${v.fromId}-${v.toId}`)),
      };
    }
    case 'credits': {
      const mine = eventsFor((e) => e.from === me.id || e.to === me.id);
      return {
        title: 'Your credits',
        about:
          'Every credit you hold was owed by another account. Each movement is an event the whole cohort can read.',
        roots: mine.map(({ id: eventId }) => rootFor('event', eventId)),
        entries: mine,
        ledger: {
          balance: Math.round(bal(world, 'credits', me.id)),
          limit: creditLineOf(world, me.id),
          total: sumBook(world.credits) + 0,
        },
        fuel: true,
      };
    }
    case 'dat': {
      const root = rootFor('dat', id);
      const token = headOf(network, root) as Expression<Dat> | undefined;
      if (!token) return null;
      const mine = token.data.owner === me.did;
      const holder = agentByDid(network, token.data.owner);
      return {
        title: token.data.name,
        about: mine
          ? `A token you own. It is linked from you in your own perspective, and from there only as far as you have chosen to share it.`
          : `A token ${holder?.name ?? 'someone'} owns, shared with a space you are in.`,
        roots: [root, ...(token.data.containedIn ? [token.data.containedIn] : [])],
        lead: root,
      };
    }
    case 'me':
      return {
        title: 'Your agent',
        about:
          'You are an agent with a key of your own. What you hold, offer and promise is linked from you in your own perspective first.',
        // The newest things linked from the member in their own perspective.
        roots: network.links
          .filter((link) => link.space === perspectiveOf(me.id) && link.source === me.did)
          .slice(-10)
          .map((link) => link.target)
          .filter((end) => !end.startsWith('did:')),
        inception: true,
        fuel: true,
      };
    case 'cohort': {
      const pod = world.people.find((p) => p.id === me.id)!.podId;
      return {
        title: 'Portland cohort',
        about: `${world.people.length} members in ${network.neighbourhoods.filter((n) => n.scale === 'pod').length} pods. So far ${network.expressions.length.toLocaleString('en-US')} records have been said and ${network.links.length.toLocaleString('en-US')} links placed. These are the newest your pod and the cohort share.`,
        roots: network.links
          .filter((link) => link.space === COHORT || link.space === neighbourhoodOf(pod))
          .slice(-40)
          .flatMap((link) => [link.source, link.target])
          .filter((end) => !end.startsWith('did:')),
      };
    }
    default:
      return null;
  }
}

/** The record that establishes the member's key, shown with their agent. It is checked like any other. */
async function inceptionOf(engine: Engine): Promise<TraceExpression> {
  const me = memberAgent(engine);
  const { signature } = me.inception;
  return {
    address: `agent://${me.id}`,
    kind: 'Key inception',
    author: me.name,
    did: short(me.did),
    day: Math.max(1, me.joined),
    revision: 1,
    fields: [
      { label: 'Identifier', value: me.did },
      { label: 'Devices holding the key', value: String(me.devices) },
    ],
    proof:
      signature === ''
        ? 'unsigned'
        : (await verify(me.did, inceptionText(me), signature))
          ? 'verified'
          : 'failed',
  };
}
