// Which card's trace is open. One panel serves every screen, so any card can open it by naming
// what it stands on.
import { createStore, useStore } from '../../lib/store.ts';

const open = createStore<string | null>(null);

export const openTrace = (subject: string) => open.set(subject);
export const closeTrace = () => open.set(null);
export const useTraceSubject = () => useStore(open);
