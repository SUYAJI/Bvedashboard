// Routes. The show (home, Studio, Academy, how it is made) is the front door. The simulator is the older
// module behind it. Every page is its own chunk, so the front door does not load the simulator.
import { lazy, Suspense, type ComponentType } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { BootGate } from '../show/BootGate.tsx';
import { Show } from '../show/Show.tsx';

const Loading = () => <div className="py-10 text-ink-3">Loading&hellip;</div>;

/** A route element that loads its component on first visit. */
function page<M>(load: () => Promise<M>, pick: (m: M) => ComponentType) {
  const Component = lazy(() => load().then((m) => ({ default: pick(m) })));
  return (
    <Suspense fallback={<Loading />}>
      <Component />
    </Suspense>
  );
}

const academy = () => import('../features/academy/Academy.tsx');
const economy = () => import('../pages/Economy.tsx');
const learn = () => import('../pages/Learn.tsx');
const listen = () => import('../pages/Listen.tsx');
const place = () => import('../pages/Place.tsx');
const simHome = () => import('../pages/Home.tsx');

export const router = createBrowserRouter([
  {
    // Home and the Academy episode are on the new identity and fill the screen, outside the rail.
    path: '/',
    element: (
      <BootGate>
        {page(
          () => import('../features/home/Home.tsx'),
          (m) => m.default,
        )}
      </BootGate>
    ),
  },
  {
    path: '/studio',
    element: page(
      () => import('../features/studio/Studio.tsx'),
      (m) => m.default,
    ),
  },
  {
    element: <Show />,
    children: [
      {
        path: 'blue',
        element: page(
          () => import('../features/blue/Blue.tsx'),
          (m) => m.default,
        ),
      },
      { path: 'academy', element: page(academy, (m) => m.default) },
      { path: 'academy/:id', element: page(academy, (m) => m.LessonRoute) },
      {
        path: 'how',
        element: page(
          () => import('../features/how/How.tsx'),
          (m) => m.default,
        ),
      },
    ],
  },
  {
    element: page(
      () => import('./Shell.tsx'),
      (m) => m.Shell,
    ),
    children: [
      { path: 'sim', element: page(simHome, (m) => m.HomePage) },
      {
        path: 'welcome',
        element: page(
          () => import('../pages/Showcase.tsx'),
          (m) => m.ShowcasePage,
        ),
      },
      { path: 'welcome/old', element: page(simHome, (m) => m.WelcomePage) },
      {
        path: 'arrive',
        element: page(
          () => import('../pages/Arrive.tsx'),
          (m) => m.ArrivePage,
        ),
      },
      {
        path: 'portland',
        element: page(
          () => import('../pages/Portland.tsx'),
          (m) => m.PortlandPage,
        ),
      },
      {
        path: 'places',
        element: page(
          () => import('../pages/Places.tsx'),
          (m) => m.PlacesPage,
        ),
      },
      { path: 'places/:id', element: page(place, (m) => m.PlacePage) },
      { path: 'projects', element: <Navigate to="/places" replace /> },
      { path: 'projects/:id', element: page(place, (m) => m.ProjectRedirect) },
      {
        path: 'people/:id',
        element: page(
          () => import('../pages/Person.tsx'),
          (m) => m.PersonPage,
        ),
      },
      {
        path: 'economy',
        element: page(economy, (m) => m.EconomyLayout),
        children: [
          { index: true, element: page(economy, (m) => m.EconomyOverview) },
          { path: 'fund', element: page(economy, (m) => m.FundPage) },
          {
            path: 'futures',
            element: page(
              () => import('../pages/Futures.tsx'),
              (m) => m.FuturesPage,
            ),
          },
          { path: 'credits', element: page(economy, (m) => m.CreditsPage) },
          { path: 'places', element: page(economy, (m) => m.PlacesEconomyPage) },
        ],
      },
      {
        path: 'exchange',
        element: page(
          () => import('../pages/Exchange.tsx'),
          (m) => m.ExchangePage,
        ),
      },
      {
        path: 'match',
        element: page(
          () => import('../pages/Match.tsx'),
          (m) => m.MatchPage,
        ),
      },
      { path: 'learn', element: page(learn, (m) => m.LearnPage) },
      { path: 'learn/model', element: page(learn, (m) => m.ModelPage) },
      {
        path: 'learn/:id',
        element: page(
          () => import('../pages/Lessons.tsx'),
          (m) => m.LessonPage,
        ),
      },
      {
        path: 'you',
        element: page(
          () => import('../pages/You.tsx'),
          (m) => m.YouPage,
        ),
      },
      {
        path: 'inside',
        element: page(
          () => import('../pages/Inside.tsx'),
          (m) => m.InsidePage,
        ),
      },
      {
        path: 'inside/demo',
        element: page(
          () => import('../inside/Demo.tsx'),
          (m) => m.Demo,
        ),
      },
      { path: 'listen', element: page(listen, (m) => m.ListenIndex) },
      { path: 'listen/:id', element: page(listen, (m) => m.ListenPage) },
      { path: 'journey', element: <Navigate to="/journey/winter-round" replace /> },
      {
        path: 'journey/:id',
        element: page(
          () => import('../pages/Journey.tsx'),
          (m) => m.JourneyPage,
        ),
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
