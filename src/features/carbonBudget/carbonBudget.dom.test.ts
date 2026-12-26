// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { loadCarbonBudget, type BudgetYear } from '../../data/carbonBudget';
import type { LayerHost } from '../../globe/layerHost';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { mountCarbonBudget } from './body';
import { budgetText, budgetView, CHART_HEIGHT } from './budgetModel';
import { budgetPanel } from './panel';
import { fetchServed, testContext } from './testContext';
import { carbonBudgetFeature } from '.';

const years = await loadCarbonBudget('/data/carbon-budget/global.json', fetchServed);
const of = (year: number): BudgetYear | undefined => years.find((each) => each.year === year);

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'carbonBudget', true) };
const inYear = (year: number): ViewState => ({
  ...on,
  time: moveToYear(on.time, astronomicalYear(year)),
});
const JD = 2451545;

/** Every bar of a path: its top and its height. */
const barsIn = (d: string) =>
  [...d.matchAll(/M[\d.]+,(-?[\d.]+)h[\d.]+v([\d.]+)/g)].map((bar) => ({
    top: Number(bar[1]),
    height: Number(bar[2]),
  }));

describe('the chart of the carbon budget (#535)', () => {
  it('Given a year, Then each part has its value and its error, and the rest is not accounted for', () => {
    const { key } = budgetView(years, 2023);
    expect(key.map(({ id, side, value }) => [id, side, value])).toEqual([
      ['fossil', 'from', '38.1 ± 1.9'],
      ['landUse', 'from', '4.4 ± 2.6'],
      ['atmosphere', 'to', '21.0 ± 0.7'],
      ['ocean', 'to', '11.1 ± 2.2'],
      ['land', 'to', '6.6 ± 2.6'],
      ['cement', 'to', '0.6'],
      ['unplaced', 'to', '3.3'],
    ]);
  });

  it('Given the bars, Then all fit the chart, and a part below zero is on the other side of the line', () => {
    const { bars, zeroY } = budgetView(years, 2023);
    const drawn = bars.flatMap(({ d }) => barsIn(d));
    expect(Math.min(...drawn.map(({ top }) => top))).toBeGreaterThanOrEqual(-0.01);
    expect(Math.max(...drawn.map(({ top, height }) => top + height))).toBeLessThanOrEqual(
      CHART_HEIGHT + 0.02,
    );
    const pathOf = (id: string) => barsIn(bars.find((each) => each.id === id)?.d ?? '');
    expect(pathOf('fossil').every(({ top }) => top < zeroY)).toBe(true);
    const air = pathOf('atmosphere');
    // 1853 took CO₂ up; from 1854 to 1859 the air lost some.
    expect(air[3]?.top).toBeCloseTo(zeroY, 1);
    expect(air[4]?.top).toBeLessThan(zeroY);
  });

  it('Given all emitted up to a year, Then its shares add up to one, without the projection', () => {
    const { shares, sharesTitle } = budgetView(years, 2026);
    expect(sharesTitle).toBe('All emitted from 1850 to 2025');
    expect(shares.reduce((sum, { share }) => sum + share, 0)).toBeCloseTo(1);
    expect(shares.map(({ id, share }) => [id, Math.round(share * 100)])).toEqual([
      ['atmosphere', 39],
      ['ocean', 26],
      ['land', 25],
      ['cement', 1],
      ['unplaced', 9],
    ]);
    expect(budgetView(years, 1860).shares).toEqual([]);
  });

  it('Given a year before the budget, Then nothing is marked; past it, its last year', () => {
    const before = budgetView(years, 1500);
    expect(before.cursorX).toBeNull();
    expect(before.key.every(({ value }) => value === '–')).toBe(true);
    expect(before.text).toBe('The budget starts in 1850.');
    expect(budgetView(years, 2080).text).toMatch(/^In 2026 \(projected\): people emitted 43\.9/);
  });

  it('Given what is left over, Then the words say which way it goes, or nothing', () => {
    expect(budgetText(of(2023), 1850)).toBe(
      'In 2023: people emitted 42.6 billion tonnes of CO₂; 21.0 stayed in the air. 3.3 is not accounted for.',
    );
    expect(budgetText(of(2024), 1850)).toContain('6.7 more was found than emitted.');
    expect(budgetText(of(1855), 1850)).toContain('the air lost 0.2');
    expect(budgetText(of(2026), 1850)).toMatch(/stayed in the air\.$/);
  });

  it('Given a view, Then the panel draws it, and goes with the layer', () => {
    const container = document.createElement('div');
    const pick = vi.fn();
    const rest = {
      measure: 'emitted',
      nations: 'Loading the countries…',
      tapped: null,
      glass: null,
    } as const;
    const panel = budgetPanel(pick)({ container } as unknown as LayerHost);
    panel.update({ ...rest, budget: budgetView(years, 2023) });
    const root = container.querySelector<HTMLElement>('.budget-panel');
    expect(root?.hidden).toBe(false);
    expect(root?.querySelector('.budget-nations')?.textContent).toBe('Loading the countries…');
    root?.querySelector<HTMLButtonElement>('[data-measure="warming"]')?.click();
    expect(pick).toHaveBeenCalledWith('warming');
    expect(root?.querySelectorAll('.budget-bars')).toHaveLength(6);
    expect(root?.querySelectorAll('.budget-key li')).toHaveLength(7);
    expect(root?.querySelector('.budget-shares')?.textContent).toMatch(/^Air 39% · Ocean 26%/);
    panel.update({ ...rest, budget: budgetView(years, 1925) });
    expect(root?.querySelector('.budget-shares')?.textContent).toBe(
      'Air 36% · Ocean 28% · Plants and soil 37% · 1% more found than emitted',
    );
    panel.update({ ...rest, budget: budgetView(years, 1500) });
    expect(root?.querySelector('.budget-cursor')).toBeNull();
    expect(root?.querySelector('.budget-shares')).toBeNull();
    panel.update(null);
    expect(root?.hidden).toBe(true);
  });
});

