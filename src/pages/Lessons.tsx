// Short playable lessons. Each one: meet a concept through an interaction, play
// with its mechanism, see the consequence, then connect it to what is happening
// in the Portland simulation right now. Sound is original (synthesised in the
// browser), off by default, and only plays after the visitor turns it on.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useWorld } from '../sim/store.ts';
import { makeRng } from '../sim/rng.ts';
import { creditSummary, creditWeeks } from '../sim/econview.ts';
import { A } from '../sim/assumptions.ts';
import { ITEMS } from '../sim/items.ts';
import { Glyph } from '../app/econ-ui.tsx';
import { Empty } from '../app/ui.tsx';

export const LESSONS = [
  { id: 'scarcest-input', title: 'The scarcest input', minutes: 3, what: 'Ten extra units of help, one kitchen. Where you put them decides whether anyone eats more.', connects: 'Every place in the simulation runs this way, every week.' },
  { id: 'hours-that-come-back', title: 'Hours that come back', minutes: 4, what: 'Six neighbours, one ring. Pass hours around and watch the balances always add to zero.', connects: 'The rule behind Community Credits, and why they cannot be created from nothing.' },
  { id: 'pooling', title: 'Pooling', minutes: 3, what: 'Five gardens, two kitchens, eight weeks. Run it alone and run it together.', connects: 'What the Storehouse does, and what the network looks like without it.' },
] as const;

// ---- Sound ------------------------------------------------------------------------

let ctx: AudioContext | null = null;
function pluck(freq: number, when = 0, dur = 0.5, gain = 0.08) {
  if (typeof window === 'undefined') return;
  ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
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
    <button className="pick" aria-pressed={on} onClick={() => { setOn(!on); if (!on) pluck(440, 0, 0.3, 0.05); }}>
      Sound {on ? 'on' : 'off'}
    </button>
  );
  return { on, toggle, play: (i: number, when = 0) => on && pluck(SCALE[((i % SCALE.length) + SCALE.length) % SCALE.length], when) };
}

// ---- Frame ------------------------------------------------------------------------

function Beat({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="mt-8 first:mt-0">
      <div className="flex items-baseline gap-3">
        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink font-display text-[0.9rem] font-bold">{n}</span>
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
      <Link to="/learn" className="font-display text-[0.92rem] text-ink-3 hover:text-ink">Learn</Link>
      <h1 className="mt-1">{lesson.title}</h1>
      <p className="mt-2 max-w-[62ch] text-[1.08rem] text-ink-2">{lesson.what}</p>
      <div className="mt-8">
        {id === 'scarcest-input' && <Scarcest />}
        {id === 'hours-that-come-back' && <Ring6 />}
        {id === 'pooling' && <Pooling />}
      </div>
      <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-5">
        <Link to="/learn" className="btn-quiet">All lessons</Link>
        <Link to={`/learn/${next.id}`} className="btn-secondary">Next: {next.title}</Link>
      </div>
    </div>
  );
}

// ---- 1. The scarcest input ---------------------------------------------------------

const INPUTS = [
  { key: 'cooks', label: 'Cooks', unit: 'hours', need: 12, start: 9, color: '#4a5957' },
  { key: 'hosts', label: 'Hosts and clean-up', unit: 'hours', need: 8, start: 7, color: '#4a5957' },
  { key: 'produce', label: 'Fresh produce', unit: 'boxes', need: 24, start: 10, color: '#b07a12' },
  { key: 'staples', label: 'Dry staples', unit: 'sacks', need: 3, start: 3, color: '#b07a12' },
] as const;
type InKey = (typeof INPUTS)[number]['key'];

