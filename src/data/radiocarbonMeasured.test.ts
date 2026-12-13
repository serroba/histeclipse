import { describe, expect, it } from 'vitest';

import { measuredIn, measuredText, percentLeft } from './radiocarbonMeasured';

describe('a radiocarbon measurement in an AADR date (#1655)', () => {
  it('Given an age with its lab, Then the age, its error and the lab', () => {
    expect(measuredIn('657-777 calCE (1295±32 BP, Ua-50747)')).toEqual({
      age: 1295,
      error: 32,
      sample: 'Ua-50747',
      pmc: null,
      pooled: false,
      marine: false,
    });
  });

  it('keeps what follows the age as given, however the labs write it', () => {
    expect(measuredIn('2115-1901 calBCE (3625±20 BP; UCIAMS-259738)')?.sample).toBe(
      'UCIAMS-259738',
    );
    expect(measuredIn('8325-8227 calBCE (9059±38 BP, OxA-X-2182-51; UBA-40059)')?.sample).toBe(
      'OxA-X-2182-51, UBA-40059',
    );
    expect(measuredIn('1267-1296 calCE (726±19 BP, MAMS-40602/Otago-590)')?.sample).toBe(
      'MAMS-40602/Otago-590',
    );
    expect(measuredIn('400-550 calCE (1475±75 BP)')?.sample).toBeNull();
    expect(measuredIn('50000-40000 BCE (45,200±1500 BP, OxA-1)')?.age).toBe(45200);
  });

  it('Given percent modern carbon, Then the measurement itself', () => {
    const measured = measuredIn('336-51 calBCE (2116±26 BP, 76.84±0.25 pMC, RTD-10609)');
    expect(measured?.pmc).toEqual({ value: 76.84, error: 0.25 });
    expect(measured?.sample).toBe('RTD-10609');
  });

  it('Given an age pooled from several, or calibrated on the marine curve, Then it says so', () => {
    const pooled = measuredIn(
      '2841-2494 calBCE (4071±21 BP) [R_combine: (4040±25 BP, PSUAMS-9085), (4130±35 BP, Poz-82203)]',
    );
    expect(pooled).toMatchObject({ age: 4071, error: 21, pooled: true, sample: null });
    expect(measuredIn('356-49 calBCE (2196±27 BP, SUERC-97433, marine calibrated)')).toMatchObject({
      marine: true,
      sample: 'SUERC-97433',
    });
  });

  it('Given no measurement, or only the ones pooled without their pooled age, Then none', () => {
    expect(measuredIn(null)).toBeNull();
    expect(measuredIn('550-300 BCE')).toBeNull();
    expect(
      measuredIn('2467-2307 calBCE [R_Combine: (3905±20 BP; UCIAMS-259742), (3910±20 BP; UCIAMS-2'),
    ).toBeNull();
  });

  it('says how much carbon-14 was left, worked out or as measured', () => {
    const measured = measuredIn('657-777 calCE (1295±32 BP, Ua-50747)');
    if (measured === null) throw new Error('no measurement');
    expect(percentLeft(measured)).toBe(85);
    expect(measuredText(measured)).toBe(
      '1,295 ± 32 radiocarbon years (Ua-50747): about 85% of its carbon-14 left',
    );
    const pmc = measuredIn('336-51 calBCE (2116±26 BP, 76.84±0.25 pMC, RTD-10609)');
    if (pmc === null) throw new Error('no measurement');
    expect(measuredText(pmc)).toBe(
      '2,116 ± 26 radiocarbon years (RTD-10609): 76.84 ± 0.25% of modern carbon measured',
    );
    const pooled = measuredIn('1040-1160 calCE (935±16 BP) [R_combine: (895±25 BP, PSUAMS-6686)');
    if (pooled === null) throw new Error('no measurement');
    expect(measuredText(pooled)).toBe(
      '935 ± 16 radiocarbon years, pooled from several measurements: about 89% of its carbon-14 left',
    );
    const marine = measuredIn('356-49 calBCE (2196±27 BP, SUERC-97433, marine calibrated)');
    if (marine === null) throw new Error('no measurement');
    expect(measuredText(marine)).toBe(
      '2,196 ± 27 radiocarbon years (SUERC-97433): about 76% of its carbon-14 left; calibrated by its study on the marine curve',
    );
  });
});
