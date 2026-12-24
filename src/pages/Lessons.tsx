// Short playable lessons. Each one: meet a concept through an interaction, play
// with its mechanism, see the consequence, then connect it to what is happening
// in the Portland simulation right now. Sound is original (synthesized in the
// browser), off by default, and only plays after the visitor turns it on.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useWorld } from '../sim/store.ts';
import { makeRng } from '../sim/rng.ts';
import { creditSummary, creditWeeks } from '../sim/econview.ts';
import { A } from '../sim/assumptions.ts';
import { currentRound } from '../sim/fund.ts';
import { ITEMS } from '../sim/items.ts';
import { Glyph } from '../app/econ-ui.tsx';
import { Empty } from '../app/ui.tsx';

export const LESSONS = [
  {
    id: 'scarcest-input',
    title: 'The scarcest input',
    minutes: 3,
    what: 'Ten extra units of help, one kitchen. Where you put them decides whether anyone eats more.',
    connects: 'Every place in the simulation runs this way, every week.',
  },
  {
    id: 'hours-that-come-back',
    title: 'Hours that come back',
    minutes: 4,
    what: 'Six neighbors, one ring. Pass hours around and watch the balances always add to zero.',
    connects: 'The rule behind Community Credits, and why they cannot be created from nothing.',
  },
  {
    id: 'pooling',
    title: 'Pooling',
    minutes: 3,
    what: 'Five gardens, two kitchens, eight weeks. Run it alone and run it together.',
    connects: 'What the Storehouse does, and what the network looks like without it.',
  },
  {
    id: 'fund-round',
    title: 'A fund round',
    minutes: 4,
    what: 'Six hundred dollars, four good causes, nine members. Put forward a draft and see who backs it, and what eight weeks bring.',
    connects: 'How the Cooperation Fund decides every month in the simulation.',
  },
  {
    id: 'fading-credits',
    title: 'Why credits fade',
    minutes: 3,
    what: 'Eight neighbors trade hours. Two of them never spend. Run it with fading and without.',
    connects: 'Why Community Credits above twelve slowly return to the commons.',
  },
  {
    id: 'three-shortages',
    title: 'Three kinds of short',
    minutes: 2,
    what: 'Hours, money and materials for one porch. Find out which can stand in for which.',
    connects: 'Why the fund cannot finish a stage on its own.',
  },
] as const;

// ---- Sound ------------------------------------------------------------------------

let ctx: AudioContext | null = null;
function pluck(freq: number, when = 0, dur = 0.5, gain = 0.08) {
  if (typeof window === 'undefined') return;
  ctx ??= new (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  )();
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}
const SCALE = [220, 247.5, 277.2, 330, 370, 440, 495, 554.4];

function useSound() {
  const [on, setOn] = useState(false);
  const toggle = (
    <button
      className="pick"
      aria-pressed={on}
      onClick={() => {
        setOn(!on);
        if (!on) pluck(440, 0, 0.3, 0.05);
      }}
    >
      Sound {on ? 'on' : 'off'}
    </button>
  );
  return {
    on,
    toggle,
    play: (i: number, when = 0) =>
      on && pluck(SCALE[((i % SCALE.length) + SCALE.length) % SCALE.length], when),
  };
}

// ---- Frame ------------------------------------------------------------------------

function Beat({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="mt-8 first:mt-0">
      <div className="flex items-baseline gap-3">
        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink font-display text-[0.9rem] font-bold">
          {n}
        </span>
        <h2>{title}</h2>
      </div>
      <div className="mt-3 md:pl-10">{children}</div>
    </section>
  );
}

export function LessonPage() {
  const { id } = useParams();
  const lesson = LESSONS.find((l) => l.id === id);
  if (!lesson) return <Empty title="No such lesson" to="/learn" cta="All lessons" />;
  const i = LESSONS.indexOf(lesson);
  const next = LESSONS[(i + 1) % LESSONS.length];
  return (
    <div className="max-w-[900px]">
      <Link to="/learn" className="font-display text-[0.92rem] text-ink-3 hover:text-ink">
        Learn
      </Link>
      <h1 className="mt-1">{lesson.title}</h1>
      <p className="mt-2 max-w-[62ch] text-[1.08rem] text-ink-2">{lesson.what}</p>
      <div className="mt-8">
        {id === 'scarcest-input' && <Scarcest />}
        {id === 'hours-that-come-back' && <Ring6 />}
        {id === 'pooling' && <Pooling />}
        {id === 'fund-round' && <FundRoundLesson />}
        {id === 'fading-credits' && <FadingCreditsLesson />}
        {id === 'three-shortages' && <ThreeShortagesLesson />}
      </div>
      <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-5">
        <Link to="/learn" className="btn-quiet">
          All lessons
        </Link>
        <Link to={`/learn/${next.id}`} className="btn-secondary">
          Next: {next.title}
        </Link>
      </div>
    </div>
  );
}

// ---- 1. The scarcest input ---------------------------------------------------------

const INPUTS = [
  { key: 'cooks', label: 'Cooks', unit: 'hours', need: 12, start: 9, color: '#c3cbd8' },
  { key: 'hosts', label: 'Hosts and clean-up', unit: 'hours', need: 8, start: 7, color: '#c3cbd8' },
  { key: 'produce', label: 'Fresh produce', unit: 'boxes', need: 24, start: 10, color: '#f2c879' },
  { key: 'staples', label: 'Dry staples', unit: 'sacks', need: 3, start: 3, color: '#f2c879' },
] as const;
type InKey = (typeof INPUTS)[number]['key'];

