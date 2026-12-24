// The nine Blueprint DNA roles from the 2015 CACOON card. A member's role decides how Blue words
// its prompts and which quick answers the Studio offers, so the same broadcast plays differently
// for a Builder than for a Storyteller.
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

export interface Role {
  id: RoleId;
  /** What this role does in a pod, in one line. */
  line: string;
  /** Quick answers to "what do you have?" */
  haves: [string, string];
  /** Quick answers to "what would help?" */
  wants: [string, string];
}

export const ROLES: Record<RoleId, Role> = {
  Connector: {
    id: 'Connector',
    line: 'Introduces the people who should already know each other.',
    haves: ['I know who has a van and a free Saturday.', 'I can host the first pod dinner at my place.'],
    wants: ['A shared list of who has what, so I stop being the list.', 'Two more neighbors from my block.'],
  },
  Builder: {
    id: 'Builder',
    line: 'Turns a plan into something standing.',
    haves: ['I can wire the range hood and bring my own tools.', 'I have a garage of lumber from a remodel.'],
    wants: ['A second pair of hands on Saturdays.', 'Somewhere near the kitchen to store materials.'],
  },
  Developer: {
    id: 'Developer',
    line: 'Builds the tools the pod runs on.',
    haves: ['I can set up the sign-up and the shift board.', 'I have two spare laptops for the front desk.'],
    wants: ['Neighbors who will test what I build.', 'A plain list of what the kitchen needs first.'],
  },
  Designer: {
    id: 'Designer',
    line: 'Makes it clear, usable and worth walking into.',
    haves: ['I can design the signs and the menu boards.', 'I have a large-format printer sitting idle.'],
    wants: ['Photos of the space before we touch it.', 'A cook to show me how the line really moves.'],
  },
  Visionary: {
    id: 'Visionary',
    line: 'Holds the picture of where this is going.',
    haves: [
      'I can lead the vision session for the first 90 days.',
      'I have a storefront with an empty back room.',
    ],
    wants: ['Builders who will hold me to dates.', 'One number that shows whether it is working.'],
  },
  Storyteller: {
    id: 'Storyteller',
    line: 'Makes the work visible so others can join it.',
    haves: ['I can film the first dinner and cut it by Monday.', 'I have a mailing list of 900 neighbors.'],
    wants: ['Time with the elders who remember the old market.', 'A quiet room to record interviews.'],
  },
  Communicator: {
    id: 'Communicator',
    line: 'Keeps everyone hearing the same thing.',
    haves: [
      'I can translate the invites into Spanish and Vietnamese.',
      'I can run the phone tree for the block.',
    ],
    wants: ['One place where announcements live.', 'Firm dates before I tell anyone anything.'],
  },
  Perfector: {
    id: 'Perfector',
    line: 'Finds what is almost right and finishes it.',
    haves: [
      'I can run the food-safety checks and keep the log.',
      'I have a commercial scale and a label printer.',
    ],
    wants: ['A checklist that everyone signs.', 'Thirty minutes after each dinner to review it.'],
  },
  'Creative Orchestrator': {
    id: 'Creative Orchestrator',
    line: 'Conducts the session so every part comes in on time.',
    haves: [
      'I can run the Saturday session and keep it on time.',
      'I can bring three musicians to the first dinner.',
    ],
    wants: ['A co-host who watches the clock.', 'A budget line for artists, even a small one.'],
  },
};
