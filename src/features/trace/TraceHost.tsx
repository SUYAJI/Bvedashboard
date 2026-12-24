// Mounted once for the whole app. The panel and its styles load the first time a card is opened.
import { lazy, Suspense } from 'react';
import { useTraceSubject } from './store.ts';

const TracePanel = lazy(() => import('./TracePanel.tsx'));

export function TraceHost() {
  const subject = useTraceSubject();
  if (!subject) return null;
  return (
    <Suspense fallback={null}>
      <TracePanel subject={subject} />
    </Suspense>
  );
}
