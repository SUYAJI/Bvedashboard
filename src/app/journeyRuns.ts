// Runs shared by the listening session and the guided journey: one named
// draft against the panel's, on the same world with the same luck.

import type { World } from '../sim/types.ts';
import { currentRound, fundAvailable, panelDraft, membersDraft } from '../sim/fund.ts';
import { runFuture, type FutureResult } from '../sim/futures.ts';
import { explainFutureComparison, type Explanation } from '../sim/explain.ts';
import { preset } from '../sim/drafts.ts';

const cache = new Map<string, { a: FutureResult; b: FutureResult; explanation: Explanation }>();

export function compareForChapter(world: World, presetId: string, label: string, weeks: number) {
  const key = `${world.seed}:${world.week}:${presetId}:${weeks}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const r = currentRound(world);
  const f = fundAvailable(world);
  const panel = r ? panelDraft(world, r, f.spendable) : {};
  const members = r ? membersDraft(world, r, f.spendable) : panel;
  const draft = r ? preset(presetId, r.proposals, f.spendable, panel, members) : {};
  const a = runFuture(
    world,
    { id: 'panel', label: 'The panel’s draft', kind: 'panel', color: '#121416' },
    weeks,
  );
  const b = runFuture(
    world,
    { id: 'yours', label: `Your choice (${label.toLowerCase()})`, kind: 'draft', draft, color: '#1e5bd6' },
    weeks,
  );
  const out = { a, b, explanation: explainFutureComparison(world, b, a) };
  cache.set(key, out);
  return out;
}
