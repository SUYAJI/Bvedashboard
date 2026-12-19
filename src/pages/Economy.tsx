import { useMemo, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { toast } from 'sonner';
import { useWorld, usePlayer, dispatch } from '../sim/store.ts';
import type { World, FundRound, Id } from '../sim/types.ts';
import {
  CAT_INFO,
  flowLinks,
  creditWeeks,
  creditSummary,
  viability,
  hoodEconomy,
  journalTotals,
  shadowTotals,
  myStatement,
  HEALTH_LABEL,
  HEALTH_TONE,
  type FlowCat,
  type Viability,
} from '../sim/econview.ts';
import { currentRound, fundAvailable, panelDraft, support, outcomeOf, draftTotal } from '../sim/fund.ts';
import { offersAt, redeemBlock, usesThisWeek, runs } from '../sim/economy.ts';
import { bal, FUND } from '../sim/accounts.ts';
import { ASSUMPTIONS, A } from '../sim/assumptions.ts';
import { weekLabel, monthName, seasonName, harvestFactor } from '../sim/calendar.ts';
import { coworkers } from '../sim/trust.ts';
import { Circulation } from '../app/Circulation.tsx';
import { Glyph, BasisTag, BasisLegend, Tabs, LineChart, Ring, Bar } from '../app/econ-ui.tsx';
import { Section, Empty, Spark, hoodName, actorName, money } from '../app/ui.tsx';

const SUBNAV = [
  { to: '/economy', label: 'Circulation', end: true },
  { to: '/economy/fund', label: 'Cooperation Fund' },
  { to: '/economy/futures', label: 'Futures lab' },
  { to: '/economy/credits', label: 'Community Credits' },
  { to: '/economy/places', label: 'Places and costs' },
];

export function EconomyLayout() {
  const w = useWorld();
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-display text-[0.92rem] text-ink-3">
            Week {w.week + 1}, {weekLabel(w.week)}, {monthName(w.week)} &middot; {seasonName(w.week)}
          </div>
          <h1 className="mt-1">The cooperative economy</h1>
        </div>
      </div>
      <p className="mt-2 max-w-[68ch] text-[1.08rem] text-ink-2">
        How the network turns what people have into what places need: hours, goods, simulated dollars and
        Community Credits, each counted on its own terms. All money here is invented, and the rules are a
        proposal to explore, not a description of how anything currently runs.
      </p>
      <nav aria-label="Economy" className="mt-5 flex gap-1 overflow-x-auto border-b border-rule pb-px">
        {SUBNAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) =>
              `-mb-px whitespace-nowrap border-b-2 px-3 py-2 font-display text-[0.95rem] ${isActive ? 'border-ink font-semibold text-ink' : 'border-transparent text-ink-2 hover:text-ink'}`
            }
          >
            {n.label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-7">
        <Outlet />
      </div>
    </div>
  );
}

// ---- Overview: circulation ---------------------------------------------------------

function weekSeries(w: World, f: (wk: number) => number, n = 12) {
  const out: number[] = [];
  for (let wk = Math.max(1, w.week - n + 1); wk <= w.week; wk++) out.push(f(wk));
  return out;
}

function linkSum(w: World, wk: number, pred: (k: string) => boolean) {
  return Object.entries(w.links[wk] ?? {}).reduce((s, [k, v]) => s + (pred(k) ? v : 0), 0);
}

