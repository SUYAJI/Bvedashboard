// Blue's explanation layer.
//
// An explanation is a list of claims. Each claim says what kind of statement it
// is (something the simulation recorded, a model assumption, a suggestion, or an
// open question) and carries the evidence it rests on. Every piece of evidence
// names where in the world its value comes from (a `Ref`), so it can be resolved
// again against the same world and checked. Claim text is built from the
// evidence with {0}, {1} placeholders, so the numbers in the sentence are the
// numbers in the evidence by construction.
//
// It's deterministic on purpose. The same structure could later go to a language
// model as context, so the model only rewords and never makes up numbers.

import type { World, Id, Project, Person } from './types.ts';
import type { FutureResult } from './futures.ts';
import { midCase } from './futures.ts';
import { explain as explainFutures } from './futures.ts';
import { lastOutput, openPhase, buildProgress } from './projects.ts';
import { viability, HEALTH_LABEL, creditSummary } from './econview.ts';
import { expectedNet, conditionFactor, runs } from './economy.ts';
import { bal, FUND } from './accounts.ts';
import { currentRound, fundAvailable, panelDraft, draftTotal } from './fund.ts';
import { A, ASSUMPTIONS } from './assumptions.ts';
import { harvestFactor, monthName, seasonName, weekLabel } from './calendar.ts';
import { stockOf, freeHoursFor } from './match.ts';
import { STOREHOUSE_ID } from './world/portland.ts';
import { ITEMS } from './items.ts';
import type { ItemKey } from './types.ts';

export type ClaimKind = 'observed' | 'assumption' | 'recommendation' | 'uncertain';

export const CLAIM_LABEL: Record<ClaimKind, string> = {
  observed: 'In the simulation',
  assumption: 'Model assumption',
  recommendation: 'Suggestion',
  uncertain: 'Not known',
};

export const CLAIM_HELP: Record<ClaimKind, string> = {
  observed: 'Recorded by the simulation for this world and week. You can check it on the linked page.',
  assumption: 'A rule or number the model takes as given. It is listed on the model page with its reason.',
  recommendation: 'What Blue would look at or do next, given the observations. A suggestion, not a fact.',
  uncertain: 'Something the model cannot tell you, or that has not happened yet.',
};

/** Where a value lives in the world. */
export type Ref =
  | { t: 'output'; projectId: Id; field: 'amount' | 'fraction' | 'week' }
  | { t: 'bottleneck-ratio'; projectId: Id }
  | { t: 'capacity'; projectId: Id }
  | { t: 'condition'; projectId: Id }
  | { t: 'arrears'; projectId: Id }
  | { t: 'net'; projectId: Id }
  | { t: 'shortfall'; projectId: Id }
  | { t: 'runway'; projectId: Id }
  | { t: 'money'; id: Id }
  | { t: 'credits'; id: Id }
  | { t: 'stock'; id: Id; item: ItemKey }
  | { t: 'requirement'; projectId: Id; reqId: Id; field: 'committed' | 'needed' }
  | { t: 'work-left'; projectId: Id }
  | { t: 'progress'; projectId: Id }
  | { t: 'crew-active'; projectId: Id }
  | { t: 'fund'; field: 'balance' | 'spendable' | 'floor' }
  | { t: 'round'; field: 'n' | 'decidesWeek' | 'requested' | 'panelTotal' | 'proposals' }
  | { t: 'harvest' }
  | { t: 'assumption'; key: string }
  | {
      t: 'history';
      week: number;
      field: 'meals' | 'housed' | 'spoiled' | 'eaten' | 'fund' | 'running' | 'paused' | 'creditsOut';
    }
  | { t: 'credit-outstanding' }
  | { t: 'free-hours'; personId: Id }
  | { t: 'future-total'; futureId: string; field: keyof FutureResult['totals'] };

export interface Evidence {
  label: string;
  value: number | string;
  ref: Ref;
  /** How the value is written into the sentence. */
  fmt?: 'n' | 'pct' | 'usd' | 'week';
}

export interface Claim {
  kind: ClaimKind;
  text: string;
  evidence: Evidence[];
  /** Assumption keys this claim depends on (shown as links to the model page). */
  assumes?: string[];
}

