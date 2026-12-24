import { describe, expect, it } from 'vitest';
import { FLOW_STEPS, advance, isComplete, receipt, type FlowRun } from './flow.ts';

describe('a flow run', () => {
  const start: FlowRun = { done: -1, notes: {} };

  it('moves forward and keeps a note for each signed step', () => {
    const agreed = advance(advance(start, 'Offer'), 'Agreement', 'Signed by you and Imani');
    expect(agreed.done).toBe(FLOW_STEPS.indexOf('Agreement'));
    expect(agreed.notes.Agreement).toBe('Signed by you and Imani');
    expect(isComplete(agreed)).toBe(false);
  });

  it('never moves backward', () => {
    const done = advance(start, 'Evidence');
    expect(advance(done, 'Request')).toBe(done);
    expect(isComplete(done)).toBe(true);
  });

  it('gives the same receipt for the same run', () => {
    expect(receipt('shift')).toBe(receipt('shift'));
    expect(receipt('shift')).toMatch(/^DDAT \d{4}$/);
    expect(receipt('shift')).not.toBe(receipt('match'));
  });
});
