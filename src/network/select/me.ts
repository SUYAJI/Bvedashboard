// The member's Blueprint DNA: the six modules of the journey, each read from what the member
// actually holds, their branch of the Resource Tree, the people of their pod, and who may see what.
import type { Permissions, Visibility } from '../../sim/types.ts';
import type { Engine } from '../engine.ts';
import { rootOf } from '../expression.ts';
import { headsOf } from '../network.ts';
import { treeOf, walletOf, type Branch, type Dat } from '../resource-tree.ts';
import { connections, type Tie } from '../synergy.ts';
import { memberAgent } from './member.ts';
import { faceOf } from './people.ts';
import { amount } from './trace.ts';

/** How many of a thing a module asks the member to name before it counts as full. */
const ENOUGH = 5;

type ModuleId = 'resources' | 'talents' | 'needs' | 'identity' | 'pod' | 'summary';

interface Token {
  /** What the trace is asked for. */
  subject: string;
  address: string;
  name: string;
  kind: Dat['kind'];
  amount?: string;
  /** Tokens held inside this one. */
  holds: Token[];
}

const FIELD_OF: Record<Dat['kind'], keyof Permissions | null> = {
  // A member's own things stay with them until they offer them.
  product: null,
  service: 'skills',
  time: 'skills',
  skill: 'skills',
  identity: 'skills',
  learning: 'skills',
  need: 'needs',
  project: 'needs',
  // Called for everyone to come to.
  gathering: null,
};

const SHARED: Record<Visibility, string> = { me: 'Only you', pod: 'Your pod', network: 'The cohort' };

function tokenOf(branch: Branch): Token {
  const dat = branch.dat!;
  const q = dat.data.quantity;
  return {
    subject: `dat:${rootOf(dat.address).slice('dat://'.length)}`,
    address: rootOf(dat.address),
    name: dat.data.name,
    kind: dat.data.kind,
    amount: q && amount(q.hasNumericalValue, q.hasUnit),
    holds: branch.branches.map(tokenOf),
  };
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function selectMe(engine: Engine) {
  const { world, network } = engine;
  const agent = memberAgent(engine);
  const person = world.people.find((p) => p.id === agent.id)!;
  const player = world.player!;
  const wallet = walletOf(headsOf<Dat>(network, 'dat'), agent.did);
  const count = (...kinds: Array<Dat['kind']>) =>
    wallet.filter((dat) => kinds.includes(dat.data.kind)).length;

  const sharedAs = (kind: Dat['kind']) => {
    if (kind === 'gathering') return SHARED.network;
    const field = FIELD_OF[kind];
    return field ? SHARED[player.permissions[field]] : SHARED.me;
  };

  // The member's branch of the tree, with the sectors and kinds they hold nothing in left out.
  const tree = treeOf(wallet)
    .branches.map((sector) => ({
      sector: sector.name,
      kinds: sector.branches
        .map((kind) => ({ kind: kind.name as Dat['kind'], tokens: kind.branches.map(tokenOf) }))
        .filter((kind) => kind.tokens.length > 0)
        .map((kind) => ({
          ...kind,
          shared: sharedAs(kind.kind),
        })),
    }))
    .filter((sector) => sector.kinds.length > 0);

  // The pod, and how the member is tied to each person in it beyond sharing a pod.
  const graph = connections(world);
  const pod = world.people
    .filter((p) => p.podId === person.podId && p.id !== person.id)
    .map((p) => {
      const tie: Tie | undefined = graph.hasEdge(person.id, p.id)
        ? graph.getEdgeAttribute(graph.edge(person.id, p.id), 'tie')
        : undefined;
      return {
        ...faceOf(engine, p.id),
        role: p.role,
        holds: p.skills.slice(0, 3),
        /** What ties them to the member: something done together, or an introduction. */
        tie: tie && tie !== 'same pod' ? tie : player.met?.includes(p.id) ? ('introduced' as const) : null,
      };
    });
  const met = pod.filter((p) => p.tie).length;

  const resources = count('product', 'service', 'time');
  const talents = count('skill');
  const needs = count('need');
  const project = player.project?.title ?? null;
  const identity = player.identity ?? null;

  const sectors = new Map<string, number>();
  for (const dat of wallet)
    if (dat.data.kind === 'skill') sectors.set(dat.data.sector, (sectors.get(dat.data.sector) ?? 0) + 1);
  const strongest = [...sectors].sort((a, b) => b[1] - a[1])[0]?.[0];

  const short = (n: number) => `Blue suggests adding ${ENOUGH - n} more`;
  const parts: Array<{ id: ModuleId; progress: number; ddats: number; status: string }> = [
    {
      id: 'resources',
      progress: Math.min(1, resources / ENOUGH),
      ddats: resources,
      status: resources < ENOUGH ? short(resources) : `${resources} named`,
    },
    {
      id: 'talents',
      progress: Math.min(1, talents / ENOUGH),
      ddats: talents,
      status: talents < ENOUGH ? short(talents) : `Strongest in ${strongest}`,
    },
    {
      id: 'needs',
      progress: (needs > 0 ? 0.5 : 0) + (project ? 0.5 : 0),
      ddats: needs + (project ? 1 : 0),
      status:
        needs === 0 && !project
          ? 'Nothing asked for yet'
          : `${plural(needs, 'open request')}, ${project ? 'project named' : 'no project yet'}`,
    },
    {
      id: 'identity',
      progress: identity ? 1 : 0,
      ddats: identity ? 1 : 0,
      status: identity ? `You lean ${identity}` : 'Not taken yet',
    },
    {
      id: 'pod',
      progress: pod.length ? met / pod.length : 0,
      ddats: 0,
      status: met === 0 ? 'Nobody met yet' : `${met} of ${pod.length} met`,
    },
  ];
  const whole = parts.reduce((sum, part) => sum + part.progress, 0) / parts.length;
  const modules = [
    ...parts,
    {
      id: 'summary' as const,
      progress: whole,
      ddats: wallet.length,
      status: whole >= 0.6 ? 'Pattern ready' : 'Pattern forming',
    },
  ];

  // Which of the questions a Blueprint starts from the member has answered.
  const said = (what: string) => engine.steps.some((s) => s.type === 'declare' && s.what === what);

  return {
    identity,
    project,
    /** The kind of help the project is about, and the skills it names. */
    projectAbout: player.project ? [player.project.category, ...player.project.tags] : [],
    modules,
    tree,
    tokens: wallet.length,
    pod,
    talents: person.skills,
    privacy: player.permissions,
    answered: { have: said('have'), want: said('want'), project: said('project') },
  };
}