export interface BlueAction {
  label: string;
  to: string;
}

export interface Explanation {
  id: string;
  title: string;
  asOfWeek: number;
  claims: Claim[];
  actions: BlueAction[];
}

// ---------------------------------------------------------------------------
// Resolving references

function project(w: World, id: Id): Project | undefined {
  return w.projects.find((p) => p.id === id);
}

function findReq(p: Project, reqId: Id) {
  for (const ph of p.phases) for (const r of ph.requirements) if (r.id === reqId) return r;
  for (const r of p.operation.crew) if (r.id === reqId) return r;
  return undefined;
}

/** The value a reference points to, read from the world now. */
export function resolveRef(
  w: World,
  ref: Ref,
  futures: Record<string, FutureResult> = {},
): number | string | undefined {
  switch (ref.t) {
    case 'output': {
      const p = project(w, ref.projectId);
      const o = p && lastOutput(p);
      return o ? o[ref.field] : undefined;
    }
    case 'bottleneck-ratio': {
      const p = project(w, ref.projectId);
      const o = p && lastOutput(p);
      if (!o || !o.ratios.length) return undefined;
      return Math.min(...o.ratios.map((r) => r.ratio));
    }
    case 'capacity':
      return project(w, ref.projectId)?.operation.capacity;
    case 'condition':
      return project(w, ref.projectId)?.condition;
    case 'arrears':
      return project(w, ref.projectId)?.arrears;
    case 'net': {
      const p = project(w, ref.projectId);
      return p ? expectedNet(w, p).net : undefined;
    }
    case 'shortfall': {
      const p = project(w, ref.projectId);
      return p ? Math.max(0, -expectedNet(w, p).net) : undefined;
    }
    case 'runway': {
      const p = project(w, ref.projectId);
      return p ? viability(w, p).runway : undefined;
    }
    case 'money':
      return bal(w, 'money', ref.id);
    case 'credits':
      return bal(w, 'credits', ref.id);
    case 'stock':
      return stockOf(w, ref.id, ref.item);
    case 'requirement': {
      const p = project(w, ref.projectId);
      const r = p && findReq(p, ref.reqId);
      return r ? r[ref.field] : undefined;
    }
    case 'work-left': {
      const p = project(w, ref.projectId);
      const ph = p && openPhase(p);
      return ph ? Math.max(0, ph.workNeeded - ph.workDone) : undefined;
    }
    case 'progress': {
      const p = project(w, ref.projectId);
      return p ? buildProgress(p) : undefined;
    }
    case 'crew-active':
      return w.commitments.filter(
        (c) => c.projectId === ref.projectId && c.status === 'active' && c.unit === 'hours/week',
      ).length;
    case 'fund': {
      const f = fundAvailable(w);
      return f[ref.field];
    }
    case 'round': {
      const r = currentRound(w);
      if (!r) return undefined;
      if (ref.field === 'n') return r.n;
      if (ref.field === 'decidesWeek') return r.decidesWeek;
      if (ref.field === 'proposals') return r.proposals.length;
      if (ref.field === 'requested') return r.proposals.reduce((s, p) => s + p.amount, 0);
      return draftTotal(panelDraft(w, r, fundAvailable(w).spendable));
    }
    case 'harvest':
      return harvestFactor(w.week);
    case 'assumption':
      return ASSUMPTIONS[ref.key as keyof typeof ASSUMPTIONS]?.value;
    case 'history': {
      const h = w.history.find((x) => x.week === ref.week);
      return h ? ((h[ref.field] as number | undefined) ?? 0) : undefined;
    }
    case 'credit-outstanding':
      return creditSummary(w).outstanding;
    case 'free-hours':
      return freeHoursFor(w, ref.personId);
    case 'future-total':
      return futures[ref.futureId]?.totals[ref.field];
  }
}

export function format(e: Evidence): string {
  const v = e.value;
  if (typeof v === 'string') return v;
  switch (e.fmt) {
    case 'pct':
      return `${Math.round(v * 100)}%`;
    case 'usd':
      return `$${Math.round(v).toLocaleString('en-US')}`;
    case 'week':
      return `week ${v + 1} (${weekLabel(v)})`;
    default:
      return String(Math.round(v));
  }
}

