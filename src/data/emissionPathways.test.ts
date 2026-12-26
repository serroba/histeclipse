import { describe, expect, it } from 'vitest';
import * as v from 'valibot';

import data from '../../public/data/emission-pathways.json';
import { EmissionPathwaysSchema, type PathwayGroup } from './emissionPathways';

const file = v.parse(EmissionPathwaysSchema, data);
const group = (id: PathwayGroup['id']): PathwayGroup => {
  const found = file.groups.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};
const refuses = (changed: unknown): boolean =>
  !v.safeParse(EmissionPathwaysSchema, changed).success;

describe('how much CO₂ four groups of the IPCC’s pathways add (#2062)', () => {
  it('Given the four groups, Then each has the runs the IPCC put in it', () => {
    // Kikstra et al. 2022 (doi:10.5194/gmd-15-9075-2022), Figure 3b, MAGICC.
    expect(file.groups.map(({ id, runs }) => [id, runs])).toEqual([
      ['C1', 97],
      ['C2', 133],
      ['C3', 311],
      ['C6', 97],
    ]);
  });

  it('Given net zero, Then a warmer group gets there later, and the warmest never', () => {
    expect(file.groups.map(({ netZero }) => netZero.year)).toEqual([2052, 2058, 2071, null]);
    expect(group('C3').netZero.runs).toBeLessThan(group('C3').runs);
    expect(group('C6').netZero.runs).toBe(0);
  });

  it('Given overshoot, Then the group named for it passes 1.5 °C by more and ends below it', () => {
    const { warming, added } = group('C2');
    expect(Math.max(...warming)).toBeGreaterThan(Math.max(...group('C1').warming));
    expect(Math.max(...warming)).toBeCloseTo(1.69);
    expect(warming.at(-1)).toBeLessThan(1.5);
    expect(Math.max(...added.best) - (added.best.at(-1) ?? 0)).toBeGreaterThan(300);
  });

  it('Given the credit, Then every author is named, as the licence asks, with its version', () => {
    expect(file.credit).toMatch(
      /^Edward Byers, Volker Krey, .*, Detlef van Vuuren\. AR6 Scenarios/,
    );
    expect(file.credit).toContain('version 1.1, © IIASA 2022');
    expect(file.licence).toContain('not for republishing');
  });

  it('Given the CO₂ left, Then the newer estimate is lower than the IPCC’s less what was emitted since', () => {
    const [ipcc, newer] = file.left;
    expect(ipcc?.below['1.5']).toBe(500);
    expect(newer?.below['1.5']).toBeLessThan(500 - 252);
  });

  it('Given a file with a year missing, a median out of its range or too many arrivals, Then it is refused', () => {
    const [first, ...rest] = file.groups;
    const changed = (over: object): unknown => ({
      ...file,
      groups: [{ ...first, ...over }, ...rest],
    });
    expect(refuses(changed({}))).toBe(false);
    expect(refuses(changed({ warming: first?.warming.slice(1) }))).toBe(true);
    expect(refuses(changed({ added: { ...first?.added, low: first?.added.high } }))).toBe(true);
    expect(refuses(changed({ netZero: { year: 2052, runs: 98 } }))).toBe(true);
  });
});
