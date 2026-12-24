// The intake: one question to a card, led by Blue. The answers become a Blueprint DNA, which is
// an ordinary person in the simulation plus the offers and needs they post on arrival.
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useSim, dispatchMany, getState } from '../sim/store.ts';
import type { Action, BudgetBand, Category, Schedule, Stock, ItemKey } from '../sim/types.ts';
import {
  SKILL_GROUPS,
  INTEREST_OPTIONS,
  CATEGORY_LABEL,
  SCHEDULE_LABEL,
  HOLDING_OPTIONS,
} from '../sim/world/portland.ts';
import { BlueOrb } from '../stage/BlueOrb.tsx';
import { TypewriterText } from '../components/simulations/TypewriterText.tsx';
import { ASKS, ROLES, blueprintOf, intakePostings, proposalsFor, type RoleId } from '../app/blueprint.ts';
import { DnaCard } from '../app/Dna.tsx';

const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

const STEPS = ['hello', 'name', 'role', 'give', 'care', 'hold', 'ask', 'where', 'when'] as const;
type Step = (typeof STEPS)[number];

export function ArrivePage() {
  const { world } = useSim();
  const navigate = useNavigate();
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState<RoleId | ''>('');
  const [hood, setHood] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [interests, setInterests] = useState<Category[]>([]);
  const [asks, setAsks] = useState<string[]>([]);
  const [schedule, setSchedule] = useState<Schedule[]>([]);
  const [hours, setHours] = useState(4);
  const [budget, setBudget] = useState<BudgetBand>('modest');
  const [holdings, setHoldings] = useState<ItemKey[]>([]);
  const [grows, setGrows] = useState(false);

  const step: Step = STEPS[i];
  const first = name.trim().split(/\s+/)[0];
  const ok: Record<Step, boolean> = {
    hello: true,
    name: true,
    role: !!role,
    give: skills.length > 0,
    care: interests.length > 0,
    hold: true,
    ask: asks.length > 0,
    where: !!hood,
    when: schedule.length > 0,
  };
  const says: Record<Step, string> = {
    hello:
      'I\u2019m Blue. Eight short cards, about three minutes. Your answers become your Blueprint DNA, and I only start looking for people once you have one.',
    name: 'First, a name. Your first name is enough, and you can leave it blank.',
    role: `${first ? first + ', if' : 'If'} you could live your ideal life, what would you be doing in it? Pick the one that sounds most like you.`,
    give: 'What do you love to contribute? Pick anything you could give a few hours a week. These become your offers.',
    care: 'What do you care about? This is how I know which places and projects to show you first.',
    hold: 'Do you have anything that could be shared? Real things count as much as hours here. Skip it if not.',
    ask: 'What support would help you step into that life? Everything on this card is something a neighbor already offers.',
    where:
      'Where in Portland do you live? You join that neighborhood\u2019s pod. Nearness counts for a quarter of every match.',
    when: 'Last one. When are you free, and how much? Money is only used to fit paid offers, and it stays hidden from everyone.',
  };

  const finish = () => {
    const stock: Stock = {};
    for (const h of HOLDING_OPTIONS) if (holdings.includes(h.item)) stock[h.item] = h.qty;
    if (grows) stock.produce = 3;
    const actions: Action[] = [
      {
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
      },
      ...(role ? [{ type: 'set-archetype', archetype: role } as Action] : []),
      ...intakePostings(skills, asks, hours, budget, schedule),
    ];
    dispatchMany(actions);
    setDone(true);
  };

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [i, done]);

  if (world.player && !done) return <Navigate to="/" replace />;

  if (done) {
    const w = getState().world;
    const bp = blueprintOf(w);
    const found = proposalsFor(w).length;
    if (!bp) return <Navigate to="/" replace />;
    return (
      <div className="intake">
        <div className="blue-says">
          <BlueOrb size={44} speaking />
          <p>
            <TypewriterText
              speed={18}
              text={
                found > 0
                  ? `This is you, ${bp.person.name}. I read it against the ${bp.podName} pod and the rest of Portland, and ${found === 1 ? 'one neighbor fits' : `${found} neighbors fit`} what you asked for or need what you offer.`
                  : `This is you, ${bp.person.name}. Nobody fits yet, but postings change every week and I will keep looking.`
              }
            />
          </p>
        </div>
        <div className="mt-6">
          <DnaCard bp={bp} animate />
        </div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.2 }}
          className="mt-6 flex flex-wrap gap-3"
        >
          {found > 0 ? (
            <Link to="/match" className="btn-primary !min-h-[52px] flex-1 !rounded-[14px] !text-[1rem]">
              Show me the closest match
            </Link>
          ) : (
            <Link to="/" className="btn-primary !min-h-[52px] flex-1 !rounded-[14px] !text-[1rem]">
              Go to my home
            </Link>
          )}
          <Link to="/you" className="btn-secondary !min-h-[52px] !rounded-[14px]">
            Who can see this?
          </Link>
        </motion.div>
        <p className="mt-4 text-[0.82rem] text-ink-3">
          Saved in this browser only. You can export it as a file from Me, and nothing is shared beyond your
          pod until you change it.
        </p>
      </div>
    );
  }

  const next = () => (i === STEPS.length - 1 ? finish() : setI(i + 1));

  return (
    <form
      className="intake"
      onSubmit={(e) => {
        e.preventDefault();
        if (ok[step]) next();
      }}
    >
      <div className="flex items-center justify-between text-[0.75rem] font-medium uppercase tracking-[0.1em] text-ink-3">
        <span>{i === 0 ? 'Blueprint DNA' : `Card ${i} of ${STEPS.length - 1}`}</span>
        <button type="button" className="hover:text-ink" onClick={() => navigate('/')}>
          Leave
        </button>
      </div>
      <div className="intake-bar mt-3" aria-hidden>
        {STEPS.slice(1).map((s, k) => (
          <i key={s} className={k < i ? 'is-on' : ''} />
        ))}
      </div>

      <div className="blue-says mt-7">
        <BlueOrb size={step === 'hello' ? 64 : 44} speaking />
        <p>
          <TypewriterText key={step} speed={14} text={says[step]} />
        </p>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.22 }}
          className="mt-6 flex-1"
        >
          {step === 'hello' && (
            <div>
              <h1 className="!text-[clamp(2rem,1.4rem+2.6vw,3.2rem)]">Who are you in the new economy?</h1>
              <ul className="mt-6 space-y-3 text-[1rem] text-ink-2">
                <li className="flex gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue" />
                  What you have and what you want, in your own words.
                </li>
                <li className="flex gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue" />
                  One of nine roles, with a second and third behind it.
                </li>
                <li className="flex gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue" />
                  Yours to keep. It lives in this browser and exports as a file.
                </li>
              </ul>
            </div>
          )}

          {step === 'name' && (
            <label className="block">
              <span className="text-[0.85rem] text-ink-3">What should I call you?</span>
              <input
                className="field mt-2 !h-[56px] !text-[1.2rem]"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your first name"
                autoComplete="given-name"
                autoFocus
              />
            </label>
          )}

          {step === 'role' && (
            <div
              role="radiogroup"
              aria-label="Your core role"
              className="grid grid-cols-1 gap-2 sm:grid-cols-2"
            >
              {ROLES.map((r) => (
                <button
                  type="button"
                  key={r.id}
                  role="radio"
                  aria-checked={role === r.id}
                  className="choice choice-block"
                  onClick={() => setRole(r.id)}
                >
                  {r.id}
                  <small>{r.line}</small>
                </button>
              ))}
            </div>
          )}

          {step === 'give' && (
            <div className="space-y-4">
              {SKILL_GROUPS.map((g) => (
                <div key={g.label}>
                  <div className="mb-2 text-[0.8rem] uppercase tracking-[0.08em] text-ink-3">{g.label}</div>
                  <div className="flex flex-wrap gap-2">
                    {g.skills.map((s) => (
                      <button
                        type="button"
                        key={s}
                        className="choice"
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
          )}

          {step === 'care' && (
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((c) => (
                <button
                  type="button"
                  key={c}
                  className="choice"
                  aria-pressed={interests.includes(c)}
                  onClick={() => setInterests(toggle(interests, c))}
                >
                  {CATEGORY_LABEL[c]}
                </button>
              ))}
            </div>
          )}

          {step === 'hold' && (
            <div className="flex flex-wrap gap-2">
              {HOLDING_OPTIONS.map((h) => (
                <button
                  type="button"
                  key={h.item}
                  className="choice"
                  aria-pressed={holdings.includes(h.item)}
                  onClick={() => setHoldings(toggle(holdings, h.item))}
                >
                  {h.label}
                </button>
              ))}
              <button type="button" className="choice" aria-pressed={grows} onClick={() => setGrows(!grows)}>
                A vegetable garden
              </button>
            </div>
          )}

          {step === 'ask' && (
            <div className="flex flex-wrap gap-2">
              {ASKS.map((a) => (
                <button
                  type="button"
                  key={a.id}
                  className="choice"
                  aria-pressed={asks.includes(a.id)}
                  onClick={() => setAsks(toggle(asks, a.id))}
                >
                  {a.label}
                </button>
              ))}
            </div>
          )}

          {step === 'where' && (
            <div
              role="radiogroup"
              aria-label="Neighborhood"
              className="grid grid-cols-1 gap-2 sm:grid-cols-2"
            >
              {world.neighborhoods.map((n) => (
                <button
                  type="button"
                  key={n.id}
                  role="radio"
                  aria-checked={hood === n.id}
                  className="choice choice-block"
                  onClick={() => setHood(n.id)}
                >
                  {n.name}
                  <small>{n.character}</small>
                </button>
              ))}
            </div>
          )}

          {step === 'when' && (
            <div className="space-y-7">
              <div className="flex flex-wrap gap-2">
                {(Object.keys(SCHEDULE_LABEL) as Schedule[]).map((s) => (
                  <button
                    type="button"
                    key={s}
                    className="choice"
                    aria-pressed={schedule.includes(s)}
                    onClick={() => setSchedule(toggle(schedule, s))}
                  >
                    {SCHEDULE_LABEL[s]}
                  </button>
                ))}
              </div>
              <label className="block max-w-sm">
                <span className="flex items-baseline justify-between text-ink-2">
                  <span>Hours a week you could give</span>
                  <span className="num text-[1.5rem] font-semibold text-ink">{hours}</span>
                </span>
                <input
                  type="range"
                  min={1}
                  max={12}
                  value={hours}
                  onChange={(e) => setHours(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--color-blue)]"
                />
              </label>
              <div>
                <div className="mb-2 text-[0.8rem] uppercase tracking-[0.08em] text-ink-3">
                  Money, roughly
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['tight', 'modest', 'comfortable'] as BudgetBand[]).map((b) => (
                    <button
                      type="button"
                      key={b}
                      className="choice"
                      aria-pressed={budget === b}
                      onClick={() => setBudget(b)}
                    >
                      {b === 'tight' ? 'Tight this year' : b === 'modest' ? 'Getting by' : 'Room to give'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="sticky bottom-[64px] -mx-4 mt-8 flex gap-3 bg-gradient-to-t from-paper via-paper to-transparent px-4 pb-3 pt-6 lg:bottom-0">
        {i > 0 && (
          <button
            type="button"
            className="btn-secondary !min-h-[52px] !rounded-[14px] !px-6"
            onClick={() => setI(i - 1)}
          >
            Back
          </button>
        )}
        <button
          type="submit"
          className="btn-primary !min-h-[52px] flex-1 !rounded-[14px] !text-[1rem]"
          disabled={!ok[step]}
        >
          {step === 'hello'
            ? 'Begin'
            : step === 'when'
              ? 'Make my Blueprint DNA'
              : step === 'hold' && !holdings.length && !grows
                ? 'Skip'
                : 'Continue'}
        </button>
      </div>
    </form>
  );
}