function Scarcest() {
  const w = useWorld();
  const start = Object.fromEntries(INPUTS.map((i) => [i.key, i.start])) as Record<InKey, number>;
  const [have, setHave] = useState<Record<InKey, number>>(start);
  const [tokens, setTokens] = useState(10);
  const ratio = (k: InKey) => Math.min(1, have[k] / INPUTS.find((i) => i.key === k)!.need);
  const min = INPUTS.reduce((m, i) => (ratio(i.key) < ratio(m.key) ? i : m), INPUTS[0] as (typeof INPUTS)[number]);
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
        <p className="max-w-[64ch] text-ink-2">A kitchen can cook for ninety. This week it has nine hours of cooks for twelve needed, and ten boxes of produce for twenty-four. How many meals is that? Not the average of its inputs: the smallest one. A kitchen with every cook in the city and no vegetables serves nothing.</p>
      </Beat>
      <Beat n={2} title="Play with it">
        <p className="max-w-[64ch] text-ink-2">You have <b className="font-display">{tokens}</b> units of help to give. Each adds an hour of cooking, an hour of hosting, three boxes of produce or a sack of staples. Try to raise the meals with as few as you can.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {INPUTS.map((i) => {
            const r = ratio(i.key);
            const isMin = i.key === min.key && r < 1;
            return (
              <div key={i.key} className={`obj p-3 ${isMin ? 'ring-2 ring-plum' : ''}`}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-display font-semibold"><Glyph cat={i.unit === 'hours' ? 'hours' : 'goods'} /> {i.label}</span>
                  <span className="num text-ink-2">{have[i.key]} of {i.need} {i.unit}</span>
                </div>
                <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-paper-2"><div className="h-full rounded-full transition-all" style={{ width: `${r * 100}%`, background: isMin ? '#6f3f7a' : i.color }} /></div>
                <div className="mt-2 flex items-center justify-between text-[0.86rem] text-ink-3">
                  <span>{isMin ? 'The scarcest input: this sets the meals' : r >= 1 ? 'Covered' : `${Math.round(r * 100)}%`}</span>
                  <button className="btn-secondary min-h-0 px-3 py-1" disabled={tokens <= 0 || r >= 1} onClick={() => add(i.key)}>+ {i.key === 'produce' ? '3' : '1'}</button>
                </div>
              </div>
            );
          })}
        </div>
      </Beat>
      <Beat n={3} title="See what changed">
        <div className="panel flex flex-wrap items-center gap-6 p-5">
          <div><div className="num text-[2.6rem] font-bold leading-none">{meals}</div><div className="font-display text-ink-2">meals this week</div></div>
          <div className="text-ink-2">Started at {startMeals}. {10 - tokens} units given. {meals > startMeals ? `Every unit that raised the meals went to whatever was scarcest at the time.` : tokens < 10 ? 'Help that went to inputs which were not the scarcest changed nothing.' : 'Give a unit and watch which ones matter.'}</div>
          <button className="btn-quiet" onClick={() => { setHave(start); setTokens(10); }}>Start again</button>
        </div>
      </Beat>
      <Beat n={4} title="Connect it to Portland">
        {live && out ? (
          <div className="obj p-4">
            <div className="font-display font-semibold">Open Kitchen: Montavilla, last week</div>
            <ul className="mt-2 grid gap-1 text-[0.92rem] sm:grid-cols-2">
              {out.ratios.map((r) => <li key={r.key} className="flex justify-between gap-2"><span>{r.label}</span><span className={`num ${r.label === out.bottleneck ? 'font-semibold text-plum' : 'text-ink-2'}`}>{Math.round(r.ratio * 100)}%</span></li>)}
            </ul>
            <p className="mt-2 text-ink-2">{out.amount} meals{out.bottleneck ? `, held back by ${out.bottleneck.toLowerCase()}` : ', nothing held it back'}. In the real simulation the inputs also include the place&rsquo;s condition and whether its bills are paid.</p>
            <Link to={`/places/${live.spaceId}`} className="btn-secondary mt-3">Visit the kitchen</Link>
          </div>
        ) : <p className="text-ink-2">The Montavilla kitchen has not opened yet in your world. Every running place follows the same rule.</p>}
      </Beat>
    </>
  );
}

