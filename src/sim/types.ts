// Core entity types for the Blue Voice / CACOON simulation (model v2).
// Pure data. No React, no DOM.

export type Id = string;

export type Category =
  | 'food'
  | 'housing'
  | 'repair'
  | 'care'
  | 'learning'
  | 'arts'
  | 'land'
  | 'tech'
  | 'mobility'
  | 'wellness'
  | 'organizing';

export type Schedule = 'weekday-day' | 'weekday-eve' | 'weekend';
export type ResourceKind = 'skill' | 'item' | 'space' | 'money' | 'time';
export type BudgetBand = 'tight' | 'modest' | 'comfortable';
export type Quadrant = 'N' | 'NE' | 'SE' | 'SW' | 'NW';
export type Visibility = 'me' | 'pod' | 'network';

export type ItemKey =
  | 'produce'
  | 'staples'
  | 'kitchenware'
  | 'tools'
  | 'lumber'
  | 'paint'
  | 'parts'
  | 'instruments'
  | 'plants'
  | 'supplies'
  | 'furniture'
  | 'bedding';

export type Stock = Partial<Record<ItemKey, number>>;

export interface Neighborhood {
  id: Id;
  name: string;
  quadrant: Quadrant;
  /** Map coordinates, 0..100, from approximate real geography. */
  x: number;
  y: number;
  adjacent: Id[];
  character: string;
}

export interface Pod {
  id: Id;
  name: string;
  neighborhoodId: Id;
  memberIds: Id[];
  stewardId?: Id;
  meets: string;
}

export type SpaceKind = 'house' | 'kitchen' | 'hall' | 'workshop' | 'garden' | 'storefront' | 'studio' | 'clinic' | 'storehouse';

export interface Space {
  id: Id;
  name: string;
  neighborhoodId: Id;
  kind: SpaceKind;
  capacity: number;
  hoursPerWeek: number;
  ownerId: Id;
  tags: string[];
  story: string;
  /** Position on the city map, 0..100. */
  x: number;
  y: number;
  /** Dormant spaces exist in the world but only appear once a project claims them. */
  dormant?: boolean;
}

export type OrgKind = 'nonprofit' | 'coop' | 'business' | 'collective' | 'school' | 'church';

export interface Org {
  id: Id;
  name: string;
  neighborhoodId: Id;
  kind: OrgKind;
  mission: string;
  tags: string[];
}

export interface Person {
  id: Id;
  name: string;
  neighborhoodId: Id;
  podId: Id;
  bio: string;
  skills: string[];
  interests: string[];
  schedule: Schedule[];
  hoursPerWeek: number;
  budget: BudgetBand;
  orgId?: Id;
  isPlayer?: boolean;
  /** Who can see this person's skills and offers. Simulated people mostly share with the network. */
  sharing: Visibility;
  /** Week this person moved into a HAUS room, if they did. */
  housedAt?: Id;
}

export type PostingKind = 'offer' | 'need';
export type Unit = 'hours/week' | 'hours' | 'items' | 'items/week' | 'seats' | 'dollars' | 'rooms';

export interface Posting {
  id: Id;
  kind: PostingKind;
  ownerId: Id;
  ownerType: 'person' | 'org';
  resource: ResourceKind;
  category: Category;
  tags: string[];
  title: string;
  detail: string;
  quantity: number;
  unit: Unit;
  neighborhoodId: Id;
  schedule?: Schedule[];
  /** Offers: asking price in dollars (0 = gift or swap). Needs: maximum budget. */
  price?: number;
  /** For item offers: which item from the owner's stock. */
  item?: ItemKey;
  visibility: Visibility;
  status: 'open' | 'agreed' | 'fulfilled' | 'withdrawn';
  createdWeek: number;
  matchedWith?: Id;
  /** Raised aloud at a listening session this week: heard by everyone in the room. */
  raisedWeek?: number;
}

export type Initiative = 'open-kitchen' | 'haus' | 'cacoon' | 'commons';
export type ReqKind = 'crew' | 'item' | 'funding';

export interface Requirement {
  id: Id;
  kind: ReqKind;
  label: string;
  category: Category;
  tags: string[];
  item?: ItemKey;
  /** crew: hours/week. item: items. funding: dollars. */
  needed: number;
  committed: number;
  unit: Unit;
  contributors: Id[];
  /** Which zone of the place plan this requirement is about. */
  zone?: string;
}

