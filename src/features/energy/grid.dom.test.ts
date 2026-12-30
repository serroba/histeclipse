// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import denmark from '../../../e2e/fixtures/energy/208.json';
import japan from '../../../e2e/fixtures/energy/392.json';
import type { BalanceFile } from './detail';
import { gridView } from './grid';

function synthetic(): BalanceFile {
  const amounts = (n: number) => ({ tj: [n, null, n * 2], estimates: [], notes: {} });
  return {
    ...denmark,
    schemaVersion: 1,
    units: 'TJ',
    first: 2000,
    series: {
      grossElectricity: amounts(100),
      electricityImports: amounts(25),
      electricityExports: amounts(-5),
      electricityOwnUse: amounts(-8),
      electricityLosses: amounts(-12),
      electricity: amounts(100),
    },
  };
}

describe('Electricity grid', () => {
  it('keeps widths comparable on either side of an empty year', () => {
    const file = synthetic();
    const before = gridView(file, 2000);
    expect(before.textContent).toContain('agree within rounding');
    expect(before.querySelector('rect')?.getAttribute('height')).toEqual('40');
    expect(gridView(file, 2001).querySelector('svg')).toBeNull();
    expect(gridView(file, 2002).querySelector('rect')?.getAttribute('height')).toEqual('80');
    expect(gridView({ ...japan, schemaVersion: 1, units: 'TJ' }, 2023).textContent).toContain(
      'Available figures',
    );
  });
  it('keeps the Danish supply gap separate from losses, without adding CHP a second time', () => {
    const view = gridView({ ...denmark, schemaVersion: 1, units: 'TJ' }, 2023);
    expect(view.textContent).toContain('Supply exceeds listed uses by 9,029.427 TJ');
    expect(view.querySelectorAll('path')).toHaveLength(7);
    expect(view.textContent).toContain('Heat plants used 7,296.08 TJ');
    expect(view.textContent).toContain('subtracts 1,733.346 TJ');
    expect(view.textContent).toContain('Net change');
  });
  it('reconciles Denmark without interpreting a missing heat input as a zero', () => {
    const file: BalanceFile = { ...denmark, schemaVersion: 1, units: 'TJ' };
    for (let year = 1990; year <= 2024; year++) {
      expect(gridView(file, year).textContent).toContain('agree within rounding');
    }
    const first = gridView(file, 1990);
    expect(first.textContent).toContain('No separate electricity input');
    expect(first.textContent).toContain('adds 14.4 TJ');
  });
  it('keeps an unexplained gap when additional terms cannot reconcile it', () => {
    const file = synthetic();
    file.series['electricityStatisticalDifference'] = { tj: [1], estimates: [], notes: {} };
    file.series['electricityToHeat'] = { tj: [-1], estimates: [], notes: {} };
    file.series['grossElectricity'] = { tj: [107], estimates: [], notes: {} };
    expect(gridView(file, 2000).textContent).toContain('grey gap');
  });
  it('checks the rounding boundary in either direction and suppresses incompatible signs', () => {
    const file = synthetic();
    const delivered = file.series['electricity'];
    if (!delivered) throw new Error('Missing test series');
    delivered.tj[0] = 100.003;
    expect(gridView(file, 2000).textContent).toContain('agree within rounding');
    delivered.tj[0] = 100.004;
    expect(gridView(file, 2000).textContent).toContain('Listed uses exceed supply by 0.004 TJ');
    delivered.tj[0] = -1;
    expect(gridView(file, 2000).querySelector('svg')).toBeNull();
    for (const series of Object.values(file.series)) series.tj[0] = 0;
    expect(gridView(file, 2000).textContent).toContain('zero');
  });
});
