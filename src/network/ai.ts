// Blue's four roles, and what each may read. Blue is one assistant that is handed a different reach
// depending on where it is working. Nothing Blue says is drawn from outside the reach of its role.
import { perspectiveOf } from './draft.ts';
import type { Engine } from './engine.ts';
import type { Link } from './expression.ts';
import { agentOf } from './network.ts';

export const BLUE_ROLES = ['Personal', 'Community', 'Innovator', 'Orchestrator'] as const;
export type BlueRole = (typeof BLUE_ROLES)[number];

export const ROLE_READS: Record<BlueRole, string> = {
  Personal: 'your own perspective and the neighbourhoods you have joined',
  Community: 'one neighbourhood, with its members’ consent',
  Innovator: 'the places you work at',
  Orchestrator: 'totals only, and no one’s records',
};

/** What the member has opened to Blue. Closed, a part of their own perspective is left unread. */
export interface Permits {
  offers: boolean;
  schedule: boolean;
  credits: boolean;
}

export const OPEN: Permits = { offers: true, schedule: true, credits: true };

export interface Reach {
  role: BlueRole;
  /** The spaces whose links Blue may read in this role. */
  spaces: string[];
}

/** The reach of a role for one member. A Community reach is one neighbourhood, named by the caller. */
export function reachOf(engine: Engine, memberId: string, role: BlueRole, neighbourhood?: string): Reach {
  const me = agentOf(engine.network, memberId);
  const joined = engine.network.neighbourhoods.filter((n) => me && n.members.includes(me.did));
  switch (role) {
    case 'Personal':
      return { role, spaces: [perspectiveOf(memberId), ...joined.map((n) => n.id)] };
    case 'Community':
      // Only a neighbourhood the member is in can be opened to Blue on their say.
      return { role, spaces: joined.filter((n) => n.id === neighbourhood).map((n) => n.id) };
    case 'Innovator':
      return { role, spaces: joined.filter((n) => n.scale === 'place').map((n) => n.id) };
    case 'Orchestrator':
      return { role, spaces: [] };
  }
}

/** Every link Blue may read within a reach, and no other. */
export function readAs(engine: Engine, reach: Reach): Link[] {
  const open = new Set(reach.spaces);
  return engine.network.links.filter((link) => open.has(link.space));
}

/** What the Orchestrator role works from: how much there is, and nothing about whose it is. */
export function totalsOf(engine: Engine) {
  const { network, world } = engine;
  return {
    members: world.people.length,
    agents: network.agents.length,
    expressions: network.expressions.length,
    links: network.links.length,
    neighbourhoods: network.neighbourhoods.length,
  };
}
