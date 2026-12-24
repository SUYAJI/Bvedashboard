// The time of day decides the greeting and the photograph behind the glass.
export type Daypart = 'morning' | 'afternoon' | 'evening';

export const daypart = (hour: number): Daypart =>
  hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 18 ? 'afternoon' : 'evening';

export const GREETING: Record<Daypart, string> = {
  morning: 'Good morning.',
  afternoon: 'Good afternoon.',
  evening: 'Good evening.',
};
