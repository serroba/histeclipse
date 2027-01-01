import { describe, expect, it } from 'vitest';

import data from '../../../public/data/black-holes.json' with { type: 'json' };
import { ARMS } from '../../astro/milkyWay';
import type { BlackHole } from '../../data/blackHoles';
import type { StarPoints } from '../../data/nearbyStars';
import { systems } from '../../data/planetarySystems';
import { sunInModel } from './galaxyPlacement';
import { hereAt } from './hereSearch';
import { galaxyThings, HERE_KINDS, type HerePlaces } from './hereThings';

const holes = data.holes as readonly BlackHole[];

/** The Galaxy face on at ten pixels a kiloparsec, and the stars at a pixel a light-year. */
const places: HerePlaces = {
  place: ([x, y]) => [x * 10, y * 10],
  placeStar: ([x, y]) => [x, y],
};

/** Stars placed as the catalogue's parallaxes say, each system's along x. */
function starsOf(): StarPoints {
  const count = Math.max(...systems.map(({ index }) => index)) + 1;
  const positions = new Float32Array(count * 3);
  for (const { index, parallax } of systems) positions[index * 3] = 3261.563777 / parallax;
  return { count, positions, absolute: new Float32Array(count), colours: positions };
}

const named = (things: ReturnType<typeof galaxyThings>, kind: string) =>
  things.filter((thing) => thing.kind === kind);

describe('what a tap on the Galaxy can find (#2334)', () => {
  it('holds the Sun, every black hole with the centre’s, the nebulae, and each arm along its length', () => {
    const things = galaxyThings(places, { holes, stars: null });
    const [sunX, sunY] = sunInModel(0);
    expect(named(things, 'stars')).toMatchObject([
      {
        key: 'sun',
        at: [sunX * 10, sunY * 10],
        what: { name: 'The Sun', to: { 'data-pick': 'galaxy:sun' } },
      },
    ]);
    const found = named(things, 'black-holes');
    expect(found).toHaveLength(holes.length + 2);
    expect(found[0]).toMatchObject({
      key: 'centre',
      at: [0, 0],
      known: 0,
      what: { name: 'Sagittarius A*', kind: 'giant', to: { 'data-pick': 'galaxy:centre' } },
    });
    // The disputed one stands with the black hole a star left in the same cluster.
    const at = (key: string) => found.find((thing) => thing.key === key)?.at ?? [NaN, NaN];
    const [x, y] = at('omega-centauri');
    const [otherX, otherY] = at('omega-centauri-bh2');
    expect(Math.hypot(x - otherX, y - otherY)).toBeLessThan(1);
    expect(found.find(({ key }) => key === 'omega-centauri')?.what).toMatchObject({
      note: 'A middleweight, if it is there',
      first: '17,700 light-years',
    });
    expect(named(things, 'nebulae').map(({ what }) => what.to)).toEqual(
      expect.arrayContaining([{ 'data-nebula': 'carina' }]),
    );
    expect(named(things, 'nebulae').some(({ key }) => key === 'sn1987a')).toBe(false);
    // The nearest the Sun leads, as in the nebulae's own list.
    expect(named(things, 'nebulae').map(({ what }) => what.name)).toEqual([
      'HH 47',
      'Lagoon Nebula',
      'Pillars of Creation',
      'Carina Nebula',
    ]);
    const arms = named(things, 'arms');
    expect(new Set(arms.map(({ key }) => key))).toEqual(new Set(ARMS.map(({ id }) => id)));
    expect(arms.every(({ spread }) => spread === true)).toBe(true);
    expect(arms.length).toBeGreaterThan(ARMS.length * 10);
    expect(named(things, 'planets')).toEqual([]);
  });

  it('says of each black hole what kind it is and how far, the best known ranked first', () => {
    const things = named(galaxyThings(places, { holes, stars: null }), 'black-holes');
    const bh1 = things.find(({ key }) => key === 'gaia-bh1');
    expect(bh1).toMatchObject({
      known: 1,
      what: {
        name: 'Gaia BH1',
        kind: 'quiet',
        note: 'Quiet, with a star',
        to: { 'data-pick': 'galaxy:gaia-bh1' },
      },
    });
    expect(bh1?.what.first).toMatch(/^1,5\d\d light-years$/);
    expect(things.find(({ key }) => key === 'cygnus-x1')?.known).toBe(2);
    expect(things.filter(({ known }) => known === undefined)).toHaveLength(holes.length - 1);
  });

  it('places the stars with planets once the stars are here, the best known first', () => {
    const things = named(galaxyThings(places, { holes: [], stars: starsOf() }), 'planets');
    expect(things).toHaveLength(systems.length);
    const proxima = things.find(({ key }) => key === '70890');
    expect(proxima).toMatchObject({
      known: 0,
      what: { name: 'Proxima Centauri', to: { 'data-pick': 'galaxy:system-70890' } },
    });
    expect(proxima?.what.first).toBe('4.2 light-years');
    expect(proxima?.at?.[0]).toBeCloseTo(4.24, 1);
    // One planet is "1 planet": no system is listed with none.
    const notes = new Set(things.map(({ what }) => what.note));
    expect(notes.has('1 planet')).toBe(true);
    expect(notes.has('0 planets')).toBe(false);
    // The rest follow the best known, the nearest the Sun first.
    const order = [...things].sort((a, b) => (a.known ?? 0) - (b.known ?? 0));
    expect(order.slice(0, 4).map(({ what }) => what.name)).toEqual([
      'Proxima Centauri',
      'Tau Ceti',
      '51 Pegasi',
      'HR 8799',
    ]);
  });

  it('lists the crowd round the Sun kind by kind, as many as the lists hold', () => {
    const things = galaxyThings(places, { holes, stars: starsOf() });
    const [sunX, sunY] = sunInModel(0);
    // Wide enough for every nebula and star with planets, as from outside the Galaxy.
    const found = hereAt(things, [sunX * 10, sunY * 10], HERE_KINDS, { radius: 30 });
    expect(found.groups.map(({ kind }) => kind)).toEqual([
      'stars',
      'black-holes',
      'nebulae',
      'arms',
    ]);
    expect(found.groups[0]?.members.map(({ name }) => name)).toEqual(['The Sun']);
    expect(found.groups[1]?.members[0]?.name).toBe('Gaia BH1');
    expect(found.groups[2]?.count).toBe(4);
    expect(found.groups[3]?.members[0]?.name).toBe('Local arm');
  });
});
