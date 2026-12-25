// The Community Resource Tree as far as the member can see it: every token somebody has shared with
// them, with who holds it, and their own.
import { readAs, reachOf } from '../ai.ts';
import type { Engine } from '../engine.ts';
import { rootOf } from '../expression.ts';
import { agentByDid, headsOf } from '../network.ts';
import { SECTORS, tokensIn, treeOf, type Dat } from '../resource-tree.ts';
import { memberAgent } from './member.ts';
import { faceOf, type Face } from './people.ts';
import { amount } from './trace.ts';

export interface Leaf {
  /** What the trace is asked for. */
  subject: string;
  name: string;
  kind: Dat['kind'];
  amount?: string;
  /** Where its holder is in the list of holders. */
  holder: number;
  yours: boolean;
}

/** Records of who somebody is are theirs, and are not something the community can draw on. */
const HELD: Array<Dat['kind']> = ['product', 'service', 'time', 'skill', 'gathering'];

export function selectResources(engine: Engine) {
  const { network } = engine;
  const me = memberAgent(engine);
  const shared = new Set(
    readAs(engine, reachOf(engine, me.id, 'Personal'))
      .filter((link) => link.predicate === 'holds')
      .map((link) => link.target),
  );
  const tree = treeOf(
    headsOf<Dat>(network, 'dat').filter(
      (dat) => shared.has(rootOf(dat.address)) && HELD.includes(dat.data.kind),
    ),
  );

  const holders: Face[] = [];
  const at = new Map<string, number>();
  const holderOf = (did: string) => {
    const known = at.get(did);
    if (known !== undefined) return known;
    const id = agentByDid(network, did)!.id;
    at.set(did, holders.length);
    return holders.push(faceOf(engine, id)) - 1;
  };

  const sectors = tree.branches.map((sector, i) => {
    const leaves = tokensIn(sector).map((dat): Leaf => ({
      subject: `dat:${rootOf(dat.address).slice('dat://'.length)}`,
      name: dat.data.name,
      kind: dat.data.kind,
      amount: dat.data.quantity && amount(dat.data.quantity.hasNumericalValue, dat.data.quantity.hasUnit),
      holder: holderOf(dat.data.owner),
      yours: dat.data.owner === me.did,
    }));
    return { id: SECTORS[i], leaves };
  });
  return { sectors, holders, you: me.id };
}
