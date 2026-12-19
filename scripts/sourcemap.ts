// Regenerates src/inside/sources.ts: the line numbers that the "Inside the
// simulation" section links to. Run after editing the model:
//   node --no-warnings scripts/sourcemap.ts
// scripts/insidecheck.ts fails if a reference has drifted.
import { readFileSync, writeFileSync } from 'node:fs';

const WANT: Array<{ id: string; file: string; symbol: string; label: string }> = [
  {
    id: 'tick',
    file: 'src/sim/engine.ts',
    symbol: 'function tick(w: World)',
    label: 'The weekly tick, steps 1 to 20',
  },
  {
    id: 'spoil',
    file: 'src/sim/engine.ts',
    symbol: '// 1. Food spoils',
    label: 'Step 1: spoilage, harvest, household use, surplus',
  },
  {
    id: 'build',
    file: 'src/sim/engine.ts',
    symbol: '// 3. Building work',
    label: 'Step 3: building work and credits for hours',
  },
  {
    id: 'dispatch',
    file: 'src/sim/engine.ts',
    symbol: '// 4. Buying together',
    label: 'Step 4: buying together and Storehouse dispatch',
  },
  {
    id: 'operate',
    file: 'src/sim/engine.ts',
    symbol: '// 6. Operations',
    label: 'Step 6: the scarcest-input rule',
  },
  {
    id: 'operateMin',
    file: 'src/sim/engine.ts',
    symbol: 'const min = ratios.length ? ratios.reduce',
    label: 'The minimum over input ratios',
  },
  {
    id: 'operateAmount',
    file: 'src/sim/engine.ts',
    symbol: 'else amount = Math.round(op.capacity * Math.min(1, fraction))',
    label: 'Output = capacity × fraction',
  },
  {
    id: 'money',
    file: 'src/sim/engine.ts',
    symbol: '// 7. Money',
    label: 'Step 7: money, wear, repairs, dues',
  },
  {
    id: 'join',
    file: 'src/sim/engine.ts',
    symbol: '// 8. Simulated neighbors join',
    label: 'Step 8: neighbors join, give and pledge',
  },
  {
    id: 'joinChance',
    file: 'src/sim/engine.ts',
    symbol: 'A.baseJoinChance *',
    label: 'The weekly chance of joining',
  },
  {
    id: 'attrition',
    file: 'src/sim/engine.ts',
    symbol: '// 9. People step back',
    label: 'Step 9: people step back',
  },
  {
    id: 'attritionChance',
    file: 'src/sim/engine.ts',
    symbol: 'A.attritionBase +',
    label: 'The weekly chance of stepping back',
  },
  { id: 'vouch', file: 'src/sim/engine.ts', symbol: '// 10. Trust grows', label: 'Step 10: vouching' },
  {
    id: 'credits',
    file: 'src/sim/engine.ts',
    symbol: '// 12. Community Credits',
    label: 'Step 12: credit use and fading',
  },
  {
    id: 'needs',
    file: 'src/sim/engine.ts',
    symbol: '// 14. New needs appear',
    label: 'Step 14: new needs by season',
  },
  {
    id: 'round',
    file: 'src/sim/engine.ts',
    symbol: '// 19. The Cooperation Fund decides',
    label: 'Step 19: the fund round decides',
  },
  {
    id: 'rngFor',
    file: 'src/sim/engine.ts',
    symbol: 'function rngFor(w: World, salt: number, id: string)',
    label: 'Common random numbers per (seed, week, purpose, entity)',
  },
  {
    id: 'mulberry',
    file: 'src/sim/rng.ts',
    symbol: 'export function makeRng(seed: number)',
    label: 'The random number generator (mulberry32)',
  },
  {
    id: 'subSeed',
    file: 'src/sim/rng.ts',
    symbol: 'export function subSeed(seed: number, salt: number)',
    label: 'Sub-seeds, so week N does not depend on earlier draws',
  },
  {
    id: 'post',
    file: 'src/sim/accounts.ts',
    symbol: 'export function post(',
    label: 'Double-entry posting; refuses to overdraw',
  },
  {
    id: 'floorOf',
    file: 'src/sim/accounts.ts',
    symbol: 'export function floorOf',
    label: 'Which accounts may go below zero',
  },
  {
    id: 'goodsAudit',
    file: 'src/sim/accounts.ts',
    symbol: '// ---- Goods audit',
    label: 'The goods audit: created, destroyed, in stock',
  },
  {
    id: 'conditionFactor',
    file: 'src/sim/economy.ts',
    symbol: 'export function conditionFactor(p: Project)',
    label: 'Condition to output factor',
  },
  {
    id: 'arrears',
    file: 'src/sim/economy.ts',
    symbol: 'export function arrearsBlocked',
    label: 'When unpaid running costs stop a place',
  },
  {
    id: 'placeMoney',
    file: 'src/sim/economy.ts',
    symbol: 'export function placeMoney',
    label: 'Running costs, wear, maintenance, surplus to the fund',
  },
  {
    id: 'purchase',
    file: 'src/sim/economy.ts',
    symbol: 'export function purchaseSupplies',
    label: 'Buying together through the Storehouse',
  },
  {
    id: 'payCrew',
    file: 'src/sim/economy.ts',
    symbol: 'export function payCrew',
    label: 'Credits issued for hours, recycled first',
  },
  {
    id: 'fade',
    file: 'src/sim/economy.ts',
    symbol: 'export function fadeCredits',
    label: 'Fading balances above the floor',
  },
  {
    id: 'canPay',
    file: 'src/sim/economy.ts',
    symbol: 'export function canPayCredits',
    label: 'The credit line',
  },
  {
    id: 'proposals',
    file: 'src/sim/fund.ts',
    symbol: 'export function generateProposals',
    label: 'Requests computed from each place’s state',
  },
  {
    id: 'memberScore',
    file: 'src/sim/fund.ts',
    symbol: 'export function memberScore',
    label: 'How much a member values a request',
  },
  {
    id: 'utility',
    file: 'src/sim/fund.ts',
    symbol: 'export function utility',
    label: 'A member’s satisfaction with a draft',
  },
  {
    id: 'gain',
    file: 'src/sim/fund.ts',
    symbol: 'const gain = (dollars: number)',
    label: 'Diminishing returns on each dollar',
  },
  {
    id: 'allocateFor',
    file: 'src/sim/fund.ts',
    symbol: 'function allocateFor',
    label: 'The greedy allocation, $10 at a time',
  },
  {
    id: 'support',
    file: 'src/sim/fund.ts',
    symbol: 'export function support',
    label: 'Members compare two drafts',
  },
  {
    id: 'decide',
    file: 'src/sim/fund.ts',
    symbol: 'export function decideRound',
    label: 'The round decides and money moves',
  },
  {
    id: 'scoreReq',
    file: 'src/sim/match.ts',
    symbol: 'export function scoreRequirement',
    label: 'Scoring a person against a place’s need',
  },
  {
    id: 'proximity',
    file: 'src/sim/match.ts',
    symbol: 'export function proximity',
    label: 'Nearness by hops between neighborhoods',
  },
  {
    id: 'weights',
    file: 'src/sim/assumptions.ts',
    symbol: 'export const MATCH_WEIGHTS',
    label: 'The matching weights',
  },
  {
    id: 'assumptions',
    file: 'src/sim/assumptions.ts',
    symbol: 'export const ASSUMPTIONS = {',
    label: 'Every numeric assumption, with its reason',
  },
  {
    id: 'calendar',
    file: 'src/sim/calendar.ts',
    symbol: 'export const HARVEST_BY_MONTH',
    label: 'Seasonal factors by month',
  },
  {
    id: 'availability',
    file: 'src/sim/calendar.ts',
    symbol: 'export function availability',
    label: 'Holiday turnout',
  },
  {
    id: 'indicators',
    file: 'src/sim/indicators.ts',
    symbol: 'export function hoodIndicators',
    label: 'Neighborhood indicators',
  },
  {
    id: 'served',
    file: 'src/sim/indicators.ts',
    symbol: 'function served(w: World',
    label: 'Access from nearby places, weighted by distance',
  },
  {
    id: 'effects',
    file: 'src/sim/effects.ts',
    symbol: 'export function activeEffects',
    label: 'Effects between places',
  },
  {
    id: 'trustOf',
    file: 'src/sim/trust.ts',
    symbol: 'export function trustOf',
    label: 'Trust levels from vouches and exchanges',
  },
  {
    id: 'trustGate',
    file: 'src/sim/trust.ts',
    symbol: 'export function trustGate',
    label: 'Which exchanges need trust',
  },
  {
    id: 'runFuture',
    file: 'src/sim/futures.ts',
    symbol: 'export function runFuture',
    label: 'Running an alternative future from a cloned world',
  },
  {
    id: 'explainFutures',
    file: 'src/sim/futures.ts',
    symbol: 'export function explain(a: FutureResult',
    label: 'Explaining why two futures differ',
  },
  {
    id: 'explain',
    file: 'src/sim/explain.ts',
    symbol: 'export interface Claim',
    label: 'Blue’s claims: observed, assumption, suggestion, not known',
  },
  {
    id: 'generate',
    file: 'src/sim/world/generate.ts',
    symbol: 'export function generateWorld',
    label: 'Generating a world from a seed',
  },
  {
    id: 'seeds',
    file: 'src/sim/world/portland.ts',
    symbol: 'export const PROJECT_SEEDS',
    label: 'The places and their stages',
  },
  {
    id: 'store',
    file: 'src/sim/store.ts',
    symbol: 'export function dispatch',
    label: 'Saving {seed, actions} and replaying',
  },
  {
    id: 'trace',
    file: 'src/sim/trace.ts',
    symbol: 'export function traceWeek',
    label: 'The traced week on this page',
  },
  { id: 'simcheck', file: 'scripts/simcheck.ts', symbol: 'ALL OK', label: 'Engine checks' },
  { id: 'econcheck', file: 'scripts/econcheck.ts', symbol: 'ALL OK', label: 'Accounting and economy checks' },
  { id: 'explaincheck', file: 'scripts/explaincheck.ts', symbol: 'ALL OK', label: 'Explanation checks' },
  {
    id: 'insidecheck',
    file: 'scripts/insidecheck.ts',
    symbol: 'ALL OK',
    label: 'Trace and source-map checks',
  },
];

