import { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { usePlayer, dispatch } from '../sim/store.ts';
import { boardMatches, matchesFor, scorePostings } from '../sim/match.ts';
import { CATEGORY_LABEL, SCHEDULE_LABEL, SKILL_GROUPS, INTEREST_OPTIONS } from '../sim/world/portland.ts';
import type { Category, PostingKind, ResourceKind, Schedule, Unit } from '../sim/types.ts';
import { PostingCard } from '../app/cards.tsx';
import { Section, Empty, hoodName } from '../app/ui.tsx';

const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export function ExchangePage() {
  const { world, me } = usePlayer();
  const [params, setParams] = useSearchParams();
  const kind = (params.get('kind') as 'all' | PostingKind) || 'all';
  const cat = (params.get('cat') as Category | 'all') || 'all';
  const hood = params.get('hood') || 'all';
  const creating = params.get('new') as PostingKind | null;
  const setP = (k: string, v: string) => setParams((p) => { if (v === 'all' || !v) p.delete(k); else p.set(k, v); return p; });

  const open = world.postings.filter((p) => p.status === 'open');
  const list = open
    .filter((p) => (kind === 'all' || p.kind === kind) && (cat === 'all' || p.category === cat) && (hood === 'all' || p.neighborhoodId === hood))
    .sort((a, b) => (b.createdWeek - a.createdWeek) || a.title.localeCompare(b.title));
  const mine = me ? world.postings.filter((p) => p.ownerId === me.id) : [];
  const myMatches = useMemo(() => (me ? matchesFor(world, me.id) : null), [world, me]);
  const pairings = useMemo(() => boardMatches(world, 0.55).slice(0, 6), [world]);
  const hoodOptions = world.neighborhoods;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1>The exchange board</h1>
          <p className="mt-1 max-w-[62ch] text-ink-2">What people have and what they need, side by side. Blue scores every pairing and shows its reasons; the people decide.</p>
        </div>
        {me && (
          <div className="flex gap-2">
            <button className="btn-primary" onClick={() => setP('new', 'need')}>Post a need</button>
            <button className="btn-secondary" onClick={() => setP('new', 'offer')}>Post an offer</button>
          </div>
        )}
      </div>

      {creating && me && <PostForm kind={creating} onClose={() => setP('new', '')} />}

      {me && myMatches && (myMatches.forMyNeeds.length > 0 || myMatches.forMyOffers.length > 0) && (
        <Section title="Pairings for you">
          <div className="grid gap-3 md:grid-cols-2">
            {[...myMatches.forMyNeeds, ...myMatches.forMyOffers].slice(0, 6).map((x) => {
              const target = world.postings.find((p) => p.id === x.targetId)!;
              const isOffer = target.kind === 'offer';
              return (
                <PostingCard key={x.id} world={world} posting={target} match={x} onAccept={() => { if (dispatch({ type: 'exchange', offerId: isOffer ? target.id : x.sourceId!, needId: isOffer ? x.sourceId! : target.id })) toast('Agreed', { description: x.summary }); }} />
              );
            })}
          </div>
        </Section>
      )}

      {mine.length > 0 && (
        <Section title="Yours">
          <div className="grid gap-3 md:grid-cols-2">
            {mine.map((p) => (<PostingCard key={p.id} world={world} posting={p} compact />))}
          </div>
        </Section>
      )}

      <Section
        title="Everything open"
        aside={
          <div className="flex flex-wrap gap-2">
            <select className="field w-auto py-1.5" value={kind} onChange={(e) => setP('kind', e.target.value)} aria-label="Kind">
              <option value="all">Offers and needs</option><option value="offer">Offers</option><option value="need">Needs</option>
            </select>
            <select className="field w-auto py-1.5" value={cat} onChange={(e) => setP('cat', e.target.value)} aria-label="Category">
              <option value="all">All categories</option>
              {INTEREST_OPTIONS.map((c) => (<option key={c} value={c}>{CATEGORY_LABEL[c]}</option>))}
            </select>
            <select className="field w-auto py-1.5" value={hood} onChange={(e) => setP('hood', e.target.value)} aria-label="Neighbourhood">
              <option value="all">All of Portland</option>
              {hoodOptions.map((h) => (<option key={h.id} value={h.id}>{h.name}</option>))}
            </select>
          </div>
        }
      >
        {list.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {list.map((p) => {
              // If the player has a complementary posting, let them act straight from the board.
              let action: (() => void) | undefined;
              let match;
              if (me && p.ownerId !== me.id) {
                const complement = world.postings.filter((q) => q.ownerId === me.id && q.status === 'open' && q.kind !== p.kind);
                for (const q of complement) {
                  const m = p.kind === 'offer' ? scorePostings(world, p, q) : scorePostings(world, q, p);
                  if (m && (!match || m.score > match.score)) {
                    match = m;
                    action = () => { if (dispatch({ type: 'exchange', offerId: p.kind === 'offer' ? p.id : q.id, needId: p.kind === 'offer' ? q.id : p.id })) toast('Agreed', { description: m.summary }); };
                  }
                }
              }
              return <PostingCard key={p.id} world={world} posting={p} match={match} onAccept={action} />;
            })}
          </div>
        ) : (
          <Empty title="Nothing matches those filters." />
        )}
      </Section>

      <Section title="Best pairings on the whole board">
        <p className="-mt-1 mb-3 text-[0.95rem] text-ink-2">Between simulated neighbours. Some settle on their own each week; the ones involving you wait for you.</p>
        <ul className="panel divide-y divide-rule">
          {pairings.map((m) => {
            const offer = world.postings.find((p) => p.id === m.targetId)!;
            const need = world.postings.find((p) => p.id === m.sourceId)!;
            return (
              <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-[0.95rem]">
                <span className="num w-8 text-[1.1rem] font-semibold">{Math.round(m.score * 100)}</span>
                <span className="min-w-0 flex-1">
                  <span className="font-display font-medium">{offer.title}</span> <span className="text-ink-3">({hoodName(world, offer.neighborhoodId)})</span> for <span className="font-display font-medium">{need.title.toLowerCase()}</span> <span className="text-ink-3">({hoodName(world, need.neighborhoodId)})</span>
                </span>
                <span className="text-ink-2">{m.factors[0].note}</span>
              </li>
            );
          })}
        </ul>
      </Section>
      {!me && <p className="mt-6 text-ink-2"><Link to="/arrive" className="underline">Arrive</Link> to post and to accept pairings.</p>}
    </div>
  );
}

