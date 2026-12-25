import { describe, expect, it } from 'vitest';
import * as v from 'valibot';

import data from '../../public/data/forcing-parts.json';
import pathways from '../../public/data/ssp-pathways/index.json';
import { EMITTED, FORCING_CAUSES, ForcingPartsSchema, WARMING_CAUSES } from './forcingParts';
import { SCENARIOS } from './warmingTypes';

const { forcing, emissions, warming } = v.parse(ForcingPartsSchema, data);
const { assessed, paths } = forcing;
const fails = (changed: unknown): boolean => !v.safeParse(ForcingPartsSchema, changed).success;
const at = (values: readonly number[], year: number, first: number): number =>
  values[year - first] ?? Number.NaN;

describe('what each gas and aerosol does to the climate (#2062)', () => {
  it('adds up to the total the site already shows, on every path and year', () => {
    for (const { name, forcing: total } of pathways.scenarios) {
      const causes = paths.causes[SCENARIOS.find((id) => id === name) ?? 'SSP1-1.9'];
      for (const [year = 0, best = 0] of total) {
        const sum = FORCING_CAUSES.reduce(
          (all, cause) => all + at(causes[cause].best, year, paths.first),
          0,
        );
        // Eight causes and a total, each rounded to 0.01.
        expect(Math.abs(sum - best), `${name} ${String(year)}`).toBeLessThan(0.05);
      }
    }
  });

  it('adds up to the assessed total to 2025', () => {
    assessed.causes.total.best.forEach((total, i) => {
      const sum = FORCING_CAUSES.reduce((all, id) => all + (assessed.causes[id].best[i] ?? 0), 0);
      expect(Math.abs(sum - total), String(assessed.first + i)).toBeLessThan(0.05);
    });
  });

  it('starts every path near the assessed estimate, gas by gas', () => {
    for (const path of SCENARIOS)
      for (const cause of FORCING_CAUSES) {
        const start = at(paths.causes[path][cause].best, 2015, paths.first);
        const then = at(assessed.causes[cause].best, 2015, assessed.first);
        expect(Math.abs(start - then), `${path} ${cause}`).toBeLessThan(0.15);
      }
  });

  it('keeps the cooling of aerosols on the high path, and loses most of it on the very low', () => {
    const last = (path: 'SSP1-1.9' | 'SSP3-7.0') =>
      at(paths.causes[path].aerosols.best, 2100, paths.first);
    expect(last('SSP1-1.9')).toBeCloseTo(-0.14);
    expect(last('SSP3-7.0')).toBeCloseTo(-1.07);
  });

  it('gives a range only where the source has one, and says so of the rest', () => {
    for (const each of Object.values(assessed.causes)) expect(each.low).toBeDefined();
    for (const path of SCENARIOS) {
      const without = Object.entries(paths.causes[path]).filter(([, { low }]) => low === undefined);
      expect(without.map(([id]) => id)).toEqual(['aerosols', 'minor', 'natural']);
      for (const [id] of without)
        expect(forcing.causes.find((cause) => cause.id === id)?.note).toContain('without a range');
    }
  });

  it('has each substance once, meeting its history but for the sulphur its note warns of', () => {
    expect(emissions.substances.map(({ id }) => id)).toEqual([...EMITTED]);
    for (const { id, history, paths: by, note } of emissions.substances)
      for (const path of SCENARIOS) {
        const step = (by[path][0] ?? 0) / (history.at(-1) ?? Number.NaN) - 1;
        if (id === 'so2') expect(note).toContain('starts lower than 2014');
        else expect(Math.abs(step), `${id} ${path}`).toBeLessThan(0.01);
      }
  });

  it('gives each path’s warming by cause as the IPCC’s figure does', () => {
    expect(warming.causes.map(({ id }) => id)).toEqual([...WARMING_CAUSES]);
    expect(SCENARIOS.map((path) => warming.paths[path].total.best)).toEqual([
      1.4, 1.8, 2.7, 3.6, 4.4,
    ]);
    for (const path of SCENARIOS) expect(warming.paths[path].aerosolsLand.high).toBeLessThan(0);
  });

  it('refuses half a range, a value outside it, and a year missing', () => {
    const co2 = assessed.causes.co2;
    const swap = (changed: object) => ({
      ...data,
      forcing: {
        ...forcing,
        assessed: { ...assessed, causes: { ...assessed.causes, co2: changed } },
      },
    });
    expect(fails(swap(co2))).toBe(false);
    expect(fails(swap({ best: co2.best, low: co2.low }))).toBe(true);
    expect(fails(swap({ ...co2, low: co2.best.map((value) => value + 1) }))).toBe(true);
    expect(fails(swap({ best: co2.best.slice(1) }))).toBe(true);
    const [first, ...rest] = emissions.substances;
    const emitted = (changed: object) => ({
      ...data,
      emissions: { ...emissions, substances: [{ ...first, ...changed }, ...rest] },
    });
    expect(fails(emitted({}))).toBe(false);
    expect(fails(emitted({ history: [] }))).toBe(true);
    const lost = { ...paths.causes['SSP1-1.9'], co2: { best: [1] } };
    expect(
      fails({
        ...data,
        forcing: {
          ...forcing,
          paths: { ...paths, causes: { ...paths.causes, 'SSP1-1.9': lost } },
        },
      }),
    ).toBe(true);
    const upside = { best: 1, low: 2, high: 3 };
    const wrong = { ...warming.paths['SSP1-1.9'], co2: upside };
    expect(
      fails({ ...data, warming: { ...warming, paths: { ...warming.paths, 'SSP1-1.9': wrong } } }),
    ).toBe(true);
  });
});