/** Build a claim whose sentence is filled from its evidence. */
export function claim(
  kind: ClaimKind,
  template: string,
  evidence: Evidence[] = [],
  assumes?: string[],
): Claim {
  const text = template.replace(/\{(\d+)\}/g, (_, i) => format(evidence[Number(i)]));
  return { kind, text, evidence, assumes };
}

export const ev = (
  w: World,
  label: string,
  ref: Ref,
  fmt?: Evidence['fmt'],
  futures?: Record<string, FutureResult>,
): Evidence => {
  const value = resolveRef(w, ref, futures);
  return { label, value: value ?? 0, ref, fmt };
};

/** Check an explanation against the world: every piece of evidence must still resolve to the value it states. */
export function verify(w: World, x: Explanation, futures: Record<string, FutureResult> = {}): string[] {
  const problems: string[] = [];
  for (const c of x.claims) {
    for (const e of c.evidence) {
      const now = resolveRef(w, e.ref, futures);
      if (now === undefined)
        problems.push(`${x.id}: "${e.label}" does not resolve (${JSON.stringify(e.ref)})`);
      else if (
        typeof now === 'number' && typeof e.value === 'number'
          ? Math.abs(now - e.value) > 1e-9
          : now !== e.value
      )
        problems.push(`${x.id}: "${e.label}" says ${e.value}, world says ${now}`);
      if (!c.text.includes(format(e)))
        problems.push(`${x.id}: claim text does not show "${e.label}" as ${format(e)}`);
    }
    for (const k of c.assumes ?? [])
      if (!(k in ASSUMPTIONS)) problems.push(`${x.id}: unknown assumption ${k}`);
  }
  return problems;
}

const placeLink = (p: Project) => ({ label: `Open ${p.name}`, to: `/places/${p.spaceId}` });

// ---------------------------------------------------------------------------
// Explainers