function Scarcest() {
  const w = useWorld();
  const start = Object.fromEntries(INPUTS.map((i) => [i.key, i.start])) as Record<InKey, number>;
  const [have, setHave] = useState<Record<InKey, number>>(start);
  const [tokens, setTokens] = useState(10);
  const ratio = (k: InKey) => Math.min(1, have[k] / INPUTS.find((i) => i.key === k)!.need);
  const min = INPUTS.reduce(
    (m, i) => (ratio(i.key) < ratio(m.key) ? i : m),
    INPUTS[0] as (typeof INPUTS)[number],
  );
  const frac = ratio(min.key);
  const meals = frac >= A.operateThreshold ? Math.round(90 * frac) : 0;
  const startMeals = Math.round(90 * Math.min(...INPUTS.map((i) => Math.min(1, i.start / i.need))));
  const add = (k: InKey) => {
    if (tokens <= 0) return;
    setHave((h) => ({ ...h, [k]: h[k] + (k === 'produce' ? 3 : 1) }));
    setTokens((t) => t - 1);
  };
  const live = w.projects.find((p) => p.id === 'pj-open-kitchen-montavilla');
  const out = live?.output[live.output.length - 1];
  return (
    <>
      <Beat n={1} title="Meet it">
        <p className="max-w-[64ch] text-ink-2">
          A kitchen can cook for ninety. This week it has nine hours of cooks for twelve needed, and ten boxes
          of produce for twenty-four. How many meals is that? Not the average of its inputs: the smallest one.
          A kitchen with every cook in the city and no vegetables serves nothing.
        </p>
      </Beat>
      <Beat n={2} title="Play with it">
        <p className="max-w-[64ch] text-ink-2">
          You have <b className="font-display">{tokens}</b> units of help to give. Each adds an hour of
          cooking, an hour of hosting, three boxes of produce or a sack of staples. Try to raise the meals
          with as few as you can.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {INPUTS.map((i) => {
            const r = ratio(i.key);
            const isMin = i.key === min.key && r < 1;
            return (
              <div key={i.key} className={`obj p-3 ${isMin ? 'ring-2 ring-plum' : ''}`}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-display font-semibold">
                    <Glyph cat={i.unit === 'hours' ? 'hours' : 'goods'} /> {i.label}
                  </span>
                  <span className="num text-ink-2">
                    {have[i.key]} of {i.need} {i.unit}
                  </span>
                </div>
                <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-paper-2">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${r * 100}%`, background: isMin ? '#b9a8ff' : i.color }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[0.86rem] text-ink-3">
                  <span>
                    {isMin
                      ? 'The scarcest input: this sets the meals'
                      : r >= 1
                        ? 'Covered'
                        : `${Math.round(r * 100)}%`}
                  </span>
                  <button
                    className="btn-secondary min-h-0 px-3 py-1"
                    disabled={tokens <= 0 || r >= 1}
                    onClick={() => add(i.key)}
                  >
                    + {i.key === 'produce' ? '3' : '1'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </Beat>
      <Beat n={3} title="See what changed">
        <div className="panel flex flex-wrap items-center gap-6 p-5">
          <div>
            <div className="num text-[2.6rem] font-bold leading-none">{meals}</div>
            <div className="font-display text-ink-2">meals this week</div>
          </div>
          <div className="text-ink-2">
            Started at {startMeals}. {10 - tokens} units given.{' '}
            {meals > startMeals
              ? `Every unit that raised the meals went to whatever was scarcest at the time.`
              : tokens < 10
                ? 'Help that went to inputs which were not the scarcest changed nothing.'
                : 'Give a unit and watch which ones matter.'}
          </div>
          <button
            className="btn-quiet"
            onClick={() => {
              setHave(start);
              setTokens(10);
            }}
          >
            Start again
          </button>
        </div>
      </Beat>
      <Beat n={4} title="Connect it to Portland">
        {live && out ? (
          <div className="obj p-4">
            <div className="font-display font-semibold">Open Kitchen: Montavilla, last week</div>
            <ul className="mt-2 grid gap-1 text-[0.92rem] sm:grid-cols-2">
              {out.ratios.map((r) => (
                <li key={r.key} className="flex justify-between gap-2">
                  <span>{r.label}</span>
                  <span
                    className={`num ${r.label === out.bottleneck ? 'font-semibold text-plum' : 'text-ink-2'}`}
                  >
                    {Math.round(r.ratio * 100)}%
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-ink-2">
              {out.amount} meals
              {out.bottleneck ? `, held back by ${out.bottleneck.toLowerCase()}` : ', nothing held it back'}.
              In the real simulation the inputs also include the place&rsquo;s condition and whether its bills
              are paid.
            </p>
            <Link to={`/places/${live.spaceId}`} className="btn-secondary mt-3">
              Visit the kitchen
            </Link>
          </div>
        ) : (
          <p className="text-ink-2">
            The Montavilla kitchen has not opened yet in your world. Every running place follows the same
            rule.
          </p>
        )}
      </Beat>
    </>
  );
}

// ---- 2. Hours that come back -----------------------------------------------------

const NEIGHBORS = ['Amara', 'Luis', 'Priya', 'Theo', 'Rosa', 'Kofi'];

function Ring6() {
  const w = useWorld();
  const sound = useSound();
  const [bal, setBal] = useState<number[]>([0, 0, 0, 0, 0, 0]);
  const [commons, setCommons] = useState(0);
  const [from, setFrom] = useState<number | null>(null);
  const [msg, setMsg] = useState(
    'Select someone who receives an hour of help, then the person who gives it.',
  );
  const [moving, setMoving] = useState<{ a: number; b: number; key: number } | null>(null);
  const [count, setCount] = useState(0);
  const pos = (i: number) => {
    const ang = -Math.PI / 2 + (i / 6) * Math.PI * 2;
    return [200 + Math.cos(ang) * 130, 170 + Math.sin(ang) * 130];
  };
  const total = bal.reduce((a, b) => a + b, 0) + commons;
  const click = (i: number) => {
    if (from === null) {
      setFrom(i);
      setMsg(`${NEIGHBORS[i]} needs an hour of help. Now select who gives it.`);
      return;
    }
    if (from === i) {
      setFrom(null);
      setMsg('Canceled. Select someone who receives help.');
      return;
    }
    const receiver = from;
    if (bal[receiver] - 1 < -A.creditLine) {
      setMsg(
        `${NEIGHBORS[receiver]} is already at −${A.creditLine}. Before receiving more, they give some time back.`,
      );
      setFrom(null);
      return;
    }
    const next = bal.slice();
    next[receiver] -= 1;
    next[i] += 1;
    setBal(next);
    setMoving({ a: receiver, b: i, key: Date.now() });
    setCount((c) => c + 1);
    sound.play(i, 0);
    sound.play(receiver + 2, 0.12);
    setMsg(
      `${NEIGHBORS[i]} gave ${NEIGHBORS[receiver]} an hour. One credit moved from ${NEIGHBORS[receiver]} to ${NEIGHBORS[i]}. Nothing was created.`,
    );
    setFrom(null);
  };
  const workAtPlace = (i: number) => {
    const next = bal.slice();
    next[i] += 2;
    setBal(next);
    setCommons((c) => c - 2);
    sound.play(5, 0);
    setMsg(
      `${NEIGHBORS[i]} worked two hours at the kitchen. The commons issued two credits for them: its balance went down by exactly what ${NEIGHBORS[i]}’s went up.`,
    );
  };
  const fade = () => {
    let back = 0;
    const next = bal.map((b) => {
      if (b <= 4) return b;
      const f = Math.round((b - 4) * 0.25 * 10) / 10;
      back += f;
      return Math.round((b - f) * 10) / 10;
    });
    setBal(next);
    setCommons((c) => Math.round((c + back) * 10) / 10);
    setMsg(
      back
        ? `Balances above 4 faded by a quarter of the excess (exaggerated here; the simulation uses ${Math.round(A.demurrage * 100)}% a week above ${A.demurrageFloor}). ${back} credits went back to the commons.`
        : 'Nobody holds more than 4, so nothing fades.',
    );
  };
  const cheat = () => {
    setMsg(
      'There is no button that makes credits. Every change moves them between two accounts, so the total stays at zero. To have more, someone has to give time: to a neighbor, or at a place, where the commons records it.',
    );
    sound.play(0, 0);
  };
  const live = creditSummary(w);
  const lastWeek = creditWeeks(w, 1)[0];
  return (
    <>
      <Beat n={1} title="Meet it">
        <p className="max-w-[64ch] text-ink-2">
          In a time bank, an hour of help is worth an hour, whoever gives it. Receiving an hour costs one
          credit; giving one earns it. Every credit one person gains, another has given up, so across everyone
          the balances always add to zero.
        </p>
      </Beat>
      <Beat n={2} title="Play with it">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="max-w-[56ch] text-ink-2">{msg}</p>
          {sound.toggle}
        </div>
        <div className="mt-3 grid gap-4 md:grid-cols-[1fr_220px]">
          <svg
            viewBox="0 0 400 340"
            className="block h-auto w-full max-w-[460px]"
            role="img"
            aria-label="Six neighbors in a ring with their credit balances"
          >
            <circle cx="200" cy="170" r="130" fill="none" stroke="#143039" strokeWidth="14" />
            {moving &&
              (() => {
                const [x1, y1] = pos(moving.a);
                const [x2, y2] = pos(moving.b);
                return (
                  <circle key={moving.key} r="7" fill="none" stroke="#7de3f4" strokeWidth="3">
                    <animateMotion dur="0.7s" fill="freeze" path={`M${x1},${y1} Q200,170 ${x2},${y2}`} />
                  </circle>
                );
              })()}
            {NEIGHBORS.map((n, i) => {
              const [x, y] = pos(i);
              const b = bal[i];
              const sel = from === i;
              return (
                <g
                  key={n}
                  className="cursor-pointer"
                  onClick={() => click(i)}
                  tabIndex={0}
                  role="button"
                  aria-label={`${n}, balance ${b}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      click(i);
                    }
                  }}
                >
                  <circle
                    cx={x}
                    cy={y}
                    r="30"
                    fill={sel ? '#143039' : '#11161f'}
                    stroke={b < 0 ? '#8f99ab' : '#7de3f4'}
                    strokeWidth={sel ? 4 : 2.5}
                    strokeDasharray={b < 0 ? '4 3' : undefined}
                  />
                  <text
                    x={x}
                    y={y - 4}
                    textAnchor="middle"
                    fontSize="12.5"
                    fontFamily="Bricolage Grotesque, sans-serif"
                    fontWeight="600"
                    fill="#f4f6fa"
                  >
                    {n}
                  </text>
                  <text
                    x={x}
                    y={y + 13}
                    textAnchor="middle"
                    fontSize="15"
                    fontFamily="Bricolage Grotesque, sans-serif"
                    fontWeight="700"
                    fill={b < 0 ? '#c3cbd8' : '#7de3f4'}
                  >
                    {b > 0 ? `+${b}` : b}
                  </text>
                </g>
              );
            })}
            <text
              x="200"
              y="165"
              textAnchor="middle"
              fontSize="12"
              fontFamily="Bricolage Grotesque, sans-serif"
              fill="#8f99ab"
            >
              total across the ring
            </text>
            <text
              x="200"
              y="186"
              textAnchor="middle"
              fontSize="20"
              fontFamily="Bricolage Grotesque, sans-serif"
              fontWeight="700"
              fill="#f4f6fa"
            >
              {Math.round((total - commons) * 10) / 10 === 0 && commons === 0
                ? '0'
                : `${Math.round((total - commons) * 10) / 10}`}
            </text>
            {commons !== 0 && (
              <text
                x="200"
                y="204"
                textAnchor="middle"
                fontSize="11"
                fontFamily="Bricolage Grotesque, sans-serif"
                fill="#8f99ab"
              >
                commons {commons}; everything together: {Math.round(total * 10) / 10}
              </text>
            )}
          </svg>
          <div className="space-y-2">
            <div className="font-display font-semibold">Other moves</div>
            {NEIGHBORS.slice(0, 3).map((n, i) => (
              <button key={n} className="btn-secondary w-full" onClick={() => workAtPlace(i)}>
                {n} works 2 hours at a place
              </button>
            ))}
            <button className="btn-secondary w-full" onClick={fade}>
              A week passes: balances fade
            </button>
            <button className="btn-quiet w-full" onClick={cheat}>
              Try to make credits from nothing
            </button>
            <button
              className="btn-quiet w-full"
              onClick={() => {
                setBal([0, 0, 0, 0, 0, 0]);
                setCommons(0);
                setCount(0);
                setMsg('Reset. Select someone who receives an hour of help.');
              }}
            >
              Reset
            </button>
          </div>
        </div>
      </Beat>
      <Beat n={3} title="See what changed">
        <p className="max-w-[64ch] text-ink-2">
          {count
            ? `${count} ${count === 1 ? 'hour has' : 'hours have'} passed between neighbors.`
            : 'No hours have passed yet.'}{' '}
          {commons
            ? `The ring now holds ${Number((-commons).toFixed(2))}: exactly what the commons issued for hours worked at places, so the ring and the commons together still add to zero.`
            : 'The total across the ring is still zero.'}{' '}
          Someone below zero has received more than they have given so far, which the credit line of{' '}
          {A.creditLine} allows. Nobody can spend what they do not have beyond that, and nothing here can turn
          credits into money.
        </p>
      </Beat>
      <Beat n={4} title="Connect it to Portland">
        <div className="obj p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <div className="num text-[1.5rem] font-semibold">{Math.round(live.outstanding)}</div>
              <div className="text-[0.88rem] text-ink-3">
                credits held right now, which is exactly what the commons has issued minus what has faded
              </div>
            </div>
            <div>
              <div className="num text-[1.5rem] font-semibold">{lastWeek?.issued ?? 0}</div>
              <div className="text-[0.88rem] text-ink-3">issued last week for hours worked at places</div>
            </div>
            <div>
              <div className="num text-[1.5rem] font-semibold">
                {(lastWeek?.swaps ?? 0) + (lastWeek?.redeemed ?? 0)}
              </div>
              <div className="text-[0.88rem] text-ink-3">used last week for time swaps and extras</div>
            </div>
          </div>
          <Link to="/economy/credits" className="btn-secondary mt-3">
            Community Credits in the simulation
          </Link>
        </div>
      </Beat>
    </>
  );
}

// ---- 3. Pooling ---------------------------------------------------------------------

function simulatePool(pooled: boolean, seed: number) {
  const rng = makeRng(seed);
  const gardens = [0, 1, 2, 3, 4].map(() => ({ stock: 0 }));
  const kitchens = [
    { need: 12, near: [0, 1] },
    { need: 10, near: [3] },
  ];
  let store = 0;
  const weeks: Array<{ eaten: number; spoiled: number; harvest: number[] }> = [];
  for (let wk = 0; wk < 8; wk++) {
    const harvest = gardens.map(() => rng.int(0, 9));
    let spoiled = 0;
    gardens.forEach((g, i) => {
      const lost = Math.floor(g.stock * ITEMS.produce.perish);
      spoiled += lost;
      g.stock = g.stock - lost + harvest[i];
    });
    if (pooled) {
      const lost = Math.floor(store * ITEMS.produce.perish);
      spoiled += lost;
      store -= lost;
      gardens.forEach((g) => {
        store += g.stock;
        g.stock = 0;
      });
    }
    let eaten = 0;
    for (const k of kitchens) {
      let want = k.need;
      if (pooled) {
        const take = Math.min(store, want);
        store -= take;
        want -= take;
        eaten += take;
      } else {
        for (const i of k.near) {
          const take = Math.min(gardens[i].stock, want);
          gardens[i].stock -= take;
          want -= take;
          eaten += take;
        }
      }
    }
    weeks.push({ eaten, spoiled, harvest });
  }
  return weeks;
}

function Pooling() {
  const w = useWorld();
  const sound = useSound();
  const [seed, setSeed] = useState(7);
  const [shown, setShown] = useState(0);
  const timer = useRef<number | null>(null);
  const alone = useMemo(() => simulatePool(false, seed), [seed]);
  const together = useMemo(() => simulatePool(true, seed), [seed]);
  useEffect(
    () => () => {
      if (timer.current) window.clearInterval(timer.current);
    },
    [],
  );
  const play = () => {
    setShown(0);
    if (timer.current) window.clearInterval(timer.current);
    let i = 0;
    timer.current = window.setInterval(() => {
      i++;
      setShown(i);
      sound.play(i, 0);
      if (i >= 8 && timer.current) window.clearInterval(timer.current);
    }, 550);
  };
  const sum = (arr: typeof alone, k: 'eaten' | 'spoiled') =>
    arr.slice(0, shown).reduce((s, x) => s + x[k], 0);
  const lastSnap = w.history[w.history.length - 1];
  const Col = ({ title, data, note }: { title: string; data: typeof alone; note: string }) => (
    <div className="obj p-4">
      <div className="font-display font-semibold">{title}</div>
      <p className="text-[0.88rem] text-ink-3">{note}</p>
      <div className="mt-3 flex h-32 items-end gap-1.5">
        {data.map((x, i) => (
          <div
            key={i}
            className="flex flex-1 flex-col justify-end gap-[2px]"
            style={{ opacity: i < shown ? 1 : 0.15 }}
          >
            <div
              className="rounded-sm bg-[#f1a08a]"
              style={{ height: `${x.spoiled * 3}px` }}
              title={`Week ${i + 1}: ${x.spoiled} spoiled`}
            />
            <div
              className="rounded-sm bg-moss"
              style={{ height: `${x.eaten * 3}px` }}
              title={`Week ${i + 1}: ${x.eaten} eaten`}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[0.9rem]">
        <span>
          <i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-moss" />
          eaten <b className="num">{sum(data, 'eaten')}</b>
        </span>
        <span>
          <i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-[#f1a08a]" />
          spoiled <b className="num">{sum(data, 'spoiled')}</b>
        </span>
      </div>
    </div>
  );
  return (
    <>
      <Beat n={1} title="Meet it">
        <p className="max-w-[64ch] text-ink-2">
          Five gardens harvest a different amount each week, from nothing to nine boxes. Two kitchens need
          twenty-two boxes between them. Vegetables that sit for a week lose a quarter. On their own, gardens
          can only feed the kitchen next door. Together, everything goes to one shelf and out to whoever needs
          it.
        </p>
      </Beat>
      <Beat n={2} title="Play with it">
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn-primary" onClick={play}>
            Run eight weeks
          </button>
          <button
            className="btn-secondary"
            onClick={() => {
              setSeed((s) => s + 1);
              setShown(0);
            }}
          >
            Different weather
          </button>
          {sound.toggle}
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <Col
            title="Each garden alone"
            data={alone}
            note="Gardens 1 and 2 supply the first kitchen, garden 4 the second. Gardens 3 and 5 have nobody close enough."
          />
          <Col
            title="Pooled through a Storehouse"
            data={together}
            note="Everything goes to one shelf; the kitchens draw from it."
          />
        </div>
      </Beat>
      <Beat n={3} title="See what changed">
        <p className="max-w-[64ch] text-ink-2">
          {shown < 8
            ? 'Run the eight weeks to compare.'
            : `Pooled, ${sum(together, 'eaten') - sum(alone, 'eaten')} more boxes were eaten and ${sum(alone, 'spoiled') - sum(together, 'spoiled')} fewer spoiled, from exactly the same harvests. Nobody grew more; the food just reached somewhere it was needed before it went bad. Try different weather: the gap changes size but rarely closes.`}
        </p>
      </Beat>
      <Beat n={4} title="Connect it to Portland">
        <div className="obj p-4">
          <p className="text-ink-2">
            Last week the Storehouse held {lastSnap?.storehouse ?? 0} items and {lastSnap?.spoiled ?? 0} boxes
            of produce spoiled across the whole network. In the simulation the Storehouse also buys together,
            at {Math.round(A.bulkDiscount * 100)}% less than a kitchen buying alone, and is limited by how
            many keepers it has.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/places/sp-storehouse" className="btn-secondary">
              Visit the Storehouse
            </Link>
            <Link to="/economy/futures?tab=institutions" className="btn-quiet">
              Run the network without it
            </Link>
          </div>
        </div>
      </Beat>
    </>
  );
}

// ---- 4. A fund round ---------------------------------------------------------------

const FR_REQ = [
  {
    id: 'kitchen',
    label: 'Kitchen running costs',
    ask: 200,
    kind: 'essential' as const,
    hood: 0,
    note: 'Keeps 60 meals a week going through the winter.',
  },
  {
    id: 'duplex',
    label: 'Duplex heating',
    ask: 250,
    kind: 'essential' as const,
    hood: 1,
    note: 'Keeps both rooms open.',
  },
  {
    id: 'bungalow',
    label: 'Bungalow legal fees',
    ask: 400,
    kind: 'build' as const,
    hood: 2,
    note: 'Lets a second house open: two more rooms, for years.',
  },
  {
    id: 'tools',
    label: 'Tool library repair',
    ask: 150,
    kind: 'repair' as const,
    hood: 1,
    note: 'Fixes the bench so repairs restart.',
  },
];
const FR_FUND = 600;
const FR_FLOOR = 120;
const FR_PANEL: Record<string, number> = { kitchen: 200, duplex: 250, bungalow: 0, tools: 0 };
// Eight invented members with different priorities: how much they weigh essentials,
// their own neighborhood (0, 1 or 2), building for later, and keeping money back.
const FR_MEMBERS = [
  { name: 'Ada', hood: 0, ess: 1.0, build: 0.3, keep: 0.2 },
  { name: 'Bo', hood: 1, ess: 0.8, build: 0.4, keep: 0.6 },
  { name: 'Cam', hood: 2, ess: 0.5, build: 1.0, keep: 0.1 },
  { name: 'Dee', hood: 0, ess: 0.9, build: 0.2, keep: 0.8 },
  { name: 'Eli', hood: 1, ess: 0.6, build: 0.7, keep: 0.3 },
  { name: 'Fay', hood: 2, ess: 0.4, build: 0.9, keep: 0.4 },
  { name: 'Gus', hood: 1, ess: 1.0, build: 0.1, keep: 0.5 },
  { name: 'Hal', hood: 0, ess: 0.7, build: 0.6, keep: 0.9 },
];
function frUtility(m: (typeof FR_MEMBERS)[number], d: Record<string, number>) {
  let u = 0;
  for (const r of FR_REQ) {
    const share = Math.min(1, (d[r.id] ?? 0) / r.ask);
    const w =
      (r.kind === 'build' ? m.build : r.kind === 'essential' ? m.ess : 0.5) * (r.hood === m.hood ? 1.5 : 1);
    u += w * share;
  }
  const kept = FR_FUND - FR_FLOOR - Object.values(d).reduce((a, b) => a + b, 0);
  return u + m.keep * (kept / (FR_FUND - FR_FLOOR)) * 1.2;
}
/** Eight weeks after the round, in a tiny model of its own. A boiler fails in week 5 and costs $120. */
function frOutcome(d: Record<string, number>) {
  const spent = Object.values(d).reduce((a, b) => a + b, 0);
  const reserve = FR_FUND - spent;
  const boilerPaid = reserve - 120 >= FR_FLOOR || (d.kitchen ?? 0) >= 320;
  let meals = 0,
    rooms = 0,
    repairs = 0;
  for (let wk = 1; wk <= 8; wk++) {
    const kitchenOpen = (d.kitchen ?? 0) >= 150 ? wk < 5 || boilerPaid : wk <= 3;
    meals += kitchenOpen ? 60 : 0;
    rooms +=
      ((d.duplex ?? 0) >= 200 ? 2 : (d.duplex ?? 0) >= 100 ? 1 : wk <= 2 ? 1 : 0) +
      ((d.bungalow ?? 0) >= 400 && wk >= 6 ? 2 : 0);
    repairs += (d.tools ?? 0) >= 150 ? 12 : 0;
  }
  return { meals, rooms, repairs, reserve, boilerPaid };
}

function FundRoundLesson() {
  const world = useWorld();
  const sound = useSound();
  const [d, setD] = useState<Record<string, number>>({ kitchen: 0, duplex: 0, bungalow: 0, tools: 0 });
  const [decided, setDecided] = useState(false);
  const spendable = FR_FUND - FR_FLOOR;
  const total = Object.values(d).reduce((a, b) => a + b, 0);
  const over = total > spendable;
  const votes = FR_MEMBERS.map((m) => (frUtility(m, d) > frUtility(m, FR_PANEL) ? 'yours' : 'panel'));
  const yours = votes.filter((v) => v === 'yours').length + 1; // you vote for your own
  const adopted = yours > FR_MEMBERS.length + 1 - yours ? d : FR_PANEL;
  const out = frOutcome(adopted);
  const panelOut = frOutcome(FR_PANEL);
  const step = (id: string, by: number) => {
    setDecided(false);
    setD((x) => ({
      ...x,
      [id]: Math.max(0, Math.min(FR_REQ.find((r) => r.id === id)!.ask, (x[id] ?? 0) + by)),
    }));
    sound.play(by > 0 ? 4 : 1);
  };
  const r = currentRound(world);
  return (
    <>
      <Beat n={1} title="Meet it">
        <p className="max-w-[64ch] text-ink-2">
          A small fund holds ${FR_FUND}. ${FR_FLOOR} always stays in reserve, so ${spendable} can be spent,
          against ${FR_REQ.reduce((a, b) => a + b.ask, 0)} of requests. Seven members drawn by lot have
          drafted a split. You can put forward another. Then every member backs the draft that better fits
          what they care about.
        </p>
      </Beat>
      <Beat n={2} title="Play with it">
        <div className="mb-3 flex justify-end">{sound.toggle}</div>
        <div className="grid gap-2">
          {FR_REQ.map((q) => (
            <div key={q.id} className="obj grid grid-cols-[1fr_auto] items-center gap-2 p-3">
              <div>
                <div className="font-display font-semibold">
                  {q.label} <span className="font-normal text-ink-3">· asks ${q.ask}</span>
                </div>
                <div className="text-[0.86rem] text-ink-3">
                  {q.note} Panel: ${FR_PANEL[q.id]}.
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  className="btn-secondary !min-h-0 !px-2.5 !py-1"
                  onClick={() => step(q.id, -50)}
                  aria-label={`Less for ${q.label}`}
                >
                  −
                </button>
                <span className="num w-14 text-center font-display font-semibold">${d[q.id]}</span>
                <button
                  className="btn-secondary !min-h-0 !px-2.5 !py-1"
                  onClick={() => step(q.id, 50)}
                  aria-label={`More for ${q.label}`}
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
        <p className={`mt-2 text-[0.92rem] ${over ? 'text-plum' : 'text-ink-2'}`}>
          Your draft spends ${total} of ${spendable}
          {over
            ? ': over the limit, members would scale it down. Take some out.'
            : `, keeping $${spendable - total} beyond the reserve.`}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="How members would choose">
          {FR_MEMBERS.map((m, i) => (
            <span
              key={m.name}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full font-display text-[0.8rem] font-semibold ${votes[i] === 'yours' ? 'bg-blue text-paper' : 'bg-paper-2 text-ink-2'}`}
              title={`${m.name}: ${votes[i] === 'yours' ? 'prefers yours' : 'prefers the panel’s'}`}
            >
              {m.name}
            </span>
          ))}
          <span className="ml-2 text-[0.92rem] text-ink-2">
            {yours} of 9 for yours, counting you; {9 - yours} for the panel&rsquo;s.
          </span>
        </div>
        <button
          className="btn-primary mt-4"
          disabled={over}
          onClick={() => {
            setDecided(true);
            sound.play(7);
          }}
        >
          Close the round
        </button>
      </Beat>
      <Beat n={3} title="See what changed">
        {!decided ? (
          <p className="text-ink-3">Close the round to see eight weeks of consequences.</p>
        ) : (
          <div>
            <p className="max-w-[64ch] text-ink-2">
              {adopted === d ? 'Your draft was adopted.' : 'The panel’s draft was adopted.'} Eight weeks
              later, compared with the panel&rsquo;s draft:
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  ['Meals', out.meals, panelOut.meals],
                  ['Room-weeks', out.rooms, panelOut.rooms],
                  ['Repairs', out.repairs, panelOut.repairs],
                  ['Left in the fund', out.reserve, panelOut.reserve],
                ] as const
              ).map(([l, v, p]) => (
                <div key={l} className="obj p-3">
                  <div className="text-[0.84rem] text-ink-3">{l}</div>
                  <div className="num font-display text-[1.4rem] font-semibold">
                    {l === 'Left in the fund' ? `$${v}` : v}
                  </div>
                  <div className="text-[0.8rem] text-ink-3">
                    panel: {l === 'Left in the fund' ? `$${p}` : p}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 max-w-[64ch] text-ink-2">
              In week five the kitchen&rsquo;s boiler failed.{' '}
              {out.boilerPaid
                ? 'There was enough kept back to fix it.'
                : 'There was not enough kept back to fix it, so the kitchen closed for the rest of the period. Money not spent is what covers the thing nobody asked for.'}{' '}
              {adopted.bungalow >= 400
                ? 'The bungalow opened in week six, and its rooms keep counting long after these eight weeks.'
                : 'The bungalow did not open; it would have kept housing people for years.'}
            </p>
            <p className="mt-2 text-[0.84rem] text-ink-3">
              This lesson uses its own small model, written out in the code: a kitchen needs $150 to stay
              open, the duplex $200 for both rooms, the bungalow $400 to open in week six, and the boiler
              costs $120.
            </p>
          </div>
        )}
      </Beat>
      <Beat n={4} title="Connect it to Portland">
        <div className="panel p-4">
          <p className="text-ink-2">
            {r
              ? `Your world’s round ${r.n} decides at the end of week ${r.decidesWeek}, with ${r.proposals.length} requests computed from places’ own state. The same rules apply, at a larger scale: a reserve floor of ${Math.round((world.policy?.reserveFloor ?? 0.2) * 100)}%, a panel drawn by lot, and members comparing drafts by their own priorities.`
              : 'In your own world the fund decides once a month, with the same rules at a larger scale.'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/economy/fund" className="btn-secondary">
              Your fund round
            </Link>
            <Link to="/journey/winter-round" className="btn-quiet">
              The winter round, guided
            </Link>
          </div>
        </div>
      </Beat>
    </>
  );
}

// ---- 5. Why credits fade --------------------------------------------------------------

const FC_PEOPLE = ['Amara', 'Luis', 'Priya', 'Theo', 'Rosa', 'Kofi', 'Mina', 'Juno'];
const FC_SAVERS = new Set([1, 5]);
function fcRun(fade: boolean, weeks: number, seed: number) {
  const rng = makeRng(seed);
  const bal = FC_PEOPLE.map(() => 0);
  const series: Array<{ held: number; spent: number; bal: number[] }> = [];
  let faded = 0;
  for (let wk = 0; wk < weeks; wk++) {
    let spent = 0;
    // Everyone works a few hours at a place each week and earns an hour for an hour.
    for (let i = 0; i < bal.length; i++) bal[i] += rng.int(1, 4);
    // People spend on help from neighbors; savers rarely do, others when they have enough.
    for (let i = 0; i < bal.length; i++) {
      const willing = FC_SAVERS.has(i) ? 0.08 : 0.55;
      if (bal[i] >= 3 && rng.next() < willing) {
        const amount = Math.min(bal[i], rng.int(2, 5));
        let j = rng.int(0, bal.length - 1);
        if (j === i) j = (j + 1) % bal.length;
        bal[i] -= amount;
        bal[j] += amount;
        spent += amount;
      }
    }
    if (fade)
      for (let i = 0; i < bal.length; i++)
        if (bal[i] > A.demurrageFloor) {
          const f = (bal[i] - A.demurrageFloor) * A.demurrage * 3;
          bal[i] -= f;
          faded += f;
        }
    series.push({ held: bal.reduce((a, b) => a + b, 0), spent, bal: bal.slice() });
  }
  return { series, faded };
}

function FadingCreditsLesson() {
  const world = useWorld();
  const sound = useSound();
  const [fade, setFade] = useState(true);
  const [seed, setSeed] = useState(4);
  const [shown, setShown] = useState(24);
  const run = useMemo(() => fcRun(fade, 24, seed), [fade, seed]);
  const other = useMemo(() => fcRun(!fade, 24, seed), [fade, seed]);
  const last = run.series[Math.max(0, shown - 1)];
  const max = Math.max(30, ...other.series.flatMap((s) => s.bal), ...run.series.flatMap((s) => s.bal));
  const rate = (s: typeof run) => {
    const held = s.series.slice(-8).reduce((a, b) => a + b.held, 0) / 8;
    const spent = s.series.slice(-8).reduce((a, b) => a + b.spent, 0) / 8;
    return held ? spent / held : 0;
  };
  const sum = creditSummary(world);
  const play = () => {
    setShown(0);
    let k = 0;
    const tick = () => {
      k++;
      setShown(k);
      sound.play(k % 8, 0);
      if (k < 24) setTimeout(tick, 120);
    };
    setTimeout(tick, 50);
  };
  return (
    <>
      <Beat n={1} title="Meet it">
        <p className="max-w-[64ch] text-ink-2">
          Eight neighbors earn a credit for each hour they work at a place, and spend credits on each
          other&rsquo;s help. Two of them, Luis and Kofi, earn like everyone else but almost never spend.
          Credits are claims on other people&rsquo;s time. What happens to those claims if they can pile up
          for ever?
        </p>
      </Beat>
      <Beat n={2} title="Play with it">
        <div className="flex flex-wrap items-center gap-2">
          <button className="pick" aria-pressed={fade} onClick={() => setFade(true)}>
            Balances above {A.demurrageFloor} fade
          </button>
          <button className="pick" aria-pressed={!fade} onClick={() => setFade(false)}>
            Nothing ever fades
          </button>
          <button className="btn-primary" onClick={play}>
            Run 24 weeks
          </button>
          <button className="btn-quiet" onClick={() => setSeed((s) => s + 1)}>
            Different weeks
          </button>
          {sound.toggle}
        </div>
        <svg
          viewBox="0 0 400 190"
          className="mt-4 block h-auto w-full max-w-[560px]"
          role="img"
          aria-label={`Balances after ${shown} weeks`}
        >
          <line
            x1="20"
            x2="390"
            y1={160 - (A.demurrageFloor / max) * 140}
            y2={160 - (A.demurrageFloor / max) * 140}
            stroke="#8f99ab"
            strokeDasharray="4 3"
          />
          <text
            x="392"
            y={156 - (A.demurrageFloor / max) * 140}
            fontSize="10"
            textAnchor="end"
            fill="#8f99ab"
          >
            {A.demurrageFloor}
          </text>
          {(last?.bal ?? FC_PEOPLE.map(() => 0)).map((b, i) => (
            <g key={i}>
              <rect
                x={30 + i * 45}
                y={160 - (b / max) * 140}
                width="30"
                height={(b / max) * 140}
                rx="3"
                fill={FC_SAVERS.has(i) ? '#b9a8ff' : '#7de3f4'}
                opacity={0.85}
              />
              <text x={45 + i * 45} y="176" fontSize="10.5" textAnchor="middle" fill="#f4f6fa">
                {FC_PEOPLE[i]}
              </text>
              <text
                x={45 + i * 45}
                y={154 - (b / max) * 140}
                fontSize="10"
                textAnchor="middle"
                fill="#c3cbd8"
              >
                {Math.round(b)}
              </text>
            </g>
          ))}
        </svg>
        <p className="text-[0.84rem] text-ink-3">Week {shown} of 24. Purple: the two savers.</p>
      </Beat>
      <Beat n={3} title="See what changed">
        <p className="max-w-[64ch] text-ink-2">
          With fading, about {Math.round(rate(fade ? run : other) * 100)}% of the credits held were spent each
          week in the last two months; without it, {Math.round(rate(fade ? other : run) * 100)}%. Without
          fading the savers end with {Math.round((fade ? other : run).series.at(-1)!.bal[1])} and{' '}
          {Math.round((fade ? other : run).series.at(-1)!.bal[5])} credits: hours of other people&rsquo;s time
          they could call on all at once, which nobody planned for. Fading returned{' '}
          {Math.round((fade ? run : other).faded)} credits to the commons over the period. Nobody lost
          anything below {A.demurrageFloor}.
        </p>
        <p className="mt-2 max-w-[64ch] text-[0.9rem] text-ink-3">
          The cost is real too: fading can feel like a penalty to someone saving for something larger. Whether
          it encourages giving with real people is not known; this toy shows only what it does to balances.
        </p>
      </Beat>
      <Beat n={4} title="Connect it to Portland">
        <div className="panel p-4">
          <p className="text-ink-2">
            In your world, {sum.holders} people hold {Math.round(sum.outstanding)} credits. Balances above{' '}
            {A.demurrageFloor} fade {Math.round(A.demurrage * 100)}% a week back to the commons. In the lesson
            the fade is three times faster so the effect shows within 24 weeks.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/economy/credits" className="btn-secondary">
              Community Credits
            </Link>
            <Link to="/learn/model#demurrage" className="btn-quiet">
              The assumption
            </Link>
          </div>
        </div>
      </Beat>
    </>
  );
}

// ---- 6. Three kinds of short ----------------------------------------------------------

function ThreeShortagesLesson() {
  const world = useWorld();
  const [money, setMoney] = useState(300);
  const [hours, setHours] = useState(0);
  const [lumber, setLumber] = useState(4);
  const NEED = { work: 40, money: 300, lumber: 10 };
  const price = ITEMS.lumber.value;
  const left = Math.max(0, money - NEED.money);
  const bought = Math.min(NEED.lumber - Math.min(lumber, NEED.lumber), Math.floor(left / price));
  const lumberHave = Math.min(NEED.lumber, lumber + bought);
  const moneyOk = money >= NEED.money;
  const weeks = hours > 0 ? Math.ceil(NEED.work / hours) : Infinity;
  const blocks: string[] = [];
  if (!moneyOk) blocks.push(`$${NEED.money - money} short for permits`);
  if (lumberHave < NEED.lumber)
    blocks.push(
      `${NEED.lumber - lumberHave} bundles of lumber short${left > 0 ? `; the $${left} left over buys ${bought}` : ''}`,
    );
  if (hours === 0) blocks.push('nobody is doing the work');
  const building = world.projects.filter((p) => p.stage === 'building');
  const kinds = { crew: 0, item: 0, funding: 0 };
  for (const p of building) {
    const ph = p.phases.find((x) => x.status === 'open');
    for (const r of ph?.requirements ?? []) if (r.committed < r.needed) kinds[r.kind]++;
  }
  return (
    <>
      <Beat n={1} title="Meet it">
        <p className="max-w-[64ch] text-ink-2">
          A porch needs rebuilding: {NEED.work} hours of work, ${NEED.money} for permits and {NEED.lumber}{' '}
          bundles of lumber. Three different things, and they do not stand in for each other the way a
          spreadsheet might suggest.
        </p>
      </Beat>
      <Beat n={2} title="Play with it">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="obj p-3">
            <span className="flex items-center gap-1.5 font-display font-semibold">
              <Glyph cat="money" /> Money
            </span>
            <input
              type="range"
              min={0}
              max={900}
              step={35}
              value={money}
              onChange={(e) => setMoney(Number(e.target.value))}
              className="mt-2 w-full accent-blue"
            />
            <span className="num">${money}</span>
          </label>
          <label className="obj p-3">
            <span className="flex items-center gap-1.5 font-display font-semibold">
              <Glyph cat="hours" /> Hours a week
            </span>
            <input
              type="range"
              min={0}
              max={16}
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
              className="mt-2 w-full accent-blue"
            />
            <span className="num">{hours} h</span>
          </label>
          <label className="obj p-3">
            <span className="flex items-center gap-1.5 font-display font-semibold">
              <Glyph cat="goods" /> Lumber given
            </span>
            <input
              type="range"
              min={0}
              max={10}
              value={lumber}
              onChange={(e) => setLumber(Number(e.target.value))}
              className="mt-2 w-full accent-blue"
            />
            <span className="num">{lumber} bundles</span>
          </label>
        </div>
      </Beat>
      <Beat n={3} title="See what changed">
        <div className="panel p-4">
          <div className="font-display text-[1.4rem] font-semibold">
            {blocks.length ? 'Not finished' : `Finished in ${weeks} ${weeks === 1 ? 'week' : 'weeks'}`}
          </div>
          <p className="mt-1 text-ink-2">
            {blocks.length
              ? `Held back by: ${blocks.join('; ')}.`
              : `Money covered the permits${bought ? ` and bought ${bought} bundles at $${price} each` : ''}; ${hours} hours a week did the work.`}
          </p>
          <p className="mt-3 max-w-[64ch] text-[0.92rem] text-ink-2">
            Money can turn into materials, at a price. It cannot turn into hours in this network: nobody is
            paid to build. Hours cannot turn into permits. And more of any one thing does nothing once it is
            no longer the one that is short.
          </p>
        </div>
      </Beat>
      <Beat n={4} title="Connect it to Portland">
        <div className="panel p-4">
          <p className="text-ink-2">
            {building.length
              ? `${building.length} places in your world are being built. Across their current stages, ${kinds.crew} crew lines, ${kinds.item} materials lines and ${kinds.funding} money lines are still open.`
              : 'Nothing is being built in your world right now.'}{' '}
            The Cooperation Fund can only help with the money lines.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/places" className="btn-secondary">
              Places
            </Link>
            <Link to="/learn/scarcest-input" className="btn-quiet">
              Lesson: the scarcest input
            </Link>
          </div>
        </div>
      </Beat>
    </>
  );
}
