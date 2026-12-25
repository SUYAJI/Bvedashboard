// Routes. Every screen is its own chunk, so the first one is not held up by the others.
import { Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { livePath } from '../features/learn/live.ts';
import { TraceHost } from '../features/trace/TraceHost.tsx';
import { BootGate } from '../show/BootGate.tsx';
import { OtherScreens } from './OtherScreens.tsx';
import { Blue, EpisodeRoute, Home, Learn, LessonRoute, Me, SeriesPage, Show } from './screens.ts';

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
      <OtherScreens />
    </Suspense>
  );
}