/** Why a place is in the state it is in, what it would take to change, and what is not known. */
export function explainPlace(w: World, projectId: Id, viewerId?: Id): Explanation | null {
  const p = project(w, projectId);
  if (!p) return null;
  const v = viability(w, p);
  const claims: Claim[] = [];
  const actions: BlueAction[] = [placeLink(p)];

  if (p.stage === 'building') {
    const ph = openPhase(p);
    claims.push(
      claim('observed', `${p.name} is being built: {0} of the way to opening.`, [
        ev(w, 'Progress to opening', { t: 'progress', projectId }, 'pct'),
      ]),
    );
    if (ph) {
      const gaps = ph.requirements.filter((r) => r.committed < r.needed);
      for (const r of gaps.slice(0, 3)) {
        const unit =
          r.kind === 'funding'
            ? 'simulated dollars'
            : r.kind === 'crew'
              ? 'hours a week'
              : ITEMS[r.item!].unit;
        claims.push(
          claim('observed', `"${ph.label}" has {0} of {1} ${unit} for ${r.label.toLowerCase()}.`, [
            ev(w, `${r.label}: committed`, { t: 'requirement', projectId, reqId: r.id, field: 'committed' }),
            ev(w, `${r.label}: needed`, { t: 'requirement', projectId, reqId: r.id, field: 'needed' }),
          ]),
        );
      }
      if (ph.workNeeded > ph.workDone) {
        claims.push(
          claim('observed', `{0} hours of work are left on "${ph.label}", with {1} people on its crews.`, [
            ev(w, 'Work hours left', { t: 'work-left', projectId }),
            ev(w, 'People on crews', { t: 'crew-active', projectId }),
          ]),
        );
      }
      claims.push(
        claim(
          'assumption',
          'A stage finishes only when every line is covered and the work hours are done. Money cannot stand in for hours, and hours cannot stand in for materials.',
          [],
          ['operateThreshold'],
        ),
      );
      const item = gaps.find((r) => r.kind === 'item');
      if (item?.item && stockOf(w, STOREHOUSE_ID, item.item) > 0) {
        claims.push(
          claim(
            'observed',
            `The Storehouse holds {0} ${ITEMS[item.item].unit} of ${ITEMS[item.item].label.toLowerCase()} and sends it as its keepers allow.`,
            [ev(w, 'Storehouse stock', { t: 'stock', id: STOREHOUSE_ID, item: item.item })],
          ),
        );
      }
      const funding = gaps.find((r) => r.kind === 'funding');
      if (funding) {
        actions.push({ label: 'See the fund round', to: '/economy/fund' });
        claims.push(
          claim(
            'uncertain',
            'Whether the fund covers the money gap depends on the next round, which weighs this against every other request.',
          ),
        );
      }
    }
  } else {
    const o = lastOutput(p);
    claims.push(claim('observed', `${p.name} is ${HEALTH_LABEL[v.health].toLowerCase()}.`));
    if (o) {
      claims.push(
        claim('observed', `Last week it produced {0} of a possible {1} ${p.operation.unit}.`, [
          ev(w, 'Output last week', { t: 'output', projectId, field: 'amount' }),
          ev(w, 'Capacity', { t: 'capacity', projectId }),
        ]),
      );
      if (o.ratios.length && o.fraction < 1) {
        const low = o.ratios.reduce((a, b) => (b.ratio < a.ratio ? b : a));
        claims.push(
          claim('observed', `Its scarcest input was ${low.label.toLowerCase()}, at {0} of what it needs.`, [
            ev(w, 'Scarcest input', { t: 'bottleneck-ratio', projectId }, 'pct'),
          ]),
        );
        claims.push(
          claim(
            'assumption',
            'A running place produces only as much as its scarcest input allows. More of anything else does not help until that one is covered.',
          ),
        );
        if (low.key.startsWith('supply:')) {
          const item = low.key.slice(7) as ItemKey;
          claims.push(
            claim(
              'observed',
              `The Storehouse holds {0} ${ITEMS[item].unit} of ${ITEMS[item].label.toLowerCase()} right now.`,
              [ev(w, 'Storehouse stock', { t: 'stock', id: STOREHOUSE_ID, item })],
            ),
          );
          if (item === 'produce')
            claims.push(
              claim(
                'observed',
                `It is ${monthName(w.week)}; the gardens and farm are producing {0} of a full harvest.`,
                [ev(w, 'Harvest this month', { t: 'harvest' }, 'pct')],
                ['householdProduce'],
              ),
            );
        }
        if (low.key.startsWith('crew:')) {
          const reqId = low.key.slice(5);
          claims.push(
            claim(
              'observed',
              `{0} of {1} crew hours a week are covered.`,
              [
                ev(w, 'Crew committed', { t: 'requirement', projectId, reqId, field: 'committed' }),
                ev(w, 'Crew needed', { t: 'requirement', projectId, reqId, field: 'needed' }),
              ],
              ['attritionBase'],
            ),
          );
          const viewer = viewerId && w.people.find((x) => x.id === viewerId);
          if (viewer && freeHoursFor(w, viewer.id) > 0)
            claims.push(
              claim(
                'recommendation',
                `You have {0} free hours a week. Joining this crew is the change that would raise output fastest here.`,
                [ev(w, 'Your free hours', { t: 'free-hours', personId: viewer.id })],
              ),
            );
        }
      }
    }
    if (conditionFactor(p) < 1)
      claims.push(
        claim(
          'observed',
          `Its condition is {0}; wear cuts what it can do until someone repairs it.`,
          [ev(w, 'Condition', { t: 'condition', projectId }, 'pct')],
          ['conditionPause'],
        ),
      );
    if (p.arrears > 0)
      claims.push(
        claim('observed', `It owes {0} in running costs.`, [
          ev(w, 'Arrears', { t: 'arrears', projectId }, 'usd'),
        ]),
      );
    if (runs(p) && p.operation.upkeep > 0) {
      const net = expectedNet(w, p).net;
      claims.push(
        net < 0
          ? claim('observed', 'It takes in {0} a week less than it costs, and holds {1}.', [
              ev(w, 'Weekly shortfall', { t: 'shortfall', projectId }, 'usd'),
              ev(w, 'Cash', { t: 'money', id: projectId }, 'usd'),
            ])
          : claim('observed', 'It covers its running costs, with {0} a week to spare, and holds {1}.', [
              ev(w, 'Weekly net', { t: 'net', projectId }, 'usd'),
              ev(w, 'Cash', { t: 'money', id: projectId }, 'usd'),
            ]),
      );
      if (net < 0) {
        claims.push(
          claim(
            'uncertain',
            'How long it can keep running depends on the next fund rounds and on whether its crew stays.',
          ),
        );
        actions.push({ label: 'Compare futures for the fund', to: '/economy/futures' });
      }
    }
  }
  return { id: `place:${projectId}`, title: p.name, asOfWeek: w.week, claims, actions };
}