const UNITS: Array<{ v: Unit; l: string }> = [
  { v: 'hours', l: 'hours, one-off' }, { v: 'hours/week', l: 'hours a week' }, { v: 'items', l: 'items' }, { v: 'seats', l: 'seats' }, { v: 'rooms', l: 'rooms' }, { v: 'dollars', l: 'dollars' },
];

function PostForm({ kind, onClose }: { kind: PostingKind; onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [category, setCategory] = useState<Category>('repair');
  const [resource, setResource] = useState<ResourceKind>('skill');
  const [tags, setTags] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(2);
  const [unit, setUnit] = useState<Unit>('hours');
  const [price, setPrice] = useState(0);
  const [schedule, setSchedule] = useState<Schedule[]>([]);
  const allSkills = SKILL_GROUPS.flatMap((g) => g.skills);
  const extraTags = ['produce', 'tools', 'instruments', 'plants', 'room', 'kitchen', 'parts', 'toys', 'books', 'massage', 'wellness'];
  const ok = title.trim().length > 2 && tags.length > 0 && quantity > 0;
  const submit = () => {
    if (!ok) return;
    if (dispatch({ type: 'post', kind, resource, category, tags, title: title.trim(), detail: detail.trim(), quantity, unit, price, schedule: schedule.length ? schedule : undefined })) {
      toast(kind === 'need' ? 'Need posted' : 'Offer posted', { description: 'Blue is looking for pairings.' });
      onClose();
    }
  };
  return (
    <form className="panel mt-6 p-5" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <div className="flex items-baseline justify-between">
        <h2>{kind === 'need' ? 'What do you need?' : 'What can you offer?'}</h2>
        <button type="button" className="btn-quiet" onClick={onClose}>Cancel</button>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="md:col-span-2">
          <span className="text-[0.95rem] text-ink-2">In a sentence</span>
          <input className="field mt-1" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === 'need' ? 'Help rebuilding a back porch' : 'Weekend carpentry'} required />
        </label>
        <label className="md:col-span-2">
          <span className="text-[0.95rem] text-ink-2">A little more, if it helps (optional)</span>
          <textarea className="field mt-1" rows={2} value={detail} onChange={(e) => setDetail(e.target.value)} />
        </label>
        <label>
          <span className="text-[0.95rem] text-ink-2">Category</span>
          <select className="field mt-1" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
            {INTEREST_OPTIONS.map((c) => (<option key={c} value={c}>{CATEGORY_LABEL[c]}</option>))}
          </select>
        </label>
        <label>
          <span className="text-[0.95rem] text-ink-2">Kind of thing</span>
          <select className="field mt-1" value={resource} onChange={(e) => { const r = e.target.value as ResourceKind; setResource(r); setUnit(r === 'item' ? 'items' : r === 'space' ? 'rooms' : r === 'money' ? 'dollars' : 'hours'); }}>
            <option value="skill">A skill or service</option><option value="time">Time and hands</option><option value="item">Things</option><option value="space">Space</option>
          </select>
        </label>
        <div className="md:col-span-2">
          <span className="text-[0.95rem] text-ink-2">Tags Blue should match on (pick at least one)</span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {[...allSkills, ...extraTags].map((t) => (<button type="button" key={t} className="pick" aria-pressed={tags.includes(t)} onClick={() => setTags(toggle(tags, t))}>{t}</button>))}
          </div>
        </div>
        <label>
          <span className="text-[0.95rem] text-ink-2">How much</span>
          <div className="mt-1 flex gap-2">
            <input type="number" min={1} className="field w-24" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
            <select className="field" value={unit} onChange={(e) => setUnit(e.target.value as Unit)}>
              {UNITS.map((u) => (<option key={u.v} value={u.v}>{u.l}</option>))}
            </select>
          </div>
        </label>
        <label>
          <span className="text-[0.95rem] text-ink-2">{kind === 'need' ? 'Budget, if any (dollars)' : 'Asking price, 0 for a gift or swap'}</span>
          <input type="number" min={0} className="field mt-1 w-32" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
        </label>
        <div className="md:col-span-2">
          <span className="text-[0.95rem] text-ink-2">When (optional; your usual times otherwise)</span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {(Object.keys(SCHEDULE_LABEL) as Schedule[]).map((s) => (<button type="button" key={s} className="pick" aria-pressed={schedule.includes(s)} onClick={() => setSchedule(toggle(schedule, s))}>{SCHEDULE_LABEL[s]}</button>))}
          </div>
        </div>
      </div>
      <div className="mt-5 flex items-center gap-3">
        <button type="submit" className="btn-primary" disabled={!ok}>{kind === 'need' ? 'Post the need' : 'Post the offer'}</button>
        {!ok && <span className="text-[0.92rem] text-ink-3">A title and at least one tag.</span>}
      </div>
    </form>
  );
}
