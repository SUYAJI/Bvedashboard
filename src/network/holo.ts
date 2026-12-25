// Hosting. Every neighbourhood is held by a few of its own members' devices, which store its
// records and pass them on. The neighbourhood's members pay those hosts in HoloFuel for what is
// stored, a little each day. Every peer here lives in one browser, so what is modelled is who
// hosts, how much there is to hold, and who owes whom for it.
import type { Agent } from './agent.ts';
import { hash } from './cycle.ts';
import { canonical, rootOf } from './expression.ts';
import { move, type Book } from './fuel.ts';
import type { Network } from './network.ts';
import type { Neighbourhood } from './neighbourhood.ts';

export const HOSTS = 3;
/** Bytes one unit of HoloFuel pays to hold for a day. */
const BYTES_PER_FUEL = 40_000;

export interface Hosting {
  space: string;
  name: string;
  /** The engine ids of the members whose devices hold it. */
  hosts: string[];
  bytes: number;
  /** HoloFuel its members pay its hosts each day. */
  perDay: number;
}

const sizes = new WeakMap<object, number>();
const sizeOf = (record: object) => {
  if (!sizes.has(record)) sizes.set(record, canonical(record).length);
  return sizes.get(record)!;
};

/** The members with the most devices host. Between equals, it is settled by their identifiers. */
function hostsOf(neighbourhood: Neighbourhood, agents: Map<string, Agent>): Agent[] {
  return neighbourhood.members
    .map((did) => agents.get(did))
    .filter((agent): agent is Agent => agent?.kind === 'member')
    .sort((a, b) => b.devices - a.devices || hash(a.did + neighbourhood.id) - hash(b.did + neighbourhood.id))
    .slice(0, HOSTS);
}

/** What each neighbourhood holds today and who holds it. */
export function hostingOf(network: Network): Hosting[] {
  const agents = new Map(network.agents.map((agent) => [agent.did, agent]));
  const heads = new Map(network.expressions.map((e) => [rootOf(e.address), e]));
  const bytes = new Map<string, number>();
  const held = new Map<string, Set<string>>();
  for (const link of network.links) {
    if (!link.space.startsWith('neighbourhood://')) continue;
    let total = (bytes.get(link.space) ?? 0) + sizeOf(link);
    const seen = held.get(link.space) ?? held.set(link.space, new Set()).get(link.space)!;
    for (const end of [link.source, link.target]) {
      const record = heads.get(end);
      if (!record || seen.has(end)) continue;
      seen.add(end);
      total += sizeOf(record);
    }
    bytes.set(link.space, total);
  }
  return network.neighbourhoods.map((n) => {
    const size = bytes.get(n.id) ?? 0;
    return {
      space: n.id,
      name: n.name,
      hosts: hostsOf(n, agents).map((agent) => agent.id),
      bytes: size,
      perDay: Math.max(1, Math.round(size / BYTES_PER_FUEL)),
    };
  });
}

/**
 * One day of hosting. Each unit a neighbourhood owes is paid by one of its members to one of its
 * hosts, taking turns by the day, so over time every member pays about the same.
 */
export function settleDay(fuel: Book, network: Network, day: number): Book {
  const agents = new Map(network.agents.map((agent) => [agent.did, agent]));
  for (const hosting of hostingOf(network)) {
    const members = network.neighbourhoods
      .find((n) => n.id === hosting.space)!
      .members.map((did) => agents.get(did))
      .filter((agent): agent is Agent => agent?.kind === 'member');
    if (!members.length || !hosting.hosts.length) continue;
    for (let unit = 0; unit < hosting.perDay; unit++) {
      const payer = members[(day * 7 + unit) % members.length].id;
      const host = hosting.hosts[(day + unit) % hosting.hosts.length];
      fuel = move(fuel, payer, host, 1);
    }
  }
  return fuel;
}