// ---- 2. Hours that come back -----------------------------------------------------

const NEIGHBOURS = ['Amara', 'Luis', 'Priya', 'Theo', 'Rosa', 'Kofi'];

function Ring6() {
  const w = useWorld();
  const sound = useSound();
  const [bal, setBal] = useState<number[]>([0, 0, 0, 0, 0, 0]);
  const [commons, setCommons] = useState(0);
  const [from, setFrom] = useState<number | null>(null);
  const [msg, setMsg] = useState('Select someone who receives an hour of help, then the person who gives it.');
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
      setMsg(`${NEIGHBOURS[i]} needs an hour of help. Now select who gives it.`);
      return;
    }
    if (from === i) {
      setFrom(null);
      setMsg('Cancelled. Select someone who receives help.');
      return;
    }
    const receiver = from;
    if (bal[receiver] - 1 < -A.creditLine) {
      setMsg(`${NEIGHBOURS[receiver]} is already at −${A.creditLine}. Before receiving more, they give some time back.`);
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
    setMsg(`${NEIGHBOURS[i]} gave ${NEIGHBOURS[receiver]} an hour. One credit moved from ${NEIGHBOURS[receiver]} to ${NEIGHBOURS[i]}. Nothing was created.`);
    setFrom(null);
  };
  const workAtPlace = (i: number) => {
    const next = bal.slice();
    next[i] += 2;
    setBal(next);
    setCommons((c) => c - 2);
    sound.play(5, 0);
    setMsg(`${NEIGHBOURS[i]} worked two hours at the kitchen. The commons issued two credits for them: its balance went down by exactly what ${NEIGHBOURS[i]}’s went up.`);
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
    setMsg(back ? `Balances above 4 faded by a quarter of the excess (exaggerated here; the simulation uses ${Math.round(A.demurrage * 100)}% a week above ${A.demurrageFloor}). ${back} credits went back to the commons.` : 'Nobody holds more than 4, so nothing fades.');
  };
  const cheat = () => {
    setMsg('There is no button that makes credits. Every change moves them between two accounts, so the total stays at zero. To have more, someone has to give time: to a neighbour, or at a place, where the commons records it.');
    sound.play(0, 0);
  };
  const live = creditSummary(w);
  const lastWeek = creditWeeks(w, 1)[0];
  return (
    <>
      <Beat n={1} title="Meet it">
        <p className="max-w-[64ch] text-ink-2">In a time bank, an hour of help is worth an hour, whoever gives it. Receiving an hour costs one credit; giving one earns it. Every credit one person gains, another has given up, so across everyone the balances always add to zero.</p>
      </Beat>
      <Beat n={2} title="Play with it">
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="max-w-[56ch] text-ink-2">{msg}</p>{sound.toggle}</div>
        <div className="mt-3 grid gap-4 md:grid-cols-[1fr_220px]">
          <svg viewBox="0 0 400 340" className="block h-auto w-full max-w-[460px]" role="img" aria-label="Six neighbours in a ring with their credit balances">
            <circle cx="200" cy="170" r="130" fill="none" stroke="#dbe5fb" strokeWidth="14" />
            {moving && (() => {
              const [x1, y1] = pos(moving.a);
              const [x2, y2] = pos(moving.b);
              return (
                <circle key={moving.key} r="7" fill="none" stroke="#1e5bd6" strokeWidth="3">
                  <animateMotion dur="0.7s" fill="freeze" path={`M${x1},${y1} Q200,170 ${x2},${y2}`} />
                </circle>
              );
            })()}
            {NEIGHBOURS.map((n, i) => {
              const [x, y] = pos(i);
              const b = bal[i];
              const sel = from === i;
              return (
                <g key={n} className="cursor-pointer" onClick={() => click(i)} tabIndex={0} role="button" aria-label={`${n}, balance ${b}`} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); click(i); } }}>
                  <circle cx={x} cy={y} r="30" fill={sel ? '#dbe5fb' : '#fff'} stroke={b < 0 ? '#7c8a88' : '#1e5bd6'} strokeWidth={sel ? 4 : 2.5} strokeDasharray={b < 0 ? '4 3' : undefined} />
                  <text x={x} y={y - 4} textAnchor="middle" fontSize="12.5" fontFamily="Bricolage Grotesque, sans-serif" fontWeight="600" fill="#1f2b29">{n}</text>
                  <text x={x} y={y + 13} textAnchor="middle" fontSize="15" fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fill={b < 0 ? '#4a5957' : '#1e5bd6'}>{b > 0 ? `+${b}` : b}</text>
                </g>
              );
            })}
            <text x="200" y="165" textAnchor="middle" fontSize="12" fontFamily="Bricolage Grotesque, sans-serif" fill="#7c8a88">total across the ring</text>
            <text x="200" y="186" textAnchor="middle" fontSize="20" fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fill="#1f2b29">{Math.round((total - commons) * 10) / 10 === 0 && commons === 0 ? '0' : `${Math.round((total - commons) * 10) / 10}`}</text>
            {commons !== 0 && <text x="200" y="204" textAnchor="middle" fontSize="11" fontFamily="Bricolage Grotesque, sans-serif" fill="#7c8a88">commons {commons}; everything together: {Math.round(total * 10) / 10}</text>}
          </svg>
          <div className="space-y-2">
            <div className="font-display font-semibold">Other moves</div>
            {NEIGHBOURS.slice(0, 3).map((n, i) => <button key={n} className="btn-secondary w-full" onClick={() => workAtPlace(i)}>{n} works 2 hours at a place</button>)}
            <button className="btn-secondary w-full" onClick={fade}>A week passes: balances fade</button>
            <button className="btn-quiet w-full" onClick={cheat}>Try to make credits from nothing</button>
            <button className="btn-quiet w-full" onClick={() => { setBal([0, 0, 0, 0, 0, 0]); setCommons(0); setCount(0); setMsg('Reset. Select someone who receives an hour of help.'); }}>Reset</button>
          </div>
        </div>
      </Beat>
      <Beat n={3} title="See what changed">
        <p className="max-w-[64ch] text-ink-2">{count ? `${count} ${count === 1 ? 'hour has' : 'hours have'} passed between neighbours.` : 'No hours have passed yet.'} {commons ? `The ring now holds ${Number((-commons).toFixed(2))}: exactly what the commons issued for hours worked at places, so the ring and the commons together still add to zero.` : 'The total across the ring is still zero.'} Someone below zero has received more than they have given so far, which the credit line of {A.creditLine} allows. Nobody can spend what they do not have beyond that, and nothing here can turn credits into money.</p>
      </Beat>
      <Beat n={4} title="Connect it to Portland">
        <div className="obj p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div><div className="num text-[1.5rem] font-semibold">{Math.round(live.outstanding)}</div><div className="text-[0.88rem] text-ink-3">credits held right now, which is exactly what the commons has issued minus what has faded</div></div>
            <div><div className="num text-[1.5rem] font-semibold">{lastWeek?.issued ?? 0}</div><div className="text-[0.88rem] text-ink-3">issued last week for hours worked at places</div></div>
            <div><div className="num text-[1.5rem] font-semibold">{(lastWeek?.swaps ?? 0) + (lastWeek?.redeemed ?? 0)}</div><div className="text-[0.88rem] text-ink-3">used last week for time swaps and extras</div></div>
          </div>
          <Link to="/economy/credits" className="btn-secondary mt-3">Community Credits in the simulation</Link>
        </div>
      </Beat>
    </>
  );
}