export function EconomyOverview() {
  const w = useWorld();
  const [cat, setCat] = useState<FlowCat>('goods');
  const [weeks, setWeeks] = useState(4);
  const [byHood, setByHood] = useState(false);
  const has = w.week > 0;
  const hoursS = weekSeries(w, (wk) =>
    linkSum(w, wk, (k) => k.startsWith('hours|') && (k.includes('|place:') || k.endsWith('|pool:store'))),
  );
  const goodsS = weekSeries(w, (wk) =>
    linkSum(w, wk, (k) => k.startsWith('goods|') && (k.includes('|pool:store') || k.includes('|place:'))),
  );
  const moneyS = weekSeries(w, (wk) => {
    const t = journalTotals(w, 'money', wk);
    return (
      (t.dues ?? 0) +
      (t.pledge ?? 0) +
      (t.contribution ?? 0) +
      (t.sponsor ?? 0) +
      (t.income ?? 0) +
      (t.rent ?? 0)
    );
  });
  const credS = weekSeries(w, (wk) => {
    const t = journalTotals(w, 'credits', wk);
    return (t.redeemed ?? 0) + (t.swap ?? 0) + (t.gift ?? 0);
  });
  const last = (s: number[]) => Math.round(s[s.length - 1] ?? 0);
  const shadow = shadowTotals(w, 4);
  const views = w.projects.map((p) => viability(w, p));
  const order: Record<string, number> = {
    stopped: 0,
    struggling: 1,
    building: 2,
    steady: 3,
    thriving: 4,
    complete: 5,
  };
  views.sort((a, b) => order[a.health] - order[b.health]);

  return (
    <div>
      {!has && (
        <Empty title="Nothing has moved yet">
          The simulation is at its first week. Arrive and let a week pass, or open the futures lab to run the
          winter scenario.
        </Empty>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Tile
          cat="hours"
          title="Hours given at places"
          value={`${last(hoursS)}`}
          unit="hours this week"
          series={hoursS}
          note="Crews, building and running places. Every hour earns one credit."
        />
        <Tile
          cat="goods"
          title="Goods pooled and sent"
          value={`${last(goodsS)}`}
          unit="items this week"
          series={goodsS}
          note="Into the Storehouse and out to places, including what was bought together."
        />
        <Tile
          cat="money"
          title="Simulated dollars in"
          value={money(last(moneyS))}
          unit="this week"
          series={moneyS}
          note="Dues, pledges, host contributions, fees and rent. Invented money."
        />
        <Tile
          cat="credits"
          title="Credits used"
          value={`${last(credS)}`}
          unit="this week"
          series={credS}
          note="Spent on extras at places, paid for time swaps, or given."
        />
      </div>

      <Section
        title="Where things moved"
        lead="Follow one kind of thing at a time. Hover a place to see only its flows; select it to visit. Dashed loops run backwards, like a house sending its surplus to the fund."
      >
        <div className="panel p-4 md:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              label="What to follow"
              value={cat}
              onChange={setCat}
              options={(['goods', 'hours', 'money', 'credits'] as FlowCat[]).map((c) => ({
                id: c,
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    <Glyph cat={c} /> {CAT_INFO[c].label}
                  </span>
                ),
              }))}
            />
            <div className="flex flex-wrap items-center gap-3">
              <Tabs
                label="Window"
                value={String(weeks)}
                onChange={(v) => setWeeks(Number(v))}
                options={[
                  { id: '1', label: 'This week' },
                  { id: '4', label: '4 weeks' },
                  { id: '12', label: '12 weeks' },
                ]}
              />
              <label className="inline-flex items-center gap-2 font-display text-[0.9rem] text-ink-2">
                <input type="checkbox" checked={byHood} onChange={(e) => setByHood(e.target.checked)} /> By
                neighborhood
              </label>
            </div>
          </div>
          <p className="mt-3 text-[0.92rem] text-ink-2">
            <Glyph cat={cat} /> {CAT_INFO[cat].what} <BasisTag k="measured" />
          </p>
          <div className="mt-3">
            <Circulation w={w} cat={cat} weeks={weeks} byHood={byHood} />
          </div>
        </div>
      </Section>

      <Section
        title="On one scale, as an estimate"
        lead="The four kinds are never added together in the accounts. For a rough sense of proportion only, here are the last four weeks at the model's shadow prices."
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="obj p-4">
            <div className="flex items-center gap-2 font-display text-ink-2">
              <Glyph cat="hours" /> Hours at places <BasisTag k="estimated" />
            </div>
            <div className="num mt-1 text-[1.5rem] font-semibold">{money(shadow.hoursValue)}</div>
            <div className="text-[0.88rem] text-ink-3">
              {shadow.hours} hours at ${ASSUMPTIONS.shadowHourValue.value} an hour, a nominal shadow price,
              not a wage
            </div>
          </div>
          <div className="obj p-4">
            <div className="flex items-center gap-2 font-display text-ink-2">
              <Glyph cat="goods" /> Goods sent and given <BasisTag k="estimated" />
            </div>
            <div className="num mt-1 text-[1.5rem] font-semibold">{money(shadow.goodsValue)}</div>
            <div className="text-[0.88rem] text-ink-3">
              At each item&rsquo;s shadow price, listed on the model page
            </div>
          </div>
          <div className="obj p-4">
            <div className="flex items-center gap-2 font-display text-ink-2">
              <Glyph cat="money" /> Simulated dollars in <BasisTag k="measured" />
            </div>
            <div className="num mt-1 text-[1.5rem] font-semibold">{money(shadow.moneyIn)}</div>
            <div className="text-[0.88rem] text-ink-3">Counted as entered, all of it invented</div>
          </div>
        </div>
      </Section>

      <Section
        title="Places: what keeps them going"
        aside={
          <Link to="/economy/places" className="btn-quiet">
            Every place in detail
          </Link>
        }
        lead="Status comes from each place's own record: its scarcest input, its condition, its cash and its running costs."
      >
        <div className="grid gap-3 md:grid-cols-2">
          {views.slice(0, 6).map((v) => (
            <ViabilityRow key={v.p.id} v={v} w={w} />
          ))}
        </div>
      </Section>

      <Neighborhoods w={w} />
      <FundTeaser w={w} />

      <Section title="How to read the numbers">
        <BasisLegend />
      </Section>
    </div>
  );
}

function Tile({
  cat,
  title,
  value,
  unit,
  series,
  note,
}: {
  cat: FlowCat;
  title: string;
  value: string;
  unit: string;
  series: number[];
  note: string;
}) {
  return (
    <div className="obj p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-display text-[0.92rem] text-ink-2">
          <Glyph cat={cat} size={13} /> {title}
        </div>
        <BasisTag k="measured" />
      </div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <div>
          <span className="num text-[1.7rem] font-semibold leading-none">{value}</span>{' '}
          <span className="text-[0.88rem] text-ink-3">{unit}</span>
        </div>
        <Spark values={series} max={Math.max(1, ...series)} tone={CAT_INFO[cat].color} w={92} h={26} />
      </div>
      <p className="mt-2 text-[0.86rem] leading-snug text-ink-3">{note}</p>
    </div>
  );
}

export function ViabilityRow({ v, w, detailed = false }: { v: Viability; w: World; detailed?: boolean }) {
  const p = v.p;
  const runwayText = !Number.isFinite(v.runway)
    ? 'covers its costs'
    : `${Math.floor(v.runway)} weeks of cash`;
  return (
    <article className="obj p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            to={`/places/${p.spaceId}`}
            className="font-display text-[1.05rem] font-semibold leading-tight hover:underline"
          >
            {p.name}
          </Link>
          <div className="text-[0.85rem] text-ink-3">{hoodName(w, p.neighborhoodId)}</div>
        </div>
        <span className={HEALTH_TONE[v.health]}>{HEALTH_LABEL[v.health]}</span>
      </div>
      <ul className="mt-2 space-y-0.5 text-[0.92rem] text-ink-2">
        {v.causes.slice(0, detailed ? 5 : 2).map((c, i) => (
          <li key={i}>{c}</li>
        ))}
      </ul>
      {(runs(p) || detailed) && p.stage !== 'building' && (
        <div className="mt-3 grid grid-cols-3 gap-3 text-[0.84rem]">
          <div>
            <div className="text-ink-3">Cash</div>
            <div className="num font-semibold">{money(v.cash)}</div>
            <div className="text-ink-3">{runwayText}</div>
          </div>
          <div>
            <div className="text-ink-3">Condition</div>
            <div className="num font-semibold">
              {p.operation.repairCost > 0 ? `${Math.round(v.condition * 100)}%` : 'n/a'}
            </div>
            <div className="text-ink-3">wears with use</div>
          </div>
          <div>
            <div className="text-ink-3">Output</div>
            <div className="num font-semibold">{Math.round(v.utilization * 100)}%</div>
            <div className="text-ink-3">of capacity</div>
          </div>
        </div>
      )}
      {detailed && v.cashSeries.length > 1 && (
        <div className="mt-3 flex items-center gap-3 text-[0.84rem] text-ink-3">
          <span>Cash, last {v.cashSeries.length} weeks</span>
          <Spark
            values={v.cashSeries.map((x) => Math.max(0, x))}
            max={Math.max(1, ...v.cashSeries)}
            tone="#3d4a46"
            w={140}
            h={24}
          />
        </div>
      )}
    </article>
  );
}

function Neighborhoods({ w }: { w: World }) {
  const rows = hoodEconomy(w, 4).sort((a, b) => b.hoursGiven - a.hoursGiven);
  const maxH = Math.max(1, ...rows.map((r) => Math.max(r.hoursGiven, r.hoursHere)));
  const maxF = Math.max(1, ...rows.map((r) => r.fundIn));
  return (
    <Section
      title="Neighborhoods give and receive differently"
      lead="Hours its people gave anywhere in the last four weeks, against hours given at places located there; credits its people hold; fund money its places have received so far."
    >
      <div className="panel overflow-x-auto p-4">
        <table className="w-full min-w-[560px] text-[0.9rem]">
          <thead>
            <tr className="text-left font-display text-[0.82rem] text-ink-3">
              <th className="py-1 pr-3 font-medium">Neighborhood</th>
              <th className="py-1 pr-3 font-medium">
                <Glyph cat="hours" /> Hours given / at places here
              </th>
              <th className="py-1 pr-3 font-medium">
                <Glyph cat="credits" /> Credits held
              </th>
              <th className="py-1 pr-3 font-medium">
                <Glyph cat="money" /> Fund received
              </th>
              <th className="py-1 font-medium">
                <Glyph cat="money" /> Dues a week
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-rule/70 align-middle">
                <td className="py-1.5 pr-3 font-display">
                  {r.name} <span className="text-ink-3">({r.people})</span>
                </td>
                <td className="py-1.5 pr-3">
                  <div className="flex items-center gap-2">
                    <div className="relative h-3 w-40">
                      <div
                        className="absolute inset-y-0 left-0 rounded-sm bg-ink-2/70"
                        style={{ width: `${(r.hoursGiven / maxH) * 100}%`, height: '45%' }}
                      />
                      <div
                        className="absolute bottom-0 left-0 rounded-sm bg-ink-3/40"
                        style={{ width: `${(r.hoursHere / maxH) * 100}%`, height: '45%' }}
                      />
                    </div>
                    <span className="num text-ink-2">
                      {r.hoursGiven} / {r.hoursHere}
                    </span>
                  </div>
                </td>
                <td className="num py-1.5 pr-3">{r.credits}</td>
                <td className="py-1.5 pr-3">
                  <div className="flex items-center gap-2">
                    <div
                      className="h-2 rounded-sm bg-moss/70"
                      style={{ width: `${Math.max(2, (r.fundIn / maxF) * 80)}px` }}
                    />
                    <span className="num">{money(r.fundIn)}</span>
                  </div>
                </td>
                <td className="num py-1.5">{money(r.duesWeekly)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-[0.84rem] text-ink-3">
          Upper bar: hours given by people who live there. Lower bar: hours given at places located there. A
          gap means a neighborhood is mostly helping elsewhere, or mostly being helped.{' '}
          <BasisTag k="measured" />
        </p>
      </div>
    </Section>
  );
}

function FundTeaser({ w }: { w: World }) {
  const r = currentRound(w);
  const f = fundAvailable(w);
  return (
    <Section
      title="The Cooperation Fund"
      aside={
        <Link to="/economy/fund" className="btn-quiet">
          Open the fund
        </Link>
      }
    >
      <div className="panel grid gap-5 p-5 md:grid-cols-[180px_1fr]">
        <Vessel balance={f.balance} floor={f.floor} pool={w.fund.matchPool - w.fund.matched} />
        <div>
          {r ? (
            <>
              <h3>
                Round {r.n} decides at the end of week {r.decidesWeek} ({weekLabel(r.decidesWeek)})
              </h3>
              <p className="mt-1 text-ink-2">
                {r.proposals.length} requests totalling {money(r.proposals.reduce((s, p) => s + p.amount, 0))}
                ; about {money(f.spendable)} can be spent after keeping{' '}
                {Math.round(w.policy.reserveFloor * 100)}% in reserve. A panel of seven members drafts an
                allocation; anyone may put forward another and members choose between them.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link to="/economy/futures" className="btn-primary">
                  Compare futures for this round
                </Link>
                <Link to="/economy/fund" className="btn-secondary">
                  See the requests
                </Link>
              </div>
            </>
          ) : (
            <p className="text-ink-2">The fund is switched off in this world.</p>
          )}
        </div>
      </div>
    </Section>
  );
}

/** The fund as a vessel: water level is the balance, the dashed line is the reserve floor, the ring band is money set aside to match pledges. */
export function Vessel({
  balance,
  floor,
  pool = 0,
  spend = 0,
  max,
}: {
  balance: number;
  floor: number;
  pool?: number;
  spend?: number;
  max?: number;
}) {
  const cap = Math.max(max ?? 0, balance, 600) * 1.15;
  const H = 170;
  const W = 150;
  const y = (v: number) => 12 + (1 - v / cap) * (H - 24);
  const level = y(balance);
  const after = y(Math.max(0, balance - spend));
  return (
    <svg
      viewBox={`0 0 ${W + 16} ${H + 18}`}
      className="mx-auto block h-auto w-full max-w-[180px]"
      role="img"
      aria-label={`Fund balance ${money(balance)}, reserve floor ${money(floor)}`}
    >
      <defs>
        <clipPath id="vessel-clip">
          <path
            d={`M20,10 L20,${H - 18} Q20,${H - 4} 34,${H - 4} L116,${H - 4} Q130,${H - 4} 130,${H - 18} L130,10 Z`}
          />
        </clipPath>
      </defs>
      <g clipPath="url(#vessel-clip)">
        <rect x="0" y={level} width={W} height={H} fill="#e4e8e6" />
        {spend > 0 && (
          <rect x="0" y={level} width={W} height={Math.max(0, after - level)} fill="#3d4a46" opacity="0.25" />
        )}
        <rect x="0" y={after} width={W} height={H} fill="#3d4a46" opacity="0.55" />
      </g>
      <path
        d={`M20,10 L20,${H - 18} Q20,${H - 4} 34,${H - 4} L116,${H - 4} Q130,${H - 4} 130,${H - 18} L130,10`}
        fill="none"
        stroke="#121416"
        strokeWidth="2"
      />
      <line x1="16" x2="134" y1={y(floor)} y2={y(floor)} stroke="#121416" strokeDasharray="4 3" />
      <text
        x="136"
        y={y(floor) + 4}
        fontSize="10"
        fontFamily="Bricolage Grotesque, sans-serif"
        fill="#4a4f54"
      >
        floor
      </text>
      <text
        x="75"
        y={Math.min(H - 10, level + 18)}
        textAnchor="middle"
        fontSize="15"
        fontWeight="700"
        fontFamily="Bricolage Grotesque, sans-serif"
        fill="#121416"
      >
        {money(balance)}
      </text>
      {spend > 0 && (
        <text
          x="75"
          y={Math.min(H - 10, level + 34)}
          textAnchor="middle"
          fontSize="10.5"
          fontFamily="Bricolage Grotesque, sans-serif"
          fill="#121416"
        >
          {money(spend)} in this draft
        </text>
      )}
      {pool > 0 && (
        <text
          x="75"
          y={H + 14}
          textAnchor="middle"
          fontSize="10.5"
          fontFamily="Bricolage Grotesque, sans-serif"
          fill="#4a4f54"
        >
          {money(pool)} set aside to match pledges
        </text>
      )}
    </svg>
  );
}

// ---- The Cooperation Fund --------------------------------------------------------

const KIND_LABEL: Record<string, string> = {
  build: 'Finish a stage',
  materials: 'Buy materials',
  operate: 'Running costs',
  repair: 'Repairs',
  'winter-food': 'Winter food',
  match: 'Pledge matching',
};

export function FundPage() {
  const { world: w, me } = usePlayer();
  const r = currentRound(w);
  const f = fundAvailable(w);
  const decided = w.fund.rounds
    .filter((x) => x.status === 'decided')
    .slice()
    .reverse();
  const flows = useMemo(() => {
    const ins: Record<string, number> = {};
    const outs: Record<string, number> = {};
    for (const e of w.journal) {
      if (e.cat !== 'money') continue;
      if (e.to === FUND) ins[e.kind] = (ins[e.kind] ?? 0) + e.amount;
      if (e.from === FUND) outs[e.kind] = (outs[e.kind] ?? 0) + e.amount;
    }
    return { ins, outs };
  }, [w]);
  const balanceSeries = w.history.slice(-24).map((h) => h.fund ?? 0);
  return (
    <div>
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <div>
          <Vessel balance={f.balance} floor={f.floor} pool={w.fund.matchPool - w.fund.matched} />
          <div className="mt-2 text-center text-[0.84rem] text-ink-3">
            Simulated dollars. <BasisTag k="measured" />
          </div>
        </div>
        <div>
          <h2>A shared pot, decided together</h2>
          <p className="mt-2 max-w-[66ch] text-ink-2">
            Members pay dues that fit their budget ({money(A.duesTight)}, {money(A.duesModest)} or{' '}
            {money(A.duesComfortable)} a week); places with income send {Math.round(A.surplusShare * 100)}% of
            what they hold beyond {A.reserveWeeks} weeks of running costs. Once a month, at the listening
            session, the pot is allocated. Places put forward requests computed from their own state; a panel
            of seven members drawn by lot drafts an allocation; anyone may put forward another; each member
            supports the draft that better serves what they care about.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="obj p-4">
              <div className="font-display font-semibold">Came in, last 13 weeks</div>
              <ul className="mt-2 space-y-1 text-[0.92rem]">
                {Object.entries(flows.ins)
                  .sort((a, b) => b[1] - a[1])
                  .map(([k, v]) => (
                    <li key={k} className="flex justify-between">
                      <span>
                        {(
                          {
                            dues: 'Members’ dues',
                            surplus: 'Surplus from places',
                            contribution: 'One-off contributions',
                            seed: 'Starting balance',
                          } as Record<string, string>
                        )[k] ?? k}
                      </span>
                      <span className="num">{money(v)}</span>
                    </li>
                  ))}
              </ul>
            </div>
            <div className="obj p-4">
              <div className="font-display font-semibold">Went out, last 13 weeks</div>
              <ul className="mt-2 space-y-1 text-[0.92rem]">
                {Object.entries(flows.outs)
                  .sort((a, b) => b[1] - a[1])
                  .map(([k, v]) => (
                    <li key={k} className="flex justify-between">
                      <span>
                        {(
                          { allocation: 'Allocations to places', match: 'Matched pledges' } as Record<
                            string,
                            string
                          >
                        )[k] ?? k}
                      </span>
                      <span className="num">{money(v)}</span>
                    </li>
                  ))}
                {!Object.keys(flows.outs).length && (
                  <li className="text-ink-3">
                    Nothing yet. The first round decides in week {w.fund.rounds[0]?.decidesWeek}.
                  </li>
                )}
              </ul>
            </div>
          </div>
          {balanceSeries.length > 2 && (
            <div className="mt-4">
              <LineChart
                xs={w.history.slice(-24).map((h) => h.week)}
                series={[{ id: 'fund', label: 'Fund balance', color: '#3d4a46', values: balanceSeries }]}
                height={150}
                format={(v) => `$${Math.round(v)}`}
              />
            </div>
          )}
        </div>
      </div>

      {r && <RoundDetail w={w} r={r} spendable={f.spendable} canDraft={!!me} />}

      <Section
        title="Contribute"
        lead="Your dues and contributions go into the same pot as everyone else's. All simulated: nothing real is collected."
      >
        {me ? (
          <ContributeForm dues={me.dues} />
        ) : (
          <Empty title="Arrive to join the fund" to="/arrive" cta="Arrive">
            Members are the people who decide the rounds.
          </Empty>
        )}
      </Section>

      <Section
        title="Past rounds and what they achieved"
        lead="Each allocation stated what it was for. These checks compare that with what then happened at the place."
      >
        {decided.length ? (
          decided.map((d) => <PastRound key={d.n} w={w} r={d} />)
        ) : (
          <Empty title="No rounds decided yet">
            The first round decides at the end of week {w.fund.rounds[0]?.decidesWeek}.
          </Empty>
        )}
      </Section>

      <Section title="The rules this fund runs on">
        <ul className="grid gap-2 text-[0.95rem] text-ink-2 md:grid-cols-2">
          <li className="obj p-3">
            <b className="font-display text-ink">Separate accounts.</b> Dollars, credits, hours and goods are
            recorded separately. Credits cannot be bought with dollars or turned into them.
          </li>
          <li className="obj p-3">
            <b className="font-display text-ink">A floor.</b> At least{' '}
            {Math.round(w.policy.reserveFloor * 100)}% stays in reserve each round. Drafts may keep more,
            never less.
          </li>
          <li className="obj p-3">
            <b className="font-display text-ink">Requests come from state.</b> A stage short of money, a
            running-cost gap, worn condition, winter food. The basis is shown with each one.
          </li>
          <li className="obj p-3">
            <b className="font-display text-ink">Members choose between drafts.</b> Each compares them by what
            they value: essentials, their own neighborhood, places they work at, and how much they want kept
            in reserve. <BasisTag k="assumed" />
          </li>
          <li className="obj p-3">
            <b className="font-display text-ink">Partial funding is allowed.</b> Money for a stage counts
            toward it; the stage still needs everything else.
          </li>
          <li className="obj p-3">
            <b className="font-display text-ink">Unused match money returns.</b> Pledge-matching left at the
            end of a round goes back into the pot.
          </li>
        </ul>
      </Section>
    </div>
  );
}

function RoundDetail({
  w,
  r,
  spendable,
  canDraft,
}: {
  w: World;
  r: FundRound;
  spendable: number;
  canDraft: boolean;
}) {
  const pd = panelDraft(w, r, spendable);
  const mine = r.playerDraft;
  const s = mine ? support(w, r, pd, mine, spendable) : null;
  const panelNames = r.panel.map((id) => actorName(w, id).split(' ')[0]).join(', ');
  return (
    <Section
      title={`Round ${r.n}: decides at the end of week ${r.decidesWeek}`}
      aside={
        <Link to="/economy/futures" className="btn-primary">
          Explore futures and draft
        </Link>
      }
      lead={`About ${money(spendable)} can be spent. The panel this round: ${panelNames}. Their draft is recomputed as the pot changes; members compare it with any draft you put forward.`}
    >
      <div className="panel overflow-x-auto p-4">
        <table className="w-full min-w-[640px] text-[0.92rem]">
          <thead>
            <tr className="text-left font-display text-[0.82rem] text-ink-3">
              <th className="py-1 pr-3 font-medium">Request</th>
              <th className="py-1 pr-3 font-medium">Why</th>
              <th className="py-1 pr-3 text-right font-medium">Asks</th>
              <th className="py-1 pr-3 text-right font-medium">Panel</th>
              {mine && <th className="py-1 text-right font-medium">Yours</th>}
            </tr>
          </thead>
          <tbody>
            {r.proposals.map((p) => (
              <tr key={p.id} className="border-t border-rule/70 align-top">
                <td className="py-2 pr-3">
                  <div className="font-display font-medium">{p.purpose}</div>
                  <div className="text-[0.84rem] text-ink-3">
                    {KIND_LABEL[p.kind]}
                    {p.essential ? ' · essential' : ''}
                  </div>
                </td>
                <td className="py-2 pr-3 text-ink-2">{p.basis}</td>
                <td className="num py-2 pr-3 text-right">{money(p.amount)}</td>
                <td className="num py-2 pr-3 text-right">
                  {pd[p.id] ? money(pd[p.id]) : <span className="text-ink-3">0</span>}
                </td>
                {mine && (
                  <td className="num py-2 text-right">
                    {mine[p.id] ? money(mine[p.id]) : <span className="text-ink-3">0</span>}
                  </td>
                )}
              </tr>
            ))}
            <tr className="border-t border-rule font-display">
              <td className="py-2 pr-3" colSpan={2}>
                Total, and kept beyond the floor
              </td>
              <td />
              <td className="num py-2 pr-3 text-right">
                {money(draftTotal(pd))}{' '}
                <span className="text-ink-3">/ {money(spendable - draftTotal(pd))}</span>
              </td>
              {mine && (
                <td className="num py-2 text-right">
                  {money(draftTotal(mine))}{' '}
                  <span className="text-ink-3">/ {money(spendable - draftTotal(mine))}</span>
                </td>
              )}
            </tr>
          </tbody>
        </table>
        {s && (
          <p className="mt-3 text-ink-2">
            If members chose now: <b className="font-display">{s.player}</b> would support your draft and{' '}
            <b className="font-display">{s.panel}</b> the panel&rsquo;s, of {s.voters} voting members.{' '}
            <BasisTag k="assumed" />
          </p>
        )}
        {!canDraft && (
          <p className="mt-3 text-[0.92rem] text-ink-3">Arrive to put forward a draft of your own.</p>
        )}
      </div>
    </Section>
  );
}

function PastRound({ w, r }: { w: World; r: FundRound }) {
  const total = draftTotal(r.allocations);
  const tone: Record<string, string> = {
    achieved: 'chip-moss',
    'in progress': 'chip-blue',
    missed: 'chip-plum',
    'not funded': 'chip-gray',
  };
  return (
    <article className="obj mb-3 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3>
          Round {r.n}, decided week {r.decidesWeek}
        </h3>
        <div className="text-[0.9rem] text-ink-2">
          {money(total)} of {money(r.available ?? 0)} allocated &middot;{' '}
          {r.adopted === 'player'
            ? 'your draft adopted'
            : r.adopted === 'forced'
              ? 'explored draft'
              : 'panel draft adopted'}
          {r.support ? ` (${r.support.player} for yours, ${r.support.panel} for the panel)` : ''}
        </div>
      </div>
      <ul className="mt-2 divide-y divide-rule/60">
        {r.proposals.map((p) => {
          const o = outcomeOf(w, r, p);
          return (
            <li
              key={p.id}
              className="flex flex-wrap items-baseline justify-between gap-2 py-1.5 text-[0.92rem]"
            >
              <span className="min-w-0 flex-1">
                {p.purpose}{' '}
                <span className="text-ink-3">
                  &middot; {r.allocations?.[p.id] ? money(r.allocations[p.id]) : 'nothing'} of{' '}
                  {money(p.amount)}
                </span>
                <br />
                <span className="text-[0.86rem] text-ink-3">
                  {p.intent}. {o.note}
                </span>
              </span>
              <span className={tone[o.status]}>{o.status}</span>
            </li>
          );
        })}
      </ul>
    </article>
  );
}

function ContributeForm({ dues }: { dues: number }) {
  const [amount, setAmount] = useState(50);
  const [d, setD] = useState(dues);
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div className="obj p-4">
        <div className="font-display font-semibold">A one-off contribution</div>
        <div className="mt-2 flex items-center gap-2">
          <span className="font-display">$</span>
          <input
            className="field max-w-[120px]"
            type="number"
            min={1}
            max={2000}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            aria-label="Contribution in simulated dollars"
          />
          <button
            className="btn-moss"
            onClick={() => {
              if (dispatch({ type: 'fund-contribute', dollars: amount }))
                toast('Added to the fund (simulated)', {
                  description: `$${amount} goes into the next round.`,
                });
            }}
          >
            Contribute
          </button>
        </div>
        <p className="mt-2 text-[0.86rem] text-ink-3">
          Simulated. It changes what the next round can allocate.
        </p>
      </div>
      <div className="obj p-4">
        <div className="font-display font-semibold">Weekly dues</div>
        <div className="mt-2 flex items-center gap-2">
          <span className="font-display">$</span>
          <input
            className="field max-w-[120px]"
            type="number"
            min={0}
            max={50}
            value={d}
            onChange={(e) => setD(Number(e.target.value))}
            aria-label="Weekly dues in simulated dollars"
          />
          <button
            className="btn-secondary"
            onClick={() => {
              if (dispatch({ type: 'set-dues', dollars: d })) toast('Dues updated');
            }}
          >
            Set
          </button>
        </div>
        <p className="mt-2 text-[0.86rem] text-ink-3">
          Currently ${dues} a week. Paying nothing does not take away your say.
        </p>
      </div>
    </div>
  );
}

// ---- Community Credits ---------------------------------------------------------------

export function CreditsPage() {
  const { world: w, me } = usePlayer();
  const sum = creditSummary(w);
  const weeks = creditWeeks(w, 12);
  const myBal = me ? bal(w, 'credits', me.id) : 0;
  const statement = me
    ? myStatement(w, me.id)
        .filter((e) => e.cat === 'credits')
        .slice(0, 14)
    : [];
  const offers = w.projects.flatMap((p) => offersAt(w, p).map((o) => ({ p, o })));
  const hist = useMemo(() => {
    const bins = [-10, 0, 5, 10, 20, 40, 80, Infinity];
    const counts = bins
      .slice(0, -1)
      .map((lo, i) => ({
        lo,
        hi: bins[i + 1],
        n: sum.balances.filter((b) => b >= lo && b < bins[i + 1]).length,
      }));
    return counts;
  }, [sum.balances]);
  const maxBin = Math.max(1, ...hist.map((h) => h.n));
  return (
    <div>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          <h2>An hour for an hour</h2>
          <div className="prose-tight mt-2 max-w-[66ch] text-ink-2">
            <p>
              CACOON&rsquo;s first materials described credits for participation, exchange and services. There
              are no surviving formulas, so this is a proposed design, built to be consistent and to show what
              credits could do.
            </p>
            <p>
              Credits are created only when someone works an hour at a place: one credit per hour, whoever
              gives it. They are spent on help from neighbors, an hour for an hour, and on extras that places
              offer from spare capacity. Places pay their crews from credits they have taken in before the
              commons issues new ones. Balances above {A.demurrageFloor} slowly fade back, so nobody piles up
              a claim on other people&rsquo;s time. Essentials (meals, rooms, care, urgent rides) are never
              priced in credits.
            </p>
          </div>
        </div>
        <div className="panel p-4">
          {me ? (
            <div className="flex items-center gap-4">
              <div className="relative">
                <Ring
                  value={Math.max(0, myBal)}
                  max={Math.max(20, sum.max)}
                  size={84}
                  label={`Your balance ${Math.round(myBal)} credits`}
                />
                <div className="absolute inset-0 flex items-center justify-center font-display text-[1.25rem] font-bold">
                  {Math.round(myBal)}
                </div>
              </div>
              <div>
                <div className="font-display font-semibold">Your credits</div>
                <div className="text-[0.9rem] text-ink-2">
                  You may go down to &minus;{A.creditLine} to receive help before you have given any.
                </div>
                <Link to="#use" className="btn-quiet mt-1 px-0">
                  Use them
                </Link>
              </div>
            </div>
          ) : (
            <Empty title="Arrive to hold credits" to="/arrive" cta="Arrive">
              You earn them by working at a place.
            </Empty>
          )}
        </div>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="obj p-4">
          <div className="flex items-center justify-between font-display text-ink-2">
            <span>
              <Glyph cat="credits" /> Held across the network
            </span>
            <BasisTag k="measured" />
          </div>
          <div className="num mt-1 text-[1.6rem] font-semibold">{Math.round(sum.outstanding)}</div>
          <div className="text-[0.86rem] text-ink-3">
            by {sum.holders} people; median balance {sum.median}
          </div>
        </div>
        <div className="obj p-4">
          <div className="flex items-center justify-between font-display text-ink-2">
            <span>Issued, last 4 weeks</span>
            <BasisTag k="measured" />
          </div>
          <div className="num mt-1 text-[1.6rem] font-semibold">{sum.issued4}</div>
          <div className="text-[0.86rem] text-ink-3">
            plus {sum.recycled4} paid from credits places took in
          </div>
        </div>
        <div className="obj p-4">
          <div className="flex items-center justify-between font-display text-ink-2">
            <span>Used, last 4 weeks</span>
            <BasisTag k="measured" />
          </div>
          <div className="num mt-1 text-[1.6rem] font-semibold">{sum.spent4}</div>
          <div className="text-[0.86rem] text-ink-3">extras, time swaps and gifts</div>
        </div>
        <div className="obj p-4">
          <div className="flex items-center justify-between font-display text-ink-2">
            <span>Circulation</span>
            <BasisTag k="indicator" />
          </div>
          <div className="num mt-1 text-[1.6rem] font-semibold">{sum.velocity}</div>
          <div className="text-[0.86rem] text-ink-3">credits used per credit held, last 4 weeks</div>
        </div>
      </div>

      <Section
        title="Where credits go each week"
        lead="Issued against hours worked; recycled by places that took some in; used by people; faded back to the commons. The total held is the commons' running tally, and every account balances to zero."
      >
        <div className="panel p-4">
          <LineChart
            xs={weeks.map((x) => x.week)}
            series={[
              { id: 'issued', label: 'Issued', color: '#1e5bd6', values: weeks.map((x) => x.issued) },
              {
                id: 'recycled',
                label: 'Recycled by places',
                color: '#6f9be8',
                values: weeks.map((x) => x.recycled),
              },
              {
                id: 'used',
                label: 'Used (extras, swaps, gifts)',
                color: '#3d4a46',
                values: weeks.map((x) => x.redeemed + x.swaps + x.gifts),
              },
              {
                id: 'faded',
                label: 'Faded back',
                color: '#7b8187',
                values: weeks.map((x) => x.faded),
                dashed: true,
              },
            ]}
            height={200}
          />
          <div className="mt-2 flex flex-wrap gap-4 text-[0.85rem] text-ink-2">
            {[
              ['#1e5bd6', 'Issued'],
              ['#6f9be8', 'Recycled by places'],
              ['#3d4a46', 'Used'],
              ['#7b8187', 'Faded back'],
            ].map(([c, l]) => (
              <span key={l} className="inline-flex items-center gap-1.5">
                <i className="inline-block h-[3px] w-4 rounded" style={{ background: c }} /> {l}
              </span>
            ))}
          </div>
        </div>
      </Section>

      <Section
        id="use"
        title="Use credits"
        lead="Extras places can spare this week. Each one moves your credits to the place, which pays its own crew with them."
      >
        {!offers.length ? (
          <Empty title="No extras on offer this week">Places offer extras only while they are running.</Empty>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {offers.map(({ p, o }) => {
              const block = me ? redeemBlock(w, me.id, p, o) : 'Arrive first.';
              const left = o.perWeek - usesThisWeek(w, p, o.key);
              return (
                <article key={p.id + o.key} className="obj flex flex-col p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-display font-semibold">{o.label}</div>
                      <div className="text-[0.86rem] text-ink-3">
                        {p.name} &middot; {hoodName(w, p.neighborhoodId)}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 font-display font-semibold text-blue">
                      <Glyph cat="credits" /> {o.credits}
                    </span>
                  </div>
                  <p className="mt-1 flex-1 text-[0.92rem] text-ink-2">{o.detail}</p>
                  <div className="mt-3 flex items-center justify-between gap-2 text-[0.86rem] text-ink-3">
                    <span>
                      {left} of {o.perWeek} left this week
                    </span>
                    <button
                      className="btn-primary"
                      disabled={!!block}
                      title={block ?? undefined}
                      onClick={() => {
                        if (dispatch({ type: 'redeem', projectId: p.id, offerKey: o.key }))
                          toast('Credits used', { description: `${o.credits} credits to ${p.name}.` });
                      }}
                    >
                      Use {o.credits}
                    </button>
                  </div>
                  {block && me && <div className="mt-1 text-right text-[0.82rem] text-ink-3">{block}</div>}
                </article>
              );
            })}
          </div>
        )}
        {me && <GiveCredits w={w} meId={me.id} balance={myBal} />}
      </Section>

      <Section
        title="How balances are spread"
        lead="Number of people at each balance. Below zero means someone has received more help than they have given so far, which the credit line allows."
      >
        <div className="panel p-4">
          <div className="flex h-36 items-end gap-2">
            {hist.map((h) => (
              <div key={h.lo} className="flex flex-1 flex-col items-center justify-end gap-1">
                <span className="num text-[0.8rem] text-ink-2">{h.n}</span>
                <div
                  className="w-full rounded-t-sm"
                  style={{
                    height: `${(h.n / maxBin) * 100}px`,
                    background: h.lo < 0 ? '#c9d2cf' : '#1e5bd6',
                    opacity: h.lo < 0 ? 1 : 0.35 + 0.65 * (h.lo / 80),
                  }}
                />
                <span className="text-center text-[0.75rem] leading-tight text-ink-3">
                  {h.hi === Infinity ? `${h.lo}+` : `${h.lo} to ${h.hi}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {me && (
        <Section title="Your statement" lead="Your recent credit entries, from the network's journal.">
          {statement.length ? (
            <ul className="panel divide-y divide-rule/60 p-2">
              {statement.map((e, i) => {
                const inbound = e.to === me.id;
                return (
                  <li key={i} className="flex justify-between gap-3 px-2 py-1.5 text-[0.92rem]">
                    <span>
                      Week {e.week + 1}: {e.memo}
                    </span>
                    <span className={`num ${inbound ? 'text-blue' : 'text-ink-2'}`}>
                      {inbound ? '+' : '−'}
                      {e.amount}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty title="No entries yet">
              Join a crew and let a week pass. Each hour you actually work earns one credit.
            </Empty>
          )}
        </Section>
      )}

      <Section title="Why this cannot create something from nothing">
        <ul className="grid gap-2 text-[0.95rem] text-ink-2 md:grid-cols-2">
          <li className="obj p-3">
            Credits are issued only for hours worked at a place, and only in the week they are worked. Signing
            up and leaving before the week runs earns nothing.
          </li>
          <li className="obj p-3">
            Every movement is double-entry. The commons&rsquo; balance is exactly minus everything held,
            checked every week by the tests.
          </li>
          <li className="obj p-3">
            Goods and dollars never earn credits, and credits cannot buy dollars. There is no exchange rate to
            arbitrage.
          </li>
          <li className="obj p-3">
            You can receive help on credit (down to &minus;{A.creditLine}), but you cannot give away credits
            you do not have.
          </li>
        </ul>
        <p className="mt-3 text-[0.92rem] text-ink-3">
          Every rule and number is on{' '}
          <Link to="/learn/model" className="underline">
            the model page
          </Link>
          . To see what the network looks like without credits, open the{' '}
          <Link to="/economy/futures?tab=institutions" className="underline">
            institutions experiment
          </Link>
          .
        </p>
      </Section>
    </div>
  );
}

function GiveCredits({ w, meId, balance }: { w: World; meId: Id; balance: number }) {
  const people = coworkers(w, meId);
  const [to, setTo] = useState(people[0] ?? '');
  const [n, setN] = useState(2);
  if (!people.length) return null;
  return (
    <div className="obj mt-3 flex flex-wrap items-center gap-2 p-4">
      <span className="font-display font-semibold">Give credits to someone you work with</span>
      <select
        className="field max-w-[220px]"
        value={to}
        onChange={(e) => setTo(e.target.value)}
        aria-label="Who"
      >
        {people.map((id) => (
          <option key={id} value={id}>
            {actorName(w, id)}
          </option>
        ))}
      </select>
      <input
        className="field max-w-[90px]"
        type="number"
        min={1}
        max={Math.max(1, Math.floor(balance))}
        value={n}
        onChange={(e) => setN(Number(e.target.value))}
        aria-label="How many credits"
      />
      <button
        className="btn-secondary"
        disabled={balance < n}
        onClick={() => {
          if (dispatch({ type: 'give-credits', personId: to, credits: n })) toast('Credits given');
        }}
      >
        Give
      </button>
    </div>
  );
}

// ---- Places and costs ----------------------------------------------------------------

export function PlacesEconomyPage() {
  const w = useWorld();
  const views = w.projects.map((p) => viability(w, p));
  const order: Record<string, number> = {
    stopped: 0,
    struggling: 1,
    building: 2,
    steady: 3,
    thriving: 4,
    complete: 5,
  };
  views.sort((a, b) => order[a.health] - order[b.health]);
  const running = views.filter((v) => runs(v.p));
  const maxCap = 1;
  const hf = harvestFactor(w.week);
  return (
    <div>
      <p className="max-w-[68ch] text-ink-2">
        Each place runs at the level of its scarcest input: people who turn up, supplies, its physical
        condition and whether its bills are paid. Running costs come out every week; income, host
        contributions and fund allocations come in. This month the farm and gardens are producing{' '}
        {Math.round(hf * 100)}% of a full-season harvest.
      </p>
      <Section
        title="Spare capacity and shortfalls"
        lead="How much of its capacity each running place used last week. The rest is spare: room to grow, or credit extras it can offer."
      >
        <div className="panel grid gap-2 p-4 sm:grid-cols-2">
          {running.map((v) => (
            <Bar
              key={v.p.id}
              value={v.utilization}
              max={maxCap}
              color={v.utilization >= 0.9 ? '#3d4a46' : v.utilization >= 0.5 ? '#8a6a3c' : '#4e5578'}
              label={v.p.name}
              right={`${Math.round(v.utilization * 100)}%${v.p.output.at(-1)?.bottleneck ? `, short of ${v.p.output.at(-1)!.bottleneck!.toLowerCase()}` : ''}`}
            />
          ))}
        </div>
      </Section>
      <Section title="Every place">
        <div className="grid gap-3 md:grid-cols-2">
          {views.map((v) => (
            <ViabilityRow key={v.p.id} v={v} w={w} detailed />
          ))}
        </div>
      </Section>
      <Section
        title="Who covers whom"
        lead="Total fund allocations and matched pledges each place has received since the start."
      >
        <div className="panel grid gap-2 p-4 sm:grid-cols-2">
          {views
            .filter((v) => v.fundIn > 0)
            .sort((a, b) => b.fundIn - a.fundIn)
            .map((v) => (
              <Bar
                key={v.p.id}
                value={v.fundIn}
                max={Math.max(...views.map((x) => x.fundIn))}
                color="#3d4a46"
                label={v.p.name}
                right={money(v.fundIn)}
              />
            ))}
          {!views.some((v) => v.fundIn > 0) && <p className="text-ink-3">No allocations yet.</p>}
        </div>
      </Section>
    </div>
  );
}
