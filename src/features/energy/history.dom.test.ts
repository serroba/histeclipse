// @vitest-environment happy-dom
import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import denmark from '../../../e2e/fixtures/energy/208.json';
import japan from '../../../e2e/fixtures/energy/392.json';
import annual from '../../../public/data/energy-metabolism.json';
import { EnergyMetabolismSchema } from '../../data/energyMetabolism';
import { createHistory } from './history';

const file = v.parse(EnergyMetabolismSchema, annual);
const column = (tj: (number | null)[]) => ({ tj, estimates: [], notes: {} });
const balance = {
  schemaVersion: 1,
  sources: ['unEnergyBalances'],
  credit: 'Synthetic example',
  licence: 'Synthetic example',
  accessed: '2026-12-30',
  changes: 'Synthetic example',
  sdmxTest: true,
  units: 'TJ',
  area: '208',
  first: 2023,
  series: {
    final: column([530655.861, 516177.7]),
    electricity: { tj: [42, 35], estimates: [2023], notes: { '2023': 'Revised' } },
    heat: column([0, null]),
    grossElectricity: column([30, 29]),
    electricityImports: column([15, 10]),
    electricityExports: column([-2, -3]),
    chpHeat: column([18, 16]),
    households: column([12, 13]),
  },
};

describe('one country on the Earth clock', () => {
  it('scrubs in both directions while keeping the slider, units, evidence and source links', () => {
    const go = vi.fn();
    const history = createHistory(go);
    history.show(file, 'DNK', 2024, 'person');
    const root = history.element;
    const slider = root.querySelector('input');
    if (!slider) throw new Error('No year input');
    expect(slider.getAttribute('aria-valuetext')).toMatch(/2024, .* W\/person/);
    expect(root.textContent).toContain('5,976,992 people');
    expect(root.querySelectorAll('a.cite')).toHaveLength(2);
    slider.value = '1995';
    slider.dispatchEvent(new Event('input'));
    expect(go).toHaveBeenCalledWith(1995);
    history.show(file, 'DNK', 1996, 'person');
    expect(slider.value).toBe('1996');
    expect(root.querySelector('input')).toBe(slider);
    history.show(file, 'DNK', 1996, 'total');
    expect(root.querySelector('.energy-reading strong')?.textContent).toContain('TJ');
    history.show(file, 'ARG', 1990, 'total');
    expect(root.textContent).toContain('UN estimate');
    history.show(file, 'ZZZ', 1990, 'total');
    expect(root.hidden).toBe(true);
  });

  it('reports average power and restarts growth at changes of coverage', () => {
    const history = createHistory(vi.fn());
    const root = history.element;
    history.show(file, 'CHN', 2024, 'power');
    expect(root.textContent).toContain('2,899 GW');
    expect(root.textContent).toContain('+330.1% since 1990');
    history.show(file, 'FRA', 2024, 'power');
    expect(root.textContent).toContain('since 2011');
    history.show(file, 'IDN', 2002, 'power');
    expect(root.textContent).not.toContain('since');
    history.show(file, 'IDN', 2003, 'person');
    expect(root.textContent).toContain('since 2002');
    history.show(file, 'IND', 2024, 'power');
    expect(root.textContent).toContain('Mean year');
    expect(root.textContent).toContain('April');
    history.show(file, 'RUS', 1990, 'power');
    expect(root.textContent).not.toContain('since');
  });

  it('breaks the line on boundaries and gaps, with a way to reach a known year', () => {
    const go = vi.fn();
    const history = createHistory(go);
    const root = history.element;
    history.show(file, 'IDN', 2001, 'total');
    expect(root.textContent).toContain('Timor-Leste');
    expect(root.querySelector('path')?.getAttribute('d')?.match(/M/g)).toHaveLength(2);
    history.show(file, 'RUS', 1990, 'person');
    expect(root.textContent).toContain('No final energy');
    expect(root.textContent).toContain('Return to 1992');
    root.querySelector('button')?.click();
    expect(go).toHaveBeenCalledWith(1992);
    history.show(file, 'RUS', 2025, 'total');
    expect(root.querySelector('input')?.hidden).toBe(true);
    history.show(file, 'AUS', 2023, 'person');
    expect(root.textContent).toContain('June');
    expect(root.querySelector('.energy-axis')?.textContent).toContain('TJ');
  });

  it('draws zero on either side of a gap and keeps an unmatched total', () => {
    const example = {
      ...file,
      last: 1992,
      countries: {
        AAA: {
          name: 'A',
          area: '010',
          tj: [0, null, 0],
          population: [10, null, null],
          notes: {},
          estimates: [],
        },
      },
    };
    const history = createHistory(vi.fn());
    history.show(example, 'AAA', 1992, 'total');
    expect(history.element.textContent).toContain('No matching population');
    expect(history.element.querySelector('path')?.getAttribute('d')?.match(/M/g)).toHaveLength(2);
    expect(history.element.querySelector('input')?.getAttribute('aria-valuetext')).toContain(
      '0 TJ',
    );
  });
});

