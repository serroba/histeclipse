import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import STATES from './countryStates.json' with { type: 'json' };
import { loadEmpireCentury, territoriesIn } from './empires';
import { countryAt, countryShapes, loadNationalCarbon, OUTLINE_YEAR } from './nationalCarbon';

const served = (url: string): Promise<Response> =>
  Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8')));
const century = await loadEmpireCentury('/data/empires/2000.json', served);
const shapes = countryShapes(century);
const emitted = await loadNationalCarbon('emitted', '/', served);
const warming = await loadNationalCarbon('warming', '/', served);

describe('each country’s part of the carbon budget (#535)', () => {
  it('Given a country and a year, Then its fossil and land-use CO₂, and their sum', () => {
    expect([emitted.first, emitted.last]).toEqual([1850, 2024]);
    expect(emitted.names.get('CHN')).toBe('China');
    const china = emitted.value('CHN', 2024);
    expect(china?.fossil).toBeCloseTo(12290, -1);
    expect(china?.land).toBeCloseTo(-248, -1);
    expect(china?.total).toBeCloseTo(12042, -1);
    expect(emitted.value('CHN', 1849)).toBeNull();
    expect(emitted.value('XXX', 2024)).toBeNull();
    // Kosovo, among the source's other codes, has fossil CO₂ only.
    expect(emitted.value('KSV', 2024)).toEqual({ fossil: 8.05, land: null, total: 8.05 });
  });

  it('Given the warming, Then its two parts add up to its three gases, and the countries to the world', () => {
    expect([warming.first, warming.last]).toEqual([1851, 2024]);
    expect(warming.value('USA', 2024)?.total).toBeCloseTo(0.296, 3);
    const world = warming.world(2024)?.total ?? 0;
    expect(world).toBeCloseTo(1.216 + 0.3765 + 0.0854, 2);
    const sum = [...warming.names.keys()]
      .filter((code) => code !== 'GLOBAL')
      .reduce((total, code) => total + (warming.value(code, 2024)?.total ?? 0), 0);
    expect(sum).toBeCloseTo(world, 2);
  });
});

describe('the countries’ outlines', () => {
  it('Given the states drawn in 2024, Then every one named is among them, and used once', () => {
    const drawn = new Set(territoriesIn(century, OUTLINE_YEAR).map(({ name }) => name));
    const named = Object.values(STATES).flat();
    expect(named.filter((name) => !drawn.has(name))).toEqual([]);
    expect(new Set(named).size).toBe(named.length);
    // Left uncoloured, having no numbers of their own.
    expect([...drawn].filter((name) => !named.includes(name)).sort()).toEqual([
      'British Overseas Territories',
      'Principality of Monaco',
      'Russian-occupied territories',
      'Turkish Republic of Northern Cyprus',
    ]);
  });

  it('Given the countries that emit most, Then all but Hong Kong have an outline', () => {
    const outlined = new Set(shapes.map(({ code }) => code));
    const missing = [...emitted.names.keys()].filter(
      (code) =>
        code !== 'GLOBAL' && !outlined.has(code) && (emitted.value(code, 2024)?.total ?? 0) > 3,
    );
    expect(missing).toEqual(['HKG']);
  });

  it.each([
    ['Beijing', 39.9, 116.4, 'CHN'],
    ['Alaska', 65, -152, 'USA'],
    ['Lesotho, within South Africa', -29.5, 28.3, 'LSO'],
    ['Johannesburg', -26.2, 28, 'ZAF'],
    ['Greenland', 72, -40, 'GRL'],
    ['Jutland', 56, 9, 'DNK'],
    ['the Faroes', 62.1, -6.9, 'FRO'],
    ['New Caledonia', -21.4, 165.5, 'NCL'],
    ['French Guiana', 4, -53, 'FRA'],
    ['Comoros', -11.6, 43.25, 'COM'],
    ['Cabinda', -5.1, 12.4, 'AGO'],
    ['Chukotka, up to the date line', 67, 176, 'RUS'],
    ['the Atlantic', 30, -40, null],
  ])('Given a tap on %s, Then its country', (_, latitude, longitude, code) => {
    expect(countryAt(shapes, { latitude, longitude })).toBe(code);
  });
});
