import { beforeAll, describe, expect, it } from 'vitest';
import { bal } from '../../sim/accounts.ts';
import { startEngine, step, type Engine, type Step } from '../engine.ts';
import { monthIn } from '../fixture.ts';
import { connections } from '../synergy.ts';
import type { CreatorDraft } from './creator.ts';
import { memberAgent } from './member.ts';
import { selectPage, type Page, type PageAsk } from './pages.ts';
import { selectTrace } from './trace.ts';

let fresh: Engine;
let later: Engine;
beforeAll(async () => {
  fresh = await startEngine();
  later = await monthIn();
}, 30_000);

const read = <Ask extends PageAsk>(engine: Engine, ask: Ask) =>
  selectPage(engine, ask) as NonNullable<Page<Ask['name']>>;
const creator = (engine: Engine, draft: CreatorDraft) => read(engine, { name: 'creator', draft });
const days = async (engine: Engine, n: number) => {
  for (let i = 0; i < n; i++) engine = await step(engine, { type: 'next-day' });
  return engine;
};

describe('Connections', () => {
  it('puts the pod around the member, and past each person only people the member does not know', () => {
    const { near, far } = read(fresh, { name: 'connections' });
    expect(near).toHaveLength(11);
    expect(near.every((p) => !p.met && p.hello)).toBe(true);
    const ids = [...near, ...far].map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const person of far) expect(near.some((p) => p.id === person.via)).toBe(true);
  });

  it('lets somebody be introduced through a person both of them know, and nobody else', async () => {
    const [person] = read(fresh, { name: 'connections' }).far;
    const knows = connections(fresh.world);
    const other = read(fresh, { name: 'connections' }).near.find((p) => !knows.hasEdge(p.id, person.id))!;
    // With nobody between them, and through somebody who does not know them, it is refused.
    expect(await step(fresh, { type: 'meet', personId: person.id })).toBe(fresh);
    expect(await step(fresh, { type: 'meet', personId: person.id, through: other.id })).toBe(fresh);

    const met = await step(fresh, person.hello);
    const now = read(met, { name: 'connections' }).near.find((p) => p.id === person.id);
    expect(now).toMatchObject({ tie: 'introduced', met: true, hello: null });
    expect(read(met, { name: 'person', id: person.id }).way.map((p) => p.id)).toEqual([
      memberAgent(met).id,
      person.id,
    ]);
  });

  it('shows the way a question went, with everyone on it in view', async () => {
    const asked = await step(fresh, { type: 'ask', text: 'plumbing' });
    const page = read(asked, { name: 'connections' });
    expect(page.asked).toMatchObject({ text: 'plumbing', state: 'answered', holds: 'plumbing' });
    const inView = new Set([page.you.id, ...page.near.map((p) => p.id), ...page.far.map((p) => p.id)]);
    expect(page.asked!.way.every((id) => inView.has(id))).toBe(true);
    const agreed = await step(asked, page.asked!.agree!);
    expect(agreed).not.toBe(asked);
    expect(read(agreed, { name: 'connections' }).asked!.agree).toBeNull();
  });
});

describe('a person’s page', () => {
  it('reads for every member of the cohort, and for nobody who is not one', () => {
    for (const { id } of fresh.world.people) {
      const person = read(fresh, { name: 'person', id });
      expect(person.id).toBe(id);
      expect(person.isYou).toBe(id === memberAgent(fresh).id);
      if (!person.isYou && person.way.length) expect(person.way.at(-1)!.id).toBe(id);
    }
    expect(selectPage(fresh, { name: 'person', id: 'nobody' })).toBeNull();
  });

  it('shows no post its owner has not shared with the member', () => {
    const mine = fresh.world.people.find((p) => p.id === memberAgent(fresh).id)!;
    for (const posting of fresh.world.postings) {
      const owner = fresh.world.people.find((p) => p.id === posting.ownerId);
      if (!owner || posting.visibility !== 'pod' || owner.podId === mine.podId) continue;
      expect(read(fresh, { name: 'person', id: owner.id }).posts.map((p) => p.id)).not.toContain(posting.id);
    }
  });

  it('offers only gifts the member can pay for', () => {
    const credits = Math.floor(bal(later.world, 'credits', memberAgent(later).id));
    const { gifts } = read(later, { name: 'person', id: 'p-imani' });
    for (const gift of gifts) expect(gift.step !== null).toBe(gift.credits <= credits);
  });
});

