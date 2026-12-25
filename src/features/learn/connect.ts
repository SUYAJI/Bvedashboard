// How a series connects to one member: what in their Blueprint it is close to. Blue says the
// strongest of these on the shelf and all of them on the series page.
import type { View } from '../../show/live.ts';
import type { Series } from './catalog.ts';

/** As much of a member's Blueprint as a series is matched against. */
export interface Blueprint {
  role: View['member']['role'];
  identity: View['me']['identity'];
  project: View['me']['project'];
  projectAbout: string[];
  talents: string[];
}

export const blueprintOf = (view: View): Blueprint => ({
  role: view.member.role,
  identity: view.me.identity,
  project: view.me.project,
  projectAbout: view.me.projectAbout,
  talents: view.me.talents,
});

interface Connection {
  to: string;
  line: string;
  /** How much it counts toward recommending the series. */
  weight: number;
}

const article = (word: string) => (/^[aeiou]/i.test(word) ? 'an' : 'a');
const plain = (text: string) => text.replace(/[.!?]+$/, '');

/** What ties a series to this member, strongest first. Empty for a member it has nothing to say to yet. */
export function personal(series: Series, blueprint: Blueprint | null): Connection[] {
  if (!blueprint) return [];
  const found: Connection[] = [];
  if (blueprint.project && blueprint.projectAbout.some((word) => series.about.includes(word)))
    found.push({
      to: 'Your project',
      line: `Close to what you are working toward: ${plain(blueprint.project)}.`,
      weight: 3,
    });
  if (blueprint.identity && series.identities.includes(blueprint.identity))
    found.push({ to: 'Blueprint DNA', line: `Connects to your ${blueprint.identity} identity.`, weight: 2 });
  const held = blueprint.talents.filter((skill) => series.about.includes(skill));
  if (held.length > 0)
    found.push({
      to: 'Your talents',
      line: `Builds on what you hold: ${held[0].replaceAll('-', ' ')}.`,
      weight: 1,
    });
  if (series.roles.includes(blueprint.role))
    found.push({
      to: 'Your role',
      line: `Made with ${article(blueprint.role)} ${blueprint.role} in mind.`,
      weight: 1,
    });
  return found;
}

/**
 * The one line Blue says about a series on the shelf. Something particular to this member when the
 * series is close to their project or their identity, and otherwise what the series connects to.
 */
export function shelfLine(series: Series, blueprint: Blueprint | null): string {
  const [closest] = personal(series, blueprint);
  return closest && closest.weight >= 2 ? closest.line : series.connects[0].line;
}

/** Everything Blue has to say about a series for this member: what is personal first, then the rest. */
export const connectionsFor = (series: Series, blueprint: Blueprint | null) =>
  [...personal(series, blueprint), ...series.connects.map((c) => ({ ...c, weight: 0 }))].slice(0, 4);

const score = (series: Series, blueprint: Blueprint | null) =>
  personal(series, blueprint).reduce((sum, c) => sum + c.weight, 0);

/** The series in the order Blue would recommend them, the closest to the member's Blueprint first. */
export const recommended = (all: readonly Series[], blueprint: Blueprint | null): Series[] =>
  all
    .map((series, at) => ({ series, at, score: score(series, blueprint) }))
    .sort((a, b) => b.score - a.score || a.at - b.at)
    .map(({ series }) => series);
