// One run of the flow, drawn as six steps. Signed steps are lit, the step being signed pulses.
import { FLOW_STEPS } from './flow.ts';
import './flow.css';

export function FlowTrack({ done, signing = false }: { done: number; signing?: boolean }) {
  return (
    <ol className="flow" aria-label={`Flow: ${FLOW_STEPS[Math.max(0, done)]} signed`}>
      {FLOW_STEPS.map((step, i) => (
        <li
          key={step}
          className={i <= done ? 'is-done' : signing && i === done + 1 ? 'is-signing' : ''}
          aria-current={i === done ? 'step' : undefined}
        >
          <i />
          {step}
        </li>
      ))}
    </ol>
  );
}
