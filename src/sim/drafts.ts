// Allocation drafts for a fund round: the named strategies the futures lab,
// the listening session and the guided journey offer.

import type { FundProposal, Id } from './types.ts';

export type Lines = Record<Id, number>;

export function preset(
  kind: string,
  props: FundProposal[],
  spendable: number,
  panel: Lines,
  members: Lines = panel,
): Lines {
  if (kind === 'panel') return { ...panel };
  if (kind === 'members') return { ...members };
  if (kind === 'keep') return {};
  if (kind === 'even') {
    const total = props.reduce((s, p) => s + p.amount, 0);
    const k = Math.min(1, spendable / Math.max(1, total));
    return Object.fromEntries(props.map((p) => [p.id, Math.floor((p.amount * k) / 10) * 10]));
  }
  if (kind === 'essentials') {
    // Share the money evenly across essential requests (each capped at its ask),
    // so no single request swallows the round. Nothing else gets funded.
    const ess = props.filter((p) => p.essential);
    const out: Lines = {};
    let left = spendable;
    let open = ess.slice();
    while (left >= 10 && open.length) {
      const share = Math.max(10, Math.floor(left / open.length / 10) * 10);
      const next: FundProposal[] = [];
      for (const p of open) {
        const give = Math.min(share, p.amount - (out[p.id] ?? 0), left);
        if (give <= 0) continue;
        out[p.id] = (out[p.id] ?? 0) + give;
        left -= give;
        if (out[p.id] < p.amount) next.push(p);
      }
      open = next;
    }
    return out;
  }
  const rank = (p: FundProposal) => {
    if (kind === 'build')
      return p.kind === 'build' || p.kind === 'materials' ? 0 : p.kind === 'match' ? 5 : 10;
    if (kind === 'running')
      return p.kind === 'operate' || p.kind === 'repair' || p.kind === 'winter-food' ? 0 : 10;
    return 0;
  };
  const out: Lines = {};
  let left = spendable;
  for (const p of props.slice().sort((a, b) => rank(a) - rank(b) || a.amount - b.amount)) {
    if (rank(p) >= 10 || left <= 0) continue;
    const a = Math.min(p.amount, left);
    if (a >= Math.min(p.amount, 40)) {
      out[p.id] = a;
      left -= a;
    }
  }
  return out;
}

export function cleanLines(l: Lines): Lines {
  return Object.fromEntries(
    Object.entries(l)
      .filter(([, v]) => v > 0)
      .sort(([a], [b]) => a.localeCompare(b)),
  );
}

export const PRESETS: Array<{ id: string; label: string; what: string }> = [
  {
    id: 'panel',
    label: 'The panel’s draft',
    what: 'What seven members drawn by lot would do: most value to them per dollar.',
  },
  {
    id: 'essentials',
    label: 'Essentials first',
    what: 'Food, housing and care requests share the money evenly before anything else gets any.',
  },
  {
    id: 'running',
    label: 'Keep places running',
    what: 'Running costs, repairs and winter food. Nothing new is built.',
  },
  {
    id: 'build',
    label: 'Build for later',
    what: 'Finish stages and buy materials. Long-term over immediate.',
  },
  { id: 'even', label: 'A bit for everyone', what: 'Every request funded at the same share.' },
  { id: 'keep', label: 'Keep it all', what: 'Spend nothing this round. Everything carries to the next.' },
];
