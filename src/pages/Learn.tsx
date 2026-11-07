import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useSim, usePlayer, dispatch } from '../sim/store.ts';
import { ASSUMPTIONS, TRUST_RULES, GATED_CATEGORIES } from '../sim/assumptions.ts';
import { INDICATOR_KEYS, INDICATOR_LABEL, INDICATOR_HELP } from '../sim/indicators.ts';
import { ITEMS, ITEM_KEYS } from '../sim/items.ts';
import { Section, Empty } from '../app/ui.tsx';

const ValueDistributionSim = lazy(() => import('../components/simulations/ValueDistributionSim.tsx').then((m) => ({ default: m.ValueDistributionSim })));
const LocalEconomySim = lazy(() => import('../components/simulations/LocalEconomySim.tsx').then((m) => ({ default: m.LocalEconomySim })));
const BlueprintDNASim = lazy(() => import('../components/simulations/BlueprintDNASim.tsx').then((m) => ({ default: m.BlueprintDNASim })));

type SimId = 'value' | 'local' | 'blueprint';

const SIMS: Array<{ id: SimId; title: string; minutes: number; what: string; connects: string }> = [
  { id: 'blueprint', title: 'Blueprint: your gifts', minutes: 3, what: 'Choose the two or three ways you most naturally contribute and see the role they add up to.', connects: 'The role is saved to your blueprint. Matching still runs on the skills and things you actually listed.' },
  { id: 'value', title: 'Value distribution', minutes: 8, what: 'Split a cooperative’s surplus between workers, a community fund, regeneration and reinvestment, and see what each choice does over time.', connects: 'The idea behind the Cooperation Fund: who gets what, decided together. The fund itself is modelled next.' },
  { id: 'local', title: 'Where money goes', minutes: 6, what: 'Watch what happens to a neighbourhood when spending leaves it, and when it circulates between three local businesses.', connects: 'The Economy view on the Portland page uses the same logic: each kind of exchange keeps a different share local.' },
];

