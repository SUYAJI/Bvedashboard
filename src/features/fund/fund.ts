// Collaborative funding, after Cobudget: a group proposes a bucket with a target, and each member
// funds it with whatever amount they choose from their own balance. Here the balance is community
// credits and one credit moves one dollar.
export const BUCKET = {
  name: 'Open Kitchen range hood',
  group: 'Montavilla fund',
  round: 'Winter round',
  closesInDays: 9,
  goal: 3000,
  /** Raised, and by how many people, before the member arrived. */
  start: 2140,
  funders: 23,
  /** What the rest of the group adds while a session is live, in dollars per step. */
  roomStep: { every: 8, amount: 15, until: 240 },
} as const;

export const AMOUNTS = [10, 20, 50] as const;

const steps = (t: number) =>
  Math.floor(Math.max(0, Math.min(t, BUCKET.roomStep.until)) / BUCKET.roomStep.every);

/** Dollars in the bucket, given what the member has put in and how far into a live session it is. */
export function raised(backed: number, t = 0): number {
  return Math.min(BUCKET.goal, BUCKET.start + steps(t) * BUCKET.roomStep.amount + backed);
}

/** How many people have funded the bucket. Every third step of the room is somebody new. */
export function funders(backed: number, t = 0): number {
  return BUCKET.funders + Math.floor(steps(t) / 3) + (backed > 0 ? 1 : 0);
}

/** The most the member can still put in: their balance, or what the bucket still needs. */
export const room = (credits: number, backed: number, t = 0) =>
  Math.min(credits, BUCKET.goal - raised(backed, t));
