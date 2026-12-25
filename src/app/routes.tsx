// Routes. Every screen is its own chunk, so the first one is not held up by the others.
import { Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { livePath } from '../features/learn/live.ts';
import { playPath, type PlayId } from '../features/play/catalog.ts';
import { TraceHost } from '../features/trace/TraceHost.tsx';
import { BootGate } from '../show/BootGate.tsx';
import { Caught } from './Caught.tsx';
import { OtherScreens } from './OtherScreens.tsx';
import {
  Blue,
  Connections,
  Console,
  Creator,
  EpisodeRoute,
  Focus,
  Home,
  Learn,
  Market,
  Me,
  Networks,
  Person,
  Play,
  PlayRoute,
  Project,
  Projects,
  Resources,
  SeriesPage,
} from './screens.ts';

/** The four lessons that became experiences, and which one each of them became. */
const MOVED: Record<string, PlayId> = {
  soup: 'cooperation-builder',
  dollar: 'local-economy',
  dna: 'blueprint-dna',
  surplus: 'value-distribution',
};

/** Sends an old address to its new one, keeping whatever followed the question mark. */
function Moved({ to }: { to: string }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}

export function AppRoutes() {
  const { pathname } = useLocation();
  return (
    <Caught at={pathname}>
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
          <Route path="learn/play" element={<Play />} />
          <Route path="learn/play/:id" element={<PlayRoute />} />
          <Route path="learn/:series" element={<SeriesPage />} />
          <Route path="learn/:series/:episode" element={<EpisodeRoute />} />
          {/* The addresses these screens had before Learn. */}
          <Route path="academy" element={<Moved to="/learn" />} />
          {Object.entries(MOVED).map(([lesson, id]) => (
            <Route key={lesson} path={`academy/${lesson}`} element={<Moved to={playPath(id)} />} />
          ))}
          <Route path="academy/*" element={<Moved to="/learn/play" />} />
          <Route path="studio" element={<Moved to={livePath} />} />
          <Route path="connections" element={<Connections />} />
          <Route path="people/:id" element={<Person />} />
          <Route path="networks" element={<Networks />} />
          <Route path="create" element={<Creator />} />
          <Route path="resources" element={<Resources />} />
          <Route path="projects" element={<Projects />} />
          <Route path="projects/:id" element={<Project />} />
          <Route path="market" element={<Market />} />
          <Route path="focus" element={<Focus />} />
          <Route path="console/*" element={<Console />} />
          <Route path="blue" element={<Blue />} />
          <Route path="me" element={<Me />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <TraceHost />
        <OtherScreens />
      </Suspense>
    </Caught>
  );
}