export function LearnPage() {
  const { me } = usePlayer();
  const [open, setOpen] = useState<SimId | null>(null);
  const close = () => setOpen(null);
  return (
    <div>
      <h1>Learn by doing</h1>
      <p className="mt-2 max-w-[62ch] text-[1.1rem] text-ink-2">Three short interactive pieces about how cooperation works, kept from the first prototype, and the page that shows every rule and number this simulation runs on.</p>
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {SIMS.map((s) => (
          <article key={s.id} className="obj flex flex-col p-4">
            <div className="text-[0.9rem] text-ink-3">About {s.minutes} minutes</div>
            <h3 className="mt-1">{s.title}</h3>
            <p className="mt-1 flex-1 text-ink-2">{s.what}</p>
            <p className="mt-2 text-[0.9rem] text-ink-3">{s.connects}</p>
            <button className="btn-secondary mt-4 self-start" onClick={() => setOpen(s.id)}>Open</button>
          </article>
        ))}
      </div>
      <Section title="How the model works">
        <div className="panel p-5">
          <p className="text-ink-2">The simulation is a proposed model, not a measurement of Portland. It is deterministic: the same seed and the same choices always give the same world. Every rule, weight, price and probability it uses is listed with a reason, and you can reset or replay it.</p>
          <Link to="/learn/model" className="btn-primary mt-4">See the assumptions and your action log</Link>
        </div>
      </Section>
      <Section title="Where this comes from">
        <div className="prose-tight max-w-[66ch] text-[1.02rem]">
          <p>The nine portals of the 2018 CACOON dashboard are still the skeleton here: a private blueprint, learning, connections, community programs, what you have and want, your resources, projects, a showcase, and analytics of your choices. Blue&rsquo;s four jobs are also from that brief: schedule, budget, mentor and match.</p>
          <p>Open Kitchen, HAUS, the Storehouse and the Creative Action Centers carry the later ideas of the collaboration. HAUS is a proposal for reusing existing houses and spaces; here it grows from one co-op farmhouse into a network.</p>
          <p>What is new in this version: the Portland setting and its invented population, the scoring weights, the stages and scarcest-input rule, the shadow prices, the trust and visibility rules, the effects between places and the counterfactual replay. These are design proposals made in 2026 to give the original idea a working form, not reconstructions of anyone&rsquo;s historical formulas.</p>
        </div>
      </Section>
      {open && (
        <div className="sim-stage">
          <Suspense fallback={<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 text-white">Loading&hellip;</div>}>
            {open === 'value' && <ValueDistributionSim onComplete={close} />}
            {open === 'local' && <LocalEconomySim onComplete={close} />}
            {open === 'blueprint' && (
              <BlueprintDNASim
                onComplete={close}
                onArchetype={(title) => {
                  if (me && dispatch({ type: 'set-archetype', archetype: title })) toast('Saved to your blueprint', { description: title });
                }}
              />
            )}
          </Suspense>
        </div>
      )}
    </div>
  );
}

export function ModelPage() {
  const { world, seed, actions, resetWorld, newSeed } = useSim();
  const [seedInput, setSeedInput] = useState(String(seed));
  const [confirm, setConfirm] = useState(false);
  const counts = actions.reduce<Record<string, number>>((acc, a) => ((acc[a.type] = (acc[a.type] ?? 0) + 1), acc), {});
  const label: Record<string, string> = { arrive: 'arrived', post: 'posted', commit: 'joined or gave', pledge: 'pledged', exchange: 'agreed an exchange', respond: 'answered a proposal', deposit: 'brought something', vouch: 'vouched', 'withdraw-posting': 'withdrew a post', 'join-event': 'signed up for a gathering', 'advance-week': 'advanced a week', 'set-permission': 'changed a setting', 'set-archetype': 'saved a blueprint role', withdraw: 'stepped back' };
  return (
    <div className="max-w-[860px]">
      <Link to="/learn" className="text-[0.95rem] text-ink-2 underline-offset-4 hover:underline">Learn</Link>
      <h1 className="mt-2">How the model works</h1>
      <p className="mt-2 max-w-[62ch] text-[1.1rem] text-ink-2">Everything the simulation does is computed from shared state with the numbers below. Change your mind about any of them and the whole world should change with it; that is the point of listing them.</p>

      <Section title="This world">
        <div className="panel p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div><div className="num text-[1.6rem] font-semibold">{seed}</div><div className="text-[0.92rem] text-ink-2">seed</div></div>
            <div><div className="num text-[1.6rem] font-semibold">{world.week + 1}</div><div className="text-[0.92rem] text-ink-2">current week</div></div>
            <div><div className="num text-[1.6rem] font-semibold">{actions.length}</div><div className="text-[0.92rem] text-ink-2">actions on record</div></div>
          </div>
          {actions.length > 0 && (
            <p className="mt-3 text-[0.95rem] text-ink-2">You have {Object.entries(counts).map(([k, v]) => `${label[k] ?? k} ${v} ${v === 1 ? 'time' : 'times'}`).join(', ')}. The world you see is the generated seed plus exactly these actions, replayed in order. &ldquo;If you had only watched&rdquo; replays the same weeks with your crews, gifts, pledges and exchanges removed; chance is identical in both.</p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {!confirm ? (
              <button className="btn-secondary" onClick={() => setConfirm(true)}>Start this world over</button>
            ) : (
              <>
                <span className="text-[0.95rem]">This forgets your arrival and everything you did here.</span>
                <button className="btn-primary" onClick={() => { resetWorld(seed); setConfirm(false); toast('World reset'); }}>Yes, start over</button>
                <button className="btn-quiet" onClick={() => setConfirm(false)}>Keep it</button>
              </>
            )}
            <span className="mx-2 text-ink-3">or</span>
            <label className="flex items-center gap-2 text-[0.95rem]">
              seed
              <input className="field w-32" value={seedInput} onChange={(e) => setSeedInput(e.target.value)} inputMode="numeric" />
            </label>
            <button className="btn-secondary" onClick={() => { const n = Number(seedInput); if (Number.isFinite(n) && n > 0) { resetWorld(Math.floor(n)); toast(`New world from seed ${Math.floor(n)}`); } }}>Generate a different Portland</button>
            <button className="btn-quiet" onClick={() => { newSeed(); toast('New world'); }}>Surprise me</button>
          </div>
        </div>
      </Section>

      <Section title="What happens each week">
        <ol className="prose-tight max-w-[66ch] list-decimal space-y-2 pl-5 text-[1.02rem]">
          <li>Produce in every stock loses a quarter. Gardens, the farm and a few organisations produce; their surplus goes to the Storehouse or straight to the place that uses it. A few neighbours bring things from their cupboards.</li>
          <li>Exchanges agreed last week are completed. People who kept their word may vouch for each other.</li>
          <li>Building crews put in their weekly hours; a running tool library within two neighbourhoods makes those hours go further.</li>
          <li>The Storehouse sends pooled stock to running places that are short and to building stages that need it, perishables first, as many items as its keepers can handle.</li>
          <li>Stages with every line covered and their work hours done finish, and the next opens. When the last finishes, the place opens.</li>
          <li>Each running place produces its capacity times its scarcest input, uses up its supplies, and meets nearby needs of its kind. Below a quarter of any input it pauses. HAUS houses offer free rooms to people who need them and are known in the network.</li>
          <li>Neighbours join crews and give things where they fit best, more often where progress is visible and near a running Open Kitchen. Up to three neighbours a week consider pledging to each project; the Cooperation Fund matches pledges until its weekly limit.</li>
          <li>People who have worked together for two weeks may vouch for each other.</li>
          <li>Strong pairings between simulated neighbours sometimes settle on their own. People who can see your posts may send you proposals; projects that can see your skills may invite you.</li>
          <li>New needs are posted. Gatherings happen, the listening session raises its attendees&rsquo; needs, and successful places may be copied elsewhere.</li>
          <li>Blue writes a note, and the week&rsquo;s indicators are recorded.</li>
        </ol>
      </Section>

      {(['projects', 'people', 'trust', 'network', 'value'] as const).map((g) => (
        <Section key={g} title={{ projects: 'How places run', people: 'How neighbours behave', trust: 'Trust', network: 'Effects between places', value: 'Value and money' }[g]}>
          <ul className="divide-y divide-rule border-y border-rule">
            {Object.values(ASSUMPTIONS).filter((a) => a.group === g).map((a) => (
              <li key={a.key} className="grid gap-x-6 gap-y-1 py-3.5 sm:grid-cols-[1fr_auto]">
                <div>
                  <div className="font-display font-semibold">{a.label}</div>
                  <div className="text-[0.95rem] text-ink-2">{a.why}</div>
                </div>
                <div className="num text-right text-[1.15rem] font-semibold sm:w-40">{a.value} <span className="font-body text-[0.82rem] font-normal text-ink-3">{a.unit}</span></div>
              </li>
            ))}
          </ul>
          {g === 'projects' && <p className="mt-3 max-w-[66ch] text-[0.95rem] text-ink-2">Matching weights: fit of skills, items or tags 40%, nearness 25% (same neighbourhood 1, next door 0.7, two steps 0.4, further 0.15), schedule 15%, budget 10%, amount 10%.</p>}
          {g === 'trust' && (
            <ul className="mt-4 space-y-1 text-[0.95rem] text-ink-2">
              {TRUST_RULES.map((r) => (<li key={r.level}><span className="font-display font-medium text-ink">{r.level[0].toUpperCase() + r.level.slice(1)}:</span> {r.rule}</li>))}
              {Object.values(GATED_CATEGORIES).map((x) => (<li key={x}>{x}</li>))}
              <li>A HAUS steward offers a room only to someone at least known in the network.</li>
            </ul>
          )}
          {g === 'value' && (
            <ul className="mt-4 grid gap-x-8 gap-y-1 text-[0.92rem] text-ink-2 sm:grid-cols-2">
              {ITEM_KEYS.map((k) => (<li key={k} className="flex justify-between gap-3"><span>{ITEMS[k].label}</span><span className="num">${ITEMS[k].value} per {ITEMS[k].one}{ITEMS[k].perish ? `, loses ${Math.round(ITEMS[k].perish * 100)}% a week` : ''}</span></li>))}
            </ul>
          )}
        </Section>
      ))}

      <Section title="Who can see what">
        <ul className="prose-tight max-w-[66ch] list-disc space-y-1.5 pl-5 text-[1.02rem]">
          <li>Every post is visible to its owner&rsquo;s chosen audience: only them, their pod (everyone in the same neighbourhood) or the whole network. Blue never ranks a post you are not allowed to see.</li>
          <li>Someone can answer your post only if they can see it, and only if your neighbourhood setting lets them place you. People you have already worked or exchanged with can always reach you.</li>
          <li>Projects can invite you only if your skills are visible to them: everywhere with network, your own neighbourhood with pod, nowhere with only me.</li>
          <li>Sellers approach you only if their price fits the budget on your post, or your budget band if you share it.</li>
          <li>Needs raised at a listening session are heard by everyone in the room, and carried by the orchestrators to every place in the network, for two weeks. Needs set to only me are never raised.</li>
        </ul>
      </Section>

      <Section title="The neighbourhood indicators">
        <ul className="divide-y divide-rule border-y border-rule">
          {INDICATOR_KEYS.map((k) => (<li key={k} className="py-3"><span className="font-display font-semibold">{INDICATOR_LABEL[k]}.</span> <span className="text-ink-2">{INDICATOR_HELP[k]}</span></li>))}
        </ul>
        <p className="mt-3 text-[0.92rem] text-ink-3">Reach counts a running place fully in its own neighbourhood, half next door and a fifth two steps away. Every week&rsquo;s values are recorded so the map can replay them.</p>
      </Section>

      <Section title="What this is not">
        <div className="prose-tight max-w-[66ch] text-[1.02rem]">
          <p>Not a forecast of Portland, not validated economics, and not a record of anything that happened. The neighbourhood names and rough geography are real; every person, organisation, space, project and number is invented for demonstration.</p>
          <p>The mathematics here was written in 2026 for this prototype. It is inspired by the Blue Voice and CACOON ideas and is not a reconstruction of any earlier framework.</p>
        </div>
      </Section>
      {!world.player && <Empty title="You have not arrived in this world yet." to="/arrive" cta="Arrive" />}
    </div>
  );
}
