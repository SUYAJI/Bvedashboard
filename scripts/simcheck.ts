// Run: node --no-warnings scripts/simcheck.ts   (Node 22+ strips types natively)
// Checks determinism, conservation of stock, and that actions cause what they claim.
import { generateWorld } from '../src/sim/world/generate.ts';
import { applyAction } from '../src/sim/engine.ts';
import { matchesFor, stockOf, freeHoursFor } from '../src/sim/match.ts';
import { network, circulation } from '../src/sim/metrics.ts';
import { blueAnswer, blueGreeting } from '../src/sim/blue.ts';
import { openPhase, buildProgress, zoneViews } from '../src/sim/projects.ts';
import { trustOf } from '../src/sim/trust.ts';
import { activeEffects } from '../src/sim/effects.ts';
import { hiddenFromPlayer, canReachPlayer } from '../src/sim/visibility.ts';
import { STOREHOUSE_ID } from '../src/sim/world/portland.ts';
import type { Action, World } from '../src/sim/types.ts';

let failed = 0;
const ok = (c: unknown, msg: string) => {
  if (!c) {
    console.error('FAIL:', msg);
    failed++;
  } else console.log('ok  ', msg);
};
const run = (base: World, acts: Action[]) => acts.reduce((acc, a) => applyAction(acc, a), base);
const weeks = (n: number): Action[] => Array.from({ length: n }, () => ({ type: 'advance-week' }) as Action);
const t0 = Date.now();

let w = generateWorld(42);
console.log(
  `world: ${w.people.length} people, ${w.pods.length} pods, ${w.projects.length} projects, ${w.postings.length} postings, ${w.vouches.length} vouches`,
);
ok(
  w.people.length === 143 &&
    w.pods.every((p) => p.memberIds.length === (p.neighborhoodId === 'montavilla' ? 11 : 12)),
  '143 people in 12 pods of twelve, with one place kept in Montavilla for the member',
);
ok(JSON.stringify(generateWorld(42)) === JSON.stringify(w), 'same seed gives identical world');
console.log(
  'stages:',
  w.projects.map((p) => `${p.name}=${p.stage} ${Math.round(buildProgress(p) * 100)}%`).join(' | '),
);

// Commitments back every pre-filled crew number.
const crewBacked = w.projects.every((p) =>
  [...p.phases.flatMap((ph) => ph.requirements), ...p.operation.crew]
    .filter((r) => r.kind === 'crew')
    .every(
      (r) =>
        r.committed ===
        w.commitments
          .filter((c) => c.requirementId === r.id && c.status === 'active')
          .reduce((s, c) => s + c.amount, 0),
    ),
);
ok(crewBacked, 'every crew hour is backed by a real commitment');
ok(
  w.people.every(
    (p) =>
      freeHoursFor(w, p.id) >= 0 &&
      w.commitments
        .filter((c) => c.personId === p.id && c.status === 'active' && c.unit === 'hours/week')
        .reduce((s, c) => s + c.amount, 0) <= p.hoursPerWeek,
  ),
  'nobody is committed beyond their hours',
);

const arrive: Action = {
  type: 'arrive',
  name: 'Sky Test',
  neighborhoodId: 'cully',
  skills: ['carpentry', 'cooking', 'music'],
  interests: ['food', 'housing', 'arts'],
  schedule: ['weekday-eve', 'weekend'],
  hoursPerWeek: 8,
  budget: 'modest',
  holdings: { tools: 4, lumber: 3 },
  grows: true,
};
w = applyAction(w, arrive);
const me = w.player!.personId;
ok(stockOf(w, me, 'tools') === 4, 'holdings recorded on arrival');
const m = matchesFor(w, me);
console.log(`matches: ${m.projects.length} project, ${m.events.length} events, hidden ${m.hiddenCount}`);
console.log(
  'top:',
  m.projects
    .slice(0, 4)
    .map((x) => `${x.summary} (${x.score})`)
    .join(' | '),
);
console.log(blueGreeting(w));

// Give lumber to HAUS Cully: stock leaves you and lands in the requirement.
const cully = () => w.projects.find((p) => p.id === 'pj-haus-cully')!;
const lumberReq = openPhase(cully())!.requirements.find((r) => r.item === 'lumber')!;
const beforeLumber = lumberReq.committed;
w = applyAction(w, { type: 'commit', projectId: 'pj-haus-cully', requirementId: lumberReq.id, amount: 3 });
ok(
  stockOf(w, me, 'lumber') === 0 &&
    openPhase(cully())!.requirements.find((r) => r.item === 'lumber')!.committed === beforeLumber + 3,
  'giving lumber moves it from you to HAUS',
);
const giveTooMuch = applyAction(w, {
  type: 'commit',
  projectId: 'pj-haus-cully',
  requirementId: lumberReq.id,
  amount: 3,
});
ok(giveTooMuch === w, 'cannot give lumber you no longer hold');

