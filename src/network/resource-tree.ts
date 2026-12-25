// The Community Resource Tree. Everything a member, a place or an organization can bring is a
// Digital Asset Token: a thing they hold, a skill, their time, a service they offer. Tokens are
// nested by sector, then by kind, and a token can hold others: a member's time holds the hours they
// have promised, and a skill holds the services offered from it. What a member asks for, what they
// are working toward, what they have learned and how they see their part are tokens too: data about
// them that they own.
import { ITEMS } from '../sim/items.ts';
import type { Category, Id, ItemKey, Visibility, World } from '../sim/types.ts';
import { compact, quantity, reach, rootFor, type DidOf, type Draft, type Quantity } from './draft.ts';
import type { Expression } from './expression.ts';

export const SECTORS = [
  'community',
  'entrepreneurship',
  'agriculture',
  'education',
  'health',
  'manufacturing',
  'technology',
] as const;
type Sector = (typeof SECTORS)[number];

const KINDS = [
  'product',
  'service',
  'time',
  'skill',
  'need',
  'gathering',
  'project',
  'identity',
  'learning',
] as const;
type DatKind = (typeof KINDS)[number];

export interface Dat {
  name: string;
  kind: DatKind;
  sector: Sector;
  /** The identifier of the one agent it belongs to. */
  owner: string;
  quantity?: Quantity;
  /** The address of the token that holds this one. */
  containedIn?: string;
  /** Set once it is used up, given away or withdrawn. */
  spent?: true;
}

const SECTOR_OF: Record<Category, Sector> = {
  food: 'agriculture',
  land: 'agriculture',
  housing: 'community',
  organizing: 'community',
  arts: 'community',
  care: 'health',
  wellness: 'health',
  learning: 'education',
  repair: 'manufacturing',
  mobility: 'entrepreneurship',
  tech: 'technology',
};

/** The sector of the tree a kind of help is filed under. */
export const sectorOf = (category: Category): Sector => SECTOR_OF[category];

const SKILL_SECTORS: Array<[Sector, string[]]> = [
  ['agriculture', ['gardening', 'plants', 'produce', 'cooking', 'kitchen', 'outdoors']],
  ['health', ['childcare', 'care', 'first-aid', 'nursing', 'massage', 'wellness']],
  ['education', ['teaching', 'translation', 'languages', 'facilitation']],
  ['technology', ['data', 'web', 'tech', 'electronics', 'audio', 'production']],
  ['entrepreneurship', ['legal', 'finance', 'accounting', 'driving', 'truck', 'hauling', 'coordination']],
  [
    'manufacturing',
    [
      'carpentry',
      'framing',
      'building',
      'electrical',
      'plumbing',
      'trades',
      'repair',
      'painting',
      'finishing',
    ],
  ],
  ['manufacturing', ['mechanic', 'auto', 'bikes', 'cycling', 'sewing', 'textiles', 'labor']],
];

/** The sector a skill belongs to. Hosting, organizing, music and the rest are the community's. */
const skillSector = (skill: string): Sector =>
  SKILL_SECTORS.find(([, skills]) => skills.includes(skill))?.[0] ?? 'community';

const title = (word: string) => word.charAt(0).toUpperCase() + word.slice(1).replaceAll('-', ' ');

function token(
  world: World,
  didOf: DidOf,
  owner: Id,
  key: string,
  share: Visibility,
  dat: Omit<Dat, 'owner'>,
): Draft {
  const root = rootFor('dat', `${owner}/${key}`);
  const data: Dat = compact({ ...dat, owner: didOf(owner)! });
  return {
    language: 'dat',
    id: `${owner}/${key}`,
    author: owner,
    data,
    spaces: reach(world, owner, share),
    links: [
      [data.owner, 'holds', root],
      ...(dat.containedIn ? [[dat.containedIn, 'contains', root] as Draft['links'][number]] : []),
    ],
  };
}

