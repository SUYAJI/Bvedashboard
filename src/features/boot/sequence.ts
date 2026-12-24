// What the boot sequence brings up, in order. Each step names the AD4M layer it belongs to, so the
// four lights on the boot screen come on as their layer connects.
import { AGENT, NEIGHBOURHOODS, SOCIAL_DNA, shortDid, type Layer } from '../adam/agent.ts';

export interface BootStep {
  layer: Layer;
  label: string;
  detail: string;
  /** Milliseconds after the boot starts. */
  at: number;
}

const pod = NEIGHBOURHOODS[0];

export const BOOT_STEPS: BootStep[] = [
  { layer: 'Agent', label: 'Waking your agent', detail: `${shortDid()} · key log verified`, at: 500 },
  {
    layer: 'Perspective',
    label: 'Opening your perspective',
    detail: `${AGENT.baseLinks.toLocaleString('en-US')} links · ${AGENT.languages} languages`,
    at: 1500,
  },
  {
    layer: 'Neighbourhood',
    label: `Joining ${pod.name}`,
    detail: `${pod.peers} of ${pod.of} peers in sync`,
    at: 2550,
  },
  {
    layer: 'Neighbourhood',
    label: 'Loading social DNA',
    detail: `${SOCIAL_DNA.name} · ${SOCIAL_DNA.signals.join(' / ').toLowerCase()}`,
    at: 3500,
  },
  { layer: 'Blue', label: 'Blue is ready', detail: 'Orchestrator online', at: 4500 },
];

export const BOOT_LENGTH = 5400;
