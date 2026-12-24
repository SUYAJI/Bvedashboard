// The people who appear around the member: their pod, the wider cohort in the chat, the two
// innovators in the studio, and the series host.
import type { RoleId } from '../features/blueprint/roles.ts';

export interface Person {
  id: string;
  name: string;
  role: RoleId;
  hood: string;
  /** Hue of their avatar disc, 0 to 360. */
  hue: number;
  badge?: 'Host' | 'In studio';
}

const person = (
  id: string,
  name: string,
  role: RoleId,
  hood: string,
  hue: number,
  badge?: Person['badge'],
): Person => ({
  id,
  name,
  role,
  hood,
  hue,
  badge,
});

export const PEOPLE = {
  michkael: person('michkael', 'Michkael Baker', 'Creative Orchestrator', 'Willow HAUS', 222, 'Host'),
  theo: person('theo', 'Theo Vance', 'Builder', 'Montavilla', 28, 'In studio'),
  mara: person('mara', 'Mara Quinn', 'Connector', 'Sellwood', 168, 'In studio'),
  imani: person('imani', 'Imani Okoye', 'Creative Orchestrator', 'Montavilla', 12),
  dario: person('dario', 'Dario Mendes', 'Perfector', 'Montavilla', 44),
  hana: person('hana', 'Hana Kobayashi', 'Connector', 'Montavilla', 200),
  priya: person('priya', 'Priya Raman', 'Developer', 'Montavilla', 286),
  tomas: person('tomas', 'Tomás Rivera', 'Builder', 'Montavilla', 96),
  june: person('june', 'June Whitfield', 'Storyteller', 'Montavilla', 330),
  marcus: person('marcus', 'Marcus Bell', 'Visionary', 'Montavilla', 250),
  lucia: person('lucia', 'Lucía Ferrer', 'Communicator', 'Cully', 352),
  ezra: person('ezra', 'Ezra Lindqvist', 'Designer', 'Kenton', 182),
  noor: person('noor', 'Noor Haddad', 'Storyteller', 'Hawthorne', 60),
  sam: person('sam', 'Sam Oyelaran', 'Connector', 'Woodlawn', 140),
  wren: person('wren', 'Wren Castillo', 'Communicator', 'Foster-Powell', 310),
  dee: person('dee', 'Dee Jackson', 'Perfector', 'Albina', 20),
  kai: person('kai', 'Kai Nakamura', 'Developer', 'St. Johns', 212),
  rosa: person('rosa', 'Rosa Delgado', 'Designer', 'Brentwood', 340),
  bao: person('bao', 'Bao Tran', 'Builder', 'Lents', 78),
  amara: person('amara', 'Amara Nwosu', 'Visionary', 'Lents', 268),
  felix: person('felix', 'Felix Brandt', 'Developer', 'Sellwood', 120),
  sol: person('sol', 'Sol Herrera', 'Creative Orchestrator', 'Cully', 36),
  ingrid: person('ingrid', 'Ingrid Olsen', 'Perfector', 'Kenton', 196),
} as const satisfies Record<string, Person>;

export type PersonId = keyof typeof PEOPLE;

/** The member's own pod: the 144 pattern's middle ring, eight people in Montavilla. */
export const POD: PersonId[] = ['imani', 'dario', 'hana', 'priya', 'tomas', 'june', 'marcus'];

export const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2);
