import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';

import { corners, isAquifer, isSquare, loadGroundwater, type Groundwater } from './groundwater';
import providers from './scientificProviders.json' with { type: 'json' };

const folder = 'e2e/fixtures/groundwater/';
const manifest = readFileSync(`${folder}manifest.json`);
const file = gunzipSync(readFileSync(`${folder}groundwater.json.gz`));
const answers = (body: Uint8Array) => (url: string) =>
  Promise.resolve(new Response(new Uint8Array(url.endsWith('/manifest.json') ? manifest : body)));

describe('the groundwater (#2081)', () => {
  let water: Groundwater;
  beforeAll(async () => {
    water = await loadGroundwater(answers(file));
  });

  it('Given the pinned release, Then its aquifers and squares read as the makers count them', () => {
    expect(createHash('sha256').update(manifest).digest('hex')).toBe(
      providers.groundwater.manifestSha256,
    );
    expect(water).toMatchObject({ first: 1950, last: 2022, against: 2000 });
    expect(water.aquifers).toHaveLength(1693);
    // The paper: 36% drop by more than 0.1 m a year, and 12% by more than half a metre.
    const over = (metres: number) => water.aquifers.filter(({ trend }) => trend > metres).length;
    expect([over(0.1), over(0.5)]).toEqual([608, 209]);
    const houston = water.squares.find(({ south, west }) => south === 29 && west === -96);
    expect(houston?.change[0]).toBeCloseTo(-14.9);
    expect(houston?.change[2020 - 1950]).toBeCloseTo(-11);
    expect(water.squares.every(({ change }) => change[50] === 0)).toBe(true);
  });

  it('Given a ring packed as steps, Then its corners come back in degrees, on Earth', () => {
    expect(corners([1000, -2000, 50, 0, -25, 125])).toEqual([10, -20, 10.5, -20, 10.25, -18.75]);
    const places = water.aquifers.flatMap(({ rings }) => rings.flat());
    expect(places.every((degrees) => Math.abs(degrees) <= 180)).toBe(true);
  });

  it('Given a row that is not as it should be, Then it is refused', () => {
    const ring = [1000, 1000, 10, 0, 0, 10];
    expect(isAquifer(['Here', 0.2, 3, [ring]])).toBe(true);
    for (const row of [
      'Here',
      ['Here', 0.2, 3],
      [7, 0.2, 3, [ring]],
      ['', 0.2, 3, [ring]],
      ['Here', '0.2', 3, [ring]],
      ['Here', 0.2, 0, [ring]],
      ['Here', 0.2, 3, 'ring'],
      ['Here', 0.2, 3, []],
      ['Here', 0.2, 3, ['ring']],
      ['Here', 0.2, 3, [[1000, 1000]]],
      ['Here', 0.2, 3, [[...ring, 1]]],
      ['Here', 0.2, 3, [[...ring.slice(1), 0.5]]],
    ])
      expect(isAquifer(row)).toBe(false);
    expect(isSquare([29, -96, 12, [null, 0, -3]])).toBe(true);
    for (const row of [
      null,
      [29, -96, 12],
      [90, -96, 12, [0]],
      [29, 180, 12, [0]],
      [29, -96, 0, [0]],
      [29, -96, 12, 'none'],
      [29, -96, 12, [0.5]],
    ])
      expect(isSquare(row)).toBe(false);
  });

  it('Given a file changed on its way, Then it is refused', async () => {
    const other = new TextEncoder().encode(file.toString('utf8').replace('Cuyama', 'Cuyamo'));
    await expect(loadGroundwater(answers(other))).rejects.toThrow();
  });
});
