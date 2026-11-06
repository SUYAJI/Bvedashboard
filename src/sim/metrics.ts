// Derived measurements over the world. Nothing here mutates anything.

import type { World, Id, Category } from './types.ts';
import { readiness } from './world/generate.ts';

export interface NeighborhoodStats {
  id: Id;
  name: string;
  people: number;
  participating: number;
  participation: number; // 0..1
  openNeeds: number;
  metNeeds: number;
  openOffers: number;
  projects: number;
  activeProjects: number;
  meanReadiness: number;
  cooperation: number; // 0..1 composite
  needsByCategory: Partial<Record<Category, number>>;
}

export function neighborhoodStats(w: World): NeighborhoodStats[] {
  return w.neighborhoods.map((n) => {
    const people = w.people.filter((p) => p.neighborhoodId === n.id);
    const participating = people.filter((p) => w.commitments.some((c) => c.personId === p.id && c.status === 'active') || w.events.some((e) => e.attendees.includes(p.id) && e.week >= w.week - 3 && e.week <= w.week)).length;
    const needs = w.postings.filter((p) => p.kind === 'need' && p.neighborhoodId === n.id);
    const openNeeds = needs.filter((p) => p.status === 'open');
    const metNeeds = needs.filter((p) => p.status !== 'open');
    const offers = w.postings.filter((p) => p.kind === 'offer' && p.neighborhoodId === n.id && p.status === 'open');
    const projects = w.projects.filter((p) => p.neighborhoodId === n.id);
    const active = projects.filter((p) => p.stage === 'active' || p.stage === 'delivered');
    const meanReadiness = projects.length ? projects.reduce((s, p) => s + readiness(p), 0) / projects.length : 0;
    const participation = people.length ? participating / people.length : 0;
    const needsMet = needs.length ? metNeeds.length / needs.length : 0.5;
    const cooperation = Math.round((participation * 0.4 + meanReadiness * 0.4 + needsMet * 0.2) * 100) / 100;
    const needsByCategory: Partial<Record<Category, number>> = {};
    for (const nd of openNeeds) needsByCategory[nd.category] = (needsByCategory[nd.category] ?? 0) + 1;
    return { id: n.id, name: n.name, people: people.length, participating, participation, openNeeds: openNeeds.length, metNeeds: metNeeds.length, openOffers: offers.length, projects: projects.length, activeProjects: active.length, meanReadiness, cooperation, needsByCategory };
  });
}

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
  kind: 'commit' | 'exchange' | 'event';
}

export function network(w: World): { nodes: NetworkNode[]; edges: NetworkEdge[]; components: number; redundancy: number } {
  const edgeMap = new Map<string, NetworkEdge>();
  const addEdge = (a: Id, b: Id, kind: NetworkEdge['kind'], wgt = 1) => {
    if (a === b) return;
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    const e = edgeMap.get(key);
    if (e) e.weight += wgt;
    else edgeMap.set(key, { source: a < b ? a : b, target: a < b ? b : a, weight: wgt, kind });
  };
  for (const c of w.commitments) if (c.status === 'active') addEdge(c.personId, c.projectId, 'commit', 1);
  for (const x of w.ledger) if (x.kind !== 'project-output' && x.kind !== 'time-to-project') addEdge(x.fromId, x.toId, 'exchange', 1);
  for (const ev of w.events) if (ev.week < w.week) {
    const host = ev.projectId ?? ev.hostId;
    for (const a of ev.attendees) addEdge(a, host, 'event', 0.5);
  }
  const touched = new Set<Id>();
  for (const e of edgeMap.values()) { touched.add(e.source); touched.add(e.target); }
  const nodes: NetworkNode[] = [];
  const degree = new Map<Id, number>();
  for (const e of edgeMap.values()) { degree.set(e.source, (degree.get(e.source) ?? 0) + 1); degree.set(e.target, (degree.get(e.target) ?? 0) + 1); }
  for (const p of w.people) if (touched.has(p.id)) nodes.push({ id: p.id, label: p.name, kind: p.isPlayer ? 'you' : 'person', neighborhoodId: p.neighborhoodId, degree: degree.get(p.id) ?? 0 });
  for (const o of w.orgs) if (touched.has(o.id)) nodes.push({ id: o.id, label: o.name, kind: 'org', neighborhoodId: o.neighborhoodId, degree: degree.get(o.id) ?? 0 });
  for (const pj of w.projects) if (touched.has(pj.id)) nodes.push({ id: pj.id, label: pj.name, kind: 'project', neighborhoodId: pj.neighborhoodId, degree: degree.get(pj.id) ?? 0 });
  // Connected components via union-find.
  const parent = new Map<Id, Id>();
  const find = (x: Id): Id => { let r = x; while (parent.get(r) !== undefined && parent.get(r) !== r) r = parent.get(r)!; parent.set(x, r); return r; };
  for (const n of nodes) parent.set(n.id, n.id);
  for (const e of edgeMap.values()) { const a = find(e.source), b = find(e.target); if (a !== b) parent.set(a, b); }
  const roots = new Set(nodes.map((n) => find(n.id)));
  // Redundancy: average distinct contributors per requirement that has any.
  const reqs = w.projects.flatMap((p) => p.requirements).filter((r) => r.contributors.length > 0);
  const redundancy = reqs.length ? Math.round((reqs.reduce((s, r) => s + r.contributors.length, 0) / reqs.length) * 10) / 10 : 0;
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

export function circulation(w: World, youId?: Id): Circulation {
  const out: Circulation = { weekValue: 0, weekRetained: 0, totalValue: 0, totalRetained: 0, hoursThisWeek: 0, hoursTotal: 0, yourValue: 0, yourHours: 0, byKind: {}, series: [] };
  const byWeek = new Map<number, { value: number; retained: number }>();
  for (const x of w.ledger) {
    if (x.kind === 'project-output') continue;
    const retained = x.estValue * x.localRetention;
    out.totalValue += x.estValue;
    out.totalRetained += retained;
    out.byKind[x.kind] = (out.byKind[x.kind] ?? 0) + x.estValue;
    const isHours = x.unit === 'hours' || x.unit === 'hours/week';
    if (isHours) out.hoursTotal += x.amount;
    if (x.week === w.week) { out.weekValue += x.estValue; out.weekRetained += retained; if (isHours) out.hoursThisWeek += x.amount; }
    if (youId && x.fromId === youId) { out.yourValue += x.estValue; if (isHours) out.yourHours += x.amount; }
    const s = byWeek.get(x.week) ?? { value: 0, retained: 0 };
    s.value += x.estValue; s.retained += retained; byWeek.set(x.week, s);
  }
  for (let wk = 0; wk <= w.week; wk++) { const s = byWeek.get(wk) ?? { value: 0, retained: 0 }; out.series.push({ week: wk, value: Math.round(s.value), retained: Math.round(s.retained) }); }
  for (const k of ['weekValue', 'weekRetained', 'totalValue', 'totalRetained', 'yourValue'] as const) out[k] = Math.round(out[k]);
  return out;
}

export function projectOutputs(w: World): Array<{ projectId: Id; name: string; label: string; total: number; unit: string }> {
  return w.projects.filter((p) => p.producedTotal > 0).map((p) => ({ projectId: p.id, name: p.name, label: p.output.label, total: p.producedTotal, unit: p.output.unit }));
}

export function cityCooperation(w: World): number {
  const s = neighborhoodStats(w);
  return s.length ? Math.round((s.reduce((a, b) => a + b.cooperation, 0) / s.length) * 100) / 100 : 0;
}