export interface Phase {
  id: Id;
  label: string;
  summary: string;
  requirements: Requirement[];
  /** Labour hours needed to finish this phase. Crew commitments supply them weekly. */
  workNeeded: number;
  workDone: number;
  status: 'locked' | 'open' | 'done';
  /** Zones that become built when this phase is done. */
  zones: string[];
  doneWeek?: number;
}

export interface Supply {
  item: ItemKey;
  perWeek: number;
  zone?: string;
}

export interface Operation {
  label: string;
  unit: string;
  capacity: number;
  satisfies: Category;
  crew: Requirement[];
  supplies: Supply[];
  /** Stop when this much has been produced (campaigns). */
  goal?: number;
  /** Housing operations allocate rooms to people instead of producing a count. */
  housing?: { stayWeeks?: number };
  /** A secondary effect, e.g. the HAUS workshop meeting repair needs nearby. */
  extra?: { label: string; satisfies: Category; perWeek: number };
}

export type ProjectStage = 'building' | 'operating' | 'paused' | 'complete';

export interface OutputRecord {
  week: number;
  amount: number;
  fraction: number;
  bottleneck: string | null;
  ratios: Array<{ key: string; label: string; ratio: number }>;
  consumed: Stock;
}

export interface Project {
  id: Id;
  name: string;
  neighborhoodId: Id;
  orgId?: Id;
  initiative: Initiative;
  category: Category;
  summary: string;
  story: string;
  spaceId: Id;
  schedule: Schedule[];
  phases: Phase[];
  operation: Operation;
  stage: ProjectStage;
  startedWeek?: number;
  weeksOperating: number;
  producedTotal: number;
  output: OutputRecord[];
  stock: Stock;
  residents: Array<{ personId: Id; since: number; until?: number }>;
  origin?: { fromProjectId: Id; week: number; reason: string };
}

export interface Commitment {
  id: Id;
  personId: Id;
  projectId: Id;
  requirementId: Id;
  amount: number;
  unit: Unit;
  item?: ItemKey;
  week: number;
  status: 'active' | 'done';
}

export type ExchangeKind =
  | 'time-to-project'
  | 'item-to-project'
  | 'money-to-project'
  | 'skill-swap'
  | 'item-gift'
  | 'local-purchase'
  | 'space-share'
  | 'pool-deposit'
  | 'pool-dispatch'
  | 'harvest'
  | 'project-output';

export interface Exchange {
  id: Id;
  week: number;
  fromId: Id;
  toId: Id;
  kind: ExchangeKind;
  category: Category;
  amount: number;
  unit: Unit | string;
  item?: ItemKey;
  estValue: number;
  localRetention: number;
  note: string;
}

export interface Agreement {
  id: Id;
  offerId: Id;
  needId: Id;
  providerId: Id;
  receiverId: Id;
  quantity: number;
  unit: Unit;
  item?: ItemKey;
  week: number;
  dueWeek: number;
  status: 'agreed' | 'completed' | 'cancelled';
  category: Category;
}

export interface Proposal {
  id: Id;
  kind: 'exchange' | 'invite';
  fromId: Id;
  toId: Id;
  week: number;
  expiresWeek: number;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  reason: string;
  /** exchange */
  offerId?: Id;
  needId?: Id;
  /** invite */
  projectId?: Id;
  requirementId?: Id;
  amount?: number;
}

export interface Vouch {
  fromId: Id;
  toId: Id;
  week: number;
  context: string;
}

export type EventKind = 'workshop' | 'open-kitchen' | 'listening-session' | 'work-party' | 'repair-cafe' | 'class';

export interface CommunityEvent {
  id: Id;
  name: string;
  kind: EventKind;
  spaceId: Id;
  hostId: Id;
  projectId?: Id;
  week: number;
  schedule: Schedule;
  capacity: number;
  attendees: Id[];
  tags: string[];
  detail: string;
}

export interface Permissions {
  skills: Visibility;
  needs: Visibility;
  schedule: Visibility;
  budget: Visibility;
  location: Visibility;
}

export interface PlayerProfile {
  personId: Id;
  archetype?: string;
  permissions: Permissions;
  onboarded: boolean;
  arrivedWeek: number;
}

