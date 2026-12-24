// Five choices that place a member among the nine Blueprint DNA roles. Each answer leans toward a
// first role and, more lightly, toward one or two others.
import { ROLE_IDS, type RoleId } from '../../blueprint/roles.ts';

export interface Question {
  prompt: string;
  options: Array<{ text: string; leans: RoleId[] }>;
}

export const QUESTIONS: Question[] = [
  {
    prompt: 'A Saturday with nothing planned. You would rather…',
    options: [
      { text: 'Fix the thing that has been broken for a month', leans: ['Builder', 'Perfector'] },
      { text: 'Get people around a table', leans: ['Connector', 'Creative Orchestrator'] },
      { text: 'Make something nobody asked for', leans: ['Designer', 'Storyteller', 'Visionary'] },
    ],
  },
  {
    prompt: 'The kitchen needs its range hood wired. You…',
    options: [
      { text: 'Pick up the tools', leans: ['Builder', 'Developer'] },
      { text: 'Know exactly who to call', leans: ['Connector', 'Communicator'] },
      { text: 'Draw how the whole room should work', leans: ['Designer', 'Visionary'] },
    ],
  },
  {
    prompt: 'A meeting is going in circles. You…',
    options: [
      { text: 'Name the decision and the clock', leans: ['Creative Orchestrator', 'Perfector'] },
      { text: 'Say out loud what everyone is circling', leans: ['Communicator', 'Storyteller'] },
      { text: 'Build a rough version so people can react', leans: ['Developer', 'Builder'] },
    ],
  },
  {
    prompt: 'Your pod has twelve ideas. You want to…',
    options: [
      { text: 'Find the one that matters most', leans: ['Visionary', 'Creative Orchestrator'] },
      { text: 'Make a board so nothing gets lost', leans: ['Developer', 'Perfector'] },
      { text: 'Tell the story of the first one that works', leans: ['Storyteller', 'Communicator'] },
    ],
  },
  {
    prompt: 'What would you love to be thanked for?',
    options: [
      { text: 'It works, and it will keep working', leans: ['Perfector', 'Builder', 'Developer'] },
      { text: 'They met because of you', leans: ['Connector', 'Creative Orchestrator'] },
      { text: 'They finally saw it', leans: ['Designer', 'Storyteller', 'Visionary'] },
    ],
  },
];

export type Scores = Record<RoleId, number>;

/** Weights for the answers given so far. The first lean of an option counts double. */
export function score(answers: number[]): Scores {
  const scores = Object.fromEntries(ROLE_IDS.map((id) => [id, 0])) as Scores;
  answers.forEach((choice, q) => {
    QUESTIONS[q]?.options[choice]?.leans.forEach((role, i) => {
      scores[role] += i === 0 ? 2 : 1;
    });
  });
  return scores;
}

/** Roles from strongest to weakest. Ties keep the order of the 2015 card. */
export const ranked = (scores: Scores): RoleId[] => [...ROLE_IDS].sort((a, b) => scores[b] - scores[a]);
