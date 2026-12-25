import { describe, expect, it } from 'vitest';
import { SERIES, seriesOf } from './catalog.ts';
import { connectionsFor, personal, recommended, shelfLine, type Blueprint } from './connect.ts';

const NEW: Blueprint = { role: 'Connector', identity: null, project: null, projectAbout: [], talents: [] };
const GROWER: Blueprint = {
  role: 'Builder',
  identity: 'Steward',
  project: 'A seed library for the block.',
  projectAbout: ['land', 'gardening'],
  talents: ['gardening', 'carpentry'],
};

describe('the catalog', () => {
  it('gives every series a cover, a season of episodes and three connections', () => {
    expect(new Set(SERIES.map((s) => s.id)).size).toBe(SERIES.length);
    for (const series of SERIES) {
      expect(series.cover).toBeTruthy();
      expect(series.episodes.length).toBeGreaterThanOrEqual(3);
      expect(series.connects).toHaveLength(3);
      expect(new Set(series.episodes.map((e) => e.id)).size).toBe(series.episodes.length);
    }
  });
});

describe('how a series connects to a member', () => {
  it('says nothing personal before the engine has answered', () => {
    expect(personal(SERIES[0], null)).toEqual([]);
    expect(connectionsFor(SERIES[0], null)).toHaveLength(3);
  });

  it('names the project, the identity and a talent when the series is close to them', () => {
    const lines = personal(seriesOf('bioregional-design')!, GROWER).map((c) => c.line);
    expect(lines[0]).toBe('Close to what you are working toward: A seed library for the block.');
    expect(lines).toContain('Connects to your Steward identity.');
    expect(lines).toContain('Builds on what you hold: gardening.');
  });

  it('recommends the closest series first and keeps the catalog’s order between equals', () => {
    // Both of these are about land, speak to a Steward and suit a Builder who gardens.
    expect(
      recommended(SERIES, GROWER)
        .slice(0, 2)
        .map((s) => s.id),
    ).toEqual(['regenerative-finance', 'bioregional-design']);
    const forNew = recommended(SERIES, NEW);
    expect(forNew).toHaveLength(SERIES.length);
    // A newcomer is a Connector with nothing else, so series made with one in mind lead.
    expect(forNew[0].roles).toContain('Connector');
  });

  it('never shows more than four lines', () => {
    for (const series of SERIES) expect(connectionsFor(series, GROWER).length).toBeLessThanOrEqual(4);
  });
});

describe('the line Blue says on the shelf', () => {
  it('is about the member only when the series is close to their project or identity', () => {
    const coop = seriesOf('cooperative-economics')!;
    // A newcomer's role alone is not enough to say something personal.
    expect(shelfLine(coop, NEW)).toBe(coop.connects[0].line);
    expect(shelfLine(seriesOf('bioregional-design')!, GROWER)).toContain('A seed library for the block');
    expect(shelfLine(coop, null)).toBe(coop.connects[0].line);
  });
});
