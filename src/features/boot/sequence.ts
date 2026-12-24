// What the boot sequence brings up, in order. Each step names the AD4M layer it belongs to, so the
// four lights on the boot screen come on as their layer connects. What each step reports is read
// from the engine, which is starting while the sequence plays.
import type { View } from '../../show/live.ts';
import { SOCIAL_DNA, shortDid, type Layer } from '../adam/agent.ts';

export interface BootStep {
  layer: Layer;
  label: string;
  detail: string;
  /** Milliseconds after the boot starts. */
  at: number;
}

const count = (n: number) => n.toLocaleString('en-US');

export function bootSteps(view: View | null): BootStep[] {
  const pod = view?.spaces[0];
  return [
    {
      layer: 'Agent',
      label: 'Waking your agent',
      detail: view
        ? `${shortDid(view.member.did)} · ${view.signed ? 'key log verified' : 'unsigned in this browser'}`
        : '',
      at: 500,
    },
    {
      layer: 'Perspective',
      label: 'Opening your perspective',
      detail: view ? `${count(view.member.links)} links · ${view.languages} languages` : '',
      at: 1500,
    },
    {
      layer: 'Neighbourhood',
      label: `Joining ${pod?.name ?? 'your pod'}`,
      detail: pod ? `${pod.peers} of ${pod.of} peers in sync` : '',
      at: 2550,
    },
    {
      layer: 'Neighbourhood',
      label: 'Loading social DNA',
      detail: `${SOCIAL_DNA.name} · ${SOCIAL_DNA.signals.join(' / ').toLowerCase()}`,
      at: 3500,
    },
    {
      layer: 'Blue',
      label: 'Blue is ready',
      detail: view ? `${view.waiting.length} waiting for you` : '',
      at: 4500,
    },
  ];
}

export const BOOT_LENGTH = 5400;
