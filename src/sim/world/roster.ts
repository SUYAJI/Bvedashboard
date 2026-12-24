// The members who are written, not generated: the people the member meets by name in their pod,
// in the session and around the cohort. Each lives in one of the twelve neighborhoods and takes
// their skills and holdings from the archetype that has their trade.
import type { Id } from '../types.ts';
import type { RoleId } from '../roles.ts';

export interface Named {
  /** Stable across seeds, so scripts can refer to a person. Their engine id is `p-` plus this. */
  key: string;
  name: string;
  role: RoleId;
  neighborhoodId: Id;
  /** A skill that picks out their archetype. */
  trade: string;
}

const named = (key: string, name: string, role: RoleId, neighborhoodId: Id, trade: string): Named => ({
  key,
  name,
  role,
  neighborhoodId,
  trade,
});

/** The pod the visiting member belongs to. One place in it is left for them. */
export const MEMBER_NEIGHBORHOOD: Id = 'montavilla';
export const POD_SIZE = 12;
/** The series host. Nothing is said for him that is not written: the model gives him no needs or offers of its own. */
export const HOST: Id = 'p-michkael';

export const ROSTER: Named[] = [
  named('michkael', 'Michkael Baker', 'Creative Orchestrator', 'cully', 'facilitation'),
  named('theo', 'Theo Vance', 'Builder', 'montavilla', 'carpentry'),
  named('mara', 'Mara Quinn', 'Connector', 'sellwood', 'facilitation'),
  named('imani', 'Imani Okoye', 'Creative Orchestrator', 'montavilla', 'kitchen'),
  named('dario', 'Dario Mendes', 'Perfector', 'montavilla', 'produce'),
  named('hana', 'Hana Kobayashi', 'Connector', 'montavilla', 'childcare'),
  named('priya', 'Priya Raman', 'Developer', 'montavilla', 'data'),
  named('tomas', 'Tomás Rivera', 'Builder', 'montavilla', 'bikes'),
  named('june', 'June Whitfield', 'Storyteller', 'montavilla', 'photography'),
  named('marcus', 'Marcus Bell', 'Visionary', 'montavilla', 'legal'),
  named('lucia', 'Lucía Ferrer', 'Communicator', 'cully', 'translation'),
  named('ezra', 'Ezra Lindqvist', 'Designer', 'kenton', 'painting'),
  named('noor', 'Noor Haddad', 'Storyteller', 'buckman', 'guitar'),
  named('sam', 'Sam Oyelaran', 'Connector', 'alberta', 'truck'),
  named('wren', 'Wren Castillo', 'Communicator', 'foster-powell', 'phone'),
  named('dee', 'Dee Jackson', 'Perfector', 'alberta', 'sewing'),
  named('kai', 'Kai Nakamura', 'Developer', 'st-johns', 'electronics'),
  named('rosa', 'Rosa Delgado', 'Designer', 'foster-powell', 'plants'),
  named('bao', 'Bao Tran', 'Builder', 'lents', 'electrical'),
  named('amara', 'Amara Nwosu', 'Visionary', 'lents', 'nursing'),
  named('felix', 'Felix Brandt', 'Developer', 'sellwood', 'drums'),
  named('sol', 'Sol Herrera', 'Creative Orchestrator', 'cully', 'cleaning'),
  named('ingrid', 'Ingrid Olsen', 'Perfector', 'kenton', 'massage'),
];

export const personIdOf = (key: string): Id => `p-${key}`;
