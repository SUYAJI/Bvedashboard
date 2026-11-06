import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { usePlayer, dispatch } from '../sim/store.ts';
import { circulation } from '../sim/metrics.ts';
import { freeHoursFor } from '../sim/match.ts';
import { SCHEDULE_LABEL, CATEGORY_LABEL } from '../sim/world/portland.ts';
import type { Permissions, Visibility } from '../sim/types.ts';
import { Section, Empty, Stat, hoodName, actorName, money, pct } from '../app/ui.tsx';
import { PostingCard } from '../app/cards.tsx';
import { readiness } from '../sim/engine.ts';

const FIELDS: Array<{ key: keyof Permissions; label: string; what: string }> = [
  { key: 'skills', label: 'Skills and offers', what: 'What you can do. Projects and neighbours match on this.' },
  { key: 'needs', label: 'Needs', what: 'What you are asking for.' },
  { key: 'schedule', label: 'When you are free', what: 'Used to check that times line up.' },
  { key: 'location', label: 'Neighbourhood', what: 'Used for nearness. Never a street address.' },
  { key: 'budget', label: 'Money, roughly', what: 'Only to filter paid offers. Nobody else sees the band.' },
];
const LEVELS: Array<{ v: Visibility; l: string; d: string }> = [
  { v: 'me', l: 'Only me', d: 'Blue uses it for your own matches; nobody else sees it.' },
  { v: 'pod', l: 'My neighbourhood', d: 'Visible to people and projects in your neighbourhood and next door.' },
  { v: 'network', l: 'The whole network', d: 'Visible across Portland.' },
];

export function YouPage() {
  const { world, me, player } = usePlayer();
  if (!me || !player) return <Empty title="You have not arrived yet." to="/arrive" cta="Arrive">Your blueprint lives here once you have.</Empty>;
  const circ = circulation(world, me.id);
  const mine = world.postings.filter((p) => p.ownerId === me.id);
  const commits = world.commitments.filter((c) => c.personId === me.id);
  const ledger = world.ledger.filter((x) => x.fromId === me.id || x.toId === me.id).slice(0, 12);
  const events = world.events.filter((e) => e.attendees.includes(me.id));
  return (
    <div className="max-w-[860px]">
      <div className="font-display text-[0.95rem] text-ink-2">Your blueprint</div>
      <h1>{me.name}</h1>
      <p className="mt-1 text-[1.05rem] text-ink-2">
        {hoodName(world, me.neighborhoodId)}. Free {me.schedule.map((s) => SCHEDULE_LABEL[s].toLowerCase()).join(' and ')}, about {me.hoursPerWeek} hours a week.
        {player.archetype ? ` Blueprint role: ${player.archetype}.` : ''}
      </p>
      <div className="mt-5 flex flex-wrap gap-8">
        <Stat value={freeHoursFor(world, me.id)} label="hours free this week" />
        <Stat value={circ.yourHours} label="hours given so far" />
        <Stat value={money(circ.yourValue)} label="value you put in motion" hint="model estimate" />
        <Stat value={world.week - player.arrivedWeek + 1} label={world.week - player.arrivedWeek === 0 ? 'week here' : 'weeks here'} />
      </div>

      <Section title="What you listed">
        <div className="panel p-5">
          <div className="flex flex-wrap gap-1.5">{me.skills.map((s) => (<span key={s} className="chip-gold">{s}</span>))}</div>
          <div className="mt-2 flex flex-wrap gap-1.5">{me.interests.map((c) => (<span key={c} className="chip-blue">{CATEGORY_LABEL[c]}</span>))}</div>
          {!player.archetype && (
            <p className="mt-3 text-[0.95rem] text-ink-2">
              Blueprint, in the 2018 brief, meant a private, encrypted profile that you control. Here it is this page, plus who may see each part of it below. <Link to="/learn" className="underline">The gifts exercise</Link> adds a role name if you want one.
            </p>
          )}
        </div>
      </Section>

      <Section title="Who can see what">
        <p className="-mt-1 mb-3 max-w-[62ch] text-[0.98rem] text-ink-2">Each part of your blueprint has its own setting. Blue only ever uses a part for other people&rsquo;s matches at the level you set here. In this prototype the settings are recorded and honoured by the interface; there is no server behind it yet.</p>
        <ul className="panel divide-y divide-rule">
          {FIELDS.map((f) => (
            <li key={f.key} className="grid gap-2 p-4 sm:grid-cols-[1fr_auto] sm:items-center">
              <div>
                <div className="font-display font-semibold">{f.label}</div>
                <div className="text-[0.92rem] text-ink-2">{f.what}</div>
              </div>
              <div className="flex gap-1" role="radiogroup" aria-label={`Visibility of ${f.label}`}>
                {LEVELS.map((l) => (
                  <button key={l.v} role="radio" aria-checked={player.permissions[f.key] === l.v} className="pick" aria-pressed={player.permissions[f.key] === l.v} title={l.d} onClick={() => dispatch({ type: 'set-permission', field: f.key, level: l.v })}>{l.l}</button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Your commitments">
        {commits.length ? (
          <ul className="panel divide-y divide-rule">
            {commits.map((c) => {
              const pj = world.projects.find((p) => p.id === c.projectId)!;
              const req = pj.requirements.find((r) => r.id === c.requirementId)!;
              return (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <Link to={`/projects/${pj.id}`} className="font-display font-semibold hover:underline">{pj.name}</Link>
                    <div className="text-[0.92rem] text-ink-2">{c.amount} {c.unit}, {req.label.toLowerCase()}. Since week {c.week + 1}. Project at {pct(readiness(pj))}.</div>
                  </div>
                  {c.status === 'active' && pj.stage !== 'delivered' ? (
                    <button className="btn-quiet" onClick={() => dispatch({ type: 'withdraw', commitmentId: c.id }) && toast(`Withdrew from ${pj.name}`)}>Withdraw</button>
                  ) : (
                    <span className="chip-grey">Done</span>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty title="No commitments yet." to="/" cta="See where you fit" />
        )}
      </Section>

      <Section title="Your offers and needs" aside={<Link to="/exchange?new=need" className="btn-quiet">Post something</Link>}>
        {mine.length ? <div className="grid gap-3 md:grid-cols-2">{mine.map((p) => (<PostingCard key={p.id} world={world} posting={p} compact />))}</div> : <Empty title="Nothing posted yet." to="/exchange?new=need" cta="Post a need">The network works both ways.</Empty>}
      </Section>

      {events.length > 0 && (
        <Section title="Gatherings">
          <ul className="panel divide-y divide-rule">
            {events.map((e) => (<li key={e.id} className="px-4 py-3"><span className="font-display font-medium">{e.name}</span> <span className="text-ink-2">{e.week < world.week ? `went, week ${e.week + 1}` : e.week === world.week ? 'this week' : `week ${e.week + 1}`}</span></li>))}
          </ul>
        </Section>
      )}

      <Section title="Your ledger">
        {ledger.length ? (
          <ul className="panel divide-y divide-rule text-[0.95rem]">
            {ledger.map((x) => (
              <li key={x.id} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-2.5">
                <span><span className="text-ink-3">W{x.week + 1}</span> {x.fromId === me.id ? `To ${actorName(world, x.toId)}` : `From ${actorName(world, x.fromId)}`}: {x.note}</span>
                <span className="num">{money(x.estValue)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink-2">Empty until you commit, pledge or agree an exchange.</p>
        )}
      </Section>

      <p className="mt-10 text-[0.92rem] text-ink-3">To leave this world and start again, use the <Link to="/learn/model" className="underline">model page</Link>.</p>
    </div>
  );
}