/** What the fund is deciding now. */
export function explainFundRound(w: World): Explanation | null {
  const r = currentRound(w);
  if (!r || !w.policy.fund) return null;
  const pd = panelDraft(w, r, fundAvailable(w).spendable);
  const left = r.proposals.filter((x) => x.essential && !(pd[x.id] ?? 0));
  const claims: Claim[] = [
    claim('observed', 'Round {0} decides at the end of {1}.', [
      ev(w, 'Round', { t: 'round', field: 'n' }),
      ev(w, 'Decides', { t: 'round', field: 'decidesWeek' }, 'week'),
    ]),
    claim(
      'observed',
      'The fund holds {0}. After the reserve floor of {1}, about {2} can be spent.',
      [
        ev(w, 'Fund balance', { t: 'fund', field: 'balance' }, 'usd'),
        ev(w, 'Reserve floor', { t: 'fund', field: 'floor' }, 'usd'),
        ev(w, 'Spendable', { t: 'fund', field: 'spendable' }, 'usd'),
      ],
      ['reserveFloor'],
    ),
    claim('observed', '{0} requests ask for {1} in total, each computed from a place’s own state.', [
      ev(w, 'Requests', { t: 'round', field: 'proposals' }),
      ev(w, 'Requested', { t: 'round', field: 'requested' }, 'usd'),
    ]),
    claim('observed', 'If it were decided now, the panel’s draft would allocate {0}.', [
      ev(w, 'Panel draft total', { t: 'round', field: 'panelTotal' }, 'usd'),
    ]),
  ];
  if (left.length)
    claims.push(
      claim(
        'observed',
        `Essential requests the panel would leave unfunded: ${left.map((x) => x.purpose).join('; ')}.`,
      ),
    );
  claims.push(
    claim(
      'assumption',
      'Members choose between drafts by their own priorities: essentials, their neighborhood, places they work at, and how much they want kept back. These priorities are modeled, not surveyed.',
    ),
  );
  claims.push(
    claim(
      'uncertain',
      'No draft is right in general. Running costs keep places open now, finishing stages pays off later, and reserves cover what breaks next. The futures lab shows what each choice leads to in this world.',
    ),
  );
  return {
    id: 'fund-round',
    title: `Cooperation Fund, round ${r.n}`,
    asOfWeek: w.week,
    claims,
    actions: [
      { label: 'See the requests', to: '/economy/fund' },
      { label: 'Compare futures', to: '/economy/futures' },
    ],
  };
}

