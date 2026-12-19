import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useSim, usePlayer, dispatch } from '../sim/store.ts';
import { ASSUMPTIONS, TRUST_RULES, GATED_CATEGORIES, GROUP_LABEL } from '../sim/assumptions.ts';
import { HARVEST_BY_MONTH, NEED_PRESSURE_BY_MONTH } from '../sim/calendar.ts';
import { LESSONS } from './Lessons.tsx';
import { INDICATOR_KEYS, INDICATOR_LABEL, INDICATOR_HELP } from '../sim/indicators.ts';
import { ITEMS, ITEM_KEYS } from '../sim/items.ts';
import { Section, Empty } from '../app/ui.tsx';

const ValueDistributionSim = lazy(() =>
  import('../components/simulations/ValueDistributionSim.tsx').then((m) => ({
    default: m.ValueDistributionSim,
  })),
);
const LocalEconomySim = lazy(() =>
  import('../components/simulations/LocalEconomySim.tsx').then((m) => ({ default: m.LocalEconomySim })),
);
const BlueprintDNASim = lazy(() =>
  import('../components/simulations/BlueprintDNASim.tsx').then((m) => ({ default: m.BlueprintDNASim })),
);

type SimId = 'value' | 'local' | 'blueprint';

const SIMS: Array<{
  id: SimId;
  title: string;
  minutes: number;
  what: string;
  connects: string;
  to?: string;
}> = [
  {
    id: 'value',
    title: 'Splitting a surplus',
    minutes: 8,
    what: 'Split a cooperative’s surplus between workers, a community fund, regeneration and reinvestment, and see what each choice does over time.',
    connects:
      'In the simulation, places with income keep eight weeks of costs and send a quarter of the rest to the Cooperation Fund.',
    to: '/economy/fund',
  },
  {
    id: 'local',
    title: 'Where money goes',
    minutes: 6,
    what: 'Watch what happens to a neighborhood when spending leaves it, and when it circulates between three local businesses.',
    connects:
      'The circulation view shows where the network’s own simulated dollars end up, including what is spent outside.',
    to: '/economy',
  },
  {
    id: 'blueprint',
    title: 'Blueprint: your gifts',
    minutes: 3,
    what: 'Choose the two or three ways you most naturally contribute and see the role they add up to.',
    connects:
      'The role is saved to your blueprint. Matching still runs on the skills and things you actually listed.',
  },
];

