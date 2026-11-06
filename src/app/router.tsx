import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { Shell } from './Shell.tsx';
import { HomePage } from '../pages/Home.tsx';
import { ArrivePage } from '../pages/Arrive.tsx';
import { ProjectsPage, ProjectDetailPage } from '../pages/Projects.tsx';
import { ExchangePage } from '../pages/Exchange.tsx';
import { LearnPage, ModelPage } from '../pages/Learn.tsx';
import { YouPage } from '../pages/You.tsx';

const PortlandPage = lazy(() => import('../pages/Portland.tsx').then((m) => ({ default: m.PortlandPage })));
const Loading = () => <div className="py-10 text-ink-3">Loading…</div>;

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Shell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'arrive', element: <ArrivePage /> },
      { path: 'portland', element: <Suspense fallback={<Loading />}><PortlandPage /></Suspense> },
      { path: 'projects', element: <ProjectsPage /> },
      { path: 'projects/:id', element: <ProjectDetailPage /> },
      { path: 'exchange', element: <ExchangePage /> },
      { path: 'learn', element: <LearnPage /> },
      { path: 'learn/model', element: <ModelPage /> },
      { path: 'you', element: <YouPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
