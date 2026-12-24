// What a screen needs to know about the member and the people around them.
import type { Agent } from '../agent.ts';
import { statementOf } from '../credits.ts';
import { CYCLE_LENGTH, phaseOn } from '../cycle.ts';
import { neighbourhoodOf, perspectiveOf } from '../draft.ts';
import type { Engine } from '../engine.ts';
import { syncOn } from '../neighbourhood.ts';
import { agentByDid, agentOf, headsOf } from '../network.ts';
import { walletOf, type Dat } from '../resource-tree.ts';

/** The member's own agent. */
export function memberAgent(engine: Engine): Agent {
  const id = engine.world.player?.personId;
  const agent = id && agentOf(engine.network, id);
  if (!agent) throw new Error('This world has no member in it');
  return agent;
}

export function selectMember(engine: Engine) {
  const agent = memberAgent(engine);
  const { balance, limit, trust } = statementOf(engine.world, agent.id);
  return {
    name: agent.name,
    did: agent.did,
    role: agent.role!,
    devices: agent.devices,
    credits: Math.round(balance),
    creditLimit: limit,
    trust,
    /** Links held in the member's own perspective. */
    links: engine.network.links.filter((link) => link.space === perspectiveOf(agent.id)).length,
  };
}

export function selectCycle(engine: Engine) {
  return { day: engine.today, length: CYCLE_LENGTH, phase: phaseOn(engine.today) };
}

/** The member's pod: who is in it, and how many of their copies are in step today. */
export function selectPod(engine: Engine) {
  const person = engine.world.people.find((p) => p.id === memberAgent(engine).id)!;
  const pod = engine.network.neighbourhoods.find((n) => n.id === neighbourhoodOf(person.podId))!;
  const members = pod.members
    .map((did) => agentByDid(engine.network, did)!)
    .filter((agent) => agent.kind === 'member');
  return {
    name: pod.name,
    members: members.map(({ id, name, role }) => ({ id, name, role: role! })),
    sync: syncOn(pod, engine.today),
  };
}

/** The member's Resource Wallet: every token they hold. */
export function selectWallet(engine: Engine) {
  return walletOf(headsOf<Dat>(engine.network, 'dat'), memberAgent(engine).did).map((dat) => ({
    address: dat.address,
    ...dat.data,
  }));
}
