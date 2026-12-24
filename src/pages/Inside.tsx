// Inside the simulation: what the model is, how one week is computed, the
// equations as they are written in the code, a traced week, and what the model
// can and cannot establish. Two levels: plain text for anyone, and technical
// blocks that open on request and link to the implementation.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { scenarioWorld } from '../sim/scenarios.ts';
import { A, ASSUMPTIONS, MATCH_WEIGHTS, TRUST_RULES } from '../sim/assumptions.ts';
import { HARVEST_BY_MONTH, NEED_PRESSURE_BY_MONTH, monthOf, monthName } from '../sim/calendar.ts';
import { traceWeek, traceablePlaces } from '../sim/trace.ts';
import type { World } from '../sim/types.ts';
import { ITEMS, ITEM_KEYS } from '../sim/items.ts';
import { useWorld, usePlayer } from '../sim/store.ts';
import { Architecture } from '../inside/Architecture.tsx';
import { TracePanel } from '../inside/TracePanel.tsx';
import { SOURCES, SRC, srcUrl } from '../inside/sources.ts';
import { BasisLegend, BasisTag } from '../app/econ-ui.tsx';

type Level = 'plain' | 'technical';
const LEVEL_KEY = 'bluevoice.inside.level';

function useLevel(): [Level, (l: Level) => void] {
  const [level, set] = useState<Level>(() => {
    try {
      return (localStorage.getItem(LEVEL_KEY) as Level) || 'plain';
    } catch {
      return 'plain';
    }
  });
  return [
    level,
    (l) => {
      set(l);
      try {
        localStorage.setItem(LEVEL_KEY, l);
      } catch {
        /* ignore */
      }
    },
  ];
}

const SECTIONS = [
  { id: 'real', label: 'Built for real' },
  { id: 'what', label: 'What it is' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'entities', label: 'Entities' },
  { id: 'units', label: 'Units' },
  { id: 'week', label: 'One week' },
  { id: 'rules', label: 'The rules' },
  { id: 'propagation', label: 'Propagation' },
  { id: 'trace', label: 'Traced week' },
  { id: 'random', label: 'Randomness' },
  { id: 'limits', label: 'Limits' },
  { id: 'source', label: 'Source' },
];

function Src({ id, children }: { id: string; children?: ReactNode }) {
  const s = SRC[id];
  if (!s) return null;
  return (
    <a
      className="inline-flex items-center gap-1 text-[0.82rem] text-blue underline decoration-blue/40 underline-offset-2"
      href={srcUrl(id)}
      target="_blank"
      rel="noreferrer"
      title={s.label}
    >
      {children ?? (
        <>
          {s.file.replace('src/sim/', '')}:{s.line}
        </>
      )}
    </a>
  );
}

function Tech({
  level,
  title = 'For developers and reviewers',
  children,
}: {
  level: Level;
  title?: string;
  children: ReactNode;
}) {
  return (
    <details
      key={level}
      open={level === 'technical'}
      className="group mt-3 rounded-[10px] border border-rule bg-paper/60 open:bg-card"
    >
      <summary className="cursor-pointer select-none px-4 py-2.5 font-display text-[0.9rem] font-medium text-ink-2 marker:text-ink-3 group-open:border-b group-open:border-rule">
        {title}
      </summary>
      <div className="px-4 py-3 text-[0.93rem] leading-relaxed">{children}</div>
    </details>
  );
}

function Formula({ children }: { children: ReactNode }) {
  return (
    <pre className="my-2 overflow-x-auto rounded-[8px] bg-ink px-4 py-3 font-sans text-[0.8rem] leading-relaxed text-paper">
      {children}
    </pre>
  );
}

function Rule({
  level,
  title,
  plain,
  code,
  src,
  params,
  children,
}: {
  level: Level;
  title: string;
  plain: ReactNode;
  code: string;
  src: string;
  params?: Array<keyof typeof ASSUMPTIONS>;
  children?: ReactNode;
}) {
  return (
    <article className="panel p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3>{title}</h3>
        <Src id={src} />
      </div>
      <p className="mt-1.5 text-[0.97rem] text-ink-2">{plain}</p>
      <Tech level={level}>
        <Formula>{code}</Formula>
        {params && params.length > 0 && (
          <ul className="mt-2 space-y-1 text-[0.88rem]">
            {params.map((k) => (
              <li key={k}>
                <span className="num font-medium">{ASSUMPTIONS[k].value}</span>{' '}
                <span className="text-ink-3">{ASSUMPTIONS[k].unit}</span> ·{' '}
                {ASSUMPTIONS[k].label.toLowerCase()} <BasisTag k="assumed" />
              </li>
            ))}
          </ul>
        )}
        {children}
      </Tech>
    </article>
  );
}