/** Every token the world holds right now. */
export function datDrafts(world: World, didOf: DidOf): Draft[] {
  const drafts: Draft[] = [];
  const mint = (owner: Id, key: string, share: Visibility, dat: Omit<Dat, 'owner'>) =>
    didOf(owner) && drafts.push(token(world, didOf, owner, key, share, dat));

  for (const person of world.people) {
    const share = world.player?.personId === person.id ? world.player.permissions.skills : person.sharing;
    mint(person.id, 'time', share, {
      name: 'Time',
      kind: 'time',
      sector: 'community',
      quantity: quantity(person.hoursPerWeek, 'hours/week'),
    });
    for (const skill of person.skills)
      mint(person.id, `skill/${skill}`, share, {
        name: title(skill),
        kind: 'skill',
        sector: skillSector(skill),
      });
  }

  // The hours a member has promised a place are held inside their time.
  for (const c of world.commitments) {
    const place = world.projects.find((p) => p.id === c.projectId);
    if (c.unit !== 'hours/week' || !place) continue;
    mint(c.personId, `time/${c.id}`, 'pod', {
      name: `Hours for ${place.name}`,
      kind: 'time',
      sector: SECTOR_OF[place.category],
      quantity: quantity(c.amount, c.unit),
      containedIn: rootFor('dat', `${c.personId}/time`),
      spent: c.status === 'done' ? true : undefined,
    });
  }

  // What each holder has on the shelf. A member's own things stay private until they offer them.
  for (const [owner, stock] of Object.entries(world.stock)) {
    const isMember = world.people.some((p) => p.id === owner);
    for (const [item, held] of Object.entries(stock)) {
      if (!held || held <= 0) continue;
      const def = ITEMS[item as ItemKey];
      mint(owner, `product/${item}`, isMember ? 'me' : 'network', {
        name: def.label,
        kind: 'product',
        sector: SECTOR_OF[def.category],
        quantity: quantity(held, def.unit),
      });
    }
  }

  // An open offer of work or space is a service, held by the skill it draws on when there is one.
  for (const p of world.postings) {
    if (p.kind !== 'offer' || p.resource === 'item' || p.resource === 'money') continue;
    if (p.status !== 'open' && p.status !== 'agreed') continue;
    const skill = world.people.find((x) => x.id === p.ownerId)?.skills.find((s) => p.tags.includes(s));
    mint(p.ownerId, `service/${p.id}`, p.visibility, {
      name: p.title,
      kind: 'service',
      sector: SECTOR_OF[p.category],
      quantity: quantity(p.quantity, p.unit),
      containedIn: skill && rootFor('dat', `${p.ownerId}/skill/${skill}`),
    });
  }

  // An open request is the asker's own token: a record of what they need, shared as far as they chose.
  for (const p of world.postings) {
    if (p.kind !== 'need' || p.resource === 'money' || p.status !== 'open') continue;
    mint(p.ownerId, `need/${p.id}`, p.visibility, {
      name: p.title,
      kind: 'need',
      sector: SECTOR_OF[p.category],
      quantity: quantity(p.quantity, p.unit),
    });
  }

  // A gathering a person has called is theirs, until it has been held.
  for (const e of world.events) {
    if (e.week < world.week || !world.people.some((p) => p.id === e.hostId)) continue;
    mint(e.hostId, `gathering/${e.id}`, 'network', {
      name: e.name,
      kind: 'gathering',
      sector: 'community',
      quantity: quantity(e.capacity, 'seats'),
    });
  }

  // What the member is working toward, and the economic identity they found for themselves.
  const { player } = world;
  if (player?.project)
    mint(player.personId, 'project', player.permissions.needs, {
      name: player.project.title,
      kind: 'project',
      sector: SECTOR_OF[player.project.category],
    });
  if (player?.identity)
    mint(player.personId, 'identity', player.permissions.skills, {
      name: player.identity,
      kind: 'identity',
      sector: 'community',
    });
  for (const { key, name } of player?.learned ?? [])
    // The key says what it was paid for, `lesson:local-economy`. The token is only what was learned.
    mint(player!.personId, `learning/${key.slice(key.indexOf(':') + 1)}`, player!.permissions.skills, {
      name,
      kind: 'learning',
      sector: 'education',
    });
  return drafts;
}

export interface Branch {
  name: string;
  /** The token at this point of the tree, when it is one. */
  dat?: Expression<Dat>;
  branches: Branch[];
}

/** The tree: sectors, then kinds, then tokens, with each token's own tokens under it. */
export function treeOf(dats: Array<Expression<Dat>>): Branch {
  const live = dats.filter((dat) => !dat.data.spent);
  const held = new Map<string, Array<Expression<Dat>>>();
  for (const dat of live) {
    const holder = dat.data.containedIn ?? '';
    held.set(holder, [...(held.get(holder) ?? []), dat]);
  }
  const branch = (dat: Expression<Dat>): Branch => ({
    name: dat.data.name,
    dat,
    branches: (held.get(dat.address.split('#')[0]) ?? []).map(branch),
  });
  const top = held.get('') ?? [];
  return {
    name: 'Community Resource Tree',
    branches: SECTORS.map((sector) => ({
      name: sector,
      branches: KINDS.map((kind) => ({
        name: kind,
        branches: top.filter((dat) => dat.data.sector === sector && dat.data.kind === kind).map(branch),
      })),
    })),
  };
}

/** Every token in a branch and below it. */
export const tokensIn = (branch: Branch): Array<Expression<Dat>> => [
  ...(branch.dat ? [branch.dat] : []),
  ...branch.branches.flatMap(tokensIn),
];

/** What one agent holds: their Resource Wallet. */
export const walletOf = (dats: Array<Expression<Dat>>, did: string) =>
  dats.filter((dat) => dat.data.owner === did && !dat.data.spent);
