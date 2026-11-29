import { describe, expect, it } from 'vitest';

import data from '../../public/data/atmosphere.json';
import {
  co2InYear,
  co2Series,
  co2Text,
  gasAt,
  gasText,
  loadAtmosphere,
  oldestKa,
  type Atmosphere,
  type Gas,
} from './atmosphere';

const serve = (body: unknown) => (): Promise<Response> => Promise.resolve(Response.json(body));

const co2: Gas = {
  id: 'co2',
  name: 'Carbon dioxide',
  unit: 'ppm',
  credit: 'Bereiter et al. 2015',
  doi: '10.1002/2014GL061957',
  preindustrial: 278,
  points: [
    [0, 280, 1],
    [20, 190, 2],
    [800, 200, 3],
  ],
};

describe('the ice-core gases', () => {
  it('load and check, the real file too', async () => {
    const loaded = await loadAtmosphere('atmosphere.json', serve(data));
    expect(loaded.gases.map((gas) => gas.id)).toEqual(['co2', 'ch4']);
    const backwards = {
      ...data,
      gases: [
        {
          ...co2,
          points: [
            [5, 1, 1],
            [1, 1, 1],
          ],
        },
      ],
    };
    await expect(loadAtmosphere('x', serve(backwards))).rejects.toThrow();
  });

  it('read a gas between measurements, with the larger 1σ, and nothing beyond the record', () => {
    expect(gasAt(co2, 10)).toEqual({ value: 235, sigma: 2 });
    expect(gasAt(co2, 20)).toEqual({ value: 190, sigma: 2 });
    expect(gasAt(co2, 0)).toEqual({ value: 280, sigma: 1 });
    expect(gasAt(co2, 900)).toBeNull();
    expect(gasAt(co2, -1)).toEqual({ value: 280, sigma: 1 });
    expect(oldestKa(co2)).toBe(800);
  });

  it('say the level and how it compares with 1750', () => {
    const ch4: Gas = { ...co2, id: 'ch4', name: 'Methane', unit: 'ppb', preindustrial: 729 };
    expect(
      gasText(
        {
          ...ch4,
          points: [
            [0, 700, 0.2],
            [10, 365, 0.4],
          ],
        },
        10,
      ),
    ).toBe('Methane (CH₄): 365 ppb (±1), 50% of the 1750 level (729 ppb).');
    expect(gasText(co2, 20)).toBe(
      'Carbon dioxide (CO₂): 190 ppm (±2), 68% of the 1750 level (278 ppm).',
    );
    expect(gasText(co2, 1000)).toBe(
      'Carbon dioxide (CO₂): the ice cores reach 800,000 years back, not this far.',
    );
  });

  it('find glacial CO₂ near 190 ppm at the Last Glacial Maximum in the real record', async () => {
    const loaded = await loadAtmosphere('atmosphere.json', serve(data));
    const real = loaded.gases[0];
    if (real === undefined) throw new Error('no CO2');
    const lgm = gasAt(real, 21);
    expect(lgm?.value).toBeGreaterThan(180);
    expect(lgm?.value).toBeLessThan(200);
  });
});

describe('carbon dioxide over the years, from the ice and then the air (#1445)', () => {
  const atmosphere = {
    ...data,
    gases: [
      {
        ...co2,
        // 1950 is 0 ka: 1900, 1800 and 1700, then 1990 in the ice, after the measurements begin.
        points: [
          [-0.04, 354, 0.1],
          [0.05, 296, 0.5],
          [0.15, 283, 1],
          [0.25, 277, 1.2],
        ],
      },
    ],
    co2Measured: {
      credit: 'Mauna Loa',
      url: 'https://gml.noaa.gov/ccgg/trends/data.html',
      points: [
        [1959, 315.98, 0.12],
        [1960, 316.91, 0.12],
        [2025, 427.35, 0.12],
      ],
    },
  } as Atmosphere;

  it('Given a year, Then measured from 1959 (the last year’s after it), else from the ice', () => {
    expect(co2InYear(atmosphere, 1960)).toEqual({
      year: 1960,
      value: 316.91,
      sigma: 0.12,
      measured: true,
    });
    expect(co2InYear(atmosphere, 2026)).toEqual({
      year: 2025,
      value: 427.35,
      sigma: 0.12,
      measured: true,
    });
    expect(co2InYear(atmosphere, 1850)?.value).toBeCloseTo(289.5);
    expect(co2InYear(atmosphere, 1850)?.measured).toBe(false);
    expect(co2InYear(atmosphere, 1600)).toBeNull();
    // A measured year missing from the rows falls back to the ice.
    expect(co2InYear(atmosphere, 1990)?.measured).toBe(false);
  });

  it('Given a year, Then the strip says the level, where it was measured, and against 1750', () => {
    expect(co2Text(atmosphere, 2025)).toBe(
      'CO₂: 427 ppm, Mauna Loa’s 2025 mean, ±0.1 · 154% of 1750 (278 ppm)',
    );
    // After the last annual mean, that mean, named by its year.
    expect(co2Text(atmosphere, 2026)).toBe(co2Text(atmosphere, 2025));
    expect(co2Text(atmosphere, 1800)).toBe(
      'CO₂: 283 ppm, in the Antarctic ice, ±1 · 102% of 1750 (278 ppm)',
    );
    expect(co2Text(atmosphere, 1000)).toBe('CO₂: not recorded this far back.');
    expect(co2Text({ ...atmosphere, gases: [] }, 2025)).toContain('not recorded');
  });

  it('Given no carbon dioxide from the ice, Then the measured years only, and none before them', () => {
    const airOnly = { ...atmosphere, gases: [] };
    expect(co2InYear(airOnly, 1850)).toBeNull();
    expect(co2Series(airOnly, 1750, 2026).map(([year]) => year)).toEqual([1959, 1960, 2025]);
  });

  it('Given measured rows out of order, Then the file is refused', async () => {
    const backwards = {
      ...data,
      co2Measured: {
        ...data.co2Measured,
        points: [
          [1960, 316.91, 0.12],
          [1959, 315.98, 0.12],
        ],
      },
    };
    await expect(loadAtmosphere('x', serve(backwards))).rejects.toThrow();
  });

  it('Given a window, Then the ice before 1959 and the air after, oldest first', () => {
    expect(co2Series(atmosphere, 1750, 2026)).toEqual([
      [1800, 283],
      [1900, 296],
      [1959, 315.98],
      [1960, 316.91],
      [2025, 427.35],
    ]);
    expect(co2Series(atmosphere, 1850, 1959)).toEqual([
      [1900, 296],
      [1959, 315.98],
    ]);
  });

  it('Given the real file, Then the ice cores around 1959 agree with Mauna Loa within 2 ppm', () => {
    const real = data as Atmosphere;
    const ice = co2Series(
      { ...real, co2Measured: { ...real.co2Measured, points: real.co2Measured.points.slice(10) } },
      1955,
      1963,
    );
    const mean = ice.reduce((sum, [, ppm]) => sum + ppm, 0) / ice.length;
    expect(ice.length).toBeGreaterThan(10);
    expect(Math.abs(mean - (co2InYear(real, 1959)?.value ?? 0))).toBeLessThan(2);
  });
});