/** Community Credits: what they are, what you hold, and what the model can and cannot say about them. */
export function explainCredits(w: World, personId?: Id): Explanation {
  const claims: Claim[] = [];
  if (!w.policy.credits) {
    claims.push(claim('observed', 'Credits are switched off in this world.'));
  } else {
    if (personId)
      claims.push(
        claim('observed', 'You hold {0} credits.', [ev(w, 'Your credits', { t: 'credits', id: personId })]),
      );
    claims.push(
      claim('observed', 'People across the network hold {0} credits between them.', [
        ev(w, 'Credits held', { t: 'credit-outstanding' }),
      ]),
    );
  }
  claims.push(
    claim(
      'assumption',
      'A credit is issued for an hour actually worked at a place, and only then. It buys spare capacity places offer, or an hour of a neighbor’s help. It cannot be bought with dollars or turned into them.',
    ),
  );
  claims.push(
    claim(
      'assumption',
      'Anyone may go down to −{0} to receive help first. Above {1}, balances fade back to the commons a little each week, so credits keep moving instead of piling up.',
      [
        ev(w, 'Credit line', { t: 'assumption', key: 'creditLine' }),
        ev(w, 'Fade starts above', { t: 'assumption', key: 'demurrageFloor' }),
      ],
      ['creditLine', 'demurrageFloor', 'demurrage'],
    ),
  );
  claims.push(
    claim(
      'assumption',
      'In this model credits change behavior in four small ways: people below zero are {0} more likely to join a crew; people who recently used credits are a little less likely to step back; places offer extras; and neighbors can pay each other in time when they have no money.',
      [ev(w, 'Extra willingness to join when below zero', { t: 'assumption', key: 'reciprocity' }, 'pct')],
      ['reciprocity', 'creditRetention'],
    ),
  );
  claims.push(
    claim(
      'uncertain',
      'Run from the same week with credits on and off, the model shows fewer people stepping back with credits, but meals and open weeks barely change. The likely reason is in the model’s structure: most weeks a place is already running at full capacity, or is held back by money, produce or repairs, so a few more people staying adds hours that output cannot use. Compare them yourself in the futures lab under What each institution adds.',
    ),
  );
  claims.push(
    claim(
      'uncertain',
      'How strong these effects would be with real people is not known. They are set small on purpose, and a crew cannot produce beyond its place’s capacity. Both are properties of the assumptions, not evidence that credits do or do not matter.',
    ),
  );
  return {
    id: 'credits',
    title: 'Community Credits',
    asOfWeek: w.week,
    claims,
    actions: [
      { label: 'Community Credits', to: '/economy/credits' },
      { label: 'What each institution adds', to: '/economy/futures?tab=institutions' },
      { label: 'Lesson: why credits fade', to: '/learn/fading-credits' },
    ],
  };
}

/** What changed since last week, from the weekly record. */
export function explainWeek(w: World): Explanation {
  const now = w.week;
  const prev = now - 1;
  const claims: Claim[] = [];
  claims.push(
    claim(
      'observed',
      `It is ${weekLabel(now)}, ${seasonName(now)}. The gardens and farm are producing {0} of a full harvest.`,
      [ev(w, 'Harvest this month', { t: 'harvest' }, 'pct')],
    ),
  );
  const h = (
    week: number,
    field: Extract<Ref, { t: 'history' }>['field'],
    label: string,
    fmt?: Evidence['fmt'],
  ) => ev(w, label, { t: 'history', week, field }, fmt);
  if (w.history.some((x) => x.week === prev)) {
    claims.push(
      claim('observed', 'Kitchens shared {0} meals this week, against {1} the week before.', [
        h(now, 'meals', 'Meals this week'),
        h(prev, 'meals', 'Meals last week'),
      ]),
    );
    claims.push(
      claim('observed', 'Places running: {0}. Paused: {1}.', [
        h(now, 'running', 'Running'),
        h(now, 'paused', 'Paused'),
      ]),
    );
    claims.push(
      claim(
        'observed',
        '{0} boxes of produce were eaten at home and {1} spoiled.',
        [h(now, 'eaten', 'Eaten at home'), h(now, 'spoiled', 'Spoiled')],
        ['householdProduce'],
      ),
    );
    claims.push(
      claim('observed', 'The Cooperation Fund holds {0}, against {1} a week ago.', [
        h(now, 'fund', 'Fund now', 'usd'),
        h(prev, 'fund', 'Fund last week', 'usd'),
      ]),
    );
  } else {
    claims.push(
      claim('observed', 'This is the first recorded week, so there is nothing to compare with yet.'),
    );
  }
  const struggling = w.projects
    .map((p) => viability(w, p))
    .filter((v) => v.health === 'struggling' || v.health === 'stopped');
  if (struggling.length) {
    claims.push(claim('observed', `Struggling or stopped: ${struggling.map((v) => v.p.name).join(', ')}.`));
    claims.push(
      claim('recommendation', `Ask me about ${struggling[0].p.name} to see what is holding it back.`),
    );
  }
  return {
    id: 'week',
    title: `Week ${now + 1}`,
    asOfWeek: now,
    claims,
    actions: [{ label: 'Places and costs', to: '/economy/places' }],
  };
}

