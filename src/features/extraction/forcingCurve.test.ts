import { parse } from 'valibot';
import { describe, expect, it } from 'vitest';

import file from '../../../public/data/forcing-parts.json';
import { ForcingPartsSchema } from '../../data/forcingParts';
import { SCENARIOS } from '../../data/warmingTypes';
import { listNote, sparkLines } from './curveList';
import { forcingCurve, forcingFacts, forcingShort, FORCING_KEY, signed } from './forcingCurve';
import { haloProfile, reachToFit } from './haloFit';
import { haloMarks } from './haloMarks';
import { BASE, haloFrame, INNERMOST } from './haloShape';
import { haloAhead, haloRecord } from './haloSplit';

const parts = parse(ForcingPartsSchema, file);
const curve = forcingCurve(parts);
const { split } = curve;
if (split === undefined) throw new Error('the forcing has bands both ways');
const high = (year: number) => ({ year, picked: 'SSP3-7.0' as const });

/** How far out each corner of some triangles stands. */
function radii(positions: readonly number[]): number[] {
  return positions.flatMap((x, i) => (i % 3 === 0 ? [Math.hypot(x, positions[i + 1] ?? 0)] : []));
}

describe('what the gases and aerosols do, as the halo carries it (#2062)', () => {
  it('adds up: the gases, less the aerosols, are what is left, every year', () => {
    curve.totals.forEach((gases, i) => {
      const outwards = curve.bands.reduce((sum, { values }) => sum + (values[i] ?? 0), 0);
      // A gas's hundredths of a watt below zero in the first years are drawn as nothing.
      expect(Math.abs(outwards - gases)).toBeLessThan(0.021);
      expect(Math.abs(gases - (split.inward.values[i] ?? 0) - (split.net[i] ?? 0))).toBeLessThan(
        0.021,
      );
    });
    for (const path of curve.paths) {
      const own = split.ahead.get(path.id);
      path.values.forEach((net, i) => {
        const outwards = own?.bands.reduce((sum, { values }) => sum + (values[i] ?? 0), 0) ?? 0;
        expect(outwards - (own?.inward.values[i] ?? 0)).toBeCloseTo(net, 6);
      });
    }
    expect(curve.paths.map(({ id }) => id)).toEqual(SCENARIOS);
  });

  it('says a year’s figures, the record’s and a path’s, and never a path without its name', () => {
    expect(curve.nowWords(2025)).toBe(
      '2025: +3.10 W/m² of extra heat\ngases +4.06, aerosols −0.96',
    );
    expect(curve.nowWords(2026)).toBe(curve.nowWords(2025));
    const path = curve.paths.find(({ id }) => id === 'SSP3-7.0');
    if (path === undefined) throw new Error('no High path');
    expect(curve.aheadWords(path, 2060)).toBe(
      '2060 · High path\n+5.25 W/m² of extra heat\ngases +6.48, aerosols −1.23\na scenario, not a forecast',
    );
    expect(curve.aheadWords({ ...path, id: 'none' as never }, 2060)).not.toContain('W/m²');
    expect(forcingShort(curve, 2025, null)).toBe('+3.10 W/m²');
    expect(forcingShort(curve, 2060, high(2060))).toBe('+5.25 W/m²');
    expect([signed(0), signed(-0.001), signed(-1.5)]).toEqual(['0.00', '0.00', '−1.50']);
    expect(listNote(curve, 2025, null)).toBe(
      '2025, from the record. Gases warm, outwards; aerosols cool, inwards. White: what is left.',
    );
  });

  it('says how sure it is, how its two sources meet, and what is left out', () => {
    const said = Object.fromEntries(forcingFacts(parts));
    expect(said['How sure']).toContain('−0.96, with a 5–95% range from −1.60 to −0.39');
    expect(said['How they compare']).toContain('from −1.22 to −0.79');
    expect(said['Left out']).toContain('With them 2025 comes to +3.37, not +3.10.');
    expect(FORCING_KEY.map(({ name }) => name)).toEqual([
      'CO₂',
      'Methane',
      'Other gases',
      'Aerosols',
    ]);
  });

  it('stands the ring clear of the Earth, with the aerosols inside it and the years inside them', () => {
    for (const tall of [false, true])
      for (const reach of [0.3, 0.9, 2]) {
        const frame = haloFrame(curve, tall, reach);
        expect(frame.base).toBeGreaterThanOrEqual(BASE);
        const all = [
          haloRecord(curve, frame, 2025),
          ...SCENARIOS.map((picked) => haloAhead(curve, frame, { year: 2100, picked })),
        ];
        for (const { positions } of all)
          expect(Math.min(...radii(positions))).toBeGreaterThan(INNERMOST - 0.001);
        const tick = haloMarks(curve, frame, 2025).find(({ kind }) => kind === 'is-tick');
        const [x = 0, y = 0] = tick?.at ?? [];
        expect(Math.hypot(x, y)).toBeLessThan(frame.base - split.depth * frame.scale);
      }
  });

  it('keeps every path’s gases on the screen, not only what is left of them', () => {
    const screen = { width: 1600, height: 900, perRadius: 150 };
    const profile = haloProfile(curve, false);
    const frame = haloFrame(curve, false, reachToFit(screen, profile));
    const { positions } = haloAhead(curve, frame, { year: 2100, picked: 'SSP5-8.5' });
    const across = positions.filter((_, i) => i % 3 === 0);
    const up = positions.filter((_, i) => i % 3 === 1);
    expect(Math.max(...across) * screen.perRadius).toBeLessThanOrEqual(screen.width / 2 - 80 + 1);
    expect(Math.max(...up) * screen.perRadius).toBeLessThanOrEqual(screen.height / 2 - 24 + 1);
  });

  it('draws the followed path’s bands to the year shown, dimmer than the record’s and apart from them', () => {
    const frame = haloFrame(curve, false, 0.9);
    const none = haloAhead(curve, frame, null);
    const some = haloAhead(curve, frame, high(2040));
    const more = haloAhead(curve, frame, high(2060));
    expect(some.positions.length).toBeGreaterThan(none.positions.length);
    // Twenty more years of three bands out and one in, two triangles each.
    expect(more.positions.length - some.positions.length).toBe(20 * 4 * 6 * 3);
    // A year after the record's last, so the two sources are not one band: 2026 to 2040.
    expect(some.positions.length - none.positions.length).toBe(14 * 4 * 6 * 3);
    const brightest = (colours: readonly number[]) => Math.max(...colours.slice(0, 14 * 4 * 18));
    expect(brightest(some.colours)).toBeLessThan(brightest(haloRecord(curve, frame, 2025).colours));
    // The paths' lines start where the record ends, not under it in 2015.
    expect(sparkLines(curve)).toHaveLength(6);
  });

  it('shows no more of a path the reader has not reached', () => {
    const frame = haloFrame(curve, false, 0.9);
    expect(haloAhead(curve, frame, high(2026)).positions).toHaveLength(
      haloAhead(curve, frame, null).positions.length,
    );
  });
});
