// Core entity types for the Blue Voice / CACOON simulation (model v3: the cooperative economy).
// Pure data. No React, no DOM.

import type { RoleId } from './roles.ts';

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

export type SpaceKind =
  'house' | 'kitchen' | 'hall' | 'workshop' | 'garden' | 'storefront' | 'studio' | 'clinic' | 'storehouse';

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
  /** Their Blueprint DNA role. */
  role: RoleId;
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
  /** Weekly Cooperation Fund dues in simulated dollars (0 = not a dues-paying member). */
  dues: number;
  /** Week this person joined the network (negative = before the simulation starts). */
  joinedWeek: number;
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
  /** Offers of time: the provider will take Community Credits, an hour for an hour, instead of the asking price. */
  acceptsCredits?: boolean;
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
  /** Reusable items go back to the Storehouse when the stage is built. */
  returns?: boolean;
}

export interface Phase {
  id: Id;
  label: string;
  summary: string;
  requirements: Requirement[];
  /** Labor hours needed to finish this phase. Crew commitments supply them weekly. */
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
  /** Running cost in simulated dollars a week: rent share, utilities, insurance, stipends. */
  upkeep: number;
  /** Money that comes in while running, per unit of output (pay-what-you-can, fees). */
  income?: { perUnit: number; label: string };
  /** Rent per occupied room per week (HAUS). */
  rent?: number;
  /** What the owning organization puts in every week. */
  sponsor?: number;
  /** Condition lost per week of running at full output. */
  wear: number;
  /** What it costs to bring the place from nothing back to full condition. */
  repairCost: number;
  heated?: boolean;
  outdoor?: boolean;
  /** Non-essential extras offered for Community Credits from spare capacity. */
  offers?: CreditOffer[];
}

export interface CreditOffer {
  key: string;
  label: string;
  detail: string;
  credits: number;
  perWeek: number;
  /** Goods the redeemer takes home, if any. */
  item?: ItemKey;
}

export type ProjectStage = 'building' | 'operating' | 'paused' | 'complete';

export interface OutputRecord {
  week: number;
  amount: number;
  fraction: number;
  bottleneck: string | null;
  ratios: Array<{ key: string; label: string; ratio: number }>;
  consumed: Stock;
  condition?: number;
  cash?: number;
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
  /** 0..1. Wears with use, restored by maintenance spending. Below a threshold the place cannot run. */
  condition: number;
  /** Running costs that could not be paid. */
  arrears: number;
  /** Credit offers redeemed this week, by offer key. */
  offerUses: Record<string, { week: number; n: number }>;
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
  status: 'agreed' | 'completed' | 'canceled';
  category: Category;
  /** Community Credits the receiver paid the provider when it completed. */
  credits?: number;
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

export type EventKind =
  'workshop' | 'open-kitchen' | 'listening-session' | 'work-party' | 'repair-cafe' | 'class' | 'gathering';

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
  /** Keys of the things the member has been paid credits for once: a lesson finished, a question answered. */
  earned?: string[];
  /** What they have finished learning, under the key it was paid with. */
  learned?: Array<{ key: string; name: string }>;
  /** The member has said they are in for this 90-day cycle. */
  inCycle?: boolean;
  /** The people they have introduced themselves to, in their pod or through somebody they know. */
  met?: Id[];
  /** Their economic identity, from the test in their Blueprint DNA. */
  identity?: EconomicIdentity;
  /** What they are working toward, in their own words. */
  project?: { title: string; category: Category; tags: string[]; week: number };
}

export const ECONOMIC_IDENTITIES = ['Helper', 'Builder', 'Connector', 'Creator', 'Steward'] as const;
export type EconomicIdentity = (typeof ECONOMIC_IDENTITIES)[number];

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
  /** Hours given to places by people living here this week. */
  hoursGiven?: number;
  /** Net Community Credits held by people here. */
  credits?: number;
  /** Fund dollars allocated to places here, cumulative. */
  fundIn?: number;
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
  /** Produce eaten at home this week (household use). */
  eaten?: number;
  value: number;
  fund?: number;
  creditsOut?: number;
  running?: number;
  paused?: number;
  people?: number;
  cash?: number;
}

// ---- Accounts ------------------------------------------------------------

export type AccountCategory = 'money' | 'credits';
export type EntryKind =
  // money (simulated dollars)
  | 'seed'
  | 'dues'
  | 'contribution'
  | 'pledge'
  | 'sponsor'
  | 'income'
  | 'rent'
  | 'allocation'
  | 'match'
  | 'surplus'
  | 'build-spend'
  | 'upkeep'
  | 'repair'
  | 'purchase'
  | 'arrears'
  // credits
  | 'earned'
  | 'backed'
  | 'recycled'
  | 'redeemed'
  | 'retired'
  | 'swap'
  | 'gift'
  | 'expired';

export interface Entry {
  week: number;
  cat: AccountCategory;
  from: Id;
  to: Id;
  amount: number;
  kind: EntryKind;
  /** Who acted, when the account is a group or the outside world. */
  by?: Id;
  memo: string;
}

export interface Policy {
  credits: boolean;
  fund: boolean;
  storehouse: boolean;
  /** Share of the fund held back at each round. */
  reserveFloor: number;
}

export type ProposalKind = 'build' | 'materials' | 'operate' | 'repair' | 'winter-food' | 'match';

export interface FundProposal {
  id: Id;
  round: number;
  projectId: Id;
  kind: ProposalKind;
  requirementId?: Id;
  amount: number;
  purpose: string;
  intent: string;
  essential: boolean;
  /** Why it was put forward: computed from the place's state when the round opened. */
  basis: string;
}