export interface LogEntry {
  id: Id;
  week: number;
  kind: 'you' | 'network' | 'project' | 'blue' | 'event' | 'effect';
  text: string;
  refType?: 'project' | 'person' | 'posting' | 'event' | 'neighborhood' | 'place';
  refId?: Id;
}

export interface Flow {
  week: number;
  fromId: Id;
  toId: Id;
  item?: ItemKey;
  qty: number;
  kind: 'supply' | 'dispatch' | 'harvest' | 'deposit' | 'exchange' | 'hours' | 'pledge';
}

export interface Producer {
  ownerId: Id;
  item: ItemKey;
  perWeek: number;
  /** Where the surplus goes when that place is running; otherwise the Storehouse. */
  toId?: Id;
  label?: string;
}

export interface HoodSnapshot {
  coop: number;
  food: number;
  housing: number;
  repair: number;
  care: number;
  participation: number;
  trust: number;
  openNeeds: number;
}

export interface Snapshot {
  week: number;
  hoods: Record<Id, HoodSnapshot>;
  meals: number;
  housed: number;
  storehouse: number;
  spoiled: number;
  value: number;
}

export interface World {
  seed: number;
  week: number;
  neighborhoods: Neighborhood[];
  pods: Pod[];
  spaces: Space[];
  orgs: Org[];
  people: Person[];
  postings: Posting[];
  projects: Project[];
  commitments: Commitment[];
  agreements: Agreement[];
  proposals: Proposal[];
  vouches: Vouch[];
  stock: Record<Id, Stock>;
  producers: Producer[];
  ledger: Exchange[];
  flows: Flow[];
  events: CommunityEvent[];
  log: LogEntry[];
  history: Snapshot[];
  /** Projects that grew out of others, keyed so each spawns once. */
  spawned: string[];
  spoiledThisWeek: number;
  player?: PlayerProfile;
  counter: number;
}

// ---- Actions (event-sourced) -------------------------------------------

export interface ArriveAction {
  type: 'arrive';
  name: string;
  neighborhoodId: Id;
  skills: string[];
  interests: string[];
  schedule: Schedule[];
  hoursPerWeek: number;
  budget: BudgetBand;
  holdings: Stock;
  grows?: boolean;
}
export interface PostAction {
  type: 'post';
  kind: PostingKind;
  resource: ResourceKind;
  category: Category;
  tags: string[];
  title: string;
  detail?: string;
  quantity: number;
  unit: Unit;
  price?: number;
  item?: ItemKey;
  schedule?: Schedule[];
}
export interface WithdrawPostingAction { type: 'withdraw-posting'; postingId: Id }
export interface CommitAction { type: 'commit'; projectId: Id; requirementId: Id; amount: number }
export interface PledgeAction { type: 'pledge'; projectId: Id; requirementId: Id; dollars: number }
export interface ExchangeAction { type: 'exchange'; offerId: Id; needId: Id }
export interface RespondAction { type: 'respond'; proposalId: Id; accept: boolean }
export interface DepositAction { type: 'deposit'; item: ItemKey; qty: number; toId: Id }
export interface VouchAction { type: 'vouch'; personId: Id }
export interface JoinEventAction { type: 'join-event'; eventId: Id }
export interface AdvanceAction { type: 'advance-week' }
export interface PermissionAction { type: 'set-permission'; field: keyof Permissions; level: Visibility }
export interface ArchetypeAction { type: 'set-archetype'; archetype: string }
export interface WithdrawAction { type: 'withdraw'; commitmentId: Id }

export type Action =
  | ArriveAction
  | PostAction
  | WithdrawPostingAction
  | CommitAction
  | PledgeAction
  | ExchangeAction
  | RespondAction
  | DepositAction
  | VouchAction
  | JoinEventAction
  | AdvanceAction
  | PermissionAction
  | ArchetypeAction
  | WithdrawAction;

// ---- Matching ------------------------------------------------------------

export interface MatchFactor {
  label: string;
  weight: number;
  score: number;
  note: string;
}

export interface Match {
  id: Id;
  kind: 'posting' | 'project' | 'event';
  score: number;
  factors: MatchFactor[];
  targetId: Id;
  sourceId?: Id;
  requirementId?: Id;
  summary: string;
  /** Set when the match exists but an action is gated, e.g. by trust. */
  gate?: string;
}
