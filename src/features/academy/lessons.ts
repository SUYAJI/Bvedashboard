// The Academy's guided experiences. Each one teaches a single principle of the network by having
// the member do it, one action per step.
export const LESSON_IDS = ['soup', 'dna', 'dollar', 'surplus'] as const;
export type LessonId = (typeof LESSON_IDS)[number];

export interface LessonInfo {
  id: LessonId;
  title: string;
  /** The principle, in a few words. */
  principle: string;
  steps: number;
  /** What the member did, said back to them at the end. */
  learned: string;
  /** What the same thing runs on in a real build. */
  real: string;
}

export const LESSONS: Record<LessonId, LessonInfo> = {
  soup: {
    id: 'soup',
    title: 'Stone Soup',
    principle: 'Have, want, agree',
    steps: 3,
    learned: 'Nobody had enough alone. A handful of haves and two agreements made a dinner.',
    real: 'Each have and want is a link in that person’s own perspective. The match and the agreement are a flow in the pod’s neighbourhood.',
  },
  dna: {
    id: 'dna',
    title: 'Find your role',
    principle: 'Blueprint DNA',
    steps: 6,
    learned:
      'Five choices were enough to see where you lean. Blue words everything for that role from here on.',
    real: 'Your Blueprint DNA lives in your own perspective. A pod’s flows can ask for a role before a step is signed.',
  },
  dollar: {
    id: 'dollar',
    title: 'Where a dollar goes',
    principle: 'Circulation',
    steps: 3,
    learned:
      'At the chain, $14 of your $100 stayed. Between three neighbors, the same $100 did $244 of work before it left.',
    real: 'Community credits move the same way between pods, and every hop is a signed agreement anyone in the pod can check.',
  },
  surplus: {
    id: 'surplus',
    title: 'Split a surplus',
    principle: 'Deciding together',
    steps: 3,
    learned:
      'Every group got its floor before anyone got more, and the split only stood once the pod signed it.',
    real: 'The floors are the pod’s social DNA. The proposal is a flow, each signature is a vote, and the result is a receipt.',
  },
};

export const nextLesson = (id: LessonId): LessonId | null => LESSON_IDS[LESSON_IDS.indexOf(id) + 1] ?? null;