/** A person, as far as they share. */
export function explainPerson(w: World, personId: Id): Explanation | null {
  const p: Person | undefined = w.people.find((x) => x.id === personId);
  if (!p) return null;
  const hood = w.neighborhoods.find((n) => n.id === p.neighborhoodId)?.name ?? '';
  const crews = w.commitments.filter((c) => c.personId === p.id && c.status === 'active');
  const names = [
    ...new Set(crews.map((c) => w.projects.find((x) => x.id === c.projectId)?.name).filter(Boolean)),
  ];
  const claims: Claim[] = [
    claim(
      'observed',
      `${p.name} lives in ${hood}${names.length ? ` and gives time to ${names.join(', ')}` : ' and is not on a crew right now'}.`,
    ),
  ];
  claims.push(
    claim(
      'assumption',
      `${p.name} is an invented neighbor. Their skills, hours and choices come from an archetype and the model’s rules, not from a real person.`,
    ),
  );
  return {
    id: `person:${personId}`,
    title: p.name,
    asOfWeek: w.week,
    claims,
    actions: [{ label: `Open ${p.name}`, to: `/people/${p.id}` }],
  };
}

/** Two futures compared: totals from their records, then the reasons, ranked. */
export function explainFutureComparison(base: World, a: FutureResult, b: FutureResult): Explanation {
  const futures = { [a.spec.id]: a, [b.spec.id]: b };
  const t = (f: FutureResult, field: keyof FutureResult['totals'], label: string, fmt?: Evidence['fmt']) =>
    ev(base, `${f.spec.label}: ${label}`, { t: 'future-total', futureId: f.spec.id, field }, fmt, futures);
  const claims: Claim[] = [
    claim(
      'observed',
      `Over the same ${a.series.length} weeks, ${a.spec.label} shared {0} meals and ${b.spec.label} {1}.`,
      [t(a, 'meals', 'meals'), t(b, 'meals', 'meals')],
    ),
    claim(
      'observed',
      `Rooms were lived in for {0} room-weeks in ${a.spec.label} and {1} in ${b.spec.label}.`,
      [t(a, 'roomWeeks', 'room-weeks'), t(b, 'roomWeeks', 'room-weeks')],
    ),
    claim('observed', `Places ran for {0} place-weeks in ${a.spec.label} and {1} in ${b.spec.label}.`, [
      t(a, 'runningWeeks', 'place-weeks running'),
      t(b, 'runningWeeks', 'place-weeks running'),
    ]),
    claim('observed', `The fund ended with {0} in ${a.spec.label} and {1} in ${b.spec.label}.`, [
      t(a, 'fundEnd', 'fund at the end', 'usd'),
      t(b, 'fundEnd', 'fund at the end', 'usd'),
    ]),
  ];
  for (const reason of explainFutures(a, b, base).slice(0, 5)) claims.push(claim('observed', reason));
  claims.push(
    claim(
      'assumption',
      'Both futures used the same random draws, so the same people turned up and the same needs appeared. The differences come from the choice and from what followed it, including later rounds decided by each future’s own panel.',
    ),
  );
  claims.push(
    claim(
      'uncertain',
      'This is one world under one set of assumptions. A different seed, or different assumptions on the model page, could rank the choices differently.',
    ),
  );
  for (const c of claims) c.text = midCase(c.text, [a.spec.label, b.spec.label]);
  return {
    id: `futures:${a.spec.id}:${b.spec.id}`,
    title: midCase(`${a.spec.label} and ${b.spec.label}`, [a.spec.label, b.spec.label]),
    asOfWeek: base.week,
    claims,
    actions: [{ label: 'See the assumptions', to: '/learn/model' }],
  };
}

/** Context for the panel: which explanations fit the page. */
export function fundId() {
  return FUND;
}
