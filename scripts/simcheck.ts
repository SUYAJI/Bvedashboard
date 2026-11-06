// Run: node scripts/simcheck.ts   (Node 22+ strips types natively)
import { generateWorld, readiness } from '../src/sim/world/generate.ts';
import { applyAction } from '../src/sim/engine.ts';
import { matchesFor, boardMatches } from '../src/sim/match.ts';
import { neighborhoodStats, network, circulation } from '../src/sim/metrics.ts';
import { blueAnswer, blueGreeting } from '../src/sim/blue.ts';
import type { Action, World } from '../src/sim/types.ts';

const assert = (c: unknown, msg: string) => { if (!c) { console.error('FAIL:', msg); process.exit(1); } else console.log('ok  ', msg); };

let w = generateWorld(42);
console.log(`world: ${w.people.length} people, ${w.orgs.length} orgs, ${w.spaces.length} spaces, ${w.projects.length} projects, ${w.postings.length} postings, ${w.events.length} events`);
assert(w.people.length === 60, '60 simulated people');
console.log('stages:', w.projects.map((p) => `${p.name}: ${p.stage} ${Math.round(readiness(p) * 100)}%`).join(' | '));

const bm = boardMatches(w);
assert(bm.length > 5, `board has ${bm.length} offer/need matches >= 0.45`);
console.log('top board match:', bm[0].summary, bm[0].score, bm[0].factors.map((f) => `${f.label} ${f.score}`).join(', '));

// Determinism
const w2 = generateWorld(42);
assert(JSON.stringify(w) === JSON.stringify(w2), 'same seed gives identical world');
assert(JSON.stringify(generateWorld(7)) !== JSON.stringify(w), 'different seed gives different world');

// Arrive
const actions: Action[] = [
  { type: 'arrive', name: 'Sky Test', neighborhoodId: 'montavilla', skills: ['carpentry', 'cooking', 'music'], interests: ['food', 'housing', 'arts'], schedule: ['weekday-eve', 'weekend'], hoursPerWeek: 6, budget: 'modest' },
];
const run = (base: World, acts: Action[]) => acts.reduce((acc, a) => applyAction(acc, a), base);
w = run(w, actions);
assert(w.player && w.people.some((p) => p.isPlayer), 'player exists after arrive');
const me = w.player!.personId;
const m = matchesFor(w, me);
console.log(`matches: ${m.projects.length} project, ${m.forMyNeeds.length} for my needs, ${m.forMyOffers.length} for my offers, ${m.events.length} events`);
assert(m.projects.length >= 3, 'player gets project matches');
console.log('top project matches:', m.projects.slice(0, 4).map((x) => `${x.summary} (${x.score})`).join(' | '));
console.log(blueGreeting(w));

// Commit to the top match
const top = m.projects[0];
const pjBefore = w.projects.find((p) => p.id === top.targetId)!;
const rBefore = readiness(pjBefore);
w = applyAction(w, { type: 'commit', projectId: top.targetId, requirementId: top.requirementId!, amount: 4 });
const pjAfter = w.projects.find((p) => p.id === top.targetId)!;
assert(readiness(pjAfter) > rBefore, `commit raises readiness ${rBefore} -> ${readiness(pjAfter)}`);
assert(w.commitments.some((c) => c.personId === me), 'commitment recorded');

// Post a need and an offer, then exchange with a board match
w = applyAction(w, { type: 'post', kind: 'need', resource: 'skill', category: 'repair', tags: ['electrical', 'trades'], title: 'Wire a workshop light', quantity: 2, unit: 'hours', price: 60 });
w = applyAction(w, { type: 'post', kind: 'offer', resource: 'skill', category: 'learning', tags: ['music', 'guitar', 'teaching'], title: 'Guitar lessons', quantity: 2, unit: 'hours/week', price: 0 });
const m2 = matchesFor(w, me);
assert(m2.forMyNeeds.length > 0, `offers found for my need: ${m2.forMyNeeds.length}`);
assert(m2.forMyOffers.length > 0, `needs found for my offer: ${m2.forMyOffers.length}`);
const ex = m2.forMyNeeds[0];
w = applyAction(w, { type: 'exchange', offerId: ex.targetId, needId: ex.sourceId! });
assert(w.postings.find((p) => p.id === ex.sourceId)!.status === 'fulfilled', 'my need fulfilled by exchange');
assert(w.ledger.length > 0, 'ledger has entries');

