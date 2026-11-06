// Core entity types for the Blue Voice / CACOON simulation.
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

export interface Neighborhood {
  id: Id;
  name: string;
  quadrant: Quadrant;
  /** Map coordinates, 0..100, derived from approximate real geography. */
  x: number;
  y: number;
  adjacent: Id[];
  character: string;
}

export type SpaceKind =
  | 'house'
  | 'kitchen'
  | 'hall'
  | 'workshop'
  | 'garden'
  | 'storefront'
  | 'studio'
  | 'clinic';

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
  bio: string;
  skills: string[];
  interests: string[];
  schedule: Schedule[];
  /** Hours per week this person can give. */
  hoursPerWeek: number;
  budget: BudgetBand;
  orgId?: Id;
  isPlayer?: boolean;
}

export type PostingKind = 'offer' | 'need';
export type Unit = 'hours/week' | 'hours' | 'items' | 'seats' | 'dollars' | 'rooms';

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
  /** For offers: asking price in dollars (0 = gift or swap). For needs: maximum budget. */
  price?: number;
  status: 'open' | 'matched' | 'fulfilled';
  createdWeek: number;
  /** Set when matched with another posting. */
  matchedWith?: Id;
}

export type Initiative = 'open-kitchen' | 'haus' | 'cacoon' | 'commons';

export type ProjectStage = 'proposed' | 'organizing' | 'ready' | 'active' | 'delivered';

export interface Requirement {
  id: Id;
  label: string;
  resource: ResourceKind;
  category: Category;
  tags: string[];
  needed: number;
  unit: Unit;
  committed: number;
  contributors: Id[];
}

export interface ProjectOutput {
  label: string;
  perWeek: number;
  unit: string;
  /** Which need category this output satisfies in the neighbourhood. */
  satisfies: Category;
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
  stage: ProjectStage;
  requirements: Requirement[];
  spaceId?: Id;
  fundingGoal: number;
  fundingRaised: number;
  output: ProjectOutput;
  /** Weeks of active operation needed before 'delivered'. 0 = ongoing. */
  duration: number;
  weeksActive: number;
  startedWeek?: number;
  schedule: Schedule[];
  producedTotal: number;
}

export interface Commitment {
  id: Id;
  personId: Id;
  projectId: Id;
  requirementId: Id;
  amount: number;
  unit: Unit;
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
  /** Model estimate of value in dollars (shadow price). */
  estValue: number;
  /** Share of that value assumed to stay in the local economy. */
  localRetention: number;
  note: string;
}

export type EventKind = 'workshop' | 'open-kitchen' | 'listening-session' | 'work-party' | 'repair-cafe';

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

export type Visibility = 'me' | 'pod' | 'network';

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
  kind: 'you' | 'network' | 'project' | 'blue' | 'event';
  text: string;
  refType?: 'project' | 'person' | 'posting' | 'event' | 'neighborhood';
  refId?: Id;
}

export interface World {
  seed: number;
  week: number;
  neighborhoods: Neighborhood[];
  spaces: Space[];
  orgs: Org[];
  people: Person[];
  postings: Posting[];
  projects: Project[];
  commitments: Commitment[];
  ledger: Exchange[];
  events: CommunityEvent[];
  log: LogEntry[];
  player?: PlayerProfile;
  /** Monotonic counter for generated ids. */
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
  schedule?: Schedule[];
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
  dollars: number;
}

export interface ExchangeAction {
  /** Accept a match between two postings (one offer, one need). */
  type: 'exchange';
  offerId: Id;
  needId: Id;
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

export interface ArchetypeAction {
  type: 'set-archetype';
  archetype: string;
}

export interface WithdrawAction {
  type: 'withdraw';
  commitmentId: Id;
}

export type Action =
  | ArriveAction
  | PostAction
  | CommitAction
  | PledgeAction
  | ExchangeAction
  | JoinEventAction
  | AdvanceAction
  | PermissionAction
  | ArchetypeAction
  | WithdrawAction;

// ---- Matching ------------------------------------------------------------

export interface MatchFactor {
  label: string;
  weight: number;
  score: number; // 0..1
  note: string;
}

export interface Match {
  id: Id;
  kind: 'posting' | 'project' | 'event';
  score: number; // 0..1 weighted
  factors: MatchFactor[];
  /** The thing the player is being matched to. */
  targetId: Id;
  /** For posting matches: the player's posting that this answers. */
  sourceId?: Id;
  /** For project matches: which requirement. */
  requirementId?: Id;
  summary: string;
}
