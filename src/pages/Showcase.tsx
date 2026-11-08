// The public introduction: what Blue Voice simulates, the flagship
// demonstration, and the doors into the deeper tools.
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { scenarioWorld, SCENARIOS } from '../sim/scenarios.ts';
import { fundAvailable } from '../sim/fund.ts';
import { weekLabel } from '../sim/calendar.ts';
import { Demo } from '../inside/Demo.tsx';
import { Atlas } from '../app/Atlas.tsx';
import { Orb } from '../app/ui.tsx';
import { BasisTag } from '../app/econ-ui.tsx';
import { MigrationNotice } from './Home.tsx';

export function ShowcasePage() {
  const w = useMemo(() => scenarioWorld(SCENARIOS[0].id)!, []);
  const snap = w.history[w.history.length - 1];
  const running = w.projects.filter((p) => p.stage === 'operating').length;
  const building = w.projects.filter((p) => p.stage === 'building').length;
  const fund = fundAvailable(w);
  const hours = Math.round(Object.entries(w.links[w.week] ?? {}).filter(([k]) => k.startsWith('hours|')).reduce((s, [, v]) => s + v, 0));

  return (
    <div className="max-w-[78rem]">
      <MigrationNotice />
      {/* Hero */}
      <section className="grid gap-8 py-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-center">
        <div>
          <div className="eyebrow">Blue Voice · CACOON · a simulated cooperative network</div>
          <h1 className="display-xl mt-3">A community economy you can run, change, and take apart.</h1>
          <p className="lede mt-5 max-w-[58ch]">
            Blue Voice is a working model of how a neighbourhood network could pool what people have, fund what they need, and keep places like an Open Kitchen or a shared house running. Set in an invented Portland, it is simulated week by week by a small program you can read. Nothing here is a chart drawn by hand.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a href="#try" className="btn-primary">Try the model</a>
            <Link to="/inside" className="btn-secondary">Inside the simulation</Link>
            <Link to="/arrive" className="btn-quiet">Arrive in Portland</Link>
          </div>
          <dl className="mt-9 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            {[
              [w.people.length, 'neighbours'],
              [`${running} + ${building}`, 'places running, being built'],
              [hours, 'hours given this week'],
              [`$${fund.balance.toLocaleString()}`, 'in the Cooperation Fund'],
            ].map(([v, l]) => (
              <div key={String(l)}>
                <dt className="num text-[1.7rem] font-semibold leading-none">{v}</dt>
                <dd className="mt-1 text-[0.86rem] leading-tight text-ink-2">{l}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[0.82rem] text-ink-3">The scenario world, week {w.week + 1}, {weekLabel(w.week)}. <BasisTag k="measured" /> People, places and money are all simulated.</p>
        </div>
        <div className="panel overflow-hidden p-2 sm:p-3">
          <Atlas w={w} layer="coop" snap={snap} compact />
          <div className="flex items-center justify-between px-2 pb-1 pt-2 text-[0.82rem] text-ink-3">
            <span>Twelve neighbourhoods coloured by the cooperation indicator, week {w.week + 1}</span>
            <Link to="/portland" className="text-blue underline">Open the map</Link>
          </div>
        </div>
      </section>

      {/* What it is */}
      <section className="mt-12 grid gap-4 md:grid-cols-3">
        {[
          { t: 'Places that need real inputs', p: 'A kitchen needs cooks, produce, a sound building and paid bills. Each week it runs at whichever of those is scarcest. More of anything else does not help until that one is covered.' },
          { t: 'Four things counted, never added', p: 'Hours, goods, simulated dollars and Community Credits are kept apart. Dollars and credits sit in double-entry accounts that sum to zero every week; goods are audited.' },
          { t: 'Institutions you can switch off', p: 'A Storehouse that pools and buys together, a fund that members allocate monthly, and credits earned an hour for an hour. Run the same weeks without one and see what it was doing.' },
        ].map((c) => (
          <div key={c.t} className="panel p-5">
            <h3>{c.t}</h3>
            <p className="mt-2 text-[0.95rem] text-ink-2">{c.p}</p>
          </div>
        ))}
      </section>

      {/* Flagship demo */}
      <section id="try" className="mt-16 scroll-mt-20">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-5">
          <div>
            <div className="eyebrow">Try the model · six steps, about four minutes</div>
            <h2 className="mt-2 !text-[2rem]">{SCENARIOS[0].title}</h2>
            <p className="mt-2 max-w-[62ch] text-ink-2">{SCENARIOS[0].question}</p>
          </div>
          <div className="flex items-center gap-3 text-[0.9rem] text-ink-2">
            <Orb size={30} />
            <span>Blue explains each step from the simulation’s own records.</span>
          </div>
        </div>
        <Demo embedded />
      </section>

      {/* Go deeper */}
      <section className="mt-16 border-t border-rule pt-10">
        <h2>Go deeper</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { to: '/inside', t: 'Inside the simulation', p: 'The architecture, the rules as written in the code, a traced week you can change, and what the model cannot establish.' },
            { to: '/arrive', t: 'Arrive and take part', p: 'Tell Blue your hours, skills and neighbourhood. Join a crew, give things, post needs, and watch your own world for as long as you like.' },
            { to: '/economy/futures', t: 'The futures lab', p: 'Build any allocation, run up to five futures 8 to 24 weeks ahead, and put a draft to the members of a real round.' },
            { to: '/listen/winter-round', t: 'Listening session', p: 'A cook, a steward and a builder argue the winter round. Every figure they say is read from the scenario.' },
            { to: '/learn', t: 'Lessons', p: 'Six short playable lessons: the scarcest input, hours that come back, pooling, a fund round, why credits fade, three kinds of short.' },
            { to: '/portland', t: 'Portland, week by week', p: 'Neighbourhood areas, flows between them, and a history slider for every indicator.' },
          ].map((c) => (
            <Link key={c.to} to={c.to} className="obj block p-4 no-underline transition-colors hover:border-ink/40">
              <div className="font-display text-[1.05rem] font-semibold text-ink">{c.t}</div>
              <p className="mt-1 text-[0.92rem] text-ink-2">{c.p}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Provenance */}
      <section className="mt-14 border-t border-rule py-8 text-[0.92rem] text-ink-2">
        <p className="max-w-[72ch]">
          Blue Voice Enterprises and the CACOON concept are Michkael Baker’s, from a 2018 brief for a community platform with a guide called Blue. This simulation is a 2026 design proposal by Sky Fuzell Casey that gives that idea a working, inspectable form. HAUS, the idea of reusing houses and spaces as connected places to live, work and share, is Sky’s own proposal. Open Kitchen and the Storehouse are historical community-building ideas. Portland here is invented, so are its neighbours, and every number is simulated. None of the rules are reconstructions of anyone’s historical formulas, and none of the money is real.
        </p>
      </section>
    </div>
  );
}
