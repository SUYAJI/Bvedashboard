// One guided experience, loaded when it is opened.
import { lazy, Suspense } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { LESSONS, type LessonId } from './lessons.ts';
import './academy.css';

const PLAYERS: Record<LessonId, ReturnType<typeof lazy>> = {
  soup: lazy(() => import('./soup/Soup.tsx')),
  dna: lazy(() => import('./dna/FindRole.tsx')),
  dollar: lazy(() => import('./dollar/Dollar.tsx')),
  surplus: lazy(() => import('./surplus/Surplus.tsx')),
};

export default function LessonRoute() {
  const { id } = useParams();
  if (!id || !(id in LESSONS)) return <Navigate to="/learn" replace />;
  const Player = PLAYERS[id as LessonId];
  return (
    <Suspense fallback={<p className="bv-note">Loading</p>}>
      <Player />
    </Suspense>
  );
}
