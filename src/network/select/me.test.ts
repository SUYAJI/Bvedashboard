import { beforeAll, describe, expect, it } from 'vitest';
import { startEngine, step, type Engine } from '../engine.ts';
import { rank } from '../intelligence.ts';
import { selectMe } from './me.ts';
import { memberAgent } from './member.ts';
import { selectTrace } from './trace.ts';

let fresh: Engine;
let answered: Engine;

type Token = ReturnType<typeof selectMe>['tree'][number]['kinds'][number]['tokens'][number];
const withHeld = (token: Token): Token[] => [token, ...token.holds.flatMap(withHeld)];
const tokens = (engine: Engine) =>
  selectMe(engine).tree.flatMap((sector) => sector.kinds.flatMap((kind) => kind.tokens.flatMap(withHeld)));
const byKind = (engine: Engine, kind: string) => tokens(engine).filter((token) => token.kind === kind);

beforeAll(async () => {
  fresh = await startEngine();
  answered = fresh;
  for (const [what, text] of [
    ['have', 'I can fix bikes on Saturdays'],
    ['want', 'Someone to teach me to sew'],
    ['project', 'A repair café for the block'],
  ] as const)
    answered = await step(answered, { type: 'declare', what, text });
});

describe('the member’s Blueprint DNA', () => {
  it('starts with the six modules and nothing answered', () => {
    const me = selectMe(fresh);
    expect(me.modules.map((m) => m.id)).toEqual([
      'resources',
      'talents',
      'needs',
      'identity',
      'pod',
      'summary',
    ]);
    expect(me.answered).toEqual({ have: false, want: false, project: false });
    expect(me.identity).toBeNull();
    expect(me.pod).toHaveLength(11);
    for (const module of me.modules) {
      expect(module.progress).toBeGreaterThanOrEqual(0);
      expect(module.progress).toBeLessThanOrEqual(1);
    }
  });

  it('mints a token for each of the three answers, in the member’s branch of the tree', () => {
    const me = selectMe(answered);
    expect(me.answered).toEqual({ have: true, want: true, project: true });
    expect(byKind(fresh, 'service')).toHaveLength(0);
    expect(byKind(answered, 'service').map((t) => t.name)).toEqual(['I can fix bikes on Saturdays']);
    expect(byKind(answered, 'need').map((t) => t.name)).toEqual(['Someone to teach me to sew']);
    expect(byKind(answered, 'project').map((t) => t.name)).toEqual(['A repair café for the block']);
    expect(me.tokens).toBeGreaterThanOrEqual(selectMe(fresh).tokens + 3);
  });

  it('keeps what the member offers under the skill it draws on', () => {
    const skill = byKind(answered, 'skill').find((t) => t.holds.length > 0);
    expect(skill?.holds[0].name).toBe('I can fix bikes on Saturdays');
    expect(selectMe(answered).talents).toEqual(expect.arrayContaining(['bikes', 'repair']));
  });

  it('changes what Blue matches', () => {
    const me = memberAgent(fresh).id;
    const ids = (engine: Engine) => rank(engine, me).ranked.map((r) => r.match.id);
    const before = new Set(ids(fresh));
    expect(ids(answered).some((id) => !before.has(id))).toBe(true);
  });

  it('sends the want round the cohort as a question', () => {
    const me = memberAgent(answered).id;
    expect(answered.synergy.questions.filter((q) => q.asker === me)).toHaveLength(1);
  });

  it('names a talent the engine has no word for in the member’s own', async () => {
    const next = await step(fresh, { type: 'declare', what: 'talent', text: 'I can juggle' });
    expect(selectMe(next).talents).toContain('juggle');
    expect(byKind(next, 'skill').map((t) => t.name)).toContain('Juggle');
  });

  it('records an economic identity once, as a token', async () => {
    const next = await step(fresh, { type: 'set-identity', identity: 'Steward' });
    expect(selectMe(next).identity).toBe('Steward');
    expect(byKind(next, 'identity')).toHaveLength(1);
    expect(await step(next, { type: 'set-identity', identity: 'Steward' })).toBe(next);
  });

  it('shares a kind of token only as far as the member allows', async () => {
    const shared = (engine: Engine, kind: string) =>
      selectMe(engine)
        .tree.flatMap((sector) => sector.kinds)
        .find((k) => k.kind === kind)?.shared;
    expect(shared(answered, 'need')).toBe('Your pod');
    const closed = await step(answered, { type: 'set-permission', field: 'needs', level: 'me' });
    expect(shared(closed, 'need')).toBe('Only you');
    const need = byKind(closed, 'need')[0];
    const trace = await selectTrace(closed, need.subject);
    expect(trace?.spaces.map((space) => space.kind)).toEqual(['Perspective']);
  });

  it('opens any token under the surface', async () => {
    for (const token of tokens(answered)) {
      const trace = await selectTrace(answered, token.subject);
      expect(trace?.title).toBe(token.name);
      expect(trace?.expressions.length).toBeGreaterThan(0);
    }
  });
});

describe('the pod introduction room', () => {
  it('counts someone as met once the member has said hello, and only people of their own pod', async () => {
    const [first] = selectMe(fresh).pod;
    expect(first.tie).toBeNull();
    const met = await step(fresh, { type: 'meet', personId: first.id });
    expect(selectMe(met).pod[0].tie).toBe('introduced');
    expect(selectMe(met).modules.find((m) => m.id === 'pod')?.progress).toBeCloseTo(1 / 11);
    expect(await step(met, { type: 'meet', personId: first.id })).toBe(met);
    const stranger = fresh.world.people.find((p) => p.podId !== fresh.world.people.at(-1)!.podId)!;
    expect(await step(fresh, { type: 'meet', personId: stranger.id })).toBe(fresh);
  });
});
