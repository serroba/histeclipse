// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import denmark from '../../../e2e/fixtures/energy/208.json';
import { elementAt } from '../../util/arrays';
import { createDetail, type BalanceFile } from './detail';
import { stages, supplyView } from './supply';

const file: BalanceFile = { ...denmark, units: 'TJ', schemaVersion: 1 };
const use = elementAt(stages, 2);

describe('Denmark supply and conversion', () => {
  it('reconciles each year independently and keeps every diagram accessible as a table', () => {
    for (const stage of stages) {
      for (let year = 1990; year <= 2024; year++) {
        const view = supplyView(file, year, stage);
        expect(view.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
        expect(view.querySelector('table[tabindex="0"] caption')?.textContent).toContain(
          String(year),
        );
        expect(view.querySelectorAll('th[scope="row"]')).toHaveLength(stage.terms.length);
        expect(view.textContent).not.toContain('Unexplained gap');
      }
    }
  });

  it('keeps stock movements, adjustments and network losses separate', () => {
    const text = stages.map((stage) => supplyView(file, 2023, stage).textContent);
    expect(text[0]).toContain('Stock changes+11,933.146');
    expect(text[0]).toContain('Domestic supply-627,832.336');
    expect(text[1]).toContain('Statistical adjustment+2,274.265');
    expect(text[1]).toContain('Network losses-34,654.326');
    expect(text[2]).toContain('Final energy-530,655.861');
    expect(text[3]).toContain('Primary oilNo figure');
    expect(text[3]).toContain('Sum of available fuel inputs · +147,587.392 TJ');
    expect(text[3]).toContain('Electricity-39,420.27Heat-84,889.861Net plant balance-23,277.26');
    expect(text[4]).toContain('Combined plants+84,889.861');
    expect(text[4]).toContain('Delivered heat-107,021.994');
    expect(text[4]).not.toContain('133,146.316');
  });

  it('can check an independent stage even when no final series gives a time range', () => {
    const { final: omitted, ...series } = file.series;
    expect(omitted).toBeDefined();
    const stage = elementAt(stages, 0);
    const view = supplyView({ ...file, series }, 2023, stage);
    expect(view.querySelector('svg')).not.toBeNull();
  });

  it('retains the scale, estimates and available figures across gaps or sign conflicts', () => {
    const col = (...tj: (number | null)[]) => ({ tj, notes: {}, estimates: [] });
    const sample: BalanceFile = {
      ...file,
      series: {
        consumption: {
          ...col(20, 200, 40, 0, -1, 20),
          estimates: [1990],
          notes: { '1990': 'Revised' },
        },
        final: col(19, 199, 35, 0, 1, -1),
        nonEnergyUse: col(1, null, 5, 0, 0, 0),
      },
    };
    const view = (year: number) => supplyView(sample, year, use);
    expect(view(1990).textContent).toContain('Consumption (est.)Revised+20');
    expect(view(1990).querySelector('rect')?.getAttribute('height')).toBe('40');
    expect(view(1991).querySelector('svg')).toBeNull();
    expect(view(1991).textContent).toContain('Final energy-199');
    expect(view(1992).querySelector('rect')?.getAttribute('height')).toBe('80');
    expect(view(1993).textContent).toContain('zero');
    expect(view(1994).querySelector('svg')).toBeNull();
    expect(view(1995).querySelector('svg')).toBeNull();
  });

  it('identifies the missing side above the rounding tolerance', () => {
    const view = (total: number) =>
      supplyView(
        {
          ...file,
          series: {
            ...file.series,
            consumption: { tj: [total], estimates: [], notes: {} },
          },
        },
        1990,
        use,
      );
    const total = elementAt(denmark.series.consumption.tj, 0);
    expect(view(total + 0.001).textContent).not.toContain('Unexplained');
    expect(view(total + 1).textContent).toContain('Unexplained gap-1');
    expect(view(total - 1).textContent).toContain('Unexplained gap+1');
  });

  it('offers the extra stages only for the extended Danish balance and follows the clock', async () => {
    const load = vi
      .fn()
      .mockResolvedValueOnce(file)
      .mockResolvedValueOnce({ ...file, area: '036' });
    const detail = createDetail(load);
    const root = detail.element;
    const toggle = root.querySelector('button');
    const select = root.querySelector('select');
    if (!select) throw new Error('No balance options');
    detail.show('208', 2023, 530655.861);
    toggle?.click();
    await vi.waitFor(() => {
      expect(select.querySelectorAll('optgroup option')).toHaveLength(5);
    });
    select.value = 'Heat balance';
    select.dispatchEvent(new Event('change'));
    expect(root.querySelector('caption')?.textContent).toContain('Heat balance · 2023');
    detail.show('208', 2024, 516177.7);
    expect(root.querySelector('caption')?.textContent).toContain('Heat balance · 2024');
    expect(load).toHaveBeenCalledOnce();
    detail.show('036', 2024, 516177.7);
    toggle?.click();
    await vi.waitFor(() => {
      expect(root.querySelector('caption')?.textContent).toContain('By carrier');
    });
    expect(select.querySelector('optgroup')).toBeNull();
  });
});
