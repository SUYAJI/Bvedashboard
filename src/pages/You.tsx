import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { usePlayer, dispatch } from '../sim/store.ts';
import { circulation } from '../sim/metrics.ts';
import { freeHoursFor, totalHoursFor, stockOf, scorePostings } from '../sim/match.ts';
import { trustOf, coworkers } from '../sim/trust.ts';
import { canReachPlayer, VIS_LABEL } from '../sim/visibility.ts';
import { TRUST_RULES, GATED_CATEGORIES } from '../sim/assumptions.ts';
import { SCHEDULE_LABEL, CATEGORY_LABEL, STOREHOUSE_ID } from '../sim/world/portland.ts';
import { ITEMS, ITEM_KEYS, fmtItem } from '../sim/items.ts';
import type { Permissions, Visibility, World } from '../sim/types.ts';
import {
  Section,
  Empty,
  Stat,
  hoodName,
  actorName,
  money,
  Avatar,
  TrustBadge,
  AvatarStack,
} from '../app/ui.tsx';
import { Glyph } from '../app/econ-ui.tsx';
import { bal } from '../sim/accounts.ts';
import { blueprintOf, exportBlueprint, nudgesOf } from '../app/blueprint.ts';
import { DnaCard } from '../app/Dna.tsx';
import { readProgress } from '../app/progress.ts';

const FIELDS: Array<{ key: keyof Permissions; label: string; effect: Record<Visibility, string> }> = [
  {
    key: 'needs',
    label: 'Your needs',
    effect: {
      me: 'Nobody can answer them. Blue still shows you offers; you make the first move.',
      pod: 'Only your pod can answer, unless you raise a need at a listening session.',
      network: 'Anyone in the network can answer.',
    },
  },
  {
    key: 'skills',
    label: 'Your skills and offers',
    effect: {
      me: 'No project can invite you, and nobody can ask for what you offer.',
      pod: 'Only projects and people in your own neighborhood can invite you or ask.',
      network: 'Any project whose needs fit can invite you.',
    },
  },
  {
    key: 'location',
    label: 'Your neighborhood',
    effect: {
      me: 'Only people you have already worked or exchanged with will approach you.',
      pod: 'People outside your pod approach you only if they already know you.',
      network: 'Anyone who can see a post can tell where you are and approach you.',
    },
  },
  {
    key: 'schedule',
    label: 'When you are free',
    effect: {
      me: 'People cannot check timing, so they are less likely to propose. Blue still uses it for you.',
      pod: 'Your pod can check timing before proposing.',
      network: 'Anyone can check timing before proposing.',
    },
  },
  {
    key: 'budget',
    label: 'Money, roughly',
    effect: {
      me: 'Sellers only approach you if their price fits the budget on a post. Gifts and swaps still come.',
      pod: 'Pod members with paid offers can approach you if your budget band fits.',
      network: 'Anyone with a paid offer that fits your budget band can approach you.',
    },
  },
];

function reachCounts(w: World) {
  const me = w.player!.personId;
  const out: { needs: { can: number; could: number } } = { needs: { can: 0, could: 0 } };
  const posts = w.postings.filter((p) => p.ownerId === me && p.kind === 'need' && p.status === 'open');
  const can = new Set<string>();
  const could = new Set<string>();
  for (const post of posts) {
    for (const q of w.postings) {
      if (q.kind !== 'offer' || q.status !== 'open' || q.ownerType !== 'person' || q.ownerId === me) continue;
      const m = scorePostings(w, q, post);
      if (!m || m.score < 0.5) continue;
      could.add(q.ownerId);
      if (canReachPlayer(w, post, q.ownerId).ok) can.add(q.ownerId);
    }
  }
  out.needs = { can: can.size, could: could.size };
  return out;
}