const out: string[] = [];
let missing = 0;
for (const wnt of WANT) {
  const lines = readFileSync(wnt.file, 'utf8').split('\n');
  const ix = lines.findIndex((l) => l.includes(wnt.symbol));
  if (ix < 0) {
    console.error(`missing: ${wnt.id} "${wnt.symbol}" in ${wnt.file}`);
    missing++;
    continue;
  }
  out.push(
    `  { id: '${wnt.id}', file: '${wnt.file}', line: ${ix + 1}, symbol: ${JSON.stringify(wnt.symbol)}, label: ${JSON.stringify(wnt.label)} },`,
  );
}
const text = `// Generated by scripts/sourcemap.ts. Do not edit by hand.\n// Links from the Inside section to the implementation, checked by scripts/insidecheck.ts.\nexport interface SourceRef { id: string; file: string; line: number; symbol: string; label: string }\nexport const REPO = 'https://github.com/SUYAJI/Bvedashboard/blob/main/';\nexport const SOURCES: SourceRef[] = [\n${out.join('\n')}\n];\nexport const SRC: Record<string, SourceRef> = Object.fromEntries(SOURCES.map((s) => [s.id, s]));\nexport const srcUrl = (id: string) => { const s = SRC[id]; return s ? \`\${REPO}\${s.file}#L\${s.line}\` : REPO; };\n`;
writeFileSync('src/inside/sources.ts', text);
console.log(`${out.length} references written${missing ? `, ${missing} missing` : ''}`);
process.exit(missing ? 1 : 0);