describe('Networks', () => {
  it('has all twelve pods of the cohort, with the member in one of them', () => {
    const { pods, people, ties } = read(fresh, { name: 'networks' });
    expect(pods).toHaveLength(12);
    expect(pods.reduce((sum, pod) => sum + pod.people.length, 0)).toBe(people);
    expect(pods.filter((pod) => pod.yours)).toHaveLength(1);
    expect(ties.every((tie) => tie.from !== tie.to && tie.people > 0)).toBe(true);
    expect(pods.flatMap((pod) => pod.places)).toHaveLength(fresh.world.projects.length);
  });
});

describe('Creator', () => {
  it('says nothing about a few letters, and shows what others are after instead', () => {
    const page = creator(fresh, { kind: 'offer', text: 'I' });
    expect(page).toMatchObject({ sector: null, step: null, fits: [] });
    expect(page.around.length).toBeGreaterThan(0);
  });

  it('shows who an offer fits before it is posted, and posting it leads to them', async () => {
    const page = creator(fresh, { kind: 'offer', text: 'I can teach guitar' });
    expect(page.about).toContain('music');
    expect(page.fits.length).toBeGreaterThan(0);
    // Reading it changed nothing.
    expect(creator(fresh, { kind: 'offer', text: '' }).yours).toEqual([]);
    const posted = await step(fresh, page.step!);
    const [mine] = creator(posted, { kind: 'offer', text: '' }).yours;
    expect(mine).toMatchObject({ title: 'I can teach guitar', state: 'Open' });
    expect(await selectTrace(posted, mine.trace)).not.toBeNull();
    const back = await step(posted, mine.undo!);
    expect(creator(back, { kind: 'offer', text: '' }).yours).toEqual([]);
  });

  it('calls a gathering that people hear of, sign up to and come to', async () => {
    const draft: CreatorDraft = { kind: 'event', text: 'Sunday soup for the block', weeks: 1 };
    const page = creator(fresh, draft);
    const called = await step(fresh, page.step!);
    const event = called.world.events.at(-1)!;
    expect(event).toMatchObject({ name: 'Sunday soup for the block', kind: 'open-kitchen', week: 1 });
    expect(event.attendees).toEqual([memberAgent(called).id, ...page.fits.map((fit) => fit.who.id)]);
    // Said on the network at once, as a token the member holds and an offer of places.
    const wallet = read(called, { name: 'resources' }).sectors.flatMap((s) => s.leaves);
    expect(wallet.filter((leaf) => leaf.yours).map((leaf) => leaf.kind)).toContain('gathering');
    // The room is taken for that time, and free at another.
    expect(await step(called, page.step!)).toBe(called);
    const again = creator(called, { ...draft, spaceId: event.spaceId });
    expect(again.rooms.find((room) => room.id === event.spaceId)!.free).toBe(false);

    const week = await days(called, 7);
    const now = week.world.events.find((e) => e.id === event.id)!;
    expect(now.attendees.length).toBeGreaterThan(event.attendees.length);
    expect(now.attendees.length).toBeLessThanOrEqual(now.capacity);
    const after = await days(week, 7);
    expect(after.world.log.some((entry) => entry.text.startsWith('Sunday soup for the block happened'))).toBe(
      true,
    );
    // Whoever came has met the member.
    const met = read(after, { name: 'connections' }).near.filter((p) => p.tie === 'met at a gathering');
    expect(met.length).toBeGreaterThan(0);
  });

  it('refuses a gathering with no name, in the past, or too far off', async () => {
    const host = (over: Partial<Extract<Step, { type: 'host' }>>): Step => ({
      type: 'host',
      name: 'Soup',
      kind: 'gathering',
      spaceId: 'sp-storehouse',
      week: 1,
      schedule: 'weekend',
      tags: [],
      ...over,
    });
    for (const bad of [{ name: ' ' }, { week: 0 }, { week: 9 }, { spaceId: 'sp-nowhere' }])
      expect(await step(fresh, host(bad))).toBe(fresh);
    expect(await step(fresh, host({}))).not.toBe(fresh);
  });
});

describe('Resources', () => {
  it('hangs only what has been shared with the member, and lights their own', () => {
    const { sectors, holders, you } = read(fresh, { name: 'resources' });
    expect(sectors).toHaveLength(7);
    const leaves = sectors.flatMap((sector) => sector.leaves);
    expect(leaves.filter((leaf) => leaf.yours)).toHaveLength(4);
    const mine = fresh.world.people.find((p) => p.id === you)!;
    for (const leaf of leaves) {
      const holder = holders[leaf.holder];
      const person = fresh.world.people.find((p) => p.id === holder.id);
      expect(leaf.yours).toBe(holder.id === you);
      if (person && person.podId !== mine.podId) expect(person.sharing).toBe('network');
    }
  });
});

