// Routes. Every screen is its own chunk, so opening one does not load the others.
import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { livePath } from '../features/learn/live.ts';
import { TraceHost } from '../features/trace/TraceHost.tsx';
import { BootGate } from '../show/BootGate.tsx';

const Home = lazy(() => import('../features/home/Home.tsx'));
const Learn = lazy(() => import('../features/learn/Learn.tsx'));
const SeriesPage = lazy(() => import('../features/learn/SeriesPage.tsx'));
const EpisodeRoute = lazy(() => import('../features/learn/EpisodeRoute.tsx'));
const LessonRoute = lazy(() => import('../features/academy/LessonRoute.tsx'));
const Blue = lazy(() => import('../features/blue/Blue.tsx'));
const Me = lazy(() => import('../features/me/Me.tsx'));
const Show = lazy(() => import('../show/Show.tsx').then((m) => ({ default: m.Show })));

/** Sends an old address to its new one, keeping whatever followed the question mark. */
function Moved({ to }: { to: string }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}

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
        <Route path="learn" element={<Learn />} />
        <Route path="learn/:series" element={<SeriesPage />} />
        <Route path="learn/:series/:episode" element={<EpisodeRoute />} />
        {/* The addresses these screens had before Learn. */}
        <Route path="academy" element={<Moved to="/learn" />} />
        <Route path="studio" element={<Moved to={livePath} />} />
        <Route path="blue" element={<Blue />} />
        <Route path="me" element={<Me />} />
        {/* The guided experiences still sit in the earlier frame with the side rail. */}
        <Route element={<Show />}>
          <Route path="academy/:id" element={<LessonRoute />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <TraceHost />
    </Suspense>
  );
}
