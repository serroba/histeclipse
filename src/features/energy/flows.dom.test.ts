// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import denmark from '../../../e2e/fixtures/energy/208.json';
import { createDetail, type BalanceFile } from './detail';
import { flowView, sankey } from './flows';

const column = (...tj: (number | null)[]) => ({ tj, estimates: [], notes: {} });
const sample: BalanceFile = {
  schemaVersion: 1,
  sources: ['unEnergyBalances'],
  credit: 'Synthetic example',
  licence: 'Synthetic example',
  accessed: '2026-12-30',
  changes: 'Synthetic example',
  sdmxTest: true,
  units: 'TJ',
  area: '208',
  first: 2022,
  series: {
    final: { ...column(100, null, 50), estimates: [2024] },
    electricity: { ...column(30, null, 10), estimates: [2024] },
    heat: column(10, null, 0),
    gas: column(60, null, null),
    industry: column(20, null, 40),
    transport: column(30, null, null),
    other: column(49.999, null, 10),
    households: column(25),
    plantHeat: column(50),
    plantElectricity: column(25),
    chpHeat: column(40),
    chpElectricity: column(32),
    grossElectricity: column(75),
  },
};

function amounts(root: HTMLElement) {
  return Array.from(root.querySelectorAll('table'), (table) =>
    Array.from(table.querySelectorAll('td'), (cell) => cell.textContent),
  );
}

describe('Where does the energy go?', () => {
  it('conserves each breakdown within published precision and excludes subsets and conversion', () => {
    const root = flowView(sample, 2022, 100);
    expect(amounts(root)).toEqual([
      ['30', '10', '60'],
      ['20', '30', '49.999'],
    ]);
    expect(root.querySelectorAll('table[tabindex="0"]')).toHaveLength(2);
    expect(root.querySelectorAll('path')).toHaveLength(6);
    expect(root.querySelector('path')?.getAttribute('d')).toContain('v 24 ');
    expect(root.textContent).not.toContain('Difference');
    expect(root.textContent).toContain('Direct fuels (partial)');
  });

  it('distinguishes gaps, missing values, estimates and zero, preserving the scale through a clock gap', async () => {
    const detail = createDetail(vi.fn().mockResolvedValue(sample));
    const root = detail.element;
    detail.show('208', 2022, 100);
    const toggle = root.querySelector('button');
    toggle?.click();
    await vi.waitFor(() => {
      expect(root.querySelector('table')).not.toBeNull();
    });
    const select = root.querySelector('select');
    if (!select) throw new Error('Missing menu');
    select.value = 'Where does the energy go?';
    select.dispatchEvent(new Event('change'));
    expect(root.querySelector('rect')?.getAttribute('height')).toBe('80');
    detail.show('208', 2023, null);
    expect(root.textContent).toContain('No matching balance for 2023');
    expect(root.querySelector('svg')).toBeNull();
    detail.show('208', 2024, 50);
    expect(root.querySelector('rect')?.getAttribute('height')).toBe('40');
    expect(root.textContent).toContain('Electricity (est.)');
    expect(root.textContent).toContain('50 TJ (est.)');
    expect(root.textContent).toContain('grey gap');
    expect(amounts(root)).toEqual([
      ['10', '0', 'No figure', '40'],
      ['40', 'No figure', '10'],
    ]);
    toggle?.click();
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    toggle?.click();
    expect(root.textContent).toContain('Final energy · 2024');
  });

  it('keeps an excess visible in the table and only draws the consistent side', () => {
    const file = { ...sample, series: { ...sample.series, other: column(50.003) } };
    const root = flowView(file, 2022, 100);
    expect(amounts(root)[1]).toEqual(['20', '30', '50.003', '-0.003']);
    expect(root.textContent).toContain('a sum above the total');
    expect(root.querySelectorAll('path')).toHaveLength(3);
    expect(root.querySelector('svg')?.textContent).not.toContain('Industry');
  });

  it('rejects negative components even if the aggregate looks plausible', () => {
    const file = {
      ...sample,
      series: { ...sample.series, primaryOil: column(-1), gas: column(61) },
    };
    const root = flowView(file, 2022, 100);
    expect(root.querySelector('svg')?.textContent).not.toContain('Fuels');
    expect(root.querySelector('svg')?.textContent).toContain('Industry');
  });

  it('keeps zero totals readable without dividing by zero', () => {
    const root = flowView({ ...sample, series: { industry: column(0) } }, 2022, 0);
    expect(root.querySelector('svg')).toBeNull();
    expect(root.textContent).toContain('0 TJ');
    expect(sankey([], [], 0, 0, 'Final use').querySelector('path')).toBeNull();
    expect(sankey([], [], 0, 100, 'Final use').querySelector('path')).toBeNull();
  });

  it('uses Denmark’s actual deliveries without adding CHP or households a second time', () => {
    const root = flowView(
      { ...sample, first: denmark.first, series: denmark.series },
      2023,
      530655.861,
    );
    expect(amounts(root)).toEqual([
      ['109,667.3', '107,021.994', '313,966.567'],
      ['89,320.649', '176,128.052', '265,207.159'],
    ]);
  });
});