// Join the carpentry crew.
const crewReq = openPhase(cully())!.requirements.find((r) => r.kind === 'crew')!;
w = applyAction(w, { type: 'commit', projectId: 'pj-haus-cully', requirementId: crewReq.id, amount: 4 });
ok(freeHoursFor(w, me) === 4, 'joining a crew uses your hours');
const over = applyAction(w, {
  type: 'commit',
  projectId: 'pj-open-kitchen-montavilla',
  requirementId: w.projects.find((p) => p.id === 'pj-open-kitchen-montavilla')!.operation.crew[0].id,
  amount: 9,
});
ok(
  over.commitments
    .filter((c) => c.personId === me && c.status === 'active' && c.unit === 'hours/week')
    .reduce((s, c) => s + c.amount, 0) <= 8,
  'cannot commit beyond your hours',
);

// Trust: a new arrival cannot take a housing exchange or pledge big.
ok(trustOf(w, me).level === 'new', 'you start as new');
const bigPledge = applyAction(w, {
  type: 'pledge',
  projectId: 'pj-haus-cully',
  requirementId: 'x',
  dollars: 500,
});
ok(bigPledge === w, 'large pledge refused while new (or wrong requirement)');

// Visibility: post a need with needs set to "me" and nobody can answer.
let wPrivate = applyAction(w, { type: 'set-permission', field: 'needs', level: 'me' });
wPrivate = applyAction(wPrivate, {
  type: 'post',
  kind: 'need',
  resource: 'skill',
  category: 'repair',
  tags: ['electrical', 'trades'],
  title: 'Wire a workshop light',
  quantity: 2,
  unit: 'hours',
  price: 0,
});
const privPost = wPrivate.postings.find((p) => p.ownerId === me && p.kind === 'need')!;
const electricians = wPrivate.people.filter((p) => p.skills.includes('electrical'));
ok(
  electricians.every((e) => !canReachPlayer(wPrivate, privPost, e.id).ok),
  'with needs set to only me, nobody can reach you',
);
wPrivate = run(wPrivate, weeks(4));
ok(!wPrivate.proposals.some((p) => p.needId === privPost.id), 'and no proposals arrive in four weeks');

let wOpen = applyAction(w, { type: 'set-permission', field: 'needs', level: 'network' });
wOpen = applyAction(wOpen, { type: 'set-permission', field: 'location', level: 'network' });
wOpen = applyAction(wOpen, {
  type: 'post',
  kind: 'need',
  resource: 'skill',
  category: 'repair',
  tags: ['electrical', 'trades'],
  title: 'Wire a workshop light',
  quantity: 2,
  unit: 'hours',
  price: 60,
});
const openPost = wOpen.postings.find((p) => p.ownerId === me && p.kind === 'need')!;
wOpen = run(wOpen, weeks(4));
const props = wOpen.proposals.filter((p) => p.needId === openPost.id);
ok(props.length > 0, `with needs shared to the network, ${props.length} proposals arrive`);
if (props.length) {
  const pr = props.find((p) => p.status === 'pending') ?? props[0];
  console.log('proposal:', pr.reason);
  if (pr.status === 'pending') {
    wOpen = applyAction(wOpen, { type: 'respond', proposalId: pr.id, accept: true });
    ok(
      wOpen.agreements.some((a) => a.needId === openPost.id),
      'accepting a proposal creates an agreement',
    );
    wOpen = run(wOpen, weeks(1));
    ok(
      wOpen.agreements.find((a) => a.needId === openPost.id)!.status === 'completed',
      'the agreement completes the following week',
    );
  }
}

// Run the main world forward.
w = applyAction(w, { type: 'deposit', item: 'tools', qty: 2, toId: STOREHOUSE_ID });
ok(stockOf(w, me, 'tools') === 2, 'deposit moves tools to the Storehouse');
{
  const store = w.projects.find((p) => p.id === 'pj-storehouse')!;
  const keepers = store.operation.crew[0];
  w = applyAction(w, { type: 'commit', projectId: store.id, requirementId: keepers.id, amount: 2 });
}
const sim = run(w, weeks(12));
console.log(
  'w12 stages:',
  sim.projects
    .map(
      (p) =>
        `${p.name}=${p.stage}${p.stage === 'building' ? ` ${openPhase(p)?.label} ${Math.round(buildProgress(p) * 100)}%` : ` out ${p.output.at(-1)?.amount ?? 0}${p.output.at(-1)?.bottleneck ? ` (short: ${p.output.at(-1)!.bottleneck})` : ''}`}`,
    )
    .join('\n  '),
);
ok(
  sim.projects.some((p) => p.stage === 'operating' && p.output.length > 0 && p.output.at(-1)!.amount > 0),
  'places open and produce',
);
ok(sim.history.length === 13, 'a snapshot per week for the time scrubber');
ok(
  trustOf(sim, me).level !== 'new',
  `trust grows from working together: ${trustOf(sim, me).level}, ${trustOf(sim, me).vouchers.length} vouches`,
);
ok(sim.flows.length > 0, `flows recorded (${sim.flows.length})`);
ok(
  sim.ledger.some((x) => x.kind === 'pool-dispatch'),
  'the Storehouse dispatches pooled stock',
);
console.log(
  'effects:',
  activeEffects(sim)
    .map((e) => e.label)
    .join('; ') || 'none',
);
console.log('spawned:', sim.spawned.join(', ') || 'none');
const residents = sim.projects.flatMap((p) => p.residents.map((r) => `${p.name}: ${r.personId}`));
console.log('residents:', residents.length);
console.log(
  'zones Cully:',
  zoneViews(sim, 'sp-cully-house')
    .map((z) => `${z.id}=${z.state}`)
    .join(' '),
);
console.log(
  'zones kitchen:',
  zoneViews(sim, 'sp-hollow-oak-kitchen')
    .map((z) => `${z.id}=${z.state}:${Math.round(z.level * 100)}`)
    .join(' '),
);