const STEPS: Array<{ n: number; label: string; what: string; kind: 'D' | 'S'; src?: string }> = [
  {
    n: 1,
    label: 'Spoil, grow, eat, share',
    what: 'Perishables lose a fixed share. Producers add this month’s harvest. Households eat a box. Growers and organizations send surplus to the Storehouse (growers with a 60% chance).',
    kind: 'S',
    src: 'spoil',
  },
  {
    n: 2,
    label: 'Agreements complete',
    what: 'Time swaps and item exchanges that fall due move hours, items and credits.',
    kind: 'D',
  },
  {
    n: 3,
    label: 'Building work',
    what: 'Crews on building stages put in the hours that turn up this week, earn credits for them, and the stage’s work count rises (faster near a running tool library).',
    kind: 'D',
    src: 'build',
  },
  {
    n: 4,
    label: 'Buy together, dispatch',
    what: 'The Storehouse buys staples and produce kitchens are short of, 30% cheaper than buying alone, then sends pooled stock where it is needed, as far as its keepers can carry.',
    kind: 'D',
    src: 'dispatch',
  },
  {
    n: 5,
    label: 'Stages close, places open',
    what: 'A stage whose lines are all covered and whose work hours are done closes; the last stage opens the place.',
    kind: 'D',
  },
  {
    n: 6,
    label: 'Operate',
    what: 'Each running place produces at the fraction set by its scarcest input, uses supplies, pays its crew in credits, earns pay-what-you-can income and meets one or two nearby needs.',
    kind: 'S',
    src: 'operate',
  },
  {
    n: 7,
    label: 'Money',
    what: 'Sponsors pay in, running costs go out (more in heating months), wear lowers condition, spare cash buys repairs, surplus beyond eight weeks of costs goes to the fund, members pay dues.',
    kind: 'D',
    src: 'money',
  },
  {
    n: 8,
    label: 'Neighbors join, give, pledge',
    what: 'Each free neighbor scores every open line and, with a chance that grows with the score and with visible progress, joins a crew or gives an item. Donors pledge to funding lines; the fund can match.',
    kind: 'S',
    src: 'join',
  },
  {
    n: 9,
    label: 'People step back',
    what: 'Each crew commitment ends with a small weekly chance, higher when the person is overloaded or the place is paused, lower with friends on the crew or after using credits.',
    kind: 'S',
    src: 'attrition',
  },
  {
    n: 10,
    label: 'Trust grows',
    what: 'People who have worked together for two weeks vouch for each other with a 20% weekly chance.',
    kind: 'S',
    src: 'vouch',
  },
  {
    n: 11,
    label: 'Exchanges settle',
    what: 'Strong offer-need pairings between neighbors settle on their own sometimes; swaps are likelier when the receiver can pay in credits.',
    kind: 'S',
  },
  {
    n: 12,
    label: 'Credits used and faded',
    what: 'Neighbors with credits use some at nearby places; balances above twelve fade 3% a week back to the commons.',
    kind: 'S',
    src: 'credits',
  },
  {
    n: 13,
    label: 'Proposals to you',
    what: 'People who can see your postings answer them, within your visibility settings and the trust gates.',
    kind: 'S',
  },
  {
    n: 14,
    label: 'New needs and offers',
    what: 'One to three new needs appear, more for housing and food in cold months; one or two new offers.',
    kind: 'S',
    src: 'needs',
  },
  {
    n: 15,
    label: 'Events',
    what: 'Listening sessions and recurring gatherings run; raised needs become visible to nearby places for two weeks.',
    kind: 'S',
  },
  {
    n: 16,
    label: 'Success spreads',
    what: 'An Open Kitchen that has run three good weeks is copied in Lents; a finished HAUS stage unlocks the Sellwood bungalow.',
    kind: 'D',
  },
  {
    n: 17,
    label: 'Arrivals',
    what: 'New people join the network through running kitchens and listening sessions, up to a population cap.',
    kind: 'S',
  },
  {
    n: 18,
    label: 'Expiry',
    what: 'Unanswered proposals expire, and so do offers taken by someone else.',
    kind: 'D',
  },
  {
    n: 19,
    label: 'The fund round',
    what: 'At the end of a round, members compare the panel’s draft with any member draft, the preferred one is adopted, money moves to places, and the next round opens with fresh requests.',
    kind: 'D',
    src: 'round',
  },
  {
    n: 20,
    label: 'Snapshot',
    what: 'Neighborhood indicators and city totals are recorded for the map’s history slider.',
    kind: 'D',
  },
];

