// What people and places will give, lend and do for Community Credits, and what people are looking
// for. An offer that asks for dollars is not part of it.
import { bal } from '../../sim/accounts.ts';
import { redeemBlock } from '../../sim/economy.ts';
import { creditLineOf } from '../../sim/trust.ts';
import type { Engine, Step } from '../engine.ts';
import { memberAgent } from './member.ts';
import { faceOf } from './people.ts';
import { inView, postView, type PostView } from './postings.ts';

/** Something a place offers from its spare capacity, at a fixed number of credits. */
export interface PlaceOffer {
  id: string;
  projectId: string;
  title: string;
  detail: string;
  who: PostView['who'];
  hood: string;
  credits: number;
  step: Step | null;
  blocked?: string;
  /** The place has not opened yet, so this cannot be had this week whatever the member holds. */
  opening: boolean;
  trace: string;
}

/** Something a person has put out, with how many others have put out the same. */
export interface Listing extends PostView {
  others: number;
}

export function selectMarket(engine: Engine) {
  const { world } = engine;
  const me = memberAgent(engine).id;
  // Something settled leaves the stall, unless the member is one of the two who settled it.
  const shown = world.postings
    .filter((p) => p.ownerId !== me && inView(world, p, me))
    .map((p) => postView(engine, p, me));
  // When several people put out the same thing, one of them stands for the rest until theirs is taken.
  const once = (posts: PostView[]): Listing[] => {
    const ready = [...posts].sort((a, b) => Number(b.answer !== null) - Number(a.answer !== null));
    return ready
      .filter((post, i) => post.state === 'mine' || ready.findIndex((p) => p.title === post.title) === i)
      .map((post) => ({
        ...post,
        others: post.state === 'mine' ? 0 : ready.filter((p) => p.title === post.title).length - 1,
      }));
  };
  return {
    offers: once(shown.filter((p) => p.kind === 'offer' && p.each !== null)),
    wanted: once(shown.filter((p) => p.kind === 'need')),
    places: world.projects.flatMap((project) =>
      (project.operation.offers ?? []).map((offer): PlaceOffer => {
        const opening = project.stage !== 'operating';
        const blocked = redeemBlock(world, me, project, offer) ?? undefined;
        return {
          id: `${project.id}/${offer.key}`,
          projectId: project.id,
          title: offer.label,
          detail: offer.detail,
          who: faceOf(engine, project.id),
          hood: world.neighborhoods.find((n) => n.id === project.neighborhoodId)?.name ?? '',
          credits: offer.credits,
          step: blocked ? null : { type: 'redeem', projectId: project.id, offerKey: offer.key },
          blocked: opening ? 'Comes with the opening' : blocked,
          opening,
          trace: `place:${project.id}`,
        };
      }),
    ),
    balance: Math.round(bal(world, 'credits', me)),
    limit: creditLineOf(world, me),
  };
}