export function LearnPage() {
  const { me } = usePlayer();
  const [open, setOpen] = useState<SimId | null>(null);
  const close = () => setOpen(null);
  return (
    <div>
      <h1>Learn by doing</h1>
      <p className="mt-2 max-w-[62ch] text-[1.1rem] text-ink-2">
        Short pieces you play rather than read. Each one ends by showing the same idea at work in the Portland
        simulation right now. For the rules themselves, with the code, see{' '}
        <Link to="/inside" className="text-blue underline">
          Inside the simulation
        </Link>
        .
      </p>
      <section
        className="panel mt-6 grid gap-4 p-5 md:grid-cols-[1fr_auto] md:items-center"
        aria-labelledby="listen-h"
      >
        <div>
          <div className="font-display text-[0.9rem] text-ink-3">Listening session · Chapter 1</div>
          <h2 id="listen-h" className="mt-1 !text-[1.4rem]">
            The winter round
          </h2>
          <p className="mt-1 max-w-[60ch] text-ink-2">
            A kitchen wearing out, a duplex short of heating money, a house waiting for its paperwork, and a
            fund that cannot pay for all of it. Three invented neighbors and Blue talk it through; you choose,
            then see what follows.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 md:flex-col">
          <Link to="/journey/winter-round" className="btn-primary">
            Start the guided journey
          </Link>
          <Link to="/listen/winter-round" className="btn-secondary">
            Just listen
          </Link>
        </div>
      </section>
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {LESSONS.map((l, i) => (
          <article key={l.id} className="obj flex flex-col p-4">
            <LessonMark i={i} />
            <div className="mt-2 text-[0.9rem] text-ink-3">About {l.minutes} minutes</div>
            <h3 className="mt-1">{l.title}</h3>
            <p className="mt-1 flex-1 text-ink-2">{l.what}</p>
            <p className="mt-2 text-[0.9rem] text-ink-3">{l.connects}</p>
            <Link to={`/learn/${l.id}`} className="btn-primary mt-4 self-start">
              Play
            </Link>
          </article>
        ))}
      </div>
      <h2 className="mt-10">From the first prototype</h2>
      <p className="mt-1 max-w-[62ch] text-ink-2">
        Three full-screen pieces kept from the original exercises, now linked to the parts of the simulation
        they explain.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {SIMS.map((s) => (
          <article key={s.id} className="obj flex flex-col p-4">
            <div className="text-[0.9rem] text-ink-3">About {s.minutes} minutes</div>
            <h3 className="mt-1">{s.title}</h3>
            <p className="mt-1 flex-1 text-ink-2">{s.what}</p>
            <p className="mt-2 text-[0.9rem] text-ink-3">
              {s.connects}{' '}
              {s.to && (
                <Link to={s.to} className="underline">
                  See it
                </Link>
              )}
            </p>
            <button className="btn-secondary mt-4 self-start" onClick={() => setOpen(s.id)}>
              Open
            </button>
          </article>
        ))}
      </div>
      <Section title="How the model works">
        <div className="panel p-5">
          <p className="text-ink-2">
            The simulation is a proposed model, not a measurement of Portland. It is deterministic: the same
            seed and the same choices always give the same world. Every rule, weight, price and probability it
            uses is listed with a reason, and you can reset or replay it.
          </p>
          <Link to="/learn/model" className="btn-primary mt-4">
            See the assumptions and your action log
          </Link>
        </div>
      </Section>
      <Section title="Where this comes from">
        <div className="prose-tight max-w-[66ch] text-[1.02rem]">
          <p>
            The nine portals of the 2018 CACOON dashboard are still the skeleton here: a private blueprint,
            learning, connections, community programs, what you have and want, your resources, projects, a
            showcase, and analytics of your choices. Blue&rsquo;s four jobs are also from that brief:
            schedule, budget, mentor and match.
          </p>
          <p>
            Open Kitchen, HAUS, the Storehouse and the Creative Action Centers carry the later ideas of the
            collaboration. HAUS is a proposal for reusing existing houses and spaces; here it grows from one
            co-op farmhouse into a network.
          </p>
          <p>
            What is new in this version: the Portland setting and its invented population, the scoring
            weights, the stages and scarcest-input rule, the shadow prices, the trust and visibility rules,
            the effects between places, the counterfactual replay, and the whole cooperative economy: how
            Community Credits are issued and spent, the Cooperation Fund's dues, rounds and voting, running
            costs and wear, the seasons, and the futures lab. I designed these to give the original idea a
            working form.
          </p>
        </div>
      </Section>
      {open && (
        <div className="sim-stage">
          <Suspense
            fallback={
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 text-white">
                Loading&hellip;
              </div>
            }
          >
            {open === 'value' && <ValueDistributionSim onComplete={close} />}
            {open === 'local' && <LocalEconomySim onComplete={close} />}
            {open === 'blueprint' && (
              <BlueprintDNASim
                onComplete={close}
                onArchetype={(title) => {
                  if (me && dispatch({ type: 'set-archetype', archetype: title }))
                    toast('Saved to your blueprint', { description: title });
                }}
              />
            )}
          </Suspense>
        </div>
      )}
    </div>
  );
}

function LessonMark({ i }: { i: number }) {
  return (
    <svg width="56" height="28" viewBox="0 0 56 28" aria-hidden>
      {i === 0 &&
        [10, 18, 6, 22].map((h, k) => (
          <rect
            key={k}
            x={4 + k * 13}
            y={26 - h}
            width="9"
            height={h}
            rx="2"
            fill={k === 2 ? '#4e5578' : '#c9d2cf'}
          />
        ))}
      {i === 1 &&
        [0, 1, 2, 3, 4, 5].map((k) => (
          <circle
            key={k}
            cx={28 + Math.cos((k / 6) * Math.PI * 2) * 11}
            cy={14 + Math.sin((k / 6) * Math.PI * 2) * 11}
            r="3.4"
            fill="none"
            stroke="#1e5bd6"
            strokeWidth="1.8"
          />
        ))}
      {i === 2 && (
        <>
          {[0, 1, 2, 3, 4].map((k) => (
            <rect key={k} x={2 + k * 7} y={4} width="5" height="5" rx="1" fill="#b07a12" />
          ))}
          <path d="M18 11 L28 20" stroke="#7b8187" />
          <rect x="22" y="18" width="16" height="9" rx="2" fill="none" stroke="#121416" strokeWidth="1.5" />
        </>
      )}
      {i === 3 && (
        <>
          {[0, 1, 2, 3].map((k) => (
            <rect
              key={k}
              x={6 + k * 12}
              y={8}
              width="8"
              height="14"
              rx="2"
              fill={k < 2 ? '#3d4a46' : '#c9d2cf'}
            />
          ))}
          <line x1="2" x2="54" y1="24" y2="24" stroke="#121416" strokeDasharray="3 2" />
        </>
      )}
      {i === 4 &&
        [16, 22, 9, 26, 12].map((h, k) => (
          <rect
            key={k}
            x={4 + k * 10}
            y={26 - Math.min(h, 14)}
            width="7"
            height={Math.min(h, 14)}
            rx="1.5"
            fill={k === 3 ? '#4e5578' : '#1e5bd6'}
          />
        ))}
      {i === 5 && (
        <>
          <rect x="4" y="12" width="12" height="3" rx="1.5" fill="#4a4f54" />
          <circle cx="28" cy="14" r="5" fill="#3d4a46" />
          <rect x="40" y="9" width="10" height="10" rx="2" fill="#b07a12" />
        </>
      )}
    </svg>
  );
}

