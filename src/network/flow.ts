// The safe execution chain from the Personal OS document, modelled as an AD4M flow: a shared thing
// moves through fixed states, each step is signed, and the run ends in a receipt.
export const FLOW_STEPS = ['Intent', 'Request', 'Offer', 'Agreement', 'Task', 'Evidence'] as const;
export type FlowStep = (typeof FLOW_STEPS)[number];

export interface FlowRun {
  /** Index of the last completed step, or -1 when nothing is done. */
  done: number;
  /** One short line of proof per completed step. */
  notes: Partial<Record<FlowStep, string>>;
}

export const stepIndex = (step: FlowStep) => FLOW_STEPS.indexOf(step);

export function advance(run: FlowRun, to: FlowStep, note?: string): FlowRun {
  const i = stepIndex(to);
  if (i <= run.done) return run;
  return { done: i, notes: note ? { ...run.notes, [to]: note } : run.notes };
}

export const isComplete = (run: FlowRun) => run.done >= FLOW_STEPS.length - 1;

/** A stable short receipt number for a finished run, derived from its id. */
export function receipt(id: string): string {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return `DDAT ${String(((h >>> 0) % 9000) + 1000)}`;
}