// ---- 3. Pooling ---------------------------------------------------------------------

function simulatePool(pooled: boolean, seed: number) {
  const rng = makeRng(seed);
  const gardens = [0, 1, 2, 3, 4].map(() => ({ stock: 0 }));
  const kitchens = [{ need: 12, near: [0, 1] }, { need: 10, near: [3] }];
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
      gardens.forEach((g) => { store += g.stock; g.stock = 0; });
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
  useEffect(() => () => { if (timer.current) window.clearInterval(timer.current); }, []);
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
  const sum = (arr: typeof alone, k: 'eaten' | 'spoiled') => arr.slice(0, shown).reduce((s, x) => s + x[k], 0);
  const lastSnap = w.history[w.history.length - 1];
  const Col = ({ title, data, note }: { title: string; data: typeof alone; note: string }) => (
    <div className="obj p-4">
      <div className="font-display font-semibold">{title}</div>
      <p className="text-[0.88rem] text-ink-3">{note}</p>
      <div className="mt-3 flex h-32 items-end gap-1.5">
        {data.map((x, i) => (
          <div key={i} className="flex flex-1 flex-col justify-end gap-[2px]" style={{ opacity: i < shown ? 1 : 0.15 }}>
            <div className="rounded-sm bg-[#9b5b4a]" style={{ height: `${x.spoiled * 3}px` }} title={`Week ${i + 1}: ${x.spoiled} spoiled`} />
            <div className="rounded-sm bg-moss" style={{ height: `${x.eaten * 3}px` }} title={`Week ${i + 1}: ${x.eaten} eaten`} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[0.9rem]"><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-moss" />eaten <b className="num">{sum(data, 'eaten')}</b></span><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-[#9b5b4a]" />spoiled <b className="num">{sum(data, 'spoiled')}</b></span></div>
    </div>
  );
  return (
    <>
      <Beat n={1} title="Meet it">
        <p className="max-w-[64ch] text-ink-2">Five gardens harvest a different amount each week, from nothing to nine boxes. Two kitchens need twenty-two boxes between them. Vegetables that sit for a week lose a quarter. On their own, gardens can only feed the kitchen next door. Together, everything goes to one shelf and out to whoever needs it.</p>
      </Beat>
      <Beat n={2} title="Play with it">
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn-primary" onClick={play}>Run eight weeks</button>
          <button className="btn-secondary" onClick={() => { setSeed((s) => s + 1); setShown(0); }}>Different weather</button>
          {sound.toggle}
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <Col title="Each garden alone" data={alone} note="Gardens 1 and 2 supply the first kitchen, garden 4 the second. Gardens 3 and 5 have nobody close enough." />
          <Col title="Pooled through a Storehouse" data={together} note="Everything goes to one shelf; the kitchens draw from it." />
        </div>
      </Beat>
      <Beat n={3} title="See what changed">
        <p className="max-w-[64ch] text-ink-2">{shown < 8 ? 'Run the eight weeks to compare.' : `Pooled, ${sum(together, 'eaten') - sum(alone, 'eaten')} more boxes were eaten and ${sum(alone, 'spoiled') - sum(together, 'spoiled')} fewer spoiled, from exactly the same harvests. Nobody grew more; the food just reached somewhere it was needed before it went bad. Try different weather: the gap changes size but rarely closes.`}</p>
      </Beat>
      <Beat n={4} title="Connect it to Portland">
        <div className="obj p-4">
          <p className="text-ink-2">Last week the Storehouse held {lastSnap?.storehouse ?? 0} items and {lastSnap?.spoiled ?? 0} boxes of produce spoiled across the whole network. In the simulation the Storehouse also buys together, at {Math.round(A.bulkDiscount * 100)}% less than a kitchen buying alone, and is limited by how many keepers it has.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/places/sp-storehouse" className="btn-secondary">Visit the Storehouse</Link>
            <Link to="/economy/futures?tab=institutions" className="btn-quiet">Run the network without it</Link>
          </div>
        </div>
      </Beat>
    </>
  );
}
