// The interactive trace: one real week for one place, with the inputs the
// engine used, what it produced, what that touched, and a check that the
// formulas shown reproduce the engine's numbers.
import { useMemo, useState } from 'react';
import type { World, Id } from '../sim/types.ts';
import { traceWeek, traceablePlaces, type TraceWhatIf, type WeekTrace } from '../sim/trace.ts';
import { srcUrl } from './sources.ts';
import { BasisTag } from '../app/econ-ui.tsx';

const pct = (x: number) => `${Math.round(x * 100)}%`;
const money = (x: number) => `$${x % 1 ? x.toFixed(2) : x}`;

function RatioBar({ value, scarcest, threshold }: { value: number; scarcest: boolean; threshold: number }) {
  return (
    <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-paper-2" aria-hidden="true">
      <div
        className={`h-full rounded-full transition-[width] duration-500 ${scarcest ? 'bg-blue' : 'bg-ink/55'}`}
        style={{ width: `${Math.max(2, value * 100)}%` }}
      />
      <div
        className="absolute top-0 h-full w-px bg-ink/50"
        style={{ left: `${threshold * 100}%` }}
        title={`pause threshold ${pct(threshold)}`}
      />
    </div>
  );
}

function Delta({
  before,
  after,
  format = (x: number) => String(x),
}: {
  before: number;
  after: number;
  format?: (x: number) => string;
}) {
  const d = after - before;
  return (
    <span className="num whitespace-nowrap">
      {format(before)} <span className="text-ink-3">→</span> {format(after)}
      {Math.abs(d) >= 0.005 && (
        <span className={`ml-1 text-[0.85em] ${d > 0 ? 'text-blue' : 'text-ink-3'}`}>
          ({d > 0 ? '+' : ''}
          {format(Math.round(d * 100) / 100)})
        </span>
      )}
    </span>
  );
}