// Pledge
w = applyAction(w, { type: 'pledge', projectId: 'pj-open-kitchen-montavilla', dollars: 100 });
assert(w.projects.find((p) => p.id === 'pj-open-kitchen-montavilla')!.fundingRaised >= 240, 'pledge recorded');

// Advance weeks
const before = { commitments: w.commitments.length, ledger: w.ledger.length, needs: w.postings.filter((p) => p.kind === 'need').length };
for (let i = 0; i < 8; i++) w = applyAction(w, { type: 'advance-week' });
assert(w.week === 8, 'week advanced to 8');
assert(w.commitments.length > before.commitments, `neighbours joined projects: ${before.commitments} -> ${w.commitments.length}`);
assert(w.ledger.length > before.ledger, `ledger grew: ${before.ledger} -> ${w.ledger.length}`);
const active = w.projects.filter((p) => p.stage === 'active' || p.stage === 'delivered');
assert(active.length >= 1, `projects active/delivered after 8 weeks: ${active.map((p) => `${p.name}=${p.stage}`).join(', ')}`);
console.log('stages w8:', w.projects.map((p) => `${p.name}: ${p.stage} ${Math.round(readiness(p) * 100)}% produced ${p.producedTotal}`).join(' | '));

// Determinism of replay
const replay = run(generateWorld(42), [...actions,
  { type: 'commit', projectId: top.targetId, requirementId: top.requirementId!, amount: 4 },
  { type: 'post', kind: 'need', resource: 'skill', category: 'repair', tags: ['electrical', 'trades'], title: 'Wire a workshop light', quantity: 2, unit: 'hours', price: 60 },
  { type: 'post', kind: 'offer', resource: 'skill', category: 'learning', tags: ['music', 'guitar', 'teaching'], title: 'Guitar lessons', quantity: 2, unit: 'hours/week', price: 0 },
  { type: 'exchange', offerId: ex.targetId, needId: ex.sourceId! },
  { type: 'pledge', projectId: 'pj-open-kitchen-montavilla', dollars: 100 },
  ...Array.from({ length: 8 }, () => ({ type: 'advance-week' } as Action)),
]);
assert(JSON.stringify(replay) === JSON.stringify(w), 'replaying the action log reproduces the world exactly');

// Counterfactual: without the player's commitment, does the project take longer?
const noCommit = run(generateWorld(42), [...actions, ...Array.from({ length: 8 }, () => ({ type: 'advance-week' } as Action))]);
const pjNo = noCommit.projects.find((p) => p.id === top.targetId)!;
console.log(`counterfactual for ${pjAfter.name}: with you ${pjAfter.stage}, started w${w.projects.find((p) => p.id === top.targetId)!.startedWeek ?? '-'}; without you ${pjNo.stage}, started w${pjNo.startedWeek ?? '-'}, readiness ${readiness(pjNo)}`);

const stats = neighborhoodStats(w);
console.log('coop by hood:', stats.map((s) => `${s.name} ${s.cooperation}`).join(', '));
const net = network(w);
console.log(`network: ${net.nodes.length} nodes, ${net.edges.length} edges, ${net.components} components, redundancy ${net.redundancy}`);
const circ = circulation(w, me);
console.log('circulation:', circ.totalValue, 'retained', circ.totalRetained, 'yours', circ.yourValue, 'hours', circ.yourHours);
for (const id of ['where-help', 'who-helps-me', 'my-week', 'hood-needs', 'my-impact']) console.log(`\n[${id}]`, blueAnswer(w, id).text);
console.log('\nlog tail:', w.log.slice(0, 6).map((l) => `w${l.week} ${l.kind}: ${l.text}`).join('\n'));
console.log('\nALL OK');
