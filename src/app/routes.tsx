// Routes. Every screen is its own chunk, so opening one does not load the others.
import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { TraceHost } from '../features/trace/TraceHost.tsx';
import { BootGate } from '../show/BootGate.tsx';

const Home = lazy(() => import('../features/home/Home.tsx'));
const Studio = lazy(() => import('../features/studio/Studio.tsx'));
const Academy = lazy(() => import('../features/academy/Academy.tsx'));
const LessonRoute = lazy(() =>
  import('../features/academy/Academy.tsx').then((m) => ({ default: m.LessonRoute })),
);
const Blue = lazy(() => import('../features/blue/Blue.tsx'));
const Me = lazy(() => import('../features/me/Me.tsx'));
const Show = lazy(() => import('../show/Show.tsx').then((m) => ({ default: m.Show })));

export function AppRoutes() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route
          index
          element={
            <BootGate>
              <Home />
            </BootGate>
          }
        />
        <Route path="studio" element={<Studio />} />
        <Route path="academy" element={<Academy />} />
        <Route path="blue" element={<Blue />} />
        <Route path="me" element={<Me />} />
        {/* The lessons still sit in the earlier frame with the side rail. */}
        <Route element={<Show />}>
          <Route path="academy/:id" element={<LessonRoute />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <TraceHost />
    </Suspense>
  );
}
