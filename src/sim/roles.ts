// The nine Blueprint DNA roles from the 2015 CACOON card. Every member has one.
export const ROLE_IDS = [
  'Connector',
  'Builder',
  'Developer',
  'Designer',
  'Visionary',
  'Storyteller',
  'Communicator',
  'Perfector',
  'Creative Orchestrator',
] as const;

export type RoleId = (typeof ROLE_IDS)[number];

export const isRole = (value: string): value is RoleId => (ROLE_IDS as readonly string[]).includes(value);
