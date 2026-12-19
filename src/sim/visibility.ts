// Who can see what. These rules are applied by matching, by proposals and by
// every list in the interface, not just displayed.

import type { World, Id, Posting, Person, Visibility } from './types.ts';
import { coworkers } from './trust.ts';

export const VIS_LABEL: Record<Visibility, string> = {
  me: 'Only me',
  pod: 'My pod',
  network: 'The whole network',
};

/** Was this posting raised aloud at a listening session the viewer attended, in the last two weeks? */
export function heardAtSession(w: World, posting: Posting, viewerId: Id): boolean {
  if (posting.raisedWeek === undefined || w.week - posting.raisedWeek > 2) return false;
  return w.events.some(
    (e) =>
      e.kind === 'listening-session' &&
      e.week === posting.raisedWeek &&
      e.attendees.includes(viewerId) &&
      e.attendees.includes(posting.ownerId),
  );
}

export function personById(w: World, id: Id): Person | undefined {
  return w.people.find((p) => p.id === id);
}

/** Can `viewerId` see this posting at all? */
export function canSeePosting(w: World, posting: Posting, viewerId: Id): boolean {
  if (posting.ownerId === viewerId) return true;
  if (posting.status !== 'open' && posting.status !== 'agreed') return false;
  if (posting.visibility === 'network') return true;
  if (posting.visibility === 'me') return false;
  const owner = personById(w, posting.ownerId);
  const viewer = personById(w, viewerId);
  if (!owner) return true; // org postings
  if (viewer && viewer.podId === owner.podId) return true;
  return heardAtSession(w, posting, viewerId);
}

/** Can a place (a project or organization based in a neighborhood) see this need? Places belong to the pod where they stand. */
export function placeCanSee(w: World, posting: Posting, neighborhoodId: Id): boolean {
  if (posting.visibility === 'network') return true;
  if (posting.visibility === 'me') return false;
  const owner = personById(w, posting.ownerId);
  if (!owner || owner.neighborhoodId === neighborhoodId) return true;
  // Raised at a listening session: the orchestrators carry it to every place in the network.
  return posting.raisedWeek !== undefined && w.week - posting.raisedWeek <= 2;
}

/** Effective visibility of a posting: the player's postings follow their permissions. */
export function postingVisibility(w: World, posting: Posting): Visibility {
  if (w.player && posting.ownerId === w.player.personId) {
    return posting.kind === 'need' ? w.player.permissions.needs : w.player.permissions.skills;
  }
  return posting.visibility;
}

/**
 * Can this simulated person reach out to the player about this posting?
 * Combines posting visibility, location sharing and what they know of the player.
 */
export function canReachPlayer(w: World, posting: Posting, responderId: Id): { ok: boolean; why: string } {
  if (!w.player) return { ok: false, why: '' };
  const perms = w.player.permissions;
  const me = personById(w, w.player.personId)!;
  const responder = personById(w, responderId);
  if (!responder) return { ok: false, why: 'not a person' };
  const vis = posting.kind === 'need' ? perms.needs : perms.skills;
  const known = coworkers(w, me.id).includes(responderId);
  const samePod = responder.podId === me.podId;
  const heard = heardAtSession(w, posting, responderId);
  if (vis === 'me') return { ok: false, why: 'only you can see it' };
  if (vis === 'pod' && !samePod && !heard) return { ok: false, why: 'they are outside your pod' };
  // Location: people who cannot tell where you are do not approach you, unless they already know you.
  if (perms.location === 'me' && !known && !heard) return { ok: false, why: 'your neighborhood is hidden' };
  if (perms.location === 'pod' && !samePod && !known && !heard)
    return { ok: false, why: 'your neighborhood is visible only to your pod' };
  return {
    ok: true,
    why: heard
      ? 'heard you at the listening session'
      : samePod
        ? 'in your pod'
        : 'can see it across the network',
  };
}

/** Can a project organizer see the player's skills well enough to invite them? */
export function canInvitePlayer(w: World, projectNeighborhoodId: Id): boolean {
  if (!w.player) return false;
  const me = personById(w, w.player.personId)!;
  const s = w.player.permissions.skills;
  if (s === 'network') return true;
  if (s === 'pod') return projectNeighborhoodId === me.neighborhoodId;
  return false;
}

/** For the interface: what would be different if the player widened a setting. */
export function hiddenFromPlayer(w: World): { postings: Posting[] } {
  if (!w.player) return { postings: [] };
  const me = w.player.personId;
  return {
    postings: w.postings.filter((p) => p.status === 'open' && p.ownerId !== me && !canSeePosting(w, p, me)),
  };
}
