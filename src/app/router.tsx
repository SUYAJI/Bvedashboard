import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { Shell } from './Shell.tsx';
import { HomePage, WelcomePage } from '../pages/Home.tsx';
import { ShowcasePage } from '../pages/Showcase.tsx';
import { ArrivePage } from '../pages/Arrive.tsx';
import { PlacesPage } from '../pages/Places.tsx';
import { PlacePage, ProjectRedirect } from '../pages/Place.tsx';
import { ExchangePage } from '../pages/Exchange.tsx';
import { LearnPage, ModelPage } from '../pages/Learn.tsx';
import { YouPage } from '../pages/You.tsx';
import { PersonPage } from '../pages/Person.tsx';
import { MatchPage } from '../pages/Match.tsx';
import { Night } from '../night/Night.tsx';

const PortlandPage = lazy(() => import('../pages/Portland.tsx').then((m) => ({ default: m.PortlandPage })));
const EconomyLayout = lazy(() => import('../pages/Economy.tsx').then((m) => ({ default: m.EconomyLayout })));
const EconomyOverview = lazy(() =>
  import('../pages/Economy.tsx').then((m) => ({ default: m.EconomyOverview })),
);
const FundPage = lazy(() => import('../pages/Economy.tsx').then((m) => ({ default: m.FundPage })));
const CreditsPage = lazy(() => import('../pages/Economy.tsx').then((m) => ({ default: m.CreditsPage })));
const PlacesEconomyPage = lazy(() =>
  import('../pages/Economy.tsx').then((m) => ({ default: m.PlacesEconomyPage })),
);
const FuturesPage = lazy(() => import('../pages/Futures.tsx').then((m) => ({ default: m.FuturesPage })));
const LessonPage = lazy(() => import('../pages/Lessons.tsx').then((m) => ({ default: m.LessonPage })));
const ListenIndex = lazy(() => import('../pages/Listen.tsx').then((m) => ({ default: m.ListenIndex })));
const ListenPage = lazy(() => import('../pages/Listen.tsx').then((m) => ({ default: m.ListenPage })));
const InsidePage = lazy(() => import('../pages/Inside.tsx').then((m) => ({ default: m.InsidePage })));
const DemoPage = lazy(() => import('../inside/Demo.tsx').then((m) => ({ default: m.Demo })));
const JourneyPage = lazy(() => import('../pages/Journey.tsx').then((m) => ({ default: m.JourneyPage })));
const Loading = () => <div className="py-10 text-ink-3">Loading&hellip;</div>;

export const router = createBrowserRouter([
  { path: '/', element: <Night /> },
  {
    element: <Shell />,
    children: [
      { path: 'sim', element: <HomePage /> },
      { path: 'welcome', element: <ShowcasePage /> },
      { path: 'welcome/old', element: <WelcomePage /> },
      { path: 'arrive', element: <ArrivePage /> },
      {
        path: 'portland',
        element: (
          <Suspense fallback={<Loading />}>
            <PortlandPage />
          </Suspense>
        ),
      },
      { path: 'places', element: <PlacesPage /> },
      { path: 'places/:id', element: <PlacePage /> },
      { path: 'projects', element: <Navigate to="/places" replace /> },
      { path: 'projects/:id', element: <ProjectRedirect /> },
      { path: 'people/:id', element: <PersonPage /> },
      {
        path: 'economy',
        element: (
          <Suspense fallback={<Loading />}>
            <EconomyLayout />
          </Suspense>
        ),
        children: [
          {
            index: true,
            element: (
              <Suspense fallback={<Loading />}>
                <EconomyOverview />
              </Suspense>
            ),
          },
          {
            path: 'fund',
            element: (
              <Suspense fallback={<Loading />}>
                <FundPage />
              </Suspense>
            ),
          },
          {
            path: 'futures',
            element: (
              <Suspense fallback={<Loading />}>
                <FuturesPage />
              </Suspense>
            ),
          },
          {
            path: 'credits',
            element: (
              <Suspense fallback={<Loading />}>
                <CreditsPage />
              </Suspense>
            ),
          },
          {
            path: 'places',
            element: (
              <Suspense fallback={<Loading />}>
                <PlacesEconomyPage />
              </Suspense>
            ),
          },
        ],
      },
      { path: 'exchange', element: <ExchangePage /> },
      { path: 'match', element: <MatchPage /> },
      { path: 'learn', element: <LearnPage /> },
      { path: 'learn/model', element: <ModelPage /> },
      {
        path: 'learn/:id',
        element: (
          <Suspense fallback={<Loading />}>
            <LessonPage />
          </Suspense>
        ),
      },
      { path: 'you', element: <YouPage /> },
      {
        path: 'inside',
        element: (
          <Suspense fallback={<Loading />}>
            <InsidePage />
          </Suspense>
        ),
      },
      {
        path: 'inside/demo',
        element: (
          <Suspense fallback={<Loading />}>
            <DemoPage />
          </Suspense>
        ),
      },
      {
        path: 'listen',
        element: (
          <Suspense fallback={<Loading />}>
            <ListenIndex />
          </Suspense>
        ),
      },
      {
        path: 'listen/:id',
        element: (
          <Suspense fallback={<Loading />}>
            <ListenPage />
          </Suspense>
        ),
      },
      { path: 'journey', element: <Navigate to="/journey/winter-round" replace /> },
      {
        path: 'journey/:id',
        element: (
          <Suspense fallback={<Loading />}>
            <JourneyPage />
          </Suspense>
        ),
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