export function ModelPage() {
  const { world, seed, actions, resetWorld, newSeed } = useSim();
  const [seedInput, setSeedInput] = useState(String(seed));
  const [confirm, setConfirm] = useState(false);
  const counts = actions.reduce<Record<string, number>>(
    (acc, a) => ((acc[a.type] = (acc[a.type] ?? 0) + 1), acc),
    {},
  );
  const label: Record<string, string> = {
    arrive: 'arrived',
    post: 'posted',
    commit: 'joined or gave',
    pledge: 'pledged',
    exchange: 'agreed an exchange',
    respond: 'answered a proposal',
    deposit: 'brought something',
    vouch: 'vouched',
    'withdraw-posting': 'withdrew a post',
    'join-event': 'signed up for a gathering',
    'advance-week': 'advanced a week',
    'set-permission': 'changed a setting',
    'set-archetype': 'saved a blueprint role',
    withdraw: 'stepped back',
  };
  return (
    <div className="max-w-[860px]">
      <Link to="/learn" className="text-[0.95rem] text-ink-2 underline-offset-4 hover:underline">
        Learn
      </Link>
      <h1 className="mt-2">How the model works</h1>
      <p className="mt-2 max-w-[62ch] text-[1.1rem] text-ink-2">
        Everything the simulation does is computed from shared state with the numbers below. Change your mind
        about any of them and the whole world should change with it; that is the point of listing them. The
        rules that use these numbers, with a traced week and links to the code, are on{' '}
        <Link to="/inside" className="text-blue underline">
          Inside the simulation
        </Link>
        .
      </p>

      <Section title="This world">
        <div className="panel p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <div className="num text-[1.6rem] font-semibold">{seed}</div>
              <div className="text-[0.92rem] text-ink-2">seed</div>
            </div>
            <div>
              <div className="num text-[1.6rem] font-semibold">{world.week + 1}</div>
              <div className="text-[0.92rem] text-ink-2">current week</div>
            </div>
            <div>
              <div className="num text-[1.6rem] font-semibold">{actions.length}</div>
              <div className="text-[0.92rem] text-ink-2">actions on record</div>
            </div>
          </div>
          {actions.length > 0 && (
            <p className="mt-3 text-[0.95rem] text-ink-2">
              You have{' '}
              {Object.entries(counts)
                .map(([k, v]) => `${label[k] ?? k} ${v} ${v === 1 ? 'time' : 'times'}`)
                .join(', ')}
              . The world you see is the generated seed plus exactly these actions, replayed in order.
              &ldquo;If you had only watched&rdquo; replays the same weeks with your crews, gifts, pledges and
              exchanges removed; chance is identical in both.
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {!confirm ? (
              <button className="btn-secondary" onClick={() => setConfirm(true)}>
                Start this world over
              </button>
            ) : (
              <>
                <span className="text-[0.95rem]">This forgets your arrival and everything you did here.</span>
                <button
                  className="btn-primary"
                  onClick={() => {
                    resetWorld(seed);
                    setConfirm(false);
                    toast('World reset');
                  }}
                >
                  Yes, start over
                </button>
                <button className="btn-quiet" onClick={() => setConfirm(false)}>
                  Keep it
                </button>
              </>
            )}
            <span className="mx-2 text-ink-3">or</span>
            <label className="flex items-center gap-2 text-[0.95rem]">
              seed
              <input
                className="field w-32"
                value={seedInput}
                onChange={(e) => setSeedInput(e.target.value)}
                inputMode="numeric"
              />
            </label>
            <button
              className="btn-secondary"
              onClick={() => {
                const n = Number(seedInput);
                if (Number.isFinite(n) && n > 0) {
                  resetWorld(Math.floor(n));
                  toast(`New world from seed ${Math.floor(n)}`);
                }
              }}
            >
              Generate a different Portland
            </button>
            <button
              className="btn-quiet"
              onClick={() => {
                newSeed();
                toast('New world');
              }}
            >
              Surprise me
            </button>
          </div>
        </div>
      </Section>

      <Section title="What happens each week">
        <ol className="prose-tight max-w-[66ch] list-decimal space-y-2 pl-5 text-[1.02rem]">
          <li>
            The calendar moves on a week. Week 1 is the week of 5 October 2026, so the first months run from
            harvest into winter. Holidays and August thin the crews; rain thins outdoor work parties.
          </li>
          <li>
            Produce in every stock loses a quarter. Gardens and the farm harvest by season; their surplus goes
            to the Storehouse, or straight to the place that uses it. A few neighbors bring things from their
            cupboards.
          </li>
          <li>
            Exchanges agreed last week are completed. Time swaps are paid in credits, an hour for an hour,
            when the person helped can.
          </li>
          <li>Building crews put in the hours that actually turn up, and earn a credit for each.</li>
          <li>
            The Storehouse buys staples and winter produce together for running kitchens, as far as its cash
            allows, then sends pooled stock where it is short, limited by its keepers.
          </li>
          <li>
            Stages with every line covered and their work done finish. Money raised for them is spent,
            materials are used up, site tools go back to the Storehouse.
          </li>
          <li>
            Each running place produces its capacity times its scarcest input: crews, supplies, its condition
            and whether its bills are paid. Crews earn credits. Places earn income where they have any.
          </li>
          <li>
            Places pay running costs (more in winter for heated buildings), wear a little with use and spend
            spare cash on maintenance. Unpaid costs build up; past three weeks&rsquo; worth, a place stops.
            Surplus beyond eight weeks of costs is partly shared with the fund. Members pay dues.
          </li>
          <li>
            Neighbors join crews and give things where they fit best. Some pledge money; the fund matches
            pledges only from money members set aside for it.
          </li>
          <li>
            Some volunteers step back: more if overcommitted or if their place keeps not opening, fewer if
            they have friends on the crew or recently got something back for their credits.
          </li>
          <li>
            Trust grows between co-workers. Neighbors settle exchanges, use credits on extras nearby, and
            balances above the floor fade a little.
          </li>
          <li>
            New needs and offers are posted (more housing and food needs in the cold months). Gatherings
            happen; successful places may be copied; a few newcomers join through Open Kitchen nights and
            listening sessions.
          </li>
          <li>
            Every fourth week the Cooperation Fund decides its round and opens the next. Blue writes a note
            and the week is recorded.
          </li>
        </ol>
      </Section>

      <Section title="The accounts">
        <ul className="prose-tight max-w-[66ch] list-disc space-y-1.5 pl-5 text-[1.02rem]">
          <li>
            Four kinds of thing are recorded separately and never added together: hours (counted), goods
            (counted by item), simulated dollars and Community Credits (both double-entry balances).
          </li>
          <li>
            Every dollar or credit that moves is taken from one account and added to another. Money from
            outside the network is drawn from an &ldquo;outside&rdquo; account; credits are issued by the
            commons. So in each currency all accounts sum to exactly zero, and the tests check this every
            week.
          </li>
          <li>
            Goods are audited the same way: everything created (harvested, bought, brought by newcomers) minus
            everything destroyed (eaten, used, spoiled, worn) equals everything held.
          </li>
          <li>
            No account except the outside world and the commons may go below zero, except that a person may go
            down to &minus;{ASSUMPTIONS.creditLine.value} credits to receive help.
          </li>
          <li>Comparisons across kinds, where shown, use shadow prices and are labeled as estimates.</li>
        </ul>
      </Section>

      <Section title="Seasons">
        <div className="grid max-w-[66ch] grid-cols-12 items-end gap-1">
          {HARVEST_BY_MONTH.map((h, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <div
                className="w-full rounded-t-sm bg-moss/70"
                style={{ height: `${h * 60}px` }}
                title={`Harvest ${Math.round(h * 100)}%`}
              />
              <div
                className="w-full rounded-t-sm bg-plum/50"
                style={{ height: `${(NEED_PRESSURE_BY_MONTH[i] - 0.8) * 50}px` }}
                title={`Need pressure ${NEED_PRESSURE_BY_MONTH[i]}`}
              />
              <span className="text-[0.72rem] text-ink-3">{'JFMAMJJASOND'[i]}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 max-w-[66ch] text-[0.95rem] text-ink-2">
          Green: share of a full harvest by month. Purple: how much more often housing and food needs appear.
          Both are assumptions for a Pacific Northwest city.
        </p>
      </Section>

      {(['economy', 'credits', 'fund', 'projects', 'people', 'trust', 'network', 'value'] as const).map(
        (g) => (
          <Section key={g} title={GROUP_LABEL[g]}>
            <ul className="divide-y divide-rule border-y border-rule">
              {Object.values(ASSUMPTIONS)
                .filter((a) => a.group === g)
                .map((a) => (
                  <li
                    key={a.key}
                    id={a.key}
                    className="grid scroll-mt-24 gap-x-6 gap-y-1 py-3.5 sm:grid-cols-[1fr_auto]"
                  >
                    <div>
                      <div className="font-display font-semibold">{a.label}</div>
                      <div className="text-[0.95rem] text-ink-2">{a.why}</div>
                    </div>
                    <div className="num text-right text-[1.15rem] font-semibold sm:w-40">
                      {a.value}{' '}
                      <span className="font-body text-[0.82rem] font-normal text-ink-3">{a.unit}</span>
                    </div>
                  </li>
                ))}
            </ul>
            {g === 'projects' && (
              <p className="mt-3 max-w-[66ch] text-[0.95rem] text-ink-2">
                Matching weights: fit of skills, items or tags 40%, nearness 25% (same neighborhood 1, next
                door 0.7, two steps 0.4, further 0.15), schedule 15%, budget 10%, amount 10%.
              </p>
            )}
            {g === 'trust' && (
              <ul className="mt-4 space-y-1 text-[0.95rem] text-ink-2">
                {TRUST_RULES.map((r) => (
                  <li key={r.level}>
                    <span className="font-display font-medium text-ink">
                      {r.level[0].toUpperCase() + r.level.slice(1)}:
                    </span>{' '}
                    {r.rule}
                  </li>
                ))}
                {Object.values(GATED_CATEGORIES).map((x) => (
                  <li key={x}>{x}</li>
                ))}
                <li>A HAUS steward offers a room only to someone at least known in the network.</li>
              </ul>
            )}
            {g === 'value' && (
              <ul className="mt-4 grid gap-x-8 gap-y-1 text-[0.92rem] text-ink-2 sm:grid-cols-2">
                {ITEM_KEYS.map((k) => (
                  <li key={k} className="flex justify-between gap-3">
                    <span>{ITEMS[k].label}</span>
                    <span className="num">
                      ${ITEMS[k].value} per {ITEMS[k].one}
                      {ITEMS[k].perish ? `, loses ${Math.round(ITEMS[k].perish * 100)}% a week` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        ),
      )}

      <Section title="Who can see what">
        <ul className="prose-tight max-w-[66ch] list-disc space-y-1.5 pl-5 text-[1.02rem]">
          <li>
            Every post is visible to its owner&rsquo;s chosen audience: only them, their pod (everyone in the
            same neighborhood) or the whole network. Blue never ranks a post you are not allowed to see.
          </li>
          <li>
            Someone can answer your post only if they can see it, and only if your neighborhood setting lets
            them place you. People you have already worked or exchanged with can always reach you.
          </li>
          <li>
            Projects can invite you only if your skills are visible to them: everywhere with network, your own
            neighborhood with pod, nowhere with only me.
          </li>
          <li>
            Sellers approach you only if their price fits the budget on your post, or your budget band if you
            share it.
          </li>
          <li>
            Needs raised at a listening session are heard by everyone in the room, and carried by the
            orchestrators to every place in the network, for two weeks. Needs set to only me are never raised.
          </li>
        </ul>
      </Section>

      <Section title="The neighborhood indicators">
        <ul className="divide-y divide-rule border-y border-rule">
          {INDICATOR_KEYS.map((k) => (
            <li key={k} className="py-3">
              <span className="font-display font-semibold">{INDICATOR_LABEL[k]}.</span>{' '}
              <span className="text-ink-2">{INDICATOR_HELP[k]}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[0.92rem] text-ink-3">
          Reach counts a running place fully in its own neighborhood, half next door and a fifth two steps
          away. Every week&rsquo;s values are recorded so the map can replay them.
        </p>
      </Section>

      <Section title="What this is">
        <div className="prose-tight max-w-[66ch] text-[1.02rem]">
          <p>
            A model for thinking through how a cooperative network could work. The neighborhood names and
            rough geography are real. The people, organizations, spaces, projects, and numbers are invented.
          </p>
          <p>The math was written for this simulation, based on the Blue Voice and CACOON ideas.</p>
        </div>
      </Section>
      {!world.player && <Empty title="You have not arrived in this world yet." to="/arrive" cta="Arrive" />}
    </div>
  );
}