describe('electricity, heat and fuels', () => {
  it('shows signed plant balances separately from production, even when CHP is larger', async () => {
    const history = createHistory(
      vi.fn(),
      vi.fn().mockResolvedValueOnce(denmark).mockResolvedValueOnce(japan),
    );
    const root = history.element;
    const toggle = root.querySelector<HTMLButtonElement>('button[aria-expanded]');
    const select = root.querySelector('select');
    if (!select) throw new Error('No comparison menu');
    history.show(file, 'DNK', 2023, 'total');
    toggle?.click();
    await vi.waitFor(() => {
      expect(root.querySelector('table')).not.toBeNull();
    });
    select.value = 'Electricity supply';
    select.dispatchEvent(new Event('change'));
    expect(root.textContent).toContain('Gross generation122,648.368');
    expect(root.textContent).toContain('Plant balance+32,148.86');
    expect(root.textContent).toContain('Of which combined plants (CHP)+39,420.27');
    expect(root.textContent).not.toContain('%');
    select.value = 'Heat supply';
    select.dispatchEvent(new Event('change'));
    expect(root.textContent).toContain('Of which combined plants (CHP)+84,889.861');
    expect(root.textContent).toContain('83,421 TJ of district heat');
    expect(root.textContent).toContain('1,468.861 TJ');
    expect(root.querySelector('a[href*="ens.dk"]')?.textContent).toBe('Danish Energy Agency');
    history.show(file, 'DNK', 2024, 'total');
    expect(root.textContent).not.toContain('Danish Energy Agency');
    history.show(file, 'JPN', 2023, 'total');
    toggle?.click();
    await vi.waitFor(() => {
      expect(root.textContent).toContain('Plant balance-90,970.419');
    });
    expect(root.textContent).toContain('Of which combined plants (CHP)No figure');
    expect(root.textContent).not.toContain('Danish Energy Agency');
  });

  it('loads on demand and follows the current year without refetching or converting gaps to zero', async () => {
    const load = vi.fn().mockResolvedValue(balance);
    const history = createHistory(vi.fn(), load);
    const root = history.element;
    history.show(file, 'DNK', 2023, 'total');
    expect(load).not.toHaveBeenCalled();
    root.querySelector<HTMLButtonElement>('button[aria-expanded]')?.click();
    await vi.waitFor(() => {
      expect(root.querySelector('table')).not.toBeNull();
    });
    expect(load).toHaveBeenCalledWith('208');
    expect(root.textContent).toContain('Electricity (est.)');
    expect(root.textContent).toContain('Revised');
    expect(root.querySelectorAll('td')[1]?.textContent).toBe('0');
    root.querySelector<HTMLButtonElement>('button[aria-expanded]')?.click();
    history.show(file, 'DNK', 2023, 'person');
    history.show(file, 'DNK', 2024, 'person');
    root.querySelector<HTMLButtonElement>('button[aria-expanded]')?.click();
    expect(root.querySelectorAll('td')[1]?.textContent).toBe('No figure');
    const select = root.querySelector('select');
    if (!select) throw new Error('No comparison menu');
    for (const [group, text] of [
      ['By sector', 'Of which households13'],
      ['Electricity supply', 'Imports10'],
      ['Heat supply', 'Of which combined plants (CHP)+16'],
      ['Power sources', 'Gross electricity'],
    ] as const) {
      select.value = group;
      select.dispatchEvent(new Event('change'));
      expect(root.textContent).toContain(text);
    }
    history.show(file, 'DNK', 1990, 'person');
    expect(root.textContent).toContain('No matching balance');
    expect(root.querySelector('table')).toBeNull();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('ignores an earlier failure and refuses a balance for another country', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValue(balance);
    const history = createHistory(vi.fn(), load);
    const root = history.element;
    const toggle = root.querySelector<HTMLButtonElement>('button[aria-expanded]');
    history.show(file, 'DNK', 2023, 'person');
    toggle?.click();
    history.show(file, 'AUS', 2023, 'total');
    toggle?.click();
    await vi.waitFor(() => {
      expect(root.textContent).toContain('Could not load');
    });
    expect(root.querySelector('table')).toBeNull();
  });

  it('keeps the history on failure, retries and ignores a late response for a different country', async () => {
    let resolve!: (value: unknown) => void;
    const pending = new Promise<unknown>((done) => {
      resolve = done;
    });
    const load = vi
      .fn()
      .mockReturnValueOnce(pending)
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValue(balance);
    const history = createHistory(vi.fn(), load);
    const root = history.element;
    const toggle = root.querySelector<HTMLButtonElement>('button[aria-expanded]');
    history.show(file, 'ARG', 2023, 'total');
    toggle?.click();
    toggle?.click();
    toggle?.click();
    expect(load).toHaveBeenCalledTimes(1);
    history.show(file, 'DNK', 2023, 'total');
    toggle?.click();
    await vi.waitFor(() => {
      expect(root.textContent).toContain('Could not load');
    });
    expect(root.textContent).toContain('Denmark');
    root.querySelector<HTMLButtonElement>('.energy-detail button:not([aria-expanded])')?.click();
    await vi.waitFor(() => {
      expect(root.querySelector('table')).not.toBeNull();
    });
    resolve({ ...balance, area: '032' });
    await pending;
    expect(root.textContent).toContain('Revised');
    history.hide();
    expect(root.hidden).toBe(true);
    expect(root.querySelector('table')).toBeNull();
  });
});
