import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useSim } from '../sim/store.ts';
import type { BudgetBand, Category, Schedule, Stock, ItemKey } from '../sim/types.ts';
import {
  SKILL_GROUPS,
  INTEREST_OPTIONS,
  CATEGORY_LABEL,
  SCHEDULE_LABEL,
  HOLDING_OPTIONS,
} from '../sim/world/portland.ts';
import { Orb } from '../app/ui.tsx';

const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export function ArrivePage() {
  const { world, dispatch } = useSim();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [hood, setHood] = useState<string>('');
  const [skills, setSkills] = useState<string[]>([]);
  const [interests, setInterests] = useState<Category[]>([]);
  const [schedule, setSchedule] = useState<Schedule[]>([]);
  const [hours, setHours] = useState(4);
  const [budget, setBudget] = useState<BudgetBand>('modest');
  const [holdings, setHoldings] = useState<ItemKey[]>([]);
  const [grows, setGrows] = useState(false);

  if (world.player) return <Navigate to="/" replace />;

  const ready = hood && skills.length > 0 && interests.length > 0 && schedule.length > 0;
  const submit = () => {
    if (!ready) return;
    const stock: Stock = {};
    for (const h of HOLDING_OPTIONS) if (holdings.includes(h.item)) stock[h.item] = h.qty;
    if (grows) stock.produce = 3;
    dispatch({
      type: 'arrive',
      name: name.trim() || 'You',
      neighborhoodId: hood,
      skills,
      interests,
      schedule,
      hoursPerWeek: hours,
      budget,
      holdings: stock,
      grows,
    });
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-[760px]">
      <div className="flex items-start gap-4">
        <Orb size={56} />
        <div>
          <h1>Arrive</h1>
          <p className="mt-2 max-w-[60ch] text-[1.1rem] text-ink-2">
            Blue needs to know who you are, what you can offer, what you have, and when. Afterwards you decide
            who else may see each part.
          </p>
        </div>
      </div>

      <form
        className="mt-8 space-y-9"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <fieldset>
          <legend className="font-display text-[1.15rem] font-semibold">What should Blue call you?</legend>
          <input
            className="field mt-3 max-w-sm"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your first name is enough"
            autoComplete="given-name"
          />
        </fieldset>

        <fieldset>
          <legend className="font-display text-[1.15rem] font-semibold">
            Where in Portland do you live?
          </legend>
          <p className="mt-1 text-[0.95rem] text-ink-2">
            You join that neighborhood&rsquo;s pod. Nearness counts for a quarter of every match.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {world.neighborhoods.map((n) => (
              <button
                type="button"
                key={n.id}
                aria-pressed={hood === n.id}
                onClick={() => setHood(n.id)}
                className={`obj px-4 py-3 text-left transition-colors ${hood === n.id ? 'border-ink ring-1 ring-ink' : 'hover:border-ink/40'}`}
              >
                <div className="font-display font-semibold">{n.name}</div>
                <div className="text-[0.9rem] leading-snug text-ink-2">{n.character}</div>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="font-display text-[1.15rem] font-semibold">What can you offer?</legend>
          <p className="mt-1 text-[0.95rem] text-ink-2">
            Pick anything you could do a few hours a week. Projects match on these.
          </p>
          <div className="mt-3 space-y-3">
            {SKILL_GROUPS.map((g) => (
              <div key={g.label}>
                <div className="mb-1.5 text-[0.9rem] text-ink-3">{g.label}</div>
                <div className="flex flex-wrap gap-1.5">
                  {g.skills.map((s) => (
                    <button
                      type="button"
                      key={s}
                      className="pick"
                      aria-pressed={skills.includes(s)}
                      onClick={() => setSkills(toggle(skills, s))}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="font-display text-[1.15rem] font-semibold">What do you care about?</legend>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {INTEREST_OPTIONS.map((c) => (
              <button
                type="button"
                key={c}
                className="pick"
                aria-pressed={interests.includes(c)}
                onClick={() => setInterests(toggle(interests, c))}
              >
                {CATEGORY_LABEL[c]}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="font-display text-[1.15rem] font-semibold">
            What do you have that could be shared?
          </legend>
          <p className="mt-1 text-[0.95rem] text-ink-2">
            Real things in your stock. You can give them to a place, offer them, or bring them to the
            Storehouse.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {HOLDING_OPTIONS.map((h) => (
              <button
                type="button"
                key={h.item}
                className="pick"
                aria-pressed={holdings.includes(h.item)}
                onClick={() => setHoldings(toggle(holdings, h.item))}
              >
                {h.label}
              </button>
            ))}
            <button type="button" className="pick" aria-pressed={grows} onClick={() => setGrows(!grows)}>
              A vegetable garden
            </button>
          </div>
        </fieldset>

        <fieldset>
          <legend className="font-display text-[1.15rem] font-semibold">
            When are you free, and how much?
          </legend>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(Object.keys(SCHEDULE_LABEL) as Schedule[]).map((s) => (
              <button
                type="button"
                key={s}
                className="pick"
                aria-pressed={schedule.includes(s)}
                onClick={() => setSchedule(toggle(schedule, s))}
              >
                {SCHEDULE_LABEL[s]}
              </button>
            ))}
          </div>
          <label className="mt-4 block max-w-sm">
            <span className="flex items-baseline justify-between">
              <span>Hours a week you could give</span>
              <span className="num text-[1.3rem] font-semibold">{hours}</span>
            </span>
            <input
              type="range"
              min={1}
              max={12}
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
              className="mt-1 w-full accent-blue"
            />
          </label>
        </fieldset>

        <fieldset>
          <legend className="font-display text-[1.15rem] font-semibold">Money, roughly</legend>
          <p className="mt-1 text-[0.95rem] text-ink-2">
            Only used to fit paid offers and pledges. Hidden from everyone by default.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(['tight', 'modest', 'comfortable'] as BudgetBand[]).map((b) => (
              <button
                type="button"
                key={b}
                className="pick"
                aria-pressed={budget === b}
                onClick={() => setBudget(b)}
              >
                {b === 'tight' ? 'Tight this year' : b === 'modest' ? 'Getting by' : 'Room to give'}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="flex items-center gap-4 border-t border-rule pt-6">
          <button type="submit" className="btn-primary" disabled={!ready}>
            Meet the network
          </button>
          {!ready && (
            <span className="text-[0.95rem] text-ink-3">
              Choose a neighborhood, at least one skill, one interest and one time.
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
