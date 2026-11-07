import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { Shell } from './Shell.tsx';
import { HomePage } from '../pages/Home.tsx';
import { ArrivePage } from '../pages/Arrive.tsx';
import { PlacesPage } from '../pages/Places.tsx';
import { PlacePage, ProjectRedirect } from '../pages/Place.tsx';
import { ExchangePage } from '../pages/Exchange.tsx';
import { LearnPage, ModelPage } from '../pages/Learn.tsx';
import { YouPage } from '../pages/You.tsx';
import { PersonPage } from '../pages/Person.tsx';

const PortlandPage = lazy(() => import('../pages/Portland.tsx').then((m) => ({ default: m.PortlandPage })));
const Loading = () => <div className="py-10 text-ink-3">Loading&hellip;</div>;

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Shell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'arrive', element: <ArrivePage /> },
      { path: 'portland', element: <Suspense fallback={<Loading />}><PortlandPage /></Suspense> },
      { path: 'places', element: <PlacesPage /> },
      { path: 'places/:id', element: <PlacePage /> },
      { path: 'projects', element: <Navigate to="/places" replace /> },
      { path: 'projects/:id', element: <ProjectRedirect /> },
      { path: 'people/:id', element: <PersonPage /> },
      { path: 'exchange', element: <ExchangePage /> },
      { path: 'learn', element: <LearnPage /> },
      { path: 'learn/model', element: <ModelPage /> },
      { path: 'you', element: <YouPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
