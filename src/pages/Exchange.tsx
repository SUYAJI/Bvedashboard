import { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { usePlayer, dispatch } from '../sim/store.ts';
import { matchesFor, scorePostings, stockOf } from '../sim/match.ts';
import { canSeePosting, hiddenFromPlayer, VIS_LABEL } from '../sim/visibility.ts';
import { CATEGORY_LABEL, SCHEDULE_LABEL, SKILL_GROUPS, INTEREST_OPTIONS } from '../sim/world/portland.ts';
import { ITEMS, ITEM_KEYS, fmtItem } from '../sim/items.ts';
import type { Category, PostingKind, ResourceKind, Schedule, Unit, ItemKey, World } from '../sim/types.ts';
import { PostingCard, ProposalCard } from '../app/cards.tsx';
import { Section, Empty, actorName } from '../app/ui.tsx';

const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export function ExchangePage() {
  const { world, me, player } = usePlayer();
  const [params, setParams] = useSearchParams();
  const kind = (params.get('kind') as 'all' | PostingKind) || 'all';
  const cat = (params.get('cat') as Category | 'all') || 'all';
  const hood = params.get('hood') || 'all';
  const creating = params.get('new') as PostingKind | null;
  const setP = (k: string, v: string) =>
    setParams((p) => {
      if (v === 'all' || !v) p.delete(k);
      else p.set(k, v);
      return p;
    });
  const myMatches = useMemo(() => (me ? matchesFor(world, me.id) : null), [world, me]);
  const inbox = me
    ? world.proposals.filter((p) => p.toId === me.id && p.status === 'pending' && p.kind === 'exchange')
    : [];
  const mine = me ? world.postings.filter((p) => p.ownerId === me.id) : [];
  const agreements = me
    ? world.agreements.filter((a) => a.providerId === me.id || a.receiverId === me.id)
    : [];
  const viewer = me?.id;
  const visible = world.postings.filter(
    (p) =>
      p.status === 'open' &&
      p.ownerId !== viewer &&
      (viewer ? canSeePosting(world, p, viewer) : p.visibility === 'network'),
  );
  const list = visible
    .filter(
      (p) =>
        (kind === 'all' || p.kind === kind) &&
        (cat === 'all' || p.category === cat) &&
        (hood === 'all' || p.neighborhoodId === hood),
    )
    .sort((a, b) => b.createdWeek - a.createdWeek || a.title.localeCompare(b.title));
  const hidden = me
    ? hiddenFromPlayer(world).postings.length
    : world.postings.filter((p) => p.status === 'open' && p.visibility !== 'network').length;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1>Exchange</h1>
          <p className="mt-1 max-w-[62ch] text-ink-2">
            What people have and what they need. Blue ranks only what you are allowed to see, and people can
            only answer you if your settings let them.
          </p>
        </div>
        {me && (
          <div className="flex gap-2">
            <button className="btn-primary" onClick={() => setP('new', 'need')}>
              Ask for something
            </button>
            <button className="btn-secondary" onClick={() => setP('new', 'offer')}>
              Offer something
            </button>
          </div>
        )}
      </div>

      {creating && me && player && <PostForm w={world} kind={creating} onClose={() => setP('new', '')} />}

      {inbox.length > 0 && (
        <Section
          title="Waiting for your answer"
          lead="People who could see your posts and think they fit. Accepting makes it happen; items and rooms move at once, hours happen during the week."
        >
          <div className="space-y-3">
            {inbox.map((pr) => (
              <ProposalCard key={pr.id} world={world} pr={pr} />
            ))}
          </div>
        </Section>
      )}

      {me && myMatches && (myMatches.forMyNeeds.length > 0 || myMatches.forMyOffers.length > 0) && (
        <Section
          title="Pairings for you"
          lead={
            myMatches.hiddenCount
              ? `${myMatches.hiddenCount} more ${myMatches.hiddenCount === 1 ? 'pairing exists' : 'pairings exist'} with posts shared only inside other pods. Raising your need at a listening session reaches everyone in the room.`
              : undefined
          }
        >
          <div className="grid gap-3 md:grid-cols-2">
            {[...myMatches.forMyNeeds, ...myMatches.forMyOffers].slice(0, 6).map((x) => {
              const target = world.postings.find((p) => p.id === x.targetId)!;
              const isOffer = target.kind === 'offer';
              return (
                <PostingCard
                  key={x.id}
                  world={world}
                  posting={target}
                  match={x}
                  onAccept={() => {
                    if (
                      dispatch({
                        type: 'exchange',
                        offerId: isOffer ? target.id : x.sourceId!,
                        needId: isOffer ? x.sourceId! : target.id,
                      })
                    )
                      toast('Agreed', {
                        description:
                          target.resource === 'item' || target.resource === 'space'
                            ? 'Done. It is in your ledger.'
                            : 'It happens this week. Advance a week to complete it.',
                      });
                  }}
                />
              );
            })}
          </div>
        </Section>
      )}

      {me && (mine.length > 0 || agreements.length > 0) && (
        <Section
          title="Yours"
          lead={
            player
              ? `Your needs are visible to ${VIS_LABEL[player.permissions.needs].toLowerCase()}; your offers to ${VIS_LABEL[player.permissions.skills].toLowerCase()}.`
              : undefined
          }
          aside={
            <Link to="/you#visibility" className="btn-quiet">
              Change who sees what
            </Link>
          }
        >
          {mine.length > 0 && (
            <div className="grid gap-3 md:grid-cols-2">
              {mine.map((p) => (
                <div key={p.id} className="relative [&>article]:pb-11">
                  <PostingCard world={world} posting={p} compact showOwner={false} />
                  {p.status === 'open' && (
                    <button
                      className="btn-quiet absolute bottom-2 right-2"
                      onClick={() =>
                        dispatch({ type: 'withdraw-posting', postingId: p.id }) && toast('Withdrawn')
                      }
                    >
                      Withdraw
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          {agreements.length > 0 && (
            <ul className="mt-5 divide-y divide-rule">
              {agreements
                .slice()
                .reverse()
                .map((a) => {
                  const offer = world.postings.find((p) => p.id === a.offerId);
                  const giving = a.providerId === me!.id;
                  return (
                    <li
                      key={a.id}
                      className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-[0.95rem]"
                    >
                      <span>
                        {giving
                          ? `You to ${actorName(world, a.receiverId)}`
                          : `${actorName(world, a.providerId)} to you`}
                        : {offer?.title.toLowerCase() ?? 'an exchange'}
                        {a.item ? `, ${fmtItem(a.item, a.quantity)}` : ''}
                      </span>
                      <span
                        className={
                          a.status === 'completed'
                            ? 'chip-moss'
                            : a.status === 'agreed'
                              ? 'chip-gold'
                              : 'chip-grey'
                        }
                      >
                        {a.status === 'completed'
                          ? `Done, week ${a.dueWeek + 1}`
                          : a.status === 'agreed'
                            ? 'This week'
                            : 'Canceled'}
                      </span>
                    </li>
                  );
                })}
            </ul>
          )}
        </Section>
      )}

      <Section
        title="Everything you can see"
        aside={
          <div className="flex flex-wrap gap-2">
            <select
              className="field w-auto py-1.5"
              value={kind}
              onChange={(e) => setP('kind', e.target.value)}
              aria-label="Kind"
            >
              <option value="all">Has and needs</option>
              <option value="offer">Has</option>
              <option value="need">Needs</option>
            </select>
            <select
              className="field w-auto py-1.5"
              value={cat}
              onChange={(e) => setP('cat', e.target.value)}
              aria-label="Category"
            >
              <option value="all">All kinds</option>
              {INTEREST_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABEL[c]}
                </option>
              ))}
            </select>
            <select
              className="field w-auto py-1.5"
              value={hood}
              onChange={(e) => setP('hood', e.target.value)}
              aria-label="Neighborhood"
            >
              <option value="all">All of Portland</option>
              {world.neighborhoods.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </div>
        }
        lead={
          hidden
            ? `${hidden} more ${hidden === 1 ? 'post is' : 'posts are'} shared only inside ${hidden === 1 ? 'its' : 'their'} own ${hidden === 1 ? 'pod' : 'pods'}, so ${hidden === 1 ? 'it does' : 'they do'} not appear here.`
            : undefined
        }
      >
        {list.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {list.map((p) => {
              let action: (() => void) | undefined;
              let match;
              if (me) {
                for (const q of world.postings.filter(
                  (x) => x.ownerId === me.id && x.status === 'open' && x.kind !== p.kind,
                )) {
                  const m = p.kind === 'offer' ? scorePostings(world, p, q) : scorePostings(world, q, p);
                  if (m && (!match || m.score > match.score)) {
                    match = m;
                    action = () => {
                      if (
                        dispatch({
                          type: 'exchange',
                          offerId: p.kind === 'offer' ? p.id : q.id,
                          needId: p.kind === 'offer' ? q.id : p.id,
                        })
                      )
                        toast('Agreed', { description: m.summary });
                    };
                  }
                }
              }
              return <PostingCard key={p.id} world={world} posting={p} match={match} onAccept={action} />;
            })}
          </div>
        ) : (
          <Empty title="Nothing matches those filters." />
        )}
        {me && (
          <p className="mt-4 text-[0.92rem] text-ink-3">
            To answer a post, post the matching need or offer of your own. Blue pairs them and shows the
            reasons.
          </p>
        )}
      </Section>
      {!me && (
        <p className="mt-6 text-ink-2">
          <Link to="/arrive" className="underline">
            Arrive
          </Link>{' '}
          to post and to answer posts.
        </p>
      )}
    </div>
  );
}

const UNITS: Array<{ v: Unit; l: string }> = [
  { v: 'hours', l: 'hours, one-off' },
  { v: 'hours/week', l: 'hours a week' },
  { v: 'items', l: 'items' },
  { v: 'rooms', l: 'rooms' },
];

function PostForm({ w, kind, onClose }: { w: World; kind: PostingKind; onClose: () => void }) {
  const me = w.player!.personId;
  const perms = w.player!.permissions;
  const held = ITEM_KEYS.filter((k) => stockOf(w, me, k) >= 1);
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [category, setCategory] = useState<Category>('repair');
  const [resource, setResource] = useState<ResourceKind>('skill');
  const [item, setItem] = useState<ItemKey | ''>(held[0] ?? '');
  const [tags, setTags] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(2);
  const [unit, setUnit] = useState<Unit>('hours');
  const [price, setPrice] = useState(0);
  const [schedule, setSchedule] = useState<Schedule[]>([]);
  const allSkills = SKILL_GROUPS.flatMap((g) => g.skills);
  const extraTags = [
    'produce',
    'tools',
    'instruments',
    'plants',
    'room',
    'short-stay',
    'furniture',
    'parts',
    'supplies',
    'massage',
    'wellness',
  ];
  const isItemOffer = kind === 'offer' && resource === 'item';
  const maxQty = isItemOffer && item ? Math.floor(stockOf(w, me, item)) : 99;
  const ok =
    title.trim().length > 2 &&
    (isItemOffer ? !!item && quantity >= 1 && quantity <= maxQty : tags.length > 0 && quantity > 0);
  const vis = kind === 'need' ? perms.needs : perms.skills;
  const submit = () => {
    if (!ok) return;
    const it = isItemOffer ? (item as ItemKey) : undefined;
    const t = it
      ? [
          ...new Set([
            ...tags,
            it,
            ...ITEMS[it].label
              .toLowerCase()
              .split(/\W+/)
              .filter((x) => x.length > 3),
          ]),
        ]
      : tags;
    if (
      dispatch({
        type: 'post',
        kind,
        resource,
        category: it ? ITEMS[it].category : category,
        tags: t,
        title: title.trim(),
        detail: detail.trim(),
        quantity,
        unit: it ? 'items' : unit,
        price,
        item: it,
        schedule: schedule.length ? schedule : undefined,
      })
    ) {
      toast(kind === 'need' ? 'Posted' : 'Offered', {
        description: `Visible to ${VIS_LABEL[vis].toLowerCase()}. Blue is looking for pairings.`,
      });
      onClose();
    }
  };
  return (
    <form
      className="panel mt-6 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="flex items-baseline justify-between">
        <h2>{kind === 'need' ? 'What do you need?' : 'What can you offer?'}</h2>
        <button type="button" className="btn-quiet" onClick={onClose}>
          Cancel
        </button>
      </div>
      <p className="mt-1 text-[0.92rem] text-ink-2">
        Visible to {VIS_LABEL[vis].toLowerCase()}.{' '}
        <Link to="/you#visibility" className="underline">
          Change
        </Link>
      </p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="md:col-span-2">
          <span className="text-[0.95rem] text-ink-2">In a sentence</span>
          <input
            className="field mt-1"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={kind === 'need' ? 'Help rebuilding a back porch' : 'Weekend carpentry'}
            required
          />
        </label>
        <label>
          <span className="text-[0.95rem] text-ink-2">Kind of thing</span>
          <select
            className="field mt-1"
            value={resource}
            onChange={(e) => {
              const r = e.target.value as ResourceKind;
              setResource(r);
              setUnit(r === 'item' ? 'items' : r === 'space' ? 'rooms' : 'hours');
            }}
          >
            <option value="skill">A skill or service</option>
            <option value="time">Time and hands</option>
            <option value="item">Things</option>
            <option value="space">A room or space</option>
          </select>
        </label>
        {isItemOffer ? (
          <label>
            <span className="text-[0.95rem] text-ink-2">From what you hold</span>
            {held.length ? (
              <select
                className="field mt-1"
                value={item}
                onChange={(e) => setItem(e.target.value as ItemKey)}
              >
                {held.map((k) => (
                  <option key={k} value={k}>
                    {ITEMS[k].label} (you hold {Math.floor(stockOf(w, me, k))})
                  </option>
                ))}
              </select>
            ) : (
              <p className="mt-2 text-[0.92rem] text-ink-3">
                You hold nothing to offer. Your holdings are on your page.
              </p>
            )}
          </label>
        ) : (
          <label>
            <span className="text-[0.95rem] text-ink-2">Category</span>
            <select
              className="field mt-1"
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
            >
              {INTEREST_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABEL[c]}
                </option>
              ))}
            </select>
          </label>
        )}
        {!isItemOffer && (
          <div className="md:col-span-2">
            <span className="text-[0.95rem] text-ink-2">What Blue should match on</span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {[...allSkills, ...extraTags].map((t) => (
                <button
                  type="button"
                  key={t}
                  className="pick"
                  aria-pressed={tags.includes(t)}
                  onClick={() => setTags(toggle(tags, t))}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        )}
        <label>
          <span className="text-[0.95rem] text-ink-2">How much</span>
          <div className="mt-1 flex gap-2">
            <input
              type="number"
              min={1}
              max={maxQty}
              className="field w-24"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
            />
            {isItemOffer ? (
              <span className="self-center text-ink-2">{item ? ITEMS[item].unit : ''}</span>
            ) : (
              <select className="field" value={unit} onChange={(e) => setUnit(e.target.value as Unit)}>
                {UNITS.map((u) => (
                  <option key={u.v} value={u.v}>
                    {u.l}
                  </option>
                ))}
              </select>
            )}
          </div>
        </label>
        <label>
          <span className="text-[0.95rem] text-ink-2">
            {kind === 'need' ? 'Most you would pay, if anything' : 'Asking price, 0 for a gift or swap'}
          </span>
          <input
            type="number"
            min={0}
            className="field mt-1 w-32"
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
          />
          {kind === 'need' && (
            <span className="mt-1 block text-[0.85rem] text-ink-3">
              Sellers only approach you if their price fits this.
            </span>
          )}
        </label>
        <label className="md:col-span-2">
          <span className="text-[0.95rem] text-ink-2">A little more, if it helps</span>
          <textarea
            className="field mt-1"
            rows={2}
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
          />
        </label>
        <div className="md:col-span-2">
          <span className="text-[0.95rem] text-ink-2">When (your usual times otherwise)</span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {(Object.keys(SCHEDULE_LABEL) as Schedule[]).map((s) => (
              <button
                type="button"
                key={s}
                className="pick"
                aria-pressed={schedule.includes(s)}
                onClick={() => setSchedule(toggle(schedule, s))}
              >
                {SCHEDULE_LABEL[s]}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-5 flex items-center gap-3">
        <button type="submit" className="btn-primary" disabled={!ok}>
          {kind === 'need' ? 'Post it' : 'Offer it'}
        </button>
        {!ok && (
          <span className="text-[0.9rem] text-ink-3">
            {isItemOffer ? 'A title and something you hold.' : 'A title and at least one thing to match on.'}
          </span>
        )}
      </div>
    </form>
  );
}