export interface FundRound {
  n: number;
  opensWeek: number;
  decidesWeek: number;
  proposals: FundProposal[];
  panel: Id[];
  playerDraft?: Record<Id, number>;
  /** Exploration only: a draft forced through without a vote (futures lab). */
  forcedDraft?: Record<Id, number>;
  status: 'open' | 'decided';
  available?: number;
  floor?: number;
  panelDraft?: Record<Id, number>;
  support?: { panel: number; player: number; voters: number };
  adopted?: 'panel' | 'player' | 'forced';
  allocations?: Record<Id, number>;
  /** Pledge-match money used under the previous round's pool, recorded when this round decided. */
  matchUsedBefore?: number;
}

export interface FundState {
  rounds: FundRound[];
  /** Dollars set aside by the last round to match neighbors' pledges. */
  matchPool: number;
  matched: number;
  /** Cumulative dollars allocated per project. */
  allocatedTo: Record<Id, number>;
}

export interface GoodsAudit {
  created: Stock;
  destroyed: Stock;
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
  /** Produce eaten at home by households this week. */
  eatenThisWeek?: number;
  player?: PlayerProfile;
  counter: number;
  // ---- the cooperative economy (model v3) ----
  /** Simulated dollars by account. 'ext' is the outside economy; the sum of all accounts is always zero. */
  money: Record<Id, number>;
  /** Community Credits by account. 'commons' issues them; the sum of all accounts is always zero. */
  credits: Record<Id, number>;
  /** Recent money and credit entries (last 13 weeks). */
  journal: Entry[];
  /** Flows aggregated by group, per week, for the circulation views: `${cat}|${from}|${to}` → amount. */
  links: Record<number, Record<string, number>>;
  fund: FundState;
  goods: GoodsAudit;
  policy: Policy;
  /** Running counts since the start, for comparisons between futures. */
  tally: Tally;
}

export interface Tally {
  exchanges: number;
  creditSwaps: number;
  needsMet: number;
  redemptions: number;
  joined: number;
  steppedBack: number;
  arrived: number;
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
export interface WithdrawPostingAction {
  type: 'withdraw-posting';
  postingId: Id;
}
export interface CommitAction {
  type: 'commit';
  projectId: Id;
  requirementId: Id;
  amount: number;
}
export interface PledgeAction {
  type: 'pledge';
  projectId: Id;
  requirementId: Id;
  dollars: number;
}
export interface ExchangeAction {
  type: 'exchange';
  offerId: Id;
  needId: Id;
}
export interface RespondAction {
  type: 'respond';
  proposalId: Id;
  accept: boolean;
}
export interface DepositAction {
  type: 'deposit';
  item: ItemKey;
  qty: number;
  toId: Id;
}
export interface VouchAction {
  type: 'vouch';
  personId: Id;
}
export interface JoinEventAction {
  type: 'join-event';
  eventId: Id;
}
export interface AdvanceAction {
  type: 'advance-week';
}
export interface PermissionAction {
  type: 'set-permission';
  field: keyof Permissions;
  level: Visibility;
}
/** The member names a talent of theirs. */
export interface AddSkillsAction {
  type: 'add-skills';
  skills: string[];
}
/** The member says what they are working toward. */
export interface SetProjectAction {
  type: 'set-project';
  title: string;
  category: Category;
  tags: string[];
}
/** The member introduces themselves to someone in their pod, or is introduced through someone they know. */
export interface MeetAction {
  type: 'meet';
  personId: Id;
  through?: Id;
}
/** The member calls a gathering of their own, in one of the network's rooms. */
export interface HostAction {
  type: 'host';
  name: string;
  kind: EventKind;
  spaceId: Id;
  /** The engine week it is held in. */
  week: number;
  schedule: Schedule;
  tags: string[];
}
export interface SetIdentityAction {
  type: 'set-identity';
  identity: EconomicIdentity;
}
export interface ArchetypeAction {
  type: 'set-archetype';
  archetype: string;
}
export interface WithdrawAction {
  type: 'withdraw';
  commitmentId: Id;
}
export interface RedeemAction {
  type: 'redeem';
  projectId: Id;
  offerKey: string;
}
export interface GiveCreditsAction {
  type: 'give-credits';
  personId: Id;
  credits: number;
}
export interface FundContributeAction {
  type: 'fund-contribute';
  dollars: number;
}
export interface SetDuesAction {
  type: 'set-dues';
  dollars: number;
}
export interface FundDraftAction {
  type: 'fund-draft';
  round: number;
  lines: Record<Id, number> | null;
}
export interface SetPolicyAction {
  type: 'set-policy';
  policy: Partial<Policy>;
}
/** Put credits into a project's open funding requirement. One credit covers one dollar of it. */
export interface BackAction {
  type: 'back';
  projectId: Id;
  requirementId: Id;
  credits: number;
}
/** Credits the cohort issues once for taking part: finishing a lesson, answering in a session. */
export interface EarnAction {
  type: 'earn';
  key: string;
  credits: number;
  /** The name of what was finished, when it is something learned. The member holds it from then on. */
  learned?: string;
}
export interface JoinCycleAction {
  type: 'join-cycle';
}
export interface ForceDraftAction {
  type: 'force-draft';
  round: number;
  lines: Record<Id, number>;
}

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
  | AddSkillsAction
  | SetProjectAction
  | SetIdentityAction
  | MeetAction
  | HostAction
  | WithdrawAction
  | RedeemAction
  | GiveCreditsAction
  | FundContributeAction
  | SetDuesAction
  | FundDraftAction
  | SetPolicyAction
  | ForceDraftAction
  | BackAction
  | EarnAction
  | JoinCycleAction;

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
