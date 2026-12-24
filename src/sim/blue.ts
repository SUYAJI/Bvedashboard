// Blue: the guide. Four jobs from the 2018 brief: schedule, budget, mentor, match.
// Every answer is computed from the world. Nothing is improvised.

import type { World, Id, Project } from './types.ts';
import { matchesFor, freeHoursFor, personName, stockOf } from './match.ts';
import { circulation } from './metrics.ts';
import { hoodIndicators, INDICATOR_LABEL } from './indicators.ts';
import { trustOf, TRUST_LABEL } from './trust.ts';
import { hiddenFromPlayer, VIS_LABEL } from './visibility.ts';
import { openPhase, buildProgress, lastOutput, projectsAt, openRequirements } from './projects.ts';
import { activeEffects } from './effects.ts';
import { CATEGORY_LABEL, SCHEDULE_LABEL, STOREHOUSE_ID } from './world/portland.ts';
import { ITEMS, fmtItem } from './items.ts';
import { A } from './assumptions.ts';
import { currentRound, fundAvailable, panelDraft, support, draftTotal } from './fund.ts';
import { viability, HEALTH_LABEL, creditSummary, creditWeeks } from './econview.ts';
import { offersAt, redeemBlock, expectedNet, runs } from './economy.ts';
import { bal } from './accounts.ts';
import { weekLabel, harvestFactor } from './calendar.ts';
import { explainPlace, explainFundRound, explainCredits, explainWeek, type Explanation } from './explain.ts';

export interface BlueContext {
  page: 'home' | 'place' | 'exchange' | 'you' | 'portland' | 'learn' | 'economy' | 'futures' | 'other';
  placeId?: Id;
  hoodId?: Id;
}

export interface BluePrompt {
  id: string;
  label: string;
}