describe('the carbon budget as a feature', () => {
  function mounted(fetching?: (url: string) => Promise<Response>) {
    const made = testContext(fetching);
    return { ...made, panels: () => made.drawn[0] ?? [] };
  }

  it('Given it on, Then it loads once and shows each year, the same year costing nothing', async () => {
    const { context, panels, refresh } = mounted();
    const shown = mountCarbonBudget(context);
    shown.show?.(off, JD);
    expect(panels()).toEqual([null]);
    expect(shown.said?.()).toBeNull();
    shown.show?.(inYear(2020), JD);
    expect(shown.said?.()).toBe('Loading the carbon budget…');
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(4);
    });
    shown.show?.(inYear(2020), JD);
    expect(shown.said?.()).toMatch(/^In 2020: people emitted/);
    const count = panels().length;
    shown.show?.(inYear(2020), JD);
    expect(panels()).toHaveLength(count);
    shown.show?.({ ...on, ma: 1 }, JD);
    expect(panels().at(-1)).toBeNull();
  });

  it('Given the file does not load, Then its chip says so', async () => {
    const { context, refresh } = mounted(() => Promise.reject(new Error('offline')));
    const shown = mountCarbonBudget(context);
    shown.show?.(inYear(2020), JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(inYear(2020), JD);
    expect(shown.said?.()).toBe('Could not load the carbon budget.');
    expect(shown.load?.()).toMatchObject({ state: 'failed' });
  });

  it('Given the front, Then its body loads only with the layer on, on Earth over the years', async () => {
    const { context, refresh } = mounted();
    expect(carbonBudgetFeature.watches(on)[0]).toBe(on.layers);
    const front = carbonBudgetFeature.mount(context, context as never);
    front.show?.(off, JD);
    expect(front.load?.()).toBeNull();
    front.show?.(on, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    front.show?.(on, JD);
    expect(front.said?.()).toContain('Loading');
  });
});
