import { expect, it } from 'vitest';
import index from '../../../public/data/sealevel-projections/index.json';
import type { SeaLevels } from './seaLevel';
import { LONGEST, MOUTH, rises, risesPicked, standings, unraised } from './thamesModel';

const standing = (year: number) => standings(year).map((step) => step.standing);

it('takes the steps in order, each due from its own year', () => {
  expect(standing(2029)).toEqual(['next', 'later', 'later', 'later', 'later', 'later']);
  expect(standing(2040)).toEqual(['due', 'due', 'next', 'later', 'later', 'later']);
  expect(standing(2100)).toEqual(['due', 'due', 'due', 'due', 'due', 'next']);
});

it('tells the baseline: what falls short if nothing is raised', () => {
  expect(unraised(2039)).toContain('still expected to give the protection');
  expect(unraised(2040)).toBe(
    'Walls downstream are too low for the storm tides they are meant to stop.',
  );
  expect(unraised(2050)).toContain('meant to stop, and some walls upstream');
  expect(unraised(2100)).toMatch(/^Walls downstream .+, some walls upstream .+, and the Thames/);
});

/** The one sea point nearest the river's mouth, painted with a median and its likely range. */
function sea(paths: readonly (readonly [scenario: string, r: number, g: number, b: number])[]) {
  const maps = paths.map(([scenario, r, g, b]) => {
    const pixels = new Uint8ClampedArray(361 * 181 * 4);
    pixels.set([r, g, b, 255], 4 * ((90 - 52) * 361 + 181 + 1));
    return { scenario, year: 2100, pixels };
  });
  return { index, maps } as unknown as SeaLevels;
}

it('sets the rise the plan prepares for over the paths’ at the river’s mouth', () => {
  expect(MOUTH.latitude).toBeCloseTo(51.44);
  const [plan, ...none] = rises(null, []);
  expect(plan).toMatchObject({ cm: 115, range: null });
  expect(none).toEqual([]);
  const rows = rises(
    sea([
      ['SSP1-2.6', 90, 80, 100],
      ['SSP5-8.5', 104, 90, 120],
    ]),
    ['SSP5-8.5', 'SSP3-7.0'],
  );
  // The path with no map is left out, not guessed.
  expect(rows.map(({ name, cm, range, shown }) => [name, cm, range, shown])).toEqual([
    ['The plan', 115, null, false],
    ['Low', 53, [14, 92], false],
    ['Very high', 108, [53, 171], true],
  ]);
  expect(LONGEST).toBeGreaterThan(115);
});

it('tells each path picked’s rise beside the plan’s, and none where the maps leave a path out (#2398)', () => {
  const told = risesPicked(sea([['SSP2-4.5', 90, 80, 100]]), ['SSP2-4.5', 'SSP3-7.0']);
  expect(told.plan).toMatchObject({ name: 'The plan', cm: 115, range: null });
  // In the order picked, by the names the years' bar gives them; no figure is borrowed.
  expect(told.paths).toEqual([
    {
      name: 'Intermediate path',
      rise: { name: 'Intermediate', cm: 53, range: [14, 92], shown: false },
    },
    { name: 'High path', rise: null },
  ]);
});
