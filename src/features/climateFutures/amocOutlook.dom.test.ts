// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { amocOutlook } from './amocOutlook';

describe('Atlantic overturning projections', () => {
  it('compares flow reductions for two paths against the same historical period', () => {
    const outlook = amocOutlook().root;
    expect(outlook.querySelector('caption')?.textContent).toContain('2100 compared with 1995–2014');
    const rows = [...outlook.querySelectorAll('tbody tr')];
    expect(rows.map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
      ['Low SSP1-2.6', '24%', '4–46%'],
      ['Very high SSP5-8.5', '39%', '17–55%'],
    ]);
    expect(outlook.textContent).toContain('medium confidence');
    expect(outlook.textContent).toContain('before 2100');
  });

  it('distinguishes the extended simulations from the IPCC assessment and links to both', () => {
    const outlook = amocOutlook().root;
    expect(outlook.textContent).toContain('2300 or 2500');
    expect(outlook.textContent).toContain('Shallow currents continued');
    expect(outlook.textContent).toContain('cannot establish the odds');
    const links = [...outlook.querySelectorAll('a')];
    expect(links.filter((link) => link.hostname === 'www.ipcc.ch')).toHaveLength(5);
    expect(links.some((link) => link.hostname === 'www.pik-potsdam.de')).toBe(true);
    expect(links.map((link) => link.href)).toContain('https://doi.org/10.1029/2023EF003959');
    expect(links.at(-2)?.href).toBe('https://doi.org/10.1088/1748-9326/adfa3b');
    expect(links.at(-1)?.href).toBe('https://doi.org/10.1088/1748-9326/ae09bd');
    for (const link of links) expect(link.rel).toContain('noopener');
  });
});
