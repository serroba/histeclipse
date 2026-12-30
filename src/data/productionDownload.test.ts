import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const directory = 'public/downloads/energy-production/';
const csv = readFileSync(directory + 'production.csv', 'utf8');

it('preserves 65 years of world production, including absent sources and reported zeros', () => {
  const [header, ...rows] = csv.trimEnd().split('\n');
  expect(header).toBe(
    'Year,Area,Unit,World total,Biodiesel,Biomass and Waste,Coal,Fuel Ethanol,Gas,Geothermal,Hydroelectricity,Nuclear,Oil,"Solar, Tide, Wave, Fuel Cell",Wind,Peat',
  );
  expect(rows).toHaveLength(65);
  for (const [index, row] of rows.entries()) {
    const year = 1900 + index;
    // Only the header has a quoted field containing commas.
    const fields = row.split(',');
    expect(fields).toHaveLength(16);
    const [
      date,
      area,
      unit,
      total,
      biodiesel,
      biomass,
      coal,
      ethanol,
      gas,
      geothermal,
      hydro,
      nuclear,
      oil,
      solarGroup,
      wind,
      peat,
    ] = fields;
    expect([date, area, unit]).toEqual([String(year), 'World', 'Mtoe']);
    expect([biodiesel, biomass, ethanol, solarGroup, wind]).toEqual(['', '', '', '', '']);
    const reported = [coal, gas, hydro, oil, peat, geothermal, nuclear];
    for (const value of reported) expect(value).toMatch(/^\d+(?:\.\d+)?$/);
    for (const value of [coal, gas, hydro, oil, peat]) expect(Number(value)).toBeGreaterThan(0);
    expect(Number(geothermal) === 0).toBe(year < 1916);
    expect(Number(nuclear) === 0).toBe(year < 1956);
    const sum = reported.map(Number).reduce((a, b) => a + b, 0);
    expect(Math.abs(Number(total) - sum)).toBeLessThan(1e-9);
  }
});

it('keeps attribution, share-alike terms and a matching checksum with the extract', () => {
  const credit = readFileSync(directory + 'README.txt', 'utf8');
  expect(credit).toContain('Bouda Etemad and Jean Luciani, World Energy Production 1800–1985');
  expect(credit).toContain('Droz, 1991');
  expect(credit).toContain('https://www.theshiftdataportal.org/energy/primary-energy');
  expect(credit).toContain('https://www.theshiftdataportal.org/legal-notice');
  expect(credit).toContain('https://creativecommons.org/licenses/by-sa/3.0/');
  expect(credit).toContain('production.csv\n' + createHash('sha256').update(csv).digest('hex'));
});
