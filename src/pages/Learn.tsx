import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useSim, usePlayer, dispatch } from '../sim/store.ts';
import { ASSUMPTIONS } from '../sim/assumptions.ts';
import { Section, Empty } from '../app/ui.tsx';

const ValueDistributionSim = lazy(() => import('../components/simulations/ValueDistributionSim.tsx').then((m) => ({ default: m.ValueDistributionSim })));
const LocalEconomySim = lazy(() => import('../components/simulations/LocalEconomySim.tsx').then((m) => ({ default: m.LocalEconomySim })));
const BlueprintDNASim = lazy(() => import('../components/simulations/BlueprintDNASim.tsx').then((m) => ({ default: m.BlueprintDNASim })));

type SimId = 'value' | 'local' | 'blueprint';

const SIMS: Array<{ id: SimId; title: string; minutes: number; what: string; connects: string }> = [
  { id: 'blueprint', title: 'Blueprint: your gifts', minutes: 3, what: 'Choose the two or three ways you most naturally contribute and see the role they add up to.', connects: 'The role is saved to your blueprint. It does not change matching, which runs on the skills you actually listed.' },
  { id: 'value', title: 'Value distribution', minutes: 8, what: 'Split a cooperative’s surplus between workers, a community fund, regeneration and reinvestment, and see what each choice does over time.', connects: 'The same idea the Cooperation Fund and every project budget on the map rest on: who gets what, decided together.' },
  { id: 'local', title: 'Where money goes', minutes: 6, what: 'Watch what happens to a neighbourhood when spending leaves it, and when it circulates between three local businesses.', connects: 'The flows page uses the same logic: each exchange type keeps a different share of its value local.' },
];

export function LearnPage() {
  const { me } = usePlayer();
  const [open, setOpen] = useState<SimId | null>(null);
  const close = () => setOpen(null);
  return (
    <div>
      <h1>Learn by doing</h1>
      <p className="mt-2 max-w-[62ch] text-[1.1rem] text-ink-2">Three short interactive pieces about how cooperation works, kept from the first prototype. Then the page that shows every number this simulation runs on.</p>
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
          <p className="text-ink-2">The simulation is a proposed model, not a measurement of Portland. It is deterministic: the same seed and the same choices always give the same world. Every weight, price and probability it uses is listed with a reason, and you can reset or replay it.</p>
          <Link to="/learn/model" className="btn-primary mt-4">See the assumptions and your action log</Link>
        </div>
      </Section>
      <Section title="Where this comes from">
        <div className="prose-tight max-w-[66ch] text-[1.02rem]">
          <p>The nine portals of the 2018 CACOON dashboard are still the skeleton here: a private blueprint, learning, connections, community programs, what you have and want, your resources, projects, a showcase, and analytics of your choices. Blue&rsquo;s four jobs are also from that brief: schedule, budget, mentor and match.</p>
          <p>What is new in this version: the Portland setting and its invented population, the scoring weights, the readiness rule, the shadow prices, the momentum assumption and the counterfactual replay. These are design proposals made in 2026 to give the original idea a working form. They are not reconstructions of anyone&rsquo;s historical formulas.</p>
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
  const label: Record<string, string> = { arrive: 'arrived', post: 'posted', commit: 'committed', pledge: 'pledged', exchange: 'agreed an exchange', 'join-event': 'joined an event', 'advance-week': 'advanced a week', 'set-permission': 'changed a permission', 'set-archetype': 'saved a blueprint role', withdraw: 'withdrew' };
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
            <p className="mt-3 text-[0.95rem] text-ink-2">You have {Object.entries(counts).map(([k, v]) => `${label[k] ?? k} ${v} ${v === 1 ? 'time' : 'times'}`).join(', ')}. The world you see is the generated seed plus exactly these actions, replayed in order. &ldquo;If you had only watched&rdquo; replays the same weeks with your commitments, pledges and exchanges removed.</p>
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

      <Section title="Assumptions">
        <ul className="panel divide-y divide-rule">
          {Object.values(ASSUMPTIONS).map((a) => (
            <li key={a.key} className="grid gap-x-6 gap-y-1 p-4 sm:grid-cols-[1fr_auto]">
              <div>
                <div className="font-display font-semibold">{a.label}</div>
                <div className="text-[0.95rem] text-ink-2">{a.why}</div>
              </div>
              <div className="num text-right text-[1.2rem] font-semibold sm:w-40">{a.unit === 'see note' ? '' : a.value} <span className="font-body text-[0.85rem] font-normal text-ink-3">{a.unit === 'see note' ? '' : a.unit}</span></div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="What happens each week">
        <ol className="prose-tight max-w-[66ch] list-decimal space-y-2 pl-5 text-[1.02rem]">
          <li>Hours from every active commitment flow into their projects and are recorded in the ledger.</li>
          <li>Each simulated neighbour with free hours looks at their best-fitting open need on a project. They join with a probability that rises with the fit and with the project&rsquo;s readiness (momentum).</li>
          <li>Neighbours with room in their budget sometimes pledge small amounts, more often to projects that are already moving.</li>
          <li>Strong pairings on the exchange board between simulated people sometimes settle on their own. Pairings that involve you always wait for you.</li>
          <li>A project at or above the readiness threshold starts. Running projects produce their weekly output, scaled by readiness, and meet one nearby open need of the kind they serve. Projects with a fixed duration finish.</li>
          <li>One or two new needs are posted somewhere in the city.</li>
          <li>Events that happened connect their attendees, and recurring gatherings are scheduled again.</li>
          <li>Blue writes its weekly note from what changed.</li>
        </ol>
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