export function InsidePage() {
  const [level, setLevel] = useLevel();
  const live = useWorld();
  const player = usePlayer();
  const scenario = useMemo(() => scenarioWorld('winter-round')!, []);
  // Trace the visitor's own world when they have one running; otherwise the fixed scenario.
  const traceWorld = player && live.week > 0 ? live : scenario;
  const loc = useLocation();
  useEffect(() => {
    if (loc.hash) document.getElementById(loc.hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [loc.hash]);

  const counts = useMemo(
    () => ({
      people: scenario.people.length,
      places: scenario.projects.length,
      hoods: scenario.neighborhoods.length,
      postings: scenario.postings.filter((p) => p.status === 'open').length,
      accounts: Object.keys(scenario.money).length + Object.keys(scenario.credits).length,
      pods: scenario.pods.length,
      orgs: scenario.orgs.length,
      spaces: scenario.spaces.length,
      vouches: scenario.vouches.length,
      commitments: scenario.commitments.filter((c) => c.status === 'active').length,
      producers: scenario.producers.length,
    }),
    [scenario],
  );

  const assumptionCount = Object.keys(ASSUMPTIONS).length;
  const harvestDec = HARVEST_BY_MONTH[11];
  const harvestAug = HARVEST_BY_MONTH[7];

  return (
    <div className="max-w-[78rem]">
      {/* Header */}
      <header className="border-b border-rule pb-8">
        <div className="eyebrow">Blue Voice · the model</div>
        <h1 className="mt-2 display-xl">Inside the simulation</h1>
        <p className="lede mt-4 max-w-[62ch]">
          Every number in Blue Voice comes from one small, readable program: a world object and a weekly step
          that changes it. This page shows what the model holds, how a week is computed, the rules as they are
          written in the code, one real week traced through, and what the model can and cannot tell you.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <div
            role="radiogroup"
            aria-label="Level of detail"
            className="inline-flex rounded-full border border-rule bg-card p-0.5"
          >
            {(['plain', 'technical'] as Level[]).map((l) => (
              <button
                key={l}
                role="radio"
                aria-checked={level === l}
                className={`rounded-full px-3.5 py-1.5 font-display text-[0.9rem] ${level === l ? 'bg-ink text-paper' : 'text-ink-2 hover:text-ink'}`}
                onClick={() => setLevel(l)}
              >
                {l === 'plain' ? 'Plain' : 'Technical'}
              </button>
            ))}
          </div>
          <span className="text-[0.9rem] text-ink-2">
            {level === 'plain'
              ? 'Technical details stay folded. Open any of them individually.'
              : 'All technical blocks are open, with source links.'}
          </span>
          <Link to="/inside/demo" className="btn-secondary">
            The winter round, step by step
          </Link>
        </div>
      </header>

      {/* In-page nav */}
      <nav
        aria-label="On this page"
        className="sticky top-14 z-10 -mx-1 mt-2 overflow-x-auto bg-paper/95 py-2 backdrop-blur"
      >
        <ul className="flex gap-1 px-1 text-[0.86rem]">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="nav-link whitespace-nowrap">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {/* 0. The real build */}
      <section id="real" className="mt-10 scroll-mt-28">
        <h2>What runs here, and what a real build needs</h2>
        <p className="mt-3 max-w-[68ch] text-ink-2">
          This version runs entirely in your browser. Your Blueprint DNA, your asks and offers and every
          agreement are stored on this device, and the neighbors Blue matches you with are simulated. Blue
          does not use a language model here: every sentence is assembled from the model&rsquo;s own records,
          which is why each one can be checked.
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            {
              t: 'A profile you own',
              now: 'A record in this browser that exports as a file.',
              real: (
                <>
                  An agent-centric store such as{' '}
                  <a className="text-blue underline" href="https://ad4m.dev" target="_blank" rel="noreferrer">
                    AD4M
                  </a>{' '}
                  on{' '}
                  <a
                    className="text-blue underline"
                    href="https://www.holochain.org"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Holochain
                  </a>
                  , so the profile lives on the person&rsquo;s own device and they grant each reader.
                </>
              ),
            },
            {
              t: 'Asks, offers, agreements',
              now: 'Postings scored on five factors, settled by a deterministic weekly step.',
              real: (
                <>
                  The same intent, proposal, agreement and fulfilment chain in the{' '}
                  <a
                    className="text-blue underline"
                    href="https://www.valueflo.ws"
                    target="_blank"
                    rel="noreferrer"
                  >
                    ValueFlows
                  </a>{' '}
                  vocabulary, for example through{' '}
                  <a className="text-blue underline" href="https://hrea.io" target="_blank" rel="noreferrer">
                    hREA
                  </a>
                  , shared between real pods of 3 to 12 and cohorts up to 144.
                </>
              ),
            },
            {
              t: 'Blue',
              now: 'Rule-based answers and proposals read from your Blueprint DNA and what your pod permits.',
              real: 'A language model given only that same permitted context, still limited to proposing. An agreement would need the person, as it does here.',
            },
            {
              t: 'The interactive episode',
              now: 'A scripted session read by the browser\u2019s speech engine, pausing for one decision.',
              real: 'Recorded conversations with a timestamped transcript, pausing at questions whose answers update each listener\u2019s profile and open a live collaboration session.',
            },
          ].map((c) => (
            <div key={c.t} className="panel p-5">
              <h3>{c.t}</h3>
              <div className="eyebrow mt-3">Here</div>
              <p className="mt-1 text-[0.95rem] text-ink-2">{c.now}</p>
              <div className="eyebrow mt-3 !text-blue">Real build</div>
              <p className="mt-1 text-[0.95rem] text-ink-2">{c.real}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 1. What it is */}
      <section id="what" className="mt-10 scroll-mt-28">
        <h2>What the software models, measures, and shows</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="panel p-5">
            <div className="eyebrow">It models</div>
            <p className="mt-2 text-[0.97rem]">
              A proposed cooperative network in an invented Portland: {counts.people} neighbors,{' '}
              {counts.places} shared places such as an Open Kitchen, HAUS houses and a Storehouse, and three
              institutions (pooling, a Cooperation Fund, Community Credits). The rules are my own design,
              based on the 2018 CACOON brief.
            </p>
          </div>
          <div className="panel p-5">
            <div className="eyebrow">It measures</div>
            <p className="mt-2 text-[0.97rem]">
              What happens inside that model, exactly: meals cooked, rooms lived in, hours given, dollars and
              credits moved, items created, used and spoiled. Dollars and credits sit in double-entry accounts
              that sum to zero every week. Goods are audited: created − destroyed = in stock. Every figure on
              every page is read from the current world.
            </p>
          </div>
          <div className="panel p-5">
            <div className="eyebrow">What it can show</div>
            <p className="mt-2 text-[0.97rem]">
              Which outcomes follow from which rules and choices, holding everything else fixed, and why. The{' '}
              {assumptionCount} numeric assumptions are chosen by hand rather than fitted to data from a real
              community.
            </p>
          </div>
        </div>
        <div className="mt-4">
          <BasisLegend />
        </div>
      </section>

      {/* 2. Architecture */}
      <section id="architecture" className="mt-14 scroll-mt-28">
        <h2>Architecture</h2>
        <p className="mt-2 max-w-[66ch] text-ink-2">
          There is one world object and two ways to change it: a visitor action, or the weekly tick.
          Everything else reads. Alternative futures clone the world and run the same tick with one choice
          changed. A saved game is only the seed and the list of actions, replayed on load.
        </p>
        <div className="panel mt-5 p-3 sm:p-5">
          <Architecture counts={counts} />
        </div>
        <Tech level={level}>
          <p>
            The model is pure TypeScript under <code>src/sim</code> with no dependencies and no UI.{' '}
            <code>applyAction</code> (<Src id="store">store.ts</Src>) is the only entry point that mutates the
            live world; it is wrapped so every call produces a new object for React. <code>tick</code> (
            <Src id="tick" />) runs the twenty steps below in a fixed order. <code>runFuture</code> (
            <Src id="runFuture" />) uses <code>structuredClone</code> and then <code>advanceInPlace</code>, so
            a future is the same code on a copy. Explanations (<Src id="explain" />) are built from references
            into the world and re-resolved by tests, so a stale explanation is detectable. The four check
            scripts run the model headless in Node.
          </p>
        </Tech>
      </section>

      {/* 3. Entities */}
      <section id="entities" className="mt-14 scroll-mt-28">
        <h2>What is in a world</h2>
        <p className="mt-2 max-w-[66ch] text-ink-2">
          Counts are from the fixed scenario world (seed 2018, week {scenario.week + 1}), which is the world
          the traced week below starts from.
        </p>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[640px] text-[0.93rem]">
            <thead>
              <tr className="text-left text-ink-3">
                <th className="py-2 pr-3 font-display font-medium">Entity</th>
                <th className="py-2 pr-3 font-display font-medium">In this world</th>
                <th className="py-2 pr-3 font-display font-medium">Holds</th>
                <th className="py-2 font-display font-medium">Connected to</th>
              </tr>
            </thead>
            <tbody className="align-top">
              {[
                [
                  'Neighborhood',
                  counts.hoods,
                  'name, position, adjacency',
                  'people, places, indicators; distance is counted in hops along adjacency',
                ],
                [
                  'Person',
                  counts.people,
                  'hours a week, skills, interests, schedule, budget band, dues, visibility settings, trust',
                  'a neighborhood and pod; commitments to places; postings; vouches given and received; a credit balance',
                ],
                [
                  'Pod',
                  counts.pods,
                  'a steward and members',
                  'the visibility level “pod”; trust gates relax inside a pod',
                ],
                [
                  'Organization',
                  counts.orgs,
                  'a host for places; the Storehouse and the fund are organizations with accounts',
                  'sponsors a place each week',
                ],
                [
                  'Space and plan',
                  counts.spaces,
                  'a building with zones (kitchen, rooms, workshop) that fill in as stages are built',
                  'one place',
                ],
                [
                  'Place (project)',
                  counts.places,
                  'stages with requirement lines (crew hours, items, funding) and work hours; an operation with crews, supplies, capacity, running cost, wear, condition, arrears, cash; residents; weekly output records',
                  'a neighborhood, an organization, a space; commitments; the Storehouse; the fund',
                ],
                [
                  'Commitment',
                  counts.commitments,
                  'person, place, line, hours a week or items, start week, status',
                  'what crews are made of; the basis of trust and credits',
                ],
                [
                  'Posting',
                  counts.postings,
                  'an offer or need: category, quantity, unit, price, schedule, visibility',
                  'proposals and agreements between two people; needs met by places',
                ],
                [
                  'Stock',
                  `${ITEM_KEYS.length} item kinds`,
                  'items by owner: people, places, the Storehouse',
                  'harvest, spoilage, dispatch, gifts, use',
                ],
                [
                  'Account',
                  counts.accounts,
                  'a dollar or credit balance per person, place, organization, plus “outside” and “commons”',
                  'every movement is a journal entry from one account to another',
                ],
                [
                  'Producer',
                  counts.producers,
                  'a garden, farm or clinic that adds items each week, by season',
                  'the Storehouse or a place',
                ],
                [
                  'Fund round',
                  scenario.fund.rounds.length,
                  'requests computed from places, a panel drawn by lot, drafts, support, allocations, outcomes',
                  'the fund account; places’ funding lines and cash',
                ],
                [
                  'Vouch',
                  counts.vouches,
                  'who vouched for whom, when, in what context',
                  'trust levels, which gate housing and care exchanges',
                ],
              ].map(([e, n, h, c]) => (
                <tr key={String(e)} className="border-t border-rule">
                  <td className="py-2 pr-3 font-display font-medium">{e}</td>
                  <td className="num py-2 pr-3">{n}</td>
                  <td className="py-2 pr-3 text-ink-2">{h}</td>
                  <td className="py-2 text-ink-2">{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Tech level={level}>
          <p>
            Types are in <code>src/sim/types.ts</code>; the world is generated by{' '}
            <Src id="generate">generateWorld(seed)</Src> from archetypes and the place definitions in{' '}
            <Src id="seeds">portland.ts</Src>. People and places are plain records with string ids;
            relationships are ids, not object references, so the world can be cloned and serialized cheaply.
            The scenario world is <code>generateWorld(2018)</code> advanced eight weeks with no visitor
            actions.
          </p>
        </Tech>
      </section>

      {/* 4. Units */}
      <section id="units" className="mt-14 scroll-mt-28">
        <h2>Four things that are counted, and never added together</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            {
              t: 'Hours',
              u: 'hours, hours a week',
              how: 'Flows. A crew commitment is hours a week; what turns up is hours × turnout. Never priced.',
            },
            {
              t: 'Goods',
              u: 'boxes, sacks, items; each kind has its own unit',
              how: 'Stock per owner. Audited: created (harvest, purchase) − destroyed (eaten, used, spoiled) = in stock + committed to stages.',
            },
            {
              t: 'Simulated dollars',
              u: 'sim $',
              how: 'Double-entry accounts. The outside world is the counterparty, so the sum over all accounts is always 0. No real money exists.',
            },
            {
              t: 'Community Credits',
              u: 'credits (one per hour)',
              how: 'Double-entry accounts with the commons as counterparty. Issued only for hours worked; cannot be exchanged for dollars.',
            },
          ].map((c) => (
            <div key={c.t} className="panel p-4">
              <div className="font-display text-[1.05rem] font-semibold">{c.t}</div>
              <div className="text-[0.85rem] text-ink-3">{c.u}</div>
              <p className="mt-2 text-[0.93rem] text-ink-2">{c.how}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 max-w-[66ch] text-[0.95rem] text-ink-2">
          A fifth kind of number appears only in one view: a shadow price (${A.shadowHourValue} an hour, and a
          value per item kind) that puts the four on one scale as an estimate. It is always marked{' '}
          <BasisTag k="estimated" /> and is never used by the engine to decide anything.
        </p>
        <Tech level={level}>
          <p>
            Posting is in <Src id="post">accounts.ts</Src>:{' '}
            <code>post(w, cat, from, to, amount, kind, opts)</code> rounds to cents, refuses to overdraw any
            account that may not go negative (<Src id="floorOf">floorOf</Src>: only <code>ext</code> and{' '}
            <code>commons</code> are unbounded; people may go to −{A.creditLine} credits), writes a journal
            entry and a weekly link for the circulation diagram. The goods audit is three counters per item
            kind (<Src id="goodsAudit" />
            ). <code>scripts/econcheck.ts</code> asserts <code>Σ money = 0</code>, <code>Σ credits = 0</code>{' '}
            and <code>created − destroyed = stock + inRequirements</code> after every week of a long run.
          </p>
          <ul className="mt-2 grid gap-x-6 text-[0.86rem] sm:grid-cols-2">
            {ITEM_KEYS.map((k) => (
              <li key={k}>
                <span className="font-display">{ITEMS[k].label}</span>{' '}
                <span className="text-ink-3">
                  · {ITEMS[k].unit} · shadow ${ITEMS[k].value}
                  {ITEMS[k].perish ? ` · ${Math.round(ITEMS[k].perish * 100)}% spoils a week` : ''}
                </span>
              </li>
            ))}
          </ul>
        </Tech>
      </section>

      {/* 5. One week */}
      <section id="week" className="mt-14 scroll-mt-28">
        <h2>One week, in order</h2>
        <p className="mt-2 max-w-[66ch] text-ink-2">
          Pressing “Next week” runs these twenty steps once, in this order. Order matters: the Storehouse
          delivers before kitchens open, and neighbors decide whether to join after they have seen this week’s
          output. <strong>D</strong> steps are deterministic given the state; <strong>S</strong> steps draw
          random numbers.
        </p>
        <ol className="mt-5 grid gap-2 md:grid-cols-2">
          {STEPS.map((s) => (
            <li key={s.n} className="obj flex gap-3 p-3">
              <div className="num w-7 shrink-0 text-right text-[1.1rem] font-semibold text-ink-3">{s.n}</div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-display font-semibold">{s.label}</span>
                  <span
                    className={`chip ${s.kind === 'S' ? 'chip-blue' : 'chip-gray'}`}
                    title={s.kind === 'S' ? 'draws random numbers' : 'deterministic given the state'}
                  >
                    {s.kind === 'S' ? 'S · random draws' : 'D · deterministic'}
                  </span>
                  {s.src && level === 'technical' && <Src id={s.src} />}
                </div>
                <p className="mt-0.5 text-[0.9rem] leading-snug text-ink-2">{s.what}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 6. Rules */}
      <section id="rules" className="mt-14 scroll-mt-28">
        <h2>The rules, as written</h2>
        <p className="mt-2 max-w-[66ch] text-ink-2">
          Plain statements first. The technical blocks show the formula in the shape the code has, the
          parameter values it uses, and a link to the line. Parameter values are assumptions; the shapes are
          design choices.
        </p>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <Rule
            level={level}
            title="A place runs at its scarcest input"
            src="operate"
            plain={
              <>
                Each week a running place turns each input into a ratio of what it needs: crew hours that turn
                up, supplies on the shelf, its physical condition, and whether its bills are paid. It produces
                its capacity times the smallest ratio. Below {Math.round(A.operateThreshold * 100)}% of any
                input it pauses instead of running badly. Adding more of anything else does not help until the
                scarcest one is covered.
              </>
            }
            code={`ratio_crew_i   = min(1, committed_i × turnout / needed_i)
ratio_supply_j = min(1, onShelf_j / perWeek_j)          // after spoilage and dispatch
ratio_cond     = clamp((condition − ${A.conditionPause}) / (${A.conditionFull} − ${A.conditionPause}), 0, 1)
ratio_bills    = arrears > ${A.arrearsLimit} × upkeep ? 0 : 1
fraction       = min(all ratios)
amount         = fraction ≥ ${A.operateThreshold} ? round(capacity × fraction) : 0   // else paused
used_j         = min(onShelf_j, round(perWeek_j × fraction))`}
            params={['operateThreshold', 'conditionPause', 'conditionFull', 'arrearsLimit']}
          >
            <p className="mt-2 text-[0.88rem] text-ink-2">
              turnout is {`availability(week)`} (0.6 in the holiday fortnight, 0.85 in August, else 1) times
              0.6 for outdoor work in winter months. Houses allocate rooms instead of producing an amount.{' '}
              <Src id="operateMin">min</Src> · <Src id="operateAmount">amount</Src> ·{' '}
              <Src id="conditionFactor">conditionFactor</Src> · <Src id="arrears">arrearsBlocked</Src>
            </p>
          </Rule>

          <Rule
            level={level}
            title="Building a stage"
            src="build"
            plain={
              <>
                A stage lists what it needs: crew hours a week, items, money, and a number of work hours.
                Hours that turn up each week count toward the work, 20% faster within two neighborhoods of a
                running tool library. The stage closes when every line is covered and the work is done. Money
                cannot stand in for hours, and hours cannot stand in for materials.
              </>
            }
            code={`hours_week  = Σ_crew round(amount_c × turnout, 1)
workDone   += hours_week × buildSpeed          // buildSpeed = 1 + ${A.toolBoost} near a tool library
stage done  ⇔ every line committed ≥ needed ∧ workDone ≥ workNeeded
on done:     funding spent outside, materials consumed, reusable tools 90% back to the Storehouse`}
            params={['toolBoost']}
          />

          <Rule
            level={level}
            title="Money at a place"
            src="placeMoney"
            plain={
              <>
                Income arrives per unit produced (pay-what-you-can, rent per room). Running costs leave every
                week, a quarter more in heating months. What cannot be paid becomes arrears; after three weeks
                of arrears the place stops. Use wears the place down; spare cash above a two-week cushion buys
                repairs. Cash above eight weeks of costs is surplus, and a quarter of it goes to the
                Cooperation Fund.
              </>
            }
            code={`income     = perUnit × amount  (+ rent × residents)
upkeep     = base × (heated && Nov–Mar ? 1.25 : 1)
paid       = min(upkeep + arrears, cash);  arrears = min(owed − paid, ${A.arrearsLimit + 1} × upkeep)
condition −= wear × max(0.3, fraction) × (repairPlaceNearby ? 1 − ${A.repairNearby} : 1)
repair     = min(cash − 2 × upkeep, (0.95 − condition) × repairCost), if ≥ $15
             condition += repair / repairCost
surplus    = ${A.surplusShare} × (cash − ${A.reserveWeeks} × upkeep), if that excess > $20  → fund`}
            params={['arrearsLimit', 'repairNearby', 'reserveWeeks', 'surplusShare']}
          />

          <Rule
            level={level}
            title="Community Credits"
            src="payCrew"
            plain={
              <>
                An hour worked at a place earns one credit, paid out of credits the place has taken in before
                any new ones are issued by the commons. Credits buy spare capacity at places and hours from
                neighbors, never essentials and never dollars. Anyone may go ten credits below zero. Balances
                above twelve fade three percent a week back to the commons, so credits circulate rather than
                accumulate.
              </>
            }
            code={`credits    = hours × ${A.creditPerHour}
recycled   = min(place.credits, credits);  issued = credits − recycled   // commons → place → person
canPay(h)  ⇔ balance − h ≥ −${A.creditLine}
fade       = (balance − ${A.demurrageFloor}) × ${A.demurrage} per week, for balance > ${A.demurrageFloor}
place returns credits above ${A.placeCreditCap} to the commons
Σ over all credit accounts, commons included, = 0 always`}
            params={[
              'creditPerHour',
              'creditLine',
              'demurrage',
              'demurrageFloor',
              'placeCreditCap',
              'creditRetention',
              'reciprocity',
            ]}
          >
            <p className="mt-2 text-[0.88rem] text-ink-2">
              Measured effect in this model: run from the same week with credits on and off, about a fifth
              fewer people step back, but meals change by well under one percent, because most place-weeks are
              capped by capacity or limited by money, produce or repairs rather than by people.{' '}
              <Src id="fade">fadeCredits</Src> · <Src id="canPay">canPayCredits</Src>
            </p>
          </Rule>

          <Rule
            level={level}
            title="Who joins a crew"
            src="joinChance"
            plain={
              <>
                Every free neighbor scores each open line on fit (skills and interests), nearness in hops,
                schedule overlap and how much they can give. They consider only their best-scoring line, and
                join it with a weekly chance that grows with the score, with visible progress, near a running
                Open Kitchen, and when they owe credits.
              </>
            }
            code={`score  = ${MATCH_WEIGHTS.fit}·fit + ${MATCH_WEIGHTS.proximity}·nearness + ${MATCH_WEIGHTS.schedule}·schedule + ${MATCH_WEIGHTS.quantity + MATCH_WEIGHTS.budget}·capacity   (0..1, drop if < 0.3)
nearness = {0 hops: 1, 1: 0.7, 2: 0.4, 3+: 0.15} (+ ${A.ridesReach} while rides run, cap 1)
chance = ${A.baseJoinChance} × score × (1 + ${A.momentumGain} × progress × 2) × (openKitchenNearby ? 1.25 : 1) × (credits < 0 ? 1 + ${A.reciprocity} : 1)
hours  = random 1..min(freeHours, 4), capped by what the line still needs`}
            params={['baseJoinChance', 'momentumGain', 'ridesReach']}
          >
            <p className="mt-2 text-[0.88rem] text-ink-2">
              The same <Src id="scoreReq">scoreRequirement</Src> produces the “pairings for you” Blue shows
              the visitor, with its factors listed. <Src id="proximity">proximity</Src> ·{' '}
              <Src id="weights">weights</Src>
            </p>
          </Rule>

          <Rule
            level={level}
            title="Who steps back"
            src="attritionChance"
            plain={
              <>
                Every crew commitment ends with a small chance each week: people move, get tired, change jobs.
                The chance is higher when someone is giving more than four fifths of their hours, and when the
                place keeps not opening. It is lower when two crewmates have vouched for them, and a little
                lower when they have recently got something back for their credits.
              </>
            }
            code={`chance = ${A.attritionBase}
       + (used > 0.8 × total ? ${A.attritionOverload} : 0)
       + (place paused ? ${A.attritionPaused} : 0)
       − (≥ 2 crewmates vouched for them ? ${A.attritionTies} : 0)
       − (used credits in the last 8 weeks ? ${A.creditRetention} : 0)
floor 0.005; one draw per commitment per week`}
            params={['attritionBase', 'attritionOverload', 'attritionPaused', 'attritionTies']}
          />

          <Rule
            level={level}
            title="How the Cooperation Fund decides"
            src="allocateFor"
            plain={
              <>
                Each month the fund has what is left above a reserve floor. Every place puts in requests
                computed from its own state: a stage short of money, running costs it cannot cover, a repair,
                winter food. Seven members drawn by lot draft a split, ten dollars at a time, each dollar
                going where it adds most to what the panel values, with diminishing returns so the first
                hundred dollars to a request matter more than the tenth. Any member, including you, may put
                forward another draft. Each member backs whichever draft satisfies them more, and the draft
                with more support is adopted.
              </>
            }
            code={`spendable = balance − floor(balance × reserveFloor)        // reserveFloor = ${A.reserveFloor}, a policy you can change
value_m(p) = 1 + essential + nearness{0:1.2, 1:0.6} + interest·0.5 + onCrew·0.8 + struggling·0.6 + nearlyBuilt·0.4 + winterFood·0.4
gain(d)    = (d / 100)^0.6
utility_m(draft) = Σ_p value_m(p) × gain(min(draft_p, ask_p)) + prudence_m × 0.5 × gain(kept)
panel draft: repeat { give $10 to argmax_p Σ_panel value × Δgain, unless keeping it scores higher }
support:     each member m backs the draft with the higher utility_m; adopted = more backers`}
            params={['reserveFloor', 'roundWeeks', 'duesComfortable', 'duesModest', 'duesTight']}
          >
            <p className="mt-2 text-[0.88rem] text-ink-2">
              prudence is a fixed trait per person in 0..4 from a hash of their id. Members are people paying
              dues, on a crew, or at an event in the last eight weeks.{' '}
              <Src id="proposals">generateProposals</Src> · <Src id="memberScore">memberScore</Src> ·{' '}
              <Src id="utility">utility</Src> · <Src id="support">support</Src> ·{' '}
              <Src id="decide">decideRound</Src>
            </p>
          </Rule>

          <Rule
            level={level}
            title="Neighborhood indicators"
            src="indicators"
            plain={
              <>
                The map colors are indicators, not measurements of people’s lives. Food, housing, repair and
                care access combine what nearby places produced this week (a place counts fully in its own
                neighborhood, half next door, a fifth two away, against a fixed baseline) with the share of
                posted needs that were met. Cooperation is a weighted mix of participation, access and trust.
              </>
            }
            code={`served(c)  = min(1, Σ_places output_p × hopWeight(hops) / baseline_c)   // hopWeight = {0:1, 1:0.5, 2:0.2}
access(c)  = min(1, 0.6 × served(c) + 0.4 × metShare(c))                 // metShare = fulfilled / posted, 0.4 if none
coop       = 0.35 × participation + 0.40 × mean(access) + 0.25 × meanTrust
baselines  = food 60 meals, repair 18, care 40, housing 3 rooms`}
            params={[]}
          >
            <p className="mt-2 text-[0.88rem] text-ink-2">
              Indicators are recorded weekly for the history slider. They are the only derived numbers on the
              map, and they are always marked <BasisTag k="indicator" />. <Src id="served">served</Src>
            </p>
          </Rule>

          <Rule
            level={level}
            title="Trust and visibility"
            src="trustOf"
            plain={
              <>
                Trust comes from vouches and completed exchanges, nothing else. Housing and care exchanges
                need both people to be trusted, or known and in the same pod. Visibility settings (only me, my
                pod, the network) are enforced in matching: a need nobody can see gets no proposals, which is
                the trade-off privacy makes.
              </>
            }
            code={
              TRUST_RULES.map((r) => `${r.level.padEnd(8)} ⇐ ${r.rule}`).join('\n') +
              `\nvouch chance ${A.vouchChance}/week after 2 weeks together; ${A.vouchAfterExchange} after a completed exchange`
            }
            params={['vouchChance', 'vouchAfterExchange', 'pledgeTrustLimit']}
          >
            <p className="mt-2 text-[0.88rem] text-ink-2">
              <Src id="trustGate">trustGate</Src> is called by the matcher and by the engine before any
              exchange settles.
            </p>
          </Rule>

          <Rule
            level={level}
            title="Seasons"
            src="calendar"
            plain={
              <>
                The calendar starts on 5 October 2026. Gardens give {Math.round(harvestDec * 100)}% of a full
                harvest in December and {Math.round(harvestAug * 100)}% in August; native plants are available
                in bare-root season; housing and food needs appear {NEED_PRESSURE_BY_MONTH[0]}× as often in
                January as in a mild month; crews thin over the holidays; outdoor work loses people in the
                rain; heating raises running costs from November to March.
              </>
            }
            code={`harvest  by month  ${HARVEST_BY_MONTH.join(' ')}
pressure by month  ${NEED_PRESSURE_BY_MONTH.join(' ')}
availability       0.6 from 18 Dec to 3 Jan, 0.85 in August, else 1
outdoorFactor      0.6 Nov–Feb;  heatingFactor 1.25 Nov–Mar`}
            params={['perishProduce', 'householdProduce']}
          >
            <p className="mt-2 text-[0.88rem] text-ink-2">
              Pacific Northwest assumptions, not measurements. <Src id="availability">availability</Src>
            </p>
          </Rule>
        </div>
        <p className="mt-4 text-[0.95rem] text-ink-2">
          All {assumptionCount} numeric assumptions, each with the reason it was chosen, are on the{' '}
          <Link to="/learn/model" className="text-blue underline">
            model page
          </Link>
          , read live from <Src id="assumptions">assumptions.ts</Src>.
        </p>
      </section>

      {/* 7. Propagation */}
      <section id="propagation" className="mt-14 scroll-mt-28">
        <h2>How one number travels</h2>
        <p className="mt-2 max-w-[66ch] text-ink-2">
          A December harvest factor becomes a kitchen’s meals, the kitchen’s cash, its crew’s credits and a
          neighborhood’s color on the map, all in one week. The chain below is read from the traced week in
          the next section, not typed in.
        </p>
        <Propagation world={traceWorld} />
      </section>

      {/* 8. Trace */}
      <section id="trace" className="mt-14 scroll-mt-28">
        <h2>One real week, traced</h2>
        <p className="mt-2 max-w-[66ch] text-ink-2">
          This runs the actual weekly tick once on a copy of{' '}
          {traceWorld === scenario ? 'the fixed scenario world' : 'your world'} and reads back what the engine
          recorded for one place. Change an input and the whole week reruns, Storehouse deliveries and all.
          Nothing here is precomputed.
          {traceWorld === scenario && player && (
            <> Advance a week in your own game and this section will trace your world instead.</>
          )}
        </p>
        <div className="mt-5">
          <TracePanel world={traceWorld} initialPlace="pj-open-kitchen-montavilla" />
        </div>
      </section>

      {/* 9. Randomness */}
      <section id="random" className="mt-14 scroll-mt-28">
        <h2>Randomness, determinism and comparisons</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="panel p-4">
            <h3>Same seed, same world</h3>
            <p className="mt-1.5 text-[0.95rem] text-ink-2">
              All chance in the model comes from one small generator seeded by an integer. The same seed and
              the same actions always produce the same week, on any device.
            </p>
          </div>
          <div className="panel p-4">
            <h3>Alternative futures share their luck</h3>
            <p className="mt-1.5 text-[0.95rem] text-ink-2">
              Each random draw is keyed by seed, week, purpose and the person, place or matter it concerns.
              Two futures that differ only in your choice see the same neighbor decide to join, or not, in the
              same week. What differs is the consequence of the choice, not the dice.
            </p>
          </div>
          <div className="panel p-4">
            <h3>Replay instead of saving state</h3>
            <p className="mt-1.5 text-[0.95rem] text-ink-2">
              A saved game is the seed and your actions. On load they are replayed through the same code, so a
              save cannot hold a state the rules could not have produced. The “if you had only watched”
              comparisons replay without your contributions.
            </p>
          </div>
        </div>
        <Tech level={level}>
          <Formula>{`rngFor(w, salt, id) = makeRng(subSeed(w.seed, (w.week × 1_000_003 + salt × 7919 + hash(id)) >>> 0))
makeRng = mulberry32;  hash = FNV-1a 32-bit
one stream per (seed, week, purpose, entity)  →  common random numbers across futures`}</Formula>
          <p>
            <Src id="rngFor">rngFor</Src> · <Src id="mulberry">makeRng</Src> · <Src id="subSeed">subSeed</Src>
            . The one place a draw is not keyed by entity is the panel sample for a fund round, which is keyed
            by seed and round number, so two futures from the same world get the same panel for the open
            round. Because joins depend on the current state (which lines are open, how far a stage has come),
            two futures can still diverge in who joins what; the brief’s requirement is that the dice are
            shared, not the outcomes. <code>scripts/econcheck.ts</code> asserts that two runs of the same
            future are byte-identical and that a future does not mutate its base world.
          </p>
        </Tech>
      </section>

      {/* 10. Limits */}
      <section id="limits" className="mt-14 scroll-mt-28">
        <h2>Assumptions, simplifications and what is tested</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="panel p-5">
            <h3>Simplifications you should know about</h3>
            <ul className="mt-2 space-y-2 text-[0.95rem] text-ink-2">
              <li>
                A week is the smallest unit of time. Nothing happens within a week, and all places act in the
                same order.
              </li>
              <li>
                People have one number of free hours, one schedule and a budget band. There are no wages, no
                jobs and no households beyond one box of produce a week.
              </li>
              <li>
                Needs are posted and met in whole; a place meets one or two nearby needs a week when it runs,
                regardless of how large its output is.
              </li>
              <li>
                Prices outside the network are fixed per item. The only market mechanism is the 30% discount
                for buying together.
              </li>
              <li>
                Members’ fund votes come from a modeled utility, not deliberation. Nobody argues, bargains or
                changes their mind.
              </li>
              <li>
                Trust is only vouches and completed exchanges. There is no conflict, no bad faith and no exit
                from a pod.
              </li>
              <li>
                Credits have a weak effect on output in this model by construction: output is capped by
                capacity and by non-labor inputs, so retaining a few more people rarely changes it.
              </li>
              <li>
                The population is capped at {A.populationCap} and the city at {counts.hoods} neighborhoods;
                distances are hops on a hand-drawn adjacency graph.
              </li>
            </ul>
          </div>
          <div className="panel p-5">
            <h3>Validation status</h3>
            <p className="mt-2 text-[0.95rem] text-ink-2">
              Internally checked, not empirically validated. Four scripts run the model headless and assert:
            </p>
            <ul className="mt-2 space-y-1.5 text-[0.93rem] text-ink-2">
              <li>
                <Src id="simcheck">simcheck</Src>: determinism, replay equality, hour and item limits, trust
                and visibility gates, the counterfactual replay, places opening.
              </li>
              <li>
                <Src id="econcheck">econcheck</Src>: accounts sum to zero every week, the goods audit
                balances, credits are only issued for hours, the reserve floor holds, futures are
                deterministic and isolated, saves migrate.
              </li>
              <li>
                <Src id="explaincheck">explaincheck</Src>: every figure Blue states re-resolves against its
                world; stale explanations are detected; chapter figures match the scenario.
              </li>
              <li>
                <Src id="insidecheck">insidecheck</Src>: the traced week’s formulas reproduce the engine’s
                numbers for every place and several what-ifs; every source link on this page points at the
                named code.
              </li>
            </ul>
            <p className="mt-3 text-[0.95rem] text-ink-2">
              What has not been done: no parameter was fitted to data from a real network, and no model
              outcome has been compared with a real community’s outcome. The model shows consequences of
              rules; it does not forecast.
            </p>
          </div>
        </div>
      </section>

      {/* 11. Source */}
      <section id="source" className="mt-14 scroll-mt-28 border-t border-rule pt-10">
        <h2>Read the code</h2>
        <p className="mt-2 max-w-[66ch] text-ink-2">
          The model is about 7,000 lines of TypeScript with no dependencies. These are the places this page
          refers to, with the line each link opens at (checked by the test suite so they do not drift).
        </p>
        <ul className="mt-4 grid gap-x-6 gap-y-1.5 text-[0.9rem] sm:grid-cols-2 lg:grid-cols-3">
          {SOURCES.filter((s) => !s.id.endsWith('check')).map((s) => (
            <li key={s.id} className="flex items-baseline gap-2">
              <a
                className="shrink-0 font-sans text-[0.78rem] text-blue underline decoration-blue/40"
                href={srcUrl(s.id)}
                target="_blank"
                rel="noreferrer"
              >
                {s.file.replace('src/sim/', '').replace('scripts/', '')}:{s.line}
              </a>
              <span className="text-ink-2">{s.label}</span>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[0.9rem] text-ink-3">
          Repository:{' '}
          <a
            className="text-blue underline"
            href="https://github.com/SUYAJI/Bvedashboard"
            target="_blank"
            rel="noreferrer"
          >
            github.com/SUYAJI/Bvedashboard
          </a>
          . Portland, its neighbors and every figure are invented. The rules are a 2026 design proposal by Sky
          Fuzell Casey informed by Michkael Baker’s 2018 CACOON brief; they are not reconstructions of
          anyone’s historical formulas.
        </p>
      </section>
    </div>
  );
}

/** The propagation chain, read from a real traced week. */
function Propagation({ world }: { world: World }) {
  const t = useMemo(
    () =>
      traceWeek(world, 'pj-open-kitchen-montavilla') ?? traceWeek(world, traceablePlaces(world)[0]?.id ?? ''),
    [world],
  );
  if (!t) return null;
  const hf = HARVEST_BY_MONTH[monthOf(t.weekAfter)];
  const produce = t.inputs.find((i) => i.key === 'supply:produce');
  const hood1 = t.neighboursFood.filter((n) => n.hopsAway === 1);
  const steps: Array<{ label: string; value: string; note: string; src?: string }> = [
    {
      label: 'Season',
      value: `harvest × ${hf}`,
      note: `the farm and gardens produce ${Math.round(hf * 100)}% of a full harvest in ${monthName(t.weekAfter)}`,
      src: 'calendar',
    },
    ...(produce
      ? [
          {
            label: 'Shelf',
            value: `${produce.numbers.atOpen} boxes`,
            note: `${produce.numbers.start} at the start, ${produce.numbers.spoiled} spoiled, ${produce.numbers.delivered} delivered by the Storehouse before the doors opened`,
            src: 'dispatch',
          },
        ]
      : []),
    {
      label: 'Scarcest input',
      value:
        t.scarcest && t.scarcest.ratio < 1
          ? `${t.scarcest.label.toLowerCase()} ${t.scarcest.ratio.toFixed(2)}`
          : 'none short',
      note: t.scarcest && t.scarcest.ratio < 1 ? t.scarcest.detail : 'every input covers the week',
      src: 'operateMin',
    },
    {
      label: 'Output',
      value: `${t.amount} ${t.unit}`,
      note: `round(${t.capacity} × ${t.fraction.toFixed(2)})`,
      src: 'operateAmount',
    },
    {
      label: 'Money',
      value: `cash $${t.cashBefore} → $${t.cashAfter}`,
      note: `+$${t.income} income${t.sponsor ? ` +$${t.sponsor} sponsor` : ''} −$${t.upkeep} running costs${t.heating !== 1 ? ` (×${t.heating} heating)` : ''}`,
      src: 'placeMoney',
    },
    {
      label: 'Credits',
      value: `${t.creditsIssued + t.creditsRecycled} to the crew`,
      note: `${t.crewHours} hours turned up; ${t.creditsRecycled} recycled by the place, ${t.creditsIssued} issued by the commons`,
      src: 'payCrew',
    },
    {
      label: 'Map',
      value: `${t.hoodName} food ${Math.round(t.hoodAfter.food * 100)}%`,
      note: `${t.amount} meals against a baseline of 60, plus needs met; next door ${hood1
        .slice(0, 3)
        .map((n) => `${n.hood} ${Math.round(n.after * 100)}%`)
        .join(', ')}`,
      src: 'served',
    },
  ];
  return (
    <ol className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      {steps.map((s, i) => (
        <li key={s.label} className="panel relative p-4">
          <div className="flex items-baseline justify-between">
            <span className="eyebrow">
              {i + 1}. {s.label}
            </span>
            {s.src && <Src id={s.src} />}
          </div>
          <div className="num mt-1 text-[1.25rem] font-semibold">{s.value}</div>
          <div className="mt-1 text-[0.88rem] leading-snug text-ink-2">{s.note}</div>
          {i < steps.length - 1 && (
            <span
              aria-hidden="true"
              className="absolute -right-3 top-1/2 hidden -translate-y-1/2 text-ink-3 xl:block"
            >
              →
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}
