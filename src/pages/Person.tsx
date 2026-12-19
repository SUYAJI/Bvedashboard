import { Link, useParams, Navigate } from 'react-router-dom';
import { toast } from 'sonner';
import { usePlayer, dispatch } from '../sim/store.ts';
import { trustOf, coworkers } from '../sim/trust.ts';
import { canSeePosting } from '../sim/visibility.ts';
import { CATEGORY_LABEL, SCHEDULE_LABEL } from '../sim/world/portland.ts';
import { Avatar, TrustBadge, hoodName, actorName, AvatarStack, Empty, Section } from '../app/ui.tsx';
import { PostingCard } from '../app/cards.tsx';

export function PersonPage() {
  const { id } = useParams();
  const { world, me } = usePlayer();
  const person = world.people.find((p) => p.id === id);
  if (!person) return <Empty title="Nobody by that id." to="/portland" cta="Portland" />;
  if (me && person.id === me.id) return <Navigate to="/you" replace />;
  const t = trustOf(world, person.id);
  const pod = world.pods.find((p) => p.id === person.podId)!;
  const samePod = me ? me.podId === person.podId : false;
  const showSkills = person.sharing === 'network' || (person.sharing === 'pod' && samePod);
  const posts = world.postings.filter(
    (p) => p.ownerId === person.id && (p.status === 'open' || p.status === 'agreed'),
  );
  const visiblePosts = me
    ? posts.filter((p) => canSeePosting(world, p, me.id))
    : posts.filter((p) => p.visibility === 'network');
  const places = [
    ...new Set(
      world.commitments
        .filter((c) => c.personId === person.id && c.status === 'active')
        .map((c) => c.projectId),
    ),
  ].map((pid) => world.projects.find((p) => p.id === pid)!);
  const home = person.housedAt ? world.projects.find((p) => p.id === person.housedAt) : undefined;
  const cw = me ? coworkers(world, me.id) : [];
  const worked = cw.includes(person.id);
  const iVouched = me ? world.vouches.some((v) => v.fromId === me.id && v.toId === person.id) : false;
  const theyVouched = me ? world.vouches.some((v) => v.fromId === person.id && v.toId === me.id) : false;
  return (
    <div className="max-w-[860px]">
      <div className="flex items-start gap-4">
        <Avatar w={world} id={person.id} size={64} link={false} />
        <div className="min-w-0">
          <h1>{person.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-ink-2">
            <TrustBadge level={t.level} />
            <span>
              {hoodName(world, person.neighborhoodId)},{' '}
              <Link
                to={`/portland?hood=${person.neighborhoodId}`}
                className="underline-offset-4 hover:underline"
              >
                {pod.name}
              </Link>
            </span>
            {pod.stewardId === person.id && <span className="chip-moss">Pod steward</span>}
          </div>
          <p className="mt-2 max-w-[60ch] text-[1.05rem]">{person.bio}</p>
          <p className="mt-1 text-[0.85rem] text-ink-3">An invented neighbor in the simulation.</p>
        </div>
      </div>

      {me && (worked || theyVouched) && (
        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-[var(--radius-obj)] bg-blue-tint/50 px-4 py-3">
          <span className="text-[0.98rem]">
            {worked ? `You have worked alongside ${person.name.split(' ')[0]}.` : ''}{' '}
            {theyVouched ? `${person.name.split(' ')[0]} vouched for you.` : ''}
          </span>
          {worked && !iVouched && (
            <button
              className="btn-primary ml-auto"
              onClick={() =>
                dispatch({ type: 'vouch', personId: person.id }) && toast(`You vouched for ${person.name}`)
              }
            >
              Vouch for {person.name.split(' ')[0]}
            </button>
          )}
          {iVouched && <span className="chip-moss ml-auto">You vouched</span>}
        </div>
      )}

      <Section title="What they bring">
        {showSkills ? (
          <div>
            <div className="flex flex-wrap gap-1.5">
              {person.skills.map((s) => (
                <span key={s} className="chip-gold">
                  {s}
                </span>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {person.interests.map((c) => (
                <span key={c} className="chip-blue">
                  {CATEGORY_LABEL[c as keyof typeof CATEGORY_LABEL] ?? c}
                </span>
              ))}
            </div>
            <p className="mt-2 text-[0.92rem] text-ink-2">
              Free {person.schedule.map((s) => SCHEDULE_LABEL[s].toLowerCase()).join(' and ')}.
            </p>
          </div>
        ) : (
          <p className="text-ink-2">
            {person.name.split(' ')[0]} shares skills only with the {pod.name}.
          </p>
        )}
      </Section>

      <Section title="Has and needs">
        {visiblePosts.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {visiblePosts.map((p) => (
              <PostingCard key={p.id} world={world} posting={p} compact showOwner={false} />
            ))}
          </div>
        ) : (
          <p className="text-ink-2">Nothing you can see.</p>
        )}
        {posts.length > visiblePosts.length && (
          <p className="mt-2 text-[0.9rem] text-ink-3">
            {posts.length - visiblePosts.length} more shared only with their pod.
          </p>
        )}
      </Section>

      {(places.length > 0 || home) && (
        <Section title="Where they are">
          <ul className="space-y-1.5">
            {home && (
              <li>
                Lives at{' '}
                <Link to={`/places/${home.spaceId}`} className="underline-offset-4 hover:underline">
                  {home.name}
                </Link>
              </li>
            )}
            {places.map((p) => (
              <li key={p.id}>
                On the crew at{' '}
                <Link to={`/places/${p.spaceId}`} className="underline-offset-4 hover:underline">
                  {p.name}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Who vouches for them">
        {t.vouchers.length ? (
          <div className="flex flex-wrap items-center gap-3">
            <AvatarStack w={world} ids={t.vouchers} max={10} size={28} />
            <span className="text-ink-2">
              {t.vouchers.length} {t.vouchers.length === 1 ? 'person' : 'people'}, {t.completed} completed{' '}
              {t.completed === 1 ? 'exchange' : 'exchanges'}
            </span>
          </div>
        ) : (
          <p className="text-ink-2">Nobody yet. {person.name.split(' ')[0]} is new to the network.</p>
        )}
      </Section>
      <p className="mt-10 text-[0.9rem] text-ink-3">
        Their view of you depends on your settings.{' '}
        <Link to="/you#visibility" className="underline">
          Who sees what
        </Link>
        {actorName(world, person.id) ? '' : ''}
      </p>
    </div>
  );
}
