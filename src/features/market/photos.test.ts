import { beforeAll, describe, expect, it } from 'vitest';
import { startEngine, type Engine } from '../../network/engine.ts';
import { selectMarket } from '../../network/select/market.ts';
import { photosOf } from '../projects/photos.ts';
import { photoAt, photoFor } from './photos.ts';

let engine: Engine;
beforeAll(async () => {
  engine = await startEngine();
}, 30_000);

describe('the photograph for a thing', () => {
  it('goes by the word that says most', () => {
    expect(photoFor(['driving', 'truck', 'hauling'])).toBe(photoFor(['truck']));
    expect(photoFor(['childcare', 'care'])).not.toBe(photoFor(['care']));
    expect(photoFor(['tools', 'repair'])).toBe(photoFor(['tools']));
    expect(photoFor(['something new'])).toBe(photoFor([]));
  });

  it('is there for everything on the stall and for every place', () => {
    const stall = selectMarket(engine);
    for (const post of [...stall.offers, ...stall.wanted]) expect(photoFor(post.about)).toBeTruthy();
    for (const offer of stall.places) expect(photoAt(offer.projectId, offer.title)).toBeTruthy();
    const places = engine.world.projects.map((p) => photosOf(p.id).wide);
    expect(new Set(places).size).toBe(places.length);
  });
});
