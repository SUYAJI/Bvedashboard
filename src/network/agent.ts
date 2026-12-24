// Agents: everyone and everything that can sign. Members, the organizations and places they work
// through, and the community itself, which issues credits.
import { COMMONS } from '../sim/accounts.ts';
import type { RoleId } from '../sim/roles.ts';
import type { Id, World } from '../sim/types.ts';
import { firstDayOf, hash } from './cycle.ts';
import { canonical } from './expression.ts';
import type { Keyring } from './keys.ts';

type AgentKind = 'member' | 'organization' | 'place' | 'community';

export interface Agent {
  /** The engine's own id for them. */
  id: Id;
  /** Their identifier on the network. It is their public key, and it never changes. */
  did: string;
  kind: AgentKind;
  name: string;
  role?: RoleId;
  /** The day of the cycle they joined. Zero or less means before it began. */
  joined: number;
  devices: number;
  /** The record that establishes their key, signed with that key. */
  inception: { at: number; key: string; signature: string };
}

type Described = Pick<Agent, 'id' | 'kind' | 'name' | 'role' | 'joined'>;

/** Everyone in a world who can sign, oldest first within each kind. */
function describe(world: World): Described[] {
  return [
    { id: COMMONS, kind: 'community', name: 'Portland cohort', joined: 0 },
    ...world.orgs.map((org) => ({ id: org.id, kind: 'organization' as const, name: org.name, joined: 0 })),
    ...world.projects.map((project) => ({
      id: project.id,
      kind: 'place' as const,
      name: project.name,
      joined: Math.min(0, firstDayOf(project.startedWeek ?? 0)),
    })),
    ...world.people.map((person) => ({
      id: person.id,
      kind: 'member' as const,
      name: person.name,
      role: person.role,
      joined: firstDayOf(person.joinedWeek),
    })),
  ];
}

export const inceptionText = (agent: Pick<Agent, 'did' | 'joined'>) =>
  canonical({ at: agent.joined, key: agent.did, kind: 'inception' });

/** The agents of a world. One already known keeps its identifier, its devices and the day it joined. */
export async function agentsOf(world: World, keyring: Keyring, known: Agent[] = []): Promise<Agent[]> {
  const before = new Map(known.map((agent) => [agent.id, agent]));
  return Promise.all(
    describe(world).map(async (now): Promise<Agent> => {
      const was = before.get(now.id);
      if (was) return { ...was, name: now.name, role: now.role };
      const did = await keyring.did(now.id);
      const signature = await keyring.sign(now.id, inceptionText({ did, joined: now.joined }));
      return {
        ...now,
        did,
        devices: now.kind === 'member' ? 1 + (hash(did) % 3) : 1,
        inception: { at: now.joined, key: did, signature },
      };
    }),
  );
}