describe('Projects', () => {
  it('reads every place, and each one opens', () => {
    const { places } = read(fresh, { name: 'projects' });
    expect(places).toHaveLength(fresh.world.projects.length);
    expect(places.filter((place) => place.best)).toHaveLength(1);
    for (const { id, built } of places) {
      expect(built).toBeGreaterThanOrEqual(0);
      expect(built).toBeLessThanOrEqual(1);
      const place = read(fresh, { name: 'project', id });
      expect(place.name).toBeTruthy();
      for (const seat of place.seats) {
        expect(seat.committed).toBeLessThanOrEqual(seat.needed);
        expect(seat.most).toBeLessThanOrEqual(place.free);
      }
    }
    expect(selectPage(fresh, { name: 'project', id: 'nowhere' })).toBeNull();
  });

  it('gives a seat that is taken to the member, and shows it on their week until they hand it back', async () => {
    const id = 'pj-open-kitchen-montavilla';
    const seat = read(fresh, { name: 'project', id }).seats.find((s) => s.label === 'Cooks')!;
    const taken = await step(fresh, { type: 'commit', projectId: id, requirementId: seat.id, amount: 2 });
    expect(read(taken, { name: 'project', id }).seats.find((s) => s.id === seat.id)).toMatchObject({
      yours: 2,
      committed: seat.committed + 2,
    });
    const week = read(taken, { name: 'focus' });
    expect(week.hours).toEqual({ total: 6, promised: 2 });
    expect(week.tasks).toMatchObject([{ what: 'Open Kitchen: Montavilla', hours: 2, credits: 20 }]);
    const back = await step(taken, week.tasks[0].undo!);
    expect(read(back, { name: 'focus' })).toMatchObject({ hours: { total: 6, promised: 0 }, tasks: [] });
  });
});

describe('Marketplace', () => {
  it('prices everything in credits, and leaves out what asks for dollars', () => {
    const { offers, wanted, places } = read(fresh, { name: 'market' });
    expect(offers.length).toBeGreaterThan(8);
    for (const offer of offers) expect(offer.each).not.toBeNull();
    for (const post of [...offers, ...wanted]) expect(post.who.id).not.toBe(memberAgent(fresh).id);
    expect(new Set(offers.map((o) => o.title)).size).toBe(offers.length);
    // A place that is not open yet cannot give anything.
    for (const offer of places) if (offer.opening) expect(offer.step).toBeNull();
  });

  it('takes up as many hours of an offer as the member says, and leaves the rest open', async () => {
    const offer = read(fresh, { name: 'market' }).offers.find((o) => o.title === 'Weekend carpentry')!;
    expect(offer).toMatchObject({ hours: 8, each: 10 });
    const agreed = await step(fresh, { ...offer.answer!, hours: 2 });
    const posting = agreed.world.postings.find((p) => p.id === offer.id)!;
    expect(posting).toMatchObject({ status: 'open', quantity: 6 });
    expect(read(agreed, { name: 'market' }).offers.find((o) => o.id === offer.id)!.state).toBe('mine');
    const [task] = read(agreed, { name: 'focus' }).tasks;
    expect(task).toMatchObject({ hours: 2, credits: -20 });
    // Two weeks on it has happened, and the credits have moved.
    const done = await days(agreed, 14);
    expect(done.world.agreements.at(0)).toBeDefined();
    const mine = done.world.agreements.find((a) => a.offerId === offer.id && a.quantity === 2)!;
    expect(mine).toMatchObject({ status: 'completed', credits: 20 });
  });

  it('hands over goods without asking for the trust that care work needs', () => {
    const toys = read(fresh, { name: 'market' }).offers.find((o) => o.title.startsWith('Books and toys'))!;
    expect(toys.answer).not.toBeNull();
    const cover = read(fresh, { name: 'market' }).wanted.find((o) => o.title.startsWith('After-school'))!;
    expect(cover.answer).toBeNull();
    expect(cover.blocked).toMatch(/trusted/);
  });

  it('has something to do for everything it says can be done', async () => {
    for (const engine of [fresh, later]) {
      const { offers, wanted, places } = read(engine, { name: 'market' });
      for (const post of [...offers, ...wanted])
        if (post.answer) expect(await step(engine, post.answer), post.title).not.toBe(engine);
      for (const place of places)
        if (place.step) expect(await step(engine, place.step), place.title).not.toBe(engine);
    }
  }, 60_000);
});
