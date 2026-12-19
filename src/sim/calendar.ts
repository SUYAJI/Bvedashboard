// The simulated calendar. Week 0 is the week of Monday 5 October 2026, so the
// first months of play run from harvest into winter. Seasonal factors are
// assumptions for a Pacific Northwest city, listed on the model page.

export const START_DATE = Date.UTC(2026, 9, 5); // 5 Oct 2026
const DAY = 86_400_000;

export function dateOf(week: number): Date {
  return new Date(START_DATE + week * 7 * DAY);
}

/** 0 = January. Uses the Wednesday of the week. */
export function monthOf(week: number): number {
  return new Date(START_DATE + (week * 7 + 2) * DAY).getUTCMonth();
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function weekLabel(week: number): string {
  const d = dateOf(week);
  return `${d.getUTCDate()} ${SHORT[d.getUTCMonth()]}`;
}

export function monthName(week: number): string {
  return MONTHS[monthOf(week)];
}

export function seasonName(week: number): 'winter' | 'spring' | 'summer' | 'autumn' {
  const m = monthOf(week);
  return m === 11 || m <= 1 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn';
}

/** Share of a full-season harvest that gardens and farms produce in this month. */
export const HARVEST_BY_MONTH = [0.15, 0.2, 0.35, 0.5, 0.7, 0.9, 1.1, 1.2, 1.15, 1.0, 0.6, 0.25];
/** Native plant starts are available from autumn to early spring (bare-root season). */
export const PLANTS_BY_MONTH = [1, 1, 0.8, 0.4, 0.1, 0, 0, 0, 0.3, 0.8, 1, 1];
/** How many more housing and food needs appear than in a mild month. */
export const NEED_PRESSURE_BY_MONTH = [1.6, 1.5, 1.2, 1, 1, 0.9, 0.9, 0.9, 1, 1.1, 1.4, 1.6];

export function harvestFactor(week: number): number {
  return HARVEST_BY_MONTH[monthOf(week)];
}
export function plantFactor(week: number): number {
  return PLANTS_BY_MONTH[monthOf(week)];
}
export function needPressure(week: number): number {
  return NEED_PRESSURE_BY_MONTH[monthOf(week)];
}

/** Share of promised volunteer hours that actually turn up: holidays and August thin the crews. */
export function availability(week: number): number {
  const d = dateOf(week);
  const m = d.getUTCMonth();
  const day = d.getUTCDate();
  if ((m === 11 && day >= 18) || (m === 0 && day <= 3)) return 0.6;
  if (m === 7) return 0.85;
  return 1;
}

/** Outdoor work parties lose people in the rain. */
export function outdoorFactor(week: number): number {
  const m = monthOf(week);
  return m >= 10 || m <= 1 ? 0.6 : 1;
}

/** Heating raises the running cost of houses, halls and kitchens. */
export function heatingFactor(week: number): number {
  const m = monthOf(week);
  return m >= 10 || m <= 2 ? 1.25 : 1;
}
