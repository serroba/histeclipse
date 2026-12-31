// @vitest-environment happy-dom
import { it, expect, vi } from 'vitest';
import * as v from 'valibot';
import data from '../../../public/data/energy-metabolism.json';
import { EnergyMetabolismSchema } from '../../data/energyMetabolism';
import { decade } from '../../data/societyRates';
import { earlierRates } from './earlyEurope';
import { globeSeries } from './estimatedRates';
import { supplement, jointAccount, otherAreas, isGroup } from './historicRates';
import { addNotes } from './balanceNotes';
import { reportingAt } from './reportingPoints';
import { places } from './historicGaps.json';

const file = v.parse(EnergyMetabolismSchema, data);
const before = (code: string) => earlierRates(globeSeries(file, code), code);
const series = (code: string) => supplement(before(code), code);

it('adds the dated sector sums once and never allocates joint accounts to successors', () => {
  const extra = otherAreas();
  const counts = { new: 0, shared: 0, missing: 0, proxy: 0 };
  for (const code of Object.keys(file.countries)) {
    const old = before(code);
    for (const [i, row] of series(code).entries()) {
      const group = jointAccount(code, row.year);
      if (group) {
        counts.shared++;
        expect(row.power).toBeNull();
        expect(extra.find((a) => a.code === group)?.series.some((r) => r.year === row.year)).toBe(
          true,
        );
      }
      if (row.power === null) counts.missing++;
      else if (old[i]?.power === null) {
        expect(row.proxy).toContain('IEA');
        expect(row.person).toBeGreaterThan(0);
        counts.new++;
      } else {
        expect(row.power).toBe(old[i]?.power);
        if (row.person !== old[i]?.person) counts.proxy++;
      }
    }
  }
  expect(counts).toEqual({ new: 29, shared: 154, missing: 215, proxy: 2 });
  expect(extra.flatMap((a) => a.series)).toHaveLength(61);
  const combined = extra.find((a) => a.code === 'XSM')?.series ?? [];
  expect(combined[9]?.note).toContain('with Kosovo');
  expect(combined[10]?.breakBefore).toBe(true);
  expect(decade(combined, 2002, 'power')).toBeNull();
  expect(series('ETH')[2]?.power).toBeCloseTo(638629e3 / (365 * 86400));
  expect(series('ETH')[4]?.breakBefore).toBe(true);
  expect(series('GEO')[0]?.note).toContain('Abkhazia');
  expect(series('MDA')[0]?.note).toContain('Transnistria');
  expect(series('RUS')[2]?.breakBefore).toBe(true);
});

it('keeps the Ukraine assumption confined to the benchmark and following year', () => {
  const rows = series('UKR');
  expect(rows[29]?.person).toBeCloseTo(1692.45, 2);
  expect(rows[30]?.person).toBeCloseTo(1583.63, 2);
  expect(rows[29]?.proxy).toContain('4.634 million');
  expect(rows[28]?.person).toBeNull();
  expect(rows[31]?.person).toBeNull();
  expect(rows[34]?.note).toContain('Displacement');
  expect(rows.filter((p) => p.power !== null && p.person === null)).toHaveLength(9);
});

it('uses dated group markers and separates contextual measurements from final power', () => {
  const visit = vi.fn();
  for (const a of otherAreas()) {
    if (!a.point) throw new Error(a.code);
    expect(reportingAt([], a.point, 1990)).toBe(a.code);
    if (isGroup(a.code)) expect(reportingAt([], a.point, 2024)).toBeNull();
    else expect(a.series).toEqual([]);
  }
  expect(reportingAt([], places.ANT)).toBeNull();
  const note = (code: string, y: number) => {
    const detail = document.createElement('details');
    addNotes(detail, code, y, 0, visit);
    return detail;
  };
  expect(note('NAM', 1990).textContent).toContain('regional total');
  expect(note('MNP', 1991).textContent).toContain('Trust Territory');
  expect(note('BLM', 2010).textContent).toContain('UN scope');
  note('TLS', 2001).querySelector('button')?.click();
  expect(visit).toHaveBeenCalledWith(0, 'IDN', 2001);
  expect(note('TLS', 2002).childElementCount).toBe(0);
  note('SSD', 2011).querySelector('button')?.click();
  expect(visit).toHaveBeenCalledWith(0, 'XSD', 2011);
  expect(note('XSM', 1999).open).toBe(true);
  expect(note('XSD', 2012).textContent).toContain('ended');
  expect(note('LIE', 2024).textContent).toContain('1,110,175 MWh');
  expect(note('MHL', 1990).textContent).toContain('Kwajalein');
  expect(note('MHL', 2005).textContent).toContain('541.38');
  expect(note('MHL', 2006).textContent).not.toContain('541.38');
  expect(note('SMR', 2022).textContent).toContain('Italy');
  expect(note('VAT', 2022).textContent).toContain('Holy See');
  expect(note('MCO', 2022).textContent).toContain('France');
  expect(note('UKR', 2019).open).toBe(true);
  expect(note('UKR', 2020).open).toBe(true);
  expect(note('UKR', 2022).textContent).toContain('UN estimation');
});