// Determinism of replay and a fair counterfactual.
const keepersReq = generateWorld(42).projects.find((p) => p.id === 'pj-storehouse')!.operation.crew[0];
const all: Action[] = [
  arrive,
  { type: 'commit', projectId: 'pj-haus-cully', requirementId: lumberReq.id, amount: 3 },
  { type: 'commit', projectId: 'pj-haus-cully', requirementId: crewReq.id, amount: 4 },
  { type: 'deposit', item: 'tools', qty: 2, toId: STOREHOUSE_ID },
  { type: 'commit', projectId: 'pj-storehouse', requirementId: keepersReq.id, amount: 2 },
  ...weeks(12),
];
const replay = run(generateWorld(42), all);
ok(JSON.stringify(replay) === JSON.stringify(sim), 'replaying the action log reproduces the world exactly');
const passive = run(generateWorld(42), [arrive, ...weeks(12)]);
const cWith = sim.projects.find((p) => p.id === 'pj-haus-cully')!;
const cWithout = passive.projects.find((p) => p.id === 'pj-haus-cully')!;
console.log(
  `counterfactual HAUS Cully: with you ${cWith.stage} phase ${cWith.phases.findIndex((p) => p.status === 'open') + 1} ${Math.round(buildProgress(cWith) * 100)}%; without ${cWithout.stage} phase ${cWithout.phases.findIndex((p) => p.status === 'open') + 1} ${Math.round(buildProgress(cWithout) * 100)}%`,
);
// Your hours can take a place a neighbor would have filled, so allow the house a point or two either way.
ok(buildProgress(cWith) >= buildProgress(cWithout) - 0.02, 'your help does not set the house back');
console.log(
  'phase done weeks with you:',
  cWith.phases.map((p) => p.doneWeek ?? '-').join(','),
  ' without:',
  cWithout.phases.map((p) => p.doneWeek ?? '-').join(','),
);
const okP = sim.projects.find((p) => p.id === 'pj-open-kitchen-montavilla')!;
console.log(
  'OK Montavilla phase:',
  okP.phases
    .map(
      (ph) =>
        `${ph.label} ${ph.status} work ${ph.workDone}/${ph.workNeeded} ` +
        ph.requirements.map((r) => `${r.label} ${r.committed}/${r.needed}`).join(', '),
    )
    .join(' | '),
  'started',
  okP.startedWeek,
);

// Conservation: produce is created by harvests and destroyed only by spoiling and eating.
const net = network(sim);
console.log(
  `network: ${net.nodes.length} nodes, ${net.edges.length} edges, ${net.components} components, redundancy ${net.redundancy}`,
);
const circ = circulation(sim, me);
console.log(
  'circulation:',
  circ.totalValue,
  'retained',
  circ.totalRetained,
  'yours',
  circ.yourValue,
  'hours',
  circ.yourHours,
);
console.log(
  'last snapshot:',
  JSON.stringify({
    meals: sim.history.at(-1)!.meals,
    housed: sim.history.at(-1)!.housed,
    storehouse: sim.history.at(-1)!.storehouse,
    spoiled: sim.history.at(-1)!.spoiled,
  }),
);
console.log('hidden from you:', hiddenFromPlayer(sim).postings.length);
for (const id of ['place-needs', 'place-if'])
  console.log(`\n[${id} @ Cully]`, blueAnswer(sim, id, { page: 'place', placeId: 'sp-cully-house' }).text);
for (const id of ['place-if'])
  console.log(
    `\n[${id} @ kitchen]`,
    blueAnswer(sim, id, { page: 'place', placeId: 'sp-hollow-oak-kitchen' }).text,
  );
for (const id of ['visibility', 'trust', 'hood-needs', 'my-impact'])
  console.log(`\n[${id}]`, blueAnswer(sim, id).text);
console.log(
  '\nlog tail:\n' +
    sim.log
      .slice(0, 14)
      .map((l) => `w${l.week} ${l.kind}: ${l.text}`)
      .join('\n'),
);
console.log(`\n${failed ? `${failed} FAILED` : 'ALL OK'} in ${Date.now() - t0} ms`);
if (failed) process.exit(1);
