// Derived measurements over the world. Nothing here mutates anything.

import type { World, Id } from './types.ts';

export interface NetworkNode {
  id: Id;
  label: string;
  kind: 'person' | 'org' | 'project' | 'you';
  neighborhoodId: Id;
  degree: number;
}
export interface NetworkEdge {
  source: Id;
  target: Id;
  weight: number;
  kind: 'commit' | 'exchange' | 'event' | 'vouch';
}

export function network(w: World): {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  components: number;
  redundancy: number;
} {
  const edgeMap = new Map<string, NetworkEdge>();
  const addEdge = (a: Id, b: Id, kind: NetworkEdge['kind'], wgt = 1) => {
    if (a === b) return;
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    const e = edgeMap.get(key);
    if (e) e.weight += wgt;
    else edgeMap.set(key, { source: a < b ? a : b, target: a < b ? b : a, weight: wgt, kind });
  };
  for (const c of w.commitments) if (c.status === 'active') addEdge(c.personId, c.projectId, 'commit', 1);
  for (const a of w.agreements)
    if (a.status !== 'canceled') addEdge(a.providerId, a.receiverId, 'exchange', 1);
  for (const v of w.vouches) if (v.week >= 0) addEdge(v.fromId, v.toId, 'vouch', 0.5);
  for (const ev of w.events)
    if (ev.week < w.week) {
      const host = ev.projectId ?? ev.hostId;
      for (const a of ev.attendees) addEdge(a, host, 'event', 0.5);
    }
  const degree = new Map<Id, number>();
  for (const e of edgeMap.values()) {
    degree.set(e.source, (degree.get(e.source) ?? 0) + 1);
    degree.set(e.target, (degree.get(e.target) ?? 0) + 1);
  }
  const nodes: NetworkNode[] = [];
  for (const p of w.people)
    if (degree.has(p.id))
      nodes.push({
        id: p.id,
        label: p.name,
        kind: p.isPlayer ? 'you' : 'person',
        neighborhoodId: p.neighborhoodId,
        degree: degree.get(p.id)!,
      });
  for (const o of w.orgs)
    if (degree.has(o.id))
      nodes.push({
        id: o.id,
        label: o.name,
        kind: 'org',
        neighborhoodId: o.neighborhoodId,
        degree: degree.get(o.id)!,
      });
  for (const pj of w.projects)
    if (degree.has(pj.id))
      nodes.push({
        id: pj.id,
        label: pj.name,
        kind: 'project',
        neighborhoodId: pj.neighborhoodId,
        degree: degree.get(pj.id)!,
      });
  const parent = new Map<Id, Id>();
  const find = (x: Id): Id => {
    let r = x;
    while (parent.get(r) !== r) r = parent.get(r)!;
    parent.set(x, r);
    return r;
  };
  for (const n of nodes) parent.set(n.id, n.id);
  for (const e of edgeMap.values()) {
    if (!parent.has(e.source) || !parent.has(e.target)) continue;
    const a = find(e.source),
      b = find(e.target);
    if (a !== b) parent.set(a, b);
  }
  const roots = new Set(nodes.map((n) => find(n.id)));
  const reqs = w.projects
    .flatMap((p) => [...p.phases.flatMap((ph) => ph.requirements), ...p.operation.crew])
    .filter((r) => r.kind === 'crew' && r.contributors.length > 0);
  const redundancy = reqs.length
    ? Math.round((reqs.reduce((s, r) => s + r.contributors.length, 0) / reqs.length) * 10) / 10
    : 0;
  return { nodes, edges: [...edgeMap.values()], components: roots.size, redundancy };
}

export interface Circulation {
  weekValue: number;
  weekRetained: number;
  totalValue: number;
  totalRetained: number;
  hoursThisWeek: number;
  hoursTotal: number;
  yourValue: number;
  yourHours: number;
  byKind: Record<string, number>;
  series: Array<{ week: number; value: number; retained: number }>;
}

const COUNTED = new Set([
  'time-to-project',
  'item-to-project',
  'money-to-project',
  'skill-swap',
  'item-gift',
  'local-purchase',
  'space-share',
  'pool-deposit',
]);

export function circulation(w: World, youId?: Id): Circulation {
  const out: Circulation = {
    weekValue: 0,
    weekRetained: 0,
    totalValue: 0,
    totalRetained: 0,
    hoursThisWeek: 0,
    hoursTotal: 0,
    yourValue: 0,
    yourHours: 0,
    byKind: {},
    series: [],
  };
  const byWeek = new Map<number, { value: number; retained: number }>();
  for (const x of w.ledger) {
    if (!COUNTED.has(x.kind)) continue;
    const retained = x.estValue * x.localRetention;
    out.totalValue += x.estValue;
    out.totalRetained += retained;
    out.byKind[x.kind] = (out.byKind[x.kind] ?? 0) + x.estValue;
    const isHours = x.unit === 'hours' || x.unit === 'hours/week';
    if (isHours) out.hoursTotal += x.amount;
    if (x.week === w.week) {
      out.weekValue += x.estValue;
      out.weekRetained += retained;
      if (isHours) out.hoursThisWeek += x.amount;
    }
    if (youId && x.fromId === youId) {
      out.yourValue += x.estValue;
      if (isHours) out.yourHours += x.amount;
    }
    const s = byWeek.get(x.week) ?? { value: 0, retained: 0 };
    s.value += x.estValue;
    s.retained += retained;
    byWeek.set(x.week, s);
  }
  for (let wk = 0; wk <= w.week; wk++) {
    const s = byWeek.get(wk) ?? { value: 0, retained: 0 };
    out.series.push({ week: wk, value: Math.round(s.value), retained: Math.round(s.retained) });
  }
  for (const k of ['weekValue', 'weekRetained', 'totalValue', 'totalRetained', 'yourValue'] as const)
    out[k] = Math.round(out[k]);
  return out;
}