function download(world: World, bp: NonNullable<ReturnType<typeof blueprintOf>>) {
  const blob = new Blob([JSON.stringify(exportBlueprint(world, bp), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'blueprint-dna.json';
  a.click();
  URL.revokeObjectURL(a.href);
  toast('Exported', { description: 'blueprint-dna.json holds your whole profile.' });
}

export function YouPage() {
  const { world, me, player } = usePlayer();
  if (!me || !player)
    return (
      <Empty title="You have no Blueprint DNA yet." to="/arrive" cta="Make my Blueprint DNA">
        Eight short cards with Blue. It is stored in this browser and exports as a file.
      </Empty>
    );
  const circ = circulation(world, me.id);
  const t = trustOf(world, me.id);
  const cw = coworkers(world, me.id);
  const commits = world.commitments.filter((c) => c.personId === me.id);
  const ledger = world.ledger
    .filter((x) => (x.fromId === me.id || x.toId === me.id) && x.kind !== 'harvest')
    .slice(0, 14);
  const holdings = ITEM_KEYS.filter((k) => stockOf(world, me.id, k) >= 1);
  const reach = reachCounts(world);
  const pod = world.pods.find((p) => p.id === me.podId)!;
  const home = me.housedAt ? world.projects.find((p) => p.id === me.housedAt) : undefined;
  const bp = blueprintOf(world, nudgesOf(readProgress()));

  return (
    <div className="max-w-[900px]">
      <div className="max-w-[560px]">
        {bp && (
          <DnaCard
            bp={bp}
            footer={
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="btn-secondary" onClick={() => download(world, bp)}>
                  Export as a file
                </button>
                <Link to="/match" className="btn-quiet">
                  See Blue&rsquo;s matches
                </Link>
              </div>
            }
          />
        )}
        <p className="mt-4 text-[0.95rem] text-ink-2">
          {hoodName(world, me.neighborhoodId)}, {pod.name}.
          {player.archetype && !bp?.roles.includes(player.archetype as never)
            ? ` From the gifts game: ${player.archetype}.`
            : ''}
          {home ? ` You live at ${home.name}.` : ''} This profile is stored in this browser. The file you
          export is the whole of it.
        </p>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-4">
        <Stat
          value={`${freeHoursFor(world, me.id)} of ${totalHoursFor(world, me.id)}`}
          label="hours free this week"
          hint={
            totalHoursFor(world, me.id) > me.hoursPerWeek
              ? 'includes hours freed by the childcare co-op'
              : undefined
          }
        />
        <Stat value={circ.yourHours} label="hours given" />
        <Stat
          value={money(circ.yourValue)}
          label="value you put in motion"
          hint="estimate at shadow prices"
        />
        <Stat value={<TrustBadge level={t.level} />} label="trust" />
      </div>

      <Section title="Your accounts" lead="Kept separately, never converted into one another. All simulated.">
        <div className="grid gap-3 sm:grid-cols-3">
          <Link to="/economy/credits" className="obj p-4 hover:border-ink/40">
            <div className="flex items-center gap-2 font-display text-ink-2">
              <Glyph cat="credits" /> Community Credits
            </div>
            <div className="num mt-1 text-[1.5rem] font-semibold">
              {Math.round(bal(world, 'credits', me.id))}
            </div>
            <div className="text-[0.86rem] text-ink-3">
              earned an hour at a time; usable for help and extras
            </div>
          </Link>
          <Link to="/economy/fund" className="obj p-4 hover:border-ink/40">
            <div className="flex items-center gap-2 font-display text-ink-2">
              <Glyph cat="money" /> Fund dues
            </div>
            <div className="num mt-1 text-[1.5rem] font-semibold">
              {money(me.dues)} <span className="text-[0.9rem] font-normal text-ink-3">a week</span>
            </div>
            <div className="text-[0.86rem] text-ink-3">
              {money(
                world.journal
                  .filter((e) => e.by === me.id && e.cat === 'money')
                  .reduce((s2, e) => s2 + e.amount, 0),
              )}{' '}
              put in over the last 13 weeks, dues, pledges and contributions
            </div>
          </Link>
          <div className="obj p-4">
            <div className="flex items-center gap-2 font-display text-ink-2">
              <Glyph cat="hours" /> Hours
            </div>
            <div className="num mt-1 text-[1.5rem] font-semibold">{circ.yourHours}</div>
            <div className="text-[0.86rem] text-ink-3">given at places and to neighbors so far</div>
          </div>
        </div>
      </Section>

      <Section title="What you listed">
        <div className="flex flex-wrap gap-1.5">
          {me.skills.map((s) => (
            <span key={s} className="chip-gold">
              {s}
            </span>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {me.interests.map((c) => (
            <span key={c} className="chip-blue">
              {CATEGORY_LABEL[c as keyof typeof CATEGORY_LABEL] ?? c}
            </span>
          ))}
        </div>
        {!player.archetype && (
          <p className="mt-3 text-[0.92rem] text-ink-2">
            In the 2018 brief, Blueprint DNA meant a private profile you control. Here it is this page, and
            the settings below decide who sees each part.{' '}
            <Link to="/learn" className="underline">
              The gifts exercise
            </Link>{' '}
            adds a role name if you want one.
          </p>
        )}
      </Section>

      <Section
        title="What you hold"
        lead="Things you could share. Give them to a place, offer them on the exchange, or bring them to the Storehouse where any project can draw on them. Produce spoils by a quarter each week it sits."
      >
        {holdings.length ? (
          <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
            {holdings.map((k) => (
              <li key={k} className="flex items-center justify-between gap-3 border-b border-rule py-2">
                <span>
                  {ITEMS[k].label}:{' '}
                  <span className="num font-semibold">{Math.floor(stockOf(world, me.id, k))}</span>{' '}
                  {ITEMS[k].unit}
                </span>
                <button
                  className="btn-quiet"
                  onClick={() =>
                    dispatch({
                      type: 'deposit',
                      item: k,
                      qty: Math.floor(stockOf(world, me.id, k)),
                      toId: STOREHOUSE_ID,
                    }) &&
                    toast(`Brought ${fmtItem(k, Math.floor(stockOf(world, me.id, k)))} to the Storehouse`)
                  }
                >
                  To the Storehouse
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink-2">Nothing at the moment.</p>
        )}
        {world.producers.some((p) => p.ownerId === me.id) && (
          <p className="mt-2 text-[0.92rem] text-ink-2">Your garden adds 3 boxes of produce a week.</p>
        )}
      </Section>

      <Section
        id="visibility"
        title="Who sees what"
        lead="These settings are rules, not labels. Matching, proposals and invitations follow them."
      >
        {reach.needs.could > 0 && (
          <p className="mb-4 rounded-[var(--radius-obj)] bg-blue-tint/50 px-4 py-3 text-[0.98rem]">
            Right now {reach.needs.can} of the {reach.needs.could}{' '}
            {reach.needs.could === 1 ? 'person' : 'people'} whose offers fit your open needs can reach you.
          </p>
        )}
        <ul className="divide-y divide-rule">
          {FIELDS.map((f) => {
            const level = player.permissions[f.key];
            return (
              <li key={f.key} className="grid gap-3 py-4 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <div className="font-display font-semibold">{f.label}</div>
                  <div className="text-[0.92rem] text-ink-2">{f.effect[level]}</div>
                </div>
                <div
                  className="flex gap-1"
                  role="radiogroup"
                  aria-label={`Who sees ${f.label.toLowerCase()}`}
                >
                  {(['me', 'pod', 'network'] as Visibility[]).map((v) => (
                    <button
                      key={v}
                      role="radio"
                      aria-checked={level === v}
                      className="pick"
                      aria-pressed={level === v}
                      onClick={() => dispatch({ type: 'set-permission', field: f.key, level: v })}
                    >
                      {VIS_LABEL[v]}
                    </button>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section
        id="trust"
        title="Trust"
        lead="Earned by being vouched for and by keeping your word. It decides who you can share housing, care and bodywork with, and how much you can pledge."
      >
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <div className="flex items-center gap-3">
              <TrustBadge level={t.level} />
              <span className="text-ink-2">
                {t.vouchers.length} {t.vouchers.length === 1 ? 'vouch' : 'vouches'}, {t.completed} completed{' '}
                {t.completed === 1 ? 'exchange' : 'exchanges'}
              </span>
            </div>
            {t.vouchers.length > 0 && (
              <div className="mt-3">
                <AvatarStack w={world} ids={t.vouchers} max={8} size={28} />
              </div>
            )}
            {t.next && (
              <p className="mt-3 text-[0.98rem]">
                <span className="font-display font-semibold">Next:</span> {t.next}
              </p>
            )}
            <ul className="mt-4 space-y-1 text-[0.9rem] text-ink-2">
              {TRUST_RULES.map((r) => (
                <li key={r.level}>
                  <span className="font-display font-medium text-ink">
                    {r.level[0].toUpperCase() + r.level.slice(1)}:
                  </span>{' '}
                  {r.rule}
                </li>
              ))}
              {Object.values(GATED_CATEGORIES).map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="font-display font-semibold">People you have worked with</div>
            {cw.length ? (
              <ul className="mt-2 divide-y divide-rule">
                {cw.slice(0, 10).map((pid) => {
                  const done = world.vouches.some((v) => v.fromId === me.id && v.toId === pid);
                  return (
                    <li key={pid} className="flex items-center gap-3 py-2">
                      <Avatar w={world} id={pid} size={28} />
                      <Link
                        to={`/people/${pid}`}
                        className="min-w-0 flex-1 truncate underline-offset-4 hover:underline"
                      >
                        {actorName(world, pid)}
                      </Link>
                      {done ? (
                        <span className="chip-moss">Vouched</span>
                      ) : (
                        <button
                          className="btn-quiet"
                          onClick={() =>
                            dispatch({ type: 'vouch', personId: pid }) &&
                            toast(`You vouched for ${actorName(world, pid)}`)
                          }
                        >
                          Vouch
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-1 text-[0.95rem] text-ink-2">
                Nobody yet. Join a crew and you will meet people.
              </p>
            )}
          </div>
        </div>
      </Section>

      <Section title="Your crews and gifts">
        {commits.length ? (
          <ul className="divide-y divide-rule">
            {commits
              .slice()
              .reverse()
              .map((c) => {
                const pj = world.projects.find((p) => p.id === c.projectId)!;
                return (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <Link
                        to={`/places/${pj.spaceId}`}
                        className="font-display font-semibold underline-offset-4 hover:underline"
                      >
                        {pj.name}
                      </Link>
                      <div className="text-[0.92rem] text-ink-2">
                        {c.unit === 'hours/week'
                          ? `${c.amount} ${c.amount === 1 ? 'hour' : 'hours'} a week`
                          : c.item
                            ? fmtItem(c.item, c.amount)
                            : `${c.amount} ${c.unit}`}
                        , since week {c.week + 1}.
                      </div>
                    </div>
                    {c.status === 'active' ? (
                      <button
                        className="btn-quiet"
                        onClick={() =>
                          dispatch({ type: 'withdraw', commitmentId: c.id }) &&
                          toast(`Stepped back from ${pj.name}`)
                        }
                      >
                        Step back
                      </button>
                    ) : (
                      <span className="chip-grey">{c.unit === 'items' ? 'Given' : 'Done'}</span>
                    )}
                  </li>
                );
              })}
          </ul>
        ) : (
          <Empty title="Nothing yet." to="/places" cta="Find a place" />
        )}
      </Section>

      <Section title="Your ledger">
        {ledger.length ? (
          <ul className="divide-y divide-rule text-[0.95rem]">
            {ledger.map((x) => (
              <li key={x.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
                <span>
                  <span className="text-ink-3">W{x.week + 1}</span>{' '}
                  {x.fromId === me.id
                    ? `To ${actorName(world, x.toId)}`
                    : `From ${actorName(world, x.fromId)}`}
                  : {x.note}
                </span>
                <span className="num">{money(x.estValue)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink-2">Empty until you give, pledge or exchange.</p>
        )}
      </Section>
      <p className="mt-10 text-[0.9rem] text-ink-3">
        To leave this world and start again, use the{' '}
        <Link to="/learn/model" className="underline">
          model page
        </Link>
        .
      </p>
    </div>
  );
}
