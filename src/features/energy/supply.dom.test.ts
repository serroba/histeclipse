// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import denmark from '../../../e2e/fixtures/energy/208.json';
import { elementAt } from '../../util/arrays';
import { createDetail, type BalanceFile } from './detail';
import { stages, supplyView } from './supply';

const file: BalanceFile = { ...denmark, units: 'TJ', schemaVersion: 1 };
const use = elementAt(stages, 2);

describe('Country supply and conversion', () => {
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
    expect(text[1]).toContain('Losses across all carriers-34,654.326');
    expect(text[2]).toContain('Final energy-530,655.861');
    expect(text[3]).toContain('Primary oilNo figure');
    expect(text[3]).toContain('Sum of available fuel inputs · +147,587.392 TJ');
    expect(text[3]).toContain('Electricity-39,420.27Heat-84,889.861Net plant balance-23,277.26');
    expect(text[4]).toContain('Net plant heat+130,452.599');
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

  it('offers stages with evidence, follows the clock and clears unavailable stages', async () => {
    const load = vi
      .fn()
      .mockResolvedValueOnce(file)
      .mockResolvedValueOnce({
        ...file,
        area: '036',
        series: {
          final: denmark.series.final,
          heat: denmark.series.heat,
          heatOnly: denmark.series.heatOnly,
        },
      })
      .mockResolvedValueOnce({ ...file, area: '426', series: { final: denmark.series.final } });
    const detail = createDetail(load);
    const root = detail.element;
    const toggle = root.querySelector('button');
    const select = root.querySelector('select');
    if (!select) throw new Error('No balance options');
    detail.show('208', 2023, 530655.861);
    toggle?.click();
    await vi.waitFor(() => {
      expect(select.querySelectorAll('optgroup option')).toHaveLength(6);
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
    expect(select.querySelectorAll('optgroup option')).toHaveLength(1);
    select.value = 'Heat balance';
    select.dispatchEvent(new Event('change'));
    expect(root.querySelector('caption')?.textContent).toContain('Heat balance · 2024');
    expect(root.querySelector('svg')).toBeNull();
    detail.show('426', 2024, 516177.7);
    toggle?.click();
    await vi.waitFor(() => {
      expect(root.querySelector('caption')?.textContent).toContain('By carrier');
    });
    expect(select.querySelector('optgroup')).toBeNull();
  });

  it('plots only reported trade when the total reconciles and shows what is missing', () => {
    const column = (...tj: (number | null)[]) => ({ tj, estimates: [], notes: {} });
    const partial: BalanceFile = {
      ...file,
      area: '392',
      series: {
        imports: column(20, 20, 20, 20),
        exports: column(-4, -4, -4, -4),
        supply: column(16, 28, null, 16),
        stockChanges: column(null, null, null, 0),
      },
    };
    const stage = elementAt(stages, 0);
    const first = supplyView(partial, 1990, stage);
    expect(first.querySelectorAll('path')).toHaveLength(3);
    expect(first.textContent).toContain('Only reported flows');
    expect(first.textContent).toContain('Stock changesNo figure');
    expect(first.textContent).not.toContain('Denmark');
    expect(supplyView(partial, 1993, stage).textContent).toContain('Stock changes0');
    for (const year of [1991, 1992]) {
      const view = supplyView(partial, year, stage);
      expect(view.querySelector('svg')).toBeNull();
      expect(view.textContent).toContain('Imports+20');
      expect(view.textContent).toContain('Missing figures');
    }
  });

  it('separates heat exports and refuses to turn a negative CHP entry into production', () => {
    const column = (tj: number) => ({ tj: [tj], estimates: [], notes: {} });
    const series = { heatExports: column(-7), heat: column(23), plantHeat: column(30) };
    const view = supplyView({ ...file, series }, 1990, elementAt(stages, 4));
    expect(view.textContent).toContain('Exports-7');
    expect(view.querySelectorAll('path')).toHaveLength(3);
    const chp = {
      chpElectricity: column(7),
      chpHeat: column(-1),
      chpGas: column(-11),
      chpBalance: column(-5),
    };
    expect(
      supplyView({ ...file, series: chp }, 1990, elementAt(stages, 3)).querySelector('svg'),
    ).toBeNull();
  });

  it('uses the signed plant entry once and keeps gross generation outside the balance', () => {
    const text = supplyView(file, 2023, elementAt(stages, 5)).textContent;
    expect(text).toContain('Net plant electricity+32,148.86');
    expect(text).toContain('Delivered electricity-109,667.3');
    expect(text).not.toContain('122,648.368');
    expect(text).not.toContain('7,296.08');
  });
});