export function TracePanel({
  world,
  initialPlace,
  compact = false,
}: {
  world: World;
  initialPlace?: Id;
  compact?: boolean;
}) {
  const places = useMemo(() => traceablePlaces(world), [world]);
  const [placeId, setPlaceId] = useState<Id>(
    initialPlace && places.some((p) => p.id === initialPlace) ? initialPlace : places[0]?.id,
  );
  const place = places.find((p) => p.id === placeId);
  const [whatIf, setWhatIf] = useState<TraceWhatIf>({});
  const t = useMemo(() => (placeId ? traceWeek(world, placeId, whatIf) : null), [world, placeId, whatIf]);
  const baseline = useMemo(() => (placeId ? traceWeek(world, placeId, {}) : null), [world, placeId]);
  if (!t || !place || !baseline)
    return <p className="text-ink-3">No running place to trace in this world yet.</p>;
  const hasSupply = (item: string) => place.operation.supplies.some((s) => s.item === item);
  const changed = Object.keys(whatIf).length > 0;
  const allOk = t.checks.every((c) => c.ok);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="min-w-0">
        {/* Controls */}
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
          <label className="block text-[0.9rem]">
            <span className="eyebrow block">Place</span>
            <select
              className="field mt-1 w-auto"
              value={placeId}
              onChange={(e) => {
                setPlaceId(e.target.value);
                setWhatIf({});
              }}
            >
              {places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <div className="text-[0.9rem] text-ink-2">
            Week {t.weekBefore + 1} → week {t.weekAfter + 1} ({t.dateAfter}).{' '}
            {changed ? 'Inputs changed below; the rest of the world is the same.' : 'As the world stands.'}
          </div>
        </div>

        {/* Step 6: inputs and the rule */}
        <div className="panel mt-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3>1. The scarcest input decides</h3>
            <a
              className="text-[0.85rem] text-blue underline"
              href={srcUrl('operate')}
              target="_blank"
              rel="noreferrer"
            >
              engine.ts, step 6
            </a>
          </div>
          <p className="mt-1 text-[0.95rem] text-ink-2">
            Each input is turned into a ratio of what the place needs this week. The smallest ratio is the
            fraction of capacity it can run at. Below {pct(t.threshold)} it pauses.
          </p>
          <ul className="mt-3 divide-y divide-rule">
            {t.inputs.map((i) => {
              const scarce = t.scarcest?.key === i.key && i.ratio < 1;
              return (
                <li key={i.key} className="py-2.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <div className={`font-display text-[0.95rem] ${scarce ? 'font-semibold text-blue' : ''}`}>
                      {i.label}
                      {scarce && <span className="ml-1.5 chip-blue chip">scarcest</span>}
                    </div>
                    <div className="num text-[1.05rem]">{i.ratio.toFixed(2)}</div>
                  </div>
                  <div className="mt-1">
                    <RatioBar value={i.ratio} scarcest={scarce} threshold={t.threshold} />
                  </div>
                  <div className="mt-1 text-[0.85rem] leading-snug text-ink-2">{i.detail}</div>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 rounded-[10px] bg-paper px-4 py-3 font-display text-[0.98rem]">
            fraction = min(ratios) = <strong className="num">{t.fraction.toFixed(2)}</strong>
            {t.ran ? (
              <>
                {' '}
                → output = round({t.capacity} {t.unit} × {t.fraction.toFixed(2)}) ={' '}
                <strong className="num">
                  {t.amount} {t.unit}
                </strong>
              </>
            ) : (
              <>
                {' '}
                → below {pct(t.threshold)}:{' '}
                <strong>
                  paused, {t.amount} {t.unit}
                </strong>
              </>
            )}
            <span className="ml-2">
              <BasisTag k="measured" />
            </span>
          </div>
          {changed && baseline && (
            <p className="mt-2 text-[0.9rem] text-ink-2">
              Without your change the same week gave {baseline.amount} {baseline.unit} at{' '}
              {baseline.fraction.toFixed(2)}
              {baseline.scarcest && baseline.scarcest.ratio < 1
                ? `, limited by ${baseline.scarcest.label.toLowerCase()}`
                : ''}
              .
            </p>
          )}
        </div>

        {/* What followed */}
        <div className="panel mt-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3>2. What that week set in motion</h3>
            <a
              className="text-[0.85rem] text-blue underline"
              href={srcUrl('placeMoney')}
              target="_blank"
              rel="noreferrer"
            >
              economy.ts
            </a>
          </div>
          <dl className="mt-3 grid gap-x-6 gap-y-3 text-[0.95rem] sm:grid-cols-2">
            {t.consumed.length > 0 && (
              <div>
                <dt className="eyebrow">Supplies used</dt>
                <dd className="mt-0.5">
                  {t.consumed.map((c) => `${c.used} of ${c.perWeek} ${c.label.toLowerCase()}`).join(', ')}{' '}
                  <span className="text-ink-3">(round(perWeek × fraction), capped by the shelf)</span>
                </dd>
              </div>
            )}
            <div>
              <dt className="eyebrow">Hours and credits</dt>
              <dd className="mt-0.5">
                {t.crewHours} crew hours turned up → {t.creditsIssued + t.creditsRecycled} credits to the
                crew: {t.creditsRecycled} recycled from credits the place had taken in, {t.creditsIssued}{' '}
                newly issued by the commons.{' '}
                <a className="text-blue underline" href={srcUrl('payCrew')} target="_blank" rel="noreferrer">
                  payCrew
                </a>
              </dd>
            </div>
            <div>
              <dt className="eyebrow">Money</dt>
              <dd className="mt-0.5">
                {t.income > 0 && <>+{money(t.income)} pay-what-you-can, </>}
                {t.rent > 0 && <>+{money(t.rent)} rent, </>}
                {t.sponsor > 0 && <>+{money(t.sponsor)} from the host organization, </>}−{money(t.upkeep)}{' '}
                running costs
                {t.heating !== 1 && (
                  <>
                    {' '}
                    ({money(t.upkeepBase)} × {t.heating} heating)
                  </>
                )}
                {t.repairSpend > 0 && <>, −{money(t.repairSpend)} repairs</>}
                {t.surplusToFund > 0 && <>, −{money(t.surplusToFund)} surplus to the fund</>}. Cash{' '}
                <Delta before={t.cashBefore} after={t.cashAfter} format={money} />
                {t.arrearsAfter > 0 && <>, owing {money(t.arrearsAfter)}</>}
              </dd>
            </div>
            <div>
              <dt className="eyebrow">Condition</dt>
              <dd className="mt-0.5">
                <Delta before={t.conditionBefore} after={t.conditionAfter} />{' '}
                <span className="text-ink-3">
                  wear {t.wearRate} × max(0.3, fraction){t.repairNearby ? ' × 0.7 (repair place nearby)' : ''}
                  {t.repairSpend > 0 ? `, then + ${money(t.repairSpend)} ÷ repair cost` : ''}
                </span>
              </dd>
            </div>
            <div>
              <dt className="eyebrow">{t.hoodName} indicators</dt>
              <dd className="mt-0.5">
                food access <Delta before={t.hoodBefore.food} after={t.hoodAfter.food} format={pct} />,
                cooperation <Delta before={t.hoodBefore.coop} after={t.hoodAfter.coop} format={pct} />{' '}
                <BasisTag k="indicator" />
              </dd>
            </div>
            <div>
              <dt className="eyebrow">Food access next door, after the week</dt>
              <dd className="mt-0.5 text-[0.9rem]">
                {t.neighboursFood
                  .filter((n) => n.hopsAway === 1)
                  .map((n) => (
                    <span key={n.hood} className="mr-3 inline-block whitespace-nowrap">
                      {n.hood} <Delta before={n.before} after={n.after} format={pct} />
                    </span>
                  ))}{' '}
                <span className="text-ink-3">
                  (this place counts half next door; other places and needs move these numbers too)
                </span>
              </dd>
            </div>
            {t.needsMet.length > 0 && (
              <div className="sm:col-span-2">
                <dt className="eyebrow">Needs it met this week</dt>
                <dd className="mt-0.5">
                  {t.needsMet.map((n) => `${n.owner}’s “${n.title.toLowerCase()}” (${n.hood})`).join('; ')}
                </dd>
              </div>
            )}
            <div>
              <dt className="eyebrow">Cooperation Fund</dt>
              <dd className="mt-0.5">
                <Delta before={t.fundBefore} after={t.fundAfter} format={money} />{' '}
                <span className="text-ink-3">(all places and dues this week, not only this one)</span>
              </dd>
            </div>
          </dl>
        </div>

        {/* Checks */}
        {!compact && (
          <div className="panel mt-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3>3. The formulas shown, recomputed</h3>
              <span className={`chip ${allOk ? 'chip-blue' : 'chip-gray'}`}>
                {allOk ? `${t.checks.length} of ${t.checks.length} agree with the engine` : 'disagreement'}
              </span>
            </div>
            <p className="mt-1 text-[0.95rem] text-ink-2">
              Each line takes the numbers printed above, applies the stated formula, and compares the result
              with what the engine recorded. The same check runs in{' '}
              <a
                className="text-blue underline"
                href={srcUrl('insidecheck')}
                target="_blank"
                rel="noreferrer"
              >
                scripts/insidecheck.ts
              </a>{' '}
              for every place and several what-ifs.
            </p>
            <table className="mt-3 w-full text-[0.88rem]">
              <thead>
                <tr className="text-left text-ink-3">
                  <th className="py-1 pr-2 font-display font-medium">Quantity</th>
                  <th className="py-1 pr-2 font-display font-medium">Formula</th>
                  <th className="py-1 pr-2 text-right font-display font-medium">Formula</th>
                  <th className="py-1 text-right font-display font-medium">Engine</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {t.checks.map((c) => (
                  <tr key={c.label} className="border-t border-rule align-top">
                    <td className="py-1.5 pr-2">{c.label}</td>
                    <td className="py-1.5 pr-2 font-sans text-[0.78rem] text-ink-2">{c.formula}</td>
                    <td className="num py-1.5 pr-2 text-right">{c.expected}</td>
                    <td className="num py-1.5 text-right">{c.actual}</td>
                    <td className={`py-1.5 pl-2 ${c.ok ? 'text-blue' : 'text-ink'}`}>{c.ok ? '✓' : '✗'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* What-if controls */}
      <aside className="lg:sticky lg:top-20 lg:self-start">
        <div className="panel p-4">
          <h3>Change an input, rerun the week</h3>
          <p className="mt-1 text-[0.88rem] text-ink-2">
            Edits the starting state of a copy of this world, then runs the same real week again. The map and
            your game do not change.
          </p>
          <label className="mt-4 block text-[0.9rem]">
            <span className="flex justify-between">
              <span>Condition before the week</span>
              <span className="num">{(whatIf.condition ?? place.condition).toFixed(2)}</span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              className="mt-1 w-full accent-blue"
              value={whatIf.condition ?? place.condition}
              onChange={(e) => setWhatIf({ ...whatIf, condition: Number(e.target.value) })}
              aria-label="Condition before the week"
            />
            <span className="text-[0.8rem] text-ink-3">pauses at 0.35, no loss above 0.7</span>
          </label>
          {hasSupply('produce') && (
            <label className="mt-4 block text-[0.9rem]">
              <span className="flex justify-between">
                <span>Produce on the shelf at the start</span>
                <span className="num">{whatIf.produce ?? world.stock[place.id]?.produce ?? 0} boxes</span>
              </span>
              <input
                type="range"
                min={0}
                max={40}
                step={1}
                className="mt-1 w-full accent-blue"
                value={whatIf.produce ?? world.stock[place.id]?.produce ?? 0}
                onChange={(e) => setWhatIf({ ...whatIf, produce: Number(e.target.value) })}
                aria-label="Produce on the shelf"
              />
              <span className="text-[0.8rem] text-ink-3">spoilage and the Storehouse still act first</span>
            </label>
          )}
          {place.operation.crew[0] && (
            <label className="mt-4 block text-[0.9rem]">
              <span className="flex justify-between">
                <span>Extra hours on “{place.operation.crew[0].label.toLowerCase()}”</span>
                <span className="num">+{whatIf.extraCrewHours ?? 0} h</span>
              </span>
              <input
                type="range"
                min={0}
                max={12}
                step={1}
                className="mt-1 w-full accent-blue"
                value={whatIf.extraCrewHours ?? 0}
                onChange={(e) => setWhatIf({ ...whatIf, extraCrewHours: Number(e.target.value) })}
                aria-label="Extra crew hours"
              />
              <span className="text-[0.8rem] text-ink-3">
                now {place.operation.crew[0].committed} of {place.operation.crew[0].needed} promised
              </span>
            </label>
          )}
          {place.arrears > 0 && (
            <label className="mt-4 flex items-center gap-2 text-[0.9rem]">
              <input
                type="checkbox"
                className="accent-blue"
                checked={!!whatIf.clearArrears}
                onChange={(e) => setWhatIf({ ...whatIf, clearArrears: e.target.checked })}
              />
              Pay off the {money(Math.round(place.arrears))} it owes first
            </label>
          )}
          {changed && (
            <button className="btn-quiet mt-4" onClick={() => setWhatIf({})}>
              Back to the world as it is
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