export interface BlueReply {
  text: string;
  links?: Array<{ label: string; to: string }>;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

function placeProject(w: World, ctx: BlueContext): Project | undefined {
  return ctx.placeId ? projectsAt(w, ctx.placeId)[0] : undefined;
}

/** Prompts answered with a structured, checkable explanation (see explain.ts). */
export function blueExplain(w: World, id: string, ctx: BlueContext): Explanation | null {
  const me = w.player?.personId;
  const p = placeProject(w, ctx);
  if (id === 'place-needs' && p) return explainPlace(w, p.id, me);
  if (id === 'fund-round') return explainFundRound(w);
  if (id === 'my-credits') return explainCredits(w, me);
  if (id === 'week') return explainWeek(w);
  return null;
}

export function bluePrompts(w: World, ctx: BlueContext): BluePrompt[] {
  const p = placeProject(w, ctx);
  if (!w.player) {
    const out: BluePrompt[] = [];
    if (p) out.push({ id: 'place-needs', label: `Why is ${p.name.replace(/^.*?: /, '')} where it is?` });
    out.push({ id: 'week', label: 'What is happening this week?' });
    if (currentRound(w)) out.push({ id: 'fund-round', label: 'What is the fund deciding?' });
    out.push({ id: 'my-credits', label: 'What are Community Credits?' });
    return out;
  }
  const out: BluePrompt[] = [{ id: 'week', label: 'What changed this week?' }];
  if (p) {
    const short = p.name.replace(/^.*?: /, '');
    out.push({ id: 'place-needs', label: `Why is ${short} where it is?` });
    out.push({ id: 'place-if', label: 'What would my help change here?' });
    out.push({ id: 'place-money', label: 'How does this place pay its way?' });
  }
  if (ctx.page === 'economy' || ctx.page === 'futures') {
    if (currentRound(w)) out.push({ id: 'fund-round', label: 'What is the fund deciding?' });
    if (ctx.page === 'futures') out.push({ id: 'how-futures', label: 'How do the futures work?' });
    out.push({ id: 'struggling', label: 'Which places are struggling, and why?' });
    out.push({ id: 'my-credits', label: 'What are my credits for?' });
  }
  if (ctx.page === 'exchange' || ctx.page === 'you')
    out.push({ id: 'visibility', label: 'Who can see what I post?' });
  out.push({ id: 'where-help', label: 'Where could I help this week?' });
  out.push({ id: 'who-helps-me', label: 'Who could help with what I need?' });
  if (ctx.page !== 'exchange' && ctx.page !== 'you')
    out.push({ id: 'visibility', label: 'Who can see what I post?' });
  out.push({ id: 'trust', label: 'How do I become trusted?' });
  out.push({ id: 'my-week', label: 'What does my week look like?' });
  out.push({
    id: 'hood-needs',
    label:
      ctx.hoodId && ctx.hoodId !== w.people.find((x) => x.id === w.player!.personId)?.neighborhoodId
        ? 'What does this neighborhood need?'
        : 'What does my neighborhood need?',
  });
  out.push({ id: 'my-impact', label: 'What has my participation added up to?' });
  if (ctx.page !== 'economy' && ctx.page !== 'futures') {
    if (currentRound(w)) out.push({ id: 'fund-round', label: 'What is the fund deciding?' });
    out.push({ id: 'my-credits', label: 'What are my credits for?' });
  }
  out.push({ id: 'how-matching', label: 'How do you decide what to show me?' });
  return out;
}

export function blueGreeting(w: World): string {
  const me = w.player && w.people.find((p) => p.id === w.player!.personId);
  if (!me)
    return 'I’m Blue. I keep track of what people here have and what they need, and I introduce them. Tell me about yourself and I’ll show you where you fit.';
  const hood = w.neighborhoods.find((n) => n.id === me.neighborhoodId)!;
  const pending = w.proposals.filter((x) => x.toId === me.id && x.status === 'pending').length;
  const m = matchesFor(w, me.id);
  return `Week ${w.week + 1}, ${hood.name}. ${pending ? `${pending} ${pending === 1 ? 'person is' : 'people are'} waiting on your answer. ` : ''}${m.projects.length} places could use you.`;
}

export function blueAnswer(w: World, id: string, ctx: BlueContext = { page: 'other' }): BlueReply {
  const me = w.player && w.people.find((p) => p.id === w.player!.personId);
  if (!me)
    return {
      text: 'Arrive first, and I’ll have something to say.',
      links: [{ label: 'Arrive', to: '/arrive' }],
    };
  const m = matchesFor(w, me.id);
  const free = freeHoursFor(w, me.id);
  const p = placeProject(w, ctx);
  switch (id) {
    case 'place-money': {
      if (!p) break;
      const v = viability(w, p);
      const n = expectedNet(w, p);
      const offers = offersAt(w, p).filter((o) => !redeemBlock(w, me.id, p, o));
      return {
        text: [
          `${p.name} is ${HEALTH_LABEL[v.health].toLowerCase()}. ${v.causes.join(' ')}`,
          runs(p)
            ? `A typical week: $${Math.round(n.income)} from ${p.operation.rent ? 'rent' : p.operation.income ? p.operation.income.label.toLowerCase() : 'its own activity'}, $${Math.round(n.sponsor)} from its host, $${Math.round(n.upkeep)} of running costs. It wears with use and spends spare cash on maintenance; anything beyond eight weeks of costs is partly shared with the fund.`
            : 'Until it opens, money raised for each stage is held for that stage and spent when the stage is built.',
          offers.length
            ? `You could use credits here now: ${offers.map((o) => `${o.label.toLowerCase()} (${o.credits})`).join(', ')}.`
            : '',
        ]
          .filter(Boolean)
          .join('\n\n'),
        links: [{ label: 'Compare every place', to: '/economy/places' }],
      };
    }
    case 'fund-round': {
      const r = currentRound(w);
      if (!r) return { text: 'The fund is not deciding anything right now.' };
      const f = fundAvailable(w);
      const pd = panelDraft(w, r, f.spendable);
      const funded = r.proposals.filter((x) => (pd[x.id] ?? 0) > 0);
      const left = r.proposals.filter((x) => !(pd[x.id] ?? 0) && x.essential);
      const mine = r.playerDraft;
      const s = mine ? support(w, r, pd, mine, f.spendable) : null;
      return {
        text: [
          `Round ${r.n} decides at the end of week ${r.decidesWeek} (${weekLabel(r.decidesWeek)}). The fund holds $${f.balance}; after the floor about $${f.spendable} can be spent, against $${r.proposals.reduce((x, y) => x + y.amount, 0)} of requests.`,
          `If it were decided now, the panel would fund ${funded.map((x) => `${x.purpose} ($${pd[x.id]})`).join('; ') || 'nothing'}.${left.length ? ` Essential requests it would leave out: ${left.map((x) => x.purpose).join('; ')}.` : ''}`,
          mine
            ? `Your draft puts $${draftTotal(mine)} in. Right now ${s!.player} members would prefer it and ${s!.panel} the panel’s.`
            : 'You can put forward your own draft; members compare it with the panel’s using their own priorities.',
          'There is no right answer in this model: winter food keeps kitchens open now, finishing a stage pays off later, and money kept back covers whatever breaks next.',
        ].join('\n\n'),
        links: [
          { label: 'Compare futures', to: '/economy/futures' },
          { label: 'The requests', to: '/economy/fund' },
        ],
      };
    }
    case 'struggling': {
      const views = w.projects
        .map((x) => viability(w, x))
        .filter((v) => v.health === 'struggling' || v.health === 'stopped');
      const fine = w.projects.map((x) => viability(w, x)).filter((v) => v.health === 'thriving');
      return {
        text: views.length
          ? [
              `${views.length} ${views.length === 1 ? 'place is' : 'places are'} struggling or stopped this week. The farm is producing ${pct(harvestFactor(w.week))} of a full harvest.`,
              ...views.slice(0, 5).map((v) => `${v.p.name}: ${v.causes[0] ?? HEALTH_LABEL[v.health]}`),
              fine.length ? `Doing well: ${fine.map((v) => v.p.name).join(', ')}.` : '',
            ]
              .filter(Boolean)
              .join('\n\n')
          : `No place is struggling this week.${fine.length ? ` Doing well: ${fine.map((v) => v.p.name).join(', ')}.` : ''}`,
        links: [{ label: 'Places and costs', to: '/economy/places' }],
      };
    }
    case 'my-credits': {
      const b = bal(w, 'credits', me.id);
      const sum = creditSummary(w);
      const recent = w.journal
        .filter((e) => e.cat === 'credits' && e.to === me.id && e.kind === 'earned' && e.week > w.week - 4)
        .reduce((x, e) => x + e.amount, 0);
      const usable = w.projects.flatMap((x) =>
        offersAt(w, x)
          .filter((o) => !redeemBlock(w, me.id, x, o))
          .map((o) => `${o.label.toLowerCase()} at ${x.name} (${o.credits})`),
      );
      void creditWeeks;
      return {
        text: [
          `You hold ${Math.round(b)} credits${recent ? `, ${Math.round(recent)} earned in the last four weeks` : ''}. The network holds ${Math.round(sum.outstanding)} between ${sum.holders} people.`,
          usable.length
            ? `You could use them now on: ${usable.slice(0, 4).join('; ')}.`
            : 'Nothing you can afford is on offer this week. Extras appear at running places with spare capacity.',
          `They also pay for help from neighbors: post a need for some hours and helpers can be paid ${A.creditPerHour} credits an hour. A known member may go down to −${A.creditLine} to receive help first, and trust widens that. Above ${A.demurrageFloor}, balances fade ${Math.round(A.demurrage * 100)}% a week back to the commons, so they are for using, not saving. They are never money and cannot be turned into it.`,
        ].join('\n\n'),
        links: [{ label: 'Community Credits', to: '/economy/credits' }],
      };
    }
    case 'how-futures':
      return {
        text: [
          'Each future starts from the same week of the same world. They share every random draw: the same people turn up, the same needs appear. The only difference is the allocation you chose, and what follows from it.',
          'Later rounds are decided by each future’s panel, so a choice now changes what the fund can do next month. That is often where the biggest differences come from.',
          '"Why they differ" is written from the two runs’ own records: the money, each place’s weekly bottleneck, and the rounds that followed.',
        ].join('\n\n'),
      };
    case 'place-needs': {
      if (!p) break;
      if (p.stage === 'building') {
        const ph = openPhase(p)!;
        const gaps = ph.requirements
          .filter((r) => r.committed < r.needed)
          .map(
            (r) =>
              `${r.label.toLowerCase()} (${r.kind === 'funding' ? `$${r.needed - r.committed}` : `${r.needed - r.committed} ${r.kind === 'crew' ? 'h/week' : ITEMS[r.item!].unit}`} short)`,
          );
        const work =
          ph.workNeeded > 0
            ? ` and ${Math.max(0, Math.round(ph.workNeeded - ph.workDone))} hours of work`
            : '';
        const crewNow = ph.requirements.filter((r) => r.kind === 'crew').reduce((s, r) => s + r.committed, 0);
        const weeks =
          ph.workNeeded > ph.workDone && crewNow > 0
            ? Math.ceil((ph.workNeeded - ph.workDone) / crewNow)
            : null;
        const pool = ph.requirements
          .filter(
            (r) => r.kind === 'item' && r.committed < r.needed && stockOf(w, STOREHOUSE_ID, r.item!) > 0,
          )
          .map((r) => ITEMS[r.item!].label.toLowerCase());
        return {
          text: [
            `${p.name} is on "${ph.label}" (stage ${p.phases.indexOf(ph) + 1} of ${p.phases.length}). Still missing: ${gaps.length ? gaps.join('; ') : 'nothing but time'}${work}.`,
            weeks
              ? `At the current crew of ${crewNow} hours a week, the work alone takes about ${weeks} more ${weeks === 1 ? 'week' : 'weeks'}.`
              : ph.workNeeded > ph.workDone
                ? 'Nobody is on the crew yet, so the work is not moving.'
                : '',
            pool.length
              ? `The Storehouse holds some ${pool.join(' and ')} and will send it as its keepers allow.`
              : '',
          ]
            .filter(Boolean)
            .join('\n\n'),
        };
      }
      const out = lastOutput(p);
      if (!out) return { text: `${p.name} opens this week and runs from next week.` };
      const low = [...out.ratios].sort((a, b) => a.ratio - b.ratio).slice(0, 2);
      return {
        text: `Last week ${p.name} ran at ${pct(out.fraction)}: ${out.amount} ${p.operation.unit} of ${p.operation.capacity}. A place runs as well as its scarcest input. Lowest now: ${low.map((r) => `${r.label.toLowerCase()} at ${pct(r.ratio)}`).join(', ')}.`,
      };
    }
    case 'place-if': {
      if (!p) break;
      const ops = openRequirements(p);
      const lines: string[] = [];
      if (p.stage === 'building') {
        const ph = openPhase(p)!;
        const crew = ph.requirements.filter((r) => r.kind === 'crew');
        const crewNow = crew.reduce((s, r) => s + r.committed, 0);
        const fit = crew.find((r) => r.tags.some((t) => me.skills.includes(t))) ?? crew[0];
        if (fit && free > 0 && ph.workNeeded > ph.workDone) {
          const add = Math.min(free, 4, fit.needed - fit.committed);
          const left = ph.workNeeded - ph.workDone;
          if (add > 0 && crewNow > 0)
            lines.push(
              `If you gave ${add} hours a week to ${fit.label.toLowerCase()}, "${ph.label}" would take about ${Math.ceil(left / (crewNow + add))} weeks instead of ${Math.ceil(left / crewNow)}.`,
            );
          else if (add > 0)
            lines.push(
              `Nobody is on ${fit.label.toLowerCase()} yet. With your ${add} hours a week, "${ph.label}" would start moving: about ${Math.ceil(left / add)} weeks.`,
            );
        }
        for (const r of ph.requirements.filter((x) => x.kind === 'item' && x.committed < x.needed)) {
          const have = stockOf(w, me.id, r.item!);
          if (have > 0)
            lines.push(`You hold ${fmtItem(r.item!, have)}; it needs ${r.needed - r.committed} more.`);
        }
      } else {
        const out = lastOutput(p);
        const bottleneck = out?.ratios.reduce((a, b) => (b.ratio < a.ratio ? b : a));
        const req = bottleneck && p.operation.crew.find((r) => `crew:${r.id}` === bottleneck.key);
        if (out && bottleneck && req && free > 0) {
          const add = Math.min(free, 4, req.needed - req.committed);
          const newRatio = Math.min(1, (req.committed + add) / req.needed);
          const others = out.ratios.filter((r) => r.key !== bottleneck.key).map((r) => r.ratio);
          const newFrac = Math.min(newRatio, ...others, 1);
          if (add > 0)
            lines.push(
              `${req.label} is the bottleneck. Adding your ${add} hours a week would take it from ${pct(bottleneck.ratio)} to ${pct(newRatio)}, and the whole place from ${out.amount} to about ${Math.round(p.operation.capacity * newFrac)} ${p.operation.unit} a week${newFrac < newRatio ? `; then ${out.ratios.find((r) => r.ratio === Math.min(...others))?.label.toLowerCase()} becomes the limit` : ''}.`,
            );
        } else if (out && bottleneck && bottleneck.key.startsWith('supply:')) {
          const item = bottleneck.key.slice(7) as keyof typeof ITEMS;
          const have = stockOf(w, me.id, item);
          lines.push(
            `It is short of ${ITEMS[item].label.toLowerCase()}. ${have ? `You hold ${fmtItem(item, have)}; bring them to the pantry or the Storehouse.` : 'The Storehouse sends what it has; it needs keepers and deposits to send more.'}`,
          );
        }
      }
      if (!lines.length)
        lines.push(
          ops.some((x) => x.req.committed < x.req.needed)
            ? 'Nothing you listed fits what is open here right now. The place page shows every gap.'
            : 'This place has what it needs at the moment.',
        );
      return { text: lines.join('\n\n') };
    }
    case 'where-help': {
      const top = m.projects.slice(0, 3);
      if (!top.length)
        return {
          text: 'Nothing open needs what you listed right now. Add a skill or a holding, or wait a week; new needs arrive every week.',
          links: [{ label: 'Your blueprint', to: '/you' }],
        };
      const lines = top.map((t) => {
        const pj = w.projects.find((x) => x.id === t.targetId)!;
        const req = openRequirements(pj).find((r) => r.req.id === t.requirementId)!.req;
        const state =
          pj.stage === 'building'
            ? `${pct(buildProgress(pj))} built`
            : `running at ${pct(lastOutput(pj)?.fraction ?? 0)}`;
        return `${pj.name}: ${req.label.toLowerCase()}, ${req.needed - req.committed} ${req.kind === 'crew' ? 'h/week' : req.kind === 'item' ? ITEMS[req.item!].unit : 'dollars'} open, ${state}. ${t.factors[0].note}.`;
      });
      return {
        text: `${lines.join('\n\n')}\n\nYou have ${free} hours a week unspoken for.`,
        links: [
          ...new Map(
            top.map((t) => {
              const pj = w.projects.find((x) => x.id === t.targetId)!;
              return [pj.id, { label: pj.name, to: `/places/${pj.spaceId}` }];
            }),
          ).values(),
        ],
      };
    }
    case 'who-helps-me': {
      const needs = w.postings.filter((x) => x.ownerId === me.id && x.kind === 'need' && x.status === 'open');
      if (!needs.length)
        return {
          text: 'You have not asked for anything yet. The network works both ways.',
          links: [{ label: 'Post a need', to: '/exchange?new=need' }],
        };
      const top = m.forMyNeeds.slice(0, 3);
      const hidden = m.hiddenCount;
      const lines = top.map((t) => {
        const offer = w.postings.find((x) => x.id === t.targetId)!;
        return `${personName(w, offer.ownerId)}: ${offer.title.toLowerCase()}. ${t.factors[0].note}; ${t.factors[1].note.toLowerCase()}.${t.gate ? ` ${t.gate}` : ''}`;
      });
      if (!lines.length)
        lines.push(`No visible offer fits ${needs.map((n) => `"${n.title}"`).join(' or ')} yet.`);
      if (hidden)
        lines.push(
          `${hidden} more ${hidden === 1 ? 'offer fits' : 'offers fit'} but ${hidden === 1 ? 'is' : 'are'} shared only within other pods. Raising your need at a listening session reaches everyone in the room.`,
        );
      return { text: lines.join('\n\n'), links: [{ label: 'The exchange', to: '/exchange' }] };
    }
    case 'visibility': {
      const perms = w.player!.permissions;
      const myPosts = w.postings.filter((x) => x.ownerId === me.id && x.status === 'open');
      const pod = w.pods.find((x) => x.id === me.podId)!;
      const lines = [
        `Your needs are visible to ${VIS_LABEL[perms.needs].toLowerCase()}; your skills and offers to ${VIS_LABEL[perms.skills].toLowerCase()}. Your pod is ${pod.memberIds.length - 1} other people in ${w.neighborhoods.find((n) => n.id === me.neighborhoodId)!.name}.`,
        perms.needs === 'me'
          ? 'With needs set to only you, nobody can answer them. I can still show you offers, but you have to make the first move.'
          : perms.needs === 'pod'
            ? 'Only your pod can answer your needs, unless you raise them at a listening session.'
            : 'Anyone in the network can answer your needs.',
        perms.skills === 'me'
          ? 'With skills hidden, no project can invite you.'
          : perms.skills === 'pod'
            ? 'Only projects in your own neighborhood can invite you.'
            : 'Any project can invite you if your skills fit.',
        perms.location === 'me'
          ? 'Your neighborhood is hidden, so only people who already know you will approach you.'
          : perms.location === 'pod'
            ? 'Your neighborhood is visible to your pod; people outside it approach you only if they already know you.'
            : '',
        perms.budget === 'me'
          ? 'Your budget is private, so nobody approaches you with paid offers. Gifts and swaps still come.'
          : '',
        myPosts.length ? `You have ${myPosts.length} open ${myPosts.length === 1 ? 'post' : 'posts'}.` : '',
        `${hiddenFromPlayer(w).postings.length} posts by others are shared only within their own pods, so you cannot see them.`,
      ].filter(Boolean);
      return { text: lines.join('\n\n'), links: [{ label: 'Change who sees what', to: '/you#visibility' }] };
    }
    case 'trust': {
      const t = trustOf(w, me.id);
      const cw = w.commitments.filter(
        (c) => c.personId === me.id && c.status === 'active' && c.unit === 'hours/week',
      );
      return {
        text: [
          `You are ${TRUST_LABEL[t.level].toLowerCase()}: ${t.vouchers.length} ${t.vouchers.length === 1 ? 'vouch' : 'vouches'}, ${t.completed} completed ${t.completed === 1 ? 'exchange' : 'exchanges'}.`,
          t.next ?? 'You are a steward. People ask you to vouch for newcomers.',
          cw.length
            ? `You are on ${cw.length} ${cw.length === 1 ? 'crew' : 'crews'}. After two weeks, each co-worker has a ${pct(A.vouchChance)} weekly chance of vouching for you.`
            : 'Joining a crew is the quickest way: after two weeks working together, people start vouching.',
          'Trust matters for housing, care and bodywork, which need both people to be trusted (or known and in the same pod), and for pledges over $250.',
        ].join('\n\n'),
        links: [{ label: 'Your trust', to: '/you#trust' }],
      };
    }
    case 'my-week': {
      const commits = w.commitments.filter((c) => c.personId === me.id && c.status === 'active');
      const events = w.events.filter((e) => e.attendees.includes(me.id) && e.week >= w.week);
      const ags = w.agreements.filter(
        (a) => a.status === 'agreed' && (a.providerId === me.id || a.receiverId === me.id),
      );
      const parts: string[] = [];
      if (commits.length)
        parts.push(
          `Crews: ${commits
            .map((c) => {
              const pj = w.projects.find((x) => x.id === c.projectId)!;
              return `${c.amount} h at ${pj.name} (${pj.schedule.map((s) => SCHEDULE_LABEL[s].toLowerCase()).join(' or ')})`;
            })
            .join('; ')}.`,
        );
      if (ags.length)
        parts.push(
          `Exchanges happening this week: ${ags.map((a) => (a.providerId === me.id ? `you help ${personName(w, a.receiverId)}` : `${personName(w, a.providerId)} helps you`)).join('; ')}.`,
        );
      if (events.length)
        parts.push(
          `Gatherings: ${events.map((e) => `${e.name}, ${e.week === w.week ? 'this week' : `week ${e.week + 1}`}`).join('; ')}.`,
        );
      parts.push(
        `You told me you are free ${me.schedule.map((s) => SCHEDULE_LABEL[s].toLowerCase()).join(' and ')}. ${free} of your hours are still open.`,
      );
      return { text: parts.join('\n\n') };
    }
    case 'hood-needs': {
      const hoodId = ctx.hoodId ?? me.neighborhoodId;
      const hood = w.neighborhoods.find((n) => n.id === hoodId)!;
      const ind = hoodIndicators(w, hoodId);
      const keys = ['food', 'housing', 'repair', 'care'] as const;
      const weakest = [...keys].sort((a, b) => ind[a] - ind[b])[0];
      const needs = w.postings.filter(
        (x) => x.kind === 'need' && x.status === 'open' && x.neighborhoodId === hoodId,
      );
      const cats = Object.entries(
        needs.reduce<Record<string, number>>(
          (acc, n) => ((acc[n.category] = (acc[n.category] ?? 0) + 1), acc),
          {},
        ),
      )
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);
      return {
        text: [
          `${hood.name}: ${INDICATOR_LABEL[weakest].toLowerCase()} is weakest at ${pct(ind[weakest])}. ${pct(ind.participation)} of people take part in something; trust averages ${pct(ind.trust)}.`,
          cats.length
            ? `Open needs here: ${cats.map(([c, n]) => `${CATEGORY_LABEL[c as keyof typeof CATEGORY_LABEL].toLowerCase()} (${n})`).join(', ')}.`
            : 'No open needs posted here right now.',
        ].join('\n\n'),
        links: [{ label: `${hood.name} on the map`, to: `/portland?hood=${hoodId}` }],
      };
    }
    case 'my-impact': {
      const c = circulation(w, me.id);
      const pjs = w.projects.filter((x) =>
        w.commitments.some((cm) => cm.personId === me.id && cm.projectId === x.id),
      );
      const effects = activeEffects(w).filter((e) => pjs.some((x) => x.id === e.sourceId));
      return {
        text: [
          `Since week ${w.player!.arrivedWeek + 1}: ${c.yourHours} hours given and an estimated $${c.yourValue.toLocaleString()} put into circulation at the model’s shadow prices.`,
          pjs.length
            ? `You are part of ${pjs.map((x) => x.name).join(', ')}. Between them: ${
                pjs
                  .filter((x) => x.producedTotal > 0)
                  .map((x) => `${x.producedTotal} ${x.operation.unit}`)
                  .join(', ') || 'nothing produced yet'
              }.`
            : 'You have not joined a place yet.',
          effects.length
            ? `Their effects reach further: ${effects.map((e) => e.label.toLowerCase()).join('; ')}.`
            : '',
          'The "if you had only watched" comparison on your home page shows the difference you made.',
        ]
          .filter(Boolean)
          .join('\n\n'),
        links: [{ label: 'The model’s assumptions', to: '/learn/model' }],
      };
    }
    case 'how-matching': {
      return {
        text: 'I score each possible match on five things: fit of skills, items or tags (40%), nearness (25%), schedule (15%), budget (10%) and amount (10%). Every match shows its factors. I only rank what you are allowed to see, and I mark matches that need more trust before you can act on them. For other people, your visibility settings decide whether they can find you at all.',
        links: [{ label: 'How the model works', to: '/learn/model' }],
      };
    }
  }
  return { text: 'Ask me something from the list.' };
}

export function storehouseSummary(w: World): string {
  const s = w.stock[STOREHOUSE_ID] ?? {};
  const top = Object.entries(s)
    .filter(([, q]) => (q ?? 0) > 0)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .slice(0, 4);
  return top.map(([k, q]) => fmtItem(k as keyof typeof ITEMS, Math.floor(q!))).join(', ');
}

export { TRUST_LABEL };
