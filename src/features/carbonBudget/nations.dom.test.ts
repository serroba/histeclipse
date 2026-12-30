// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { countryShapes, loadNationalCarbon } from '../../data/nationalCarbon';
import type { HistoryPainter, LayerHost } from '../../globe/layerHost';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { mountCarbonBudget } from './body';
import { nationsLayer, type PaintedCountry } from '../../globe/countryLayer';
import { colourOf, countryText, nationsView } from './nationsModel';
import { budgetPanel, type BudgetPanelView } from './panel';
import { century, fetchServed, testContext } from './testContext';

const emitted = await loadNationalCarbon('emitted', '/', fetchServed);
const warming = await loadNationalCarbon('warming', '/', fetchServed);
const shapes = countryShapes(century);

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'carbonBudget', true) };
const inYear = (year: number, more: Partial<ViewState> = {}): ViewState => ({
  ...on,
  time: moveToYear(on.time, astronomicalYear(year)),
  ...more,
});
const JD = 2451545;
const BEIJING = { latitude: 39.9, longitude: 116.4 };

describe('what the countries’ colours say (#535)', () => {
  it('Given a number, Then the colour of its step; below zero, its own; none, no colour', () => {
    const of = (total: number) => colourOf('emitted', { fossil: total, land: 0, total });
    expect(colourOf('emitted', null)).toBeNull();
    const steps = [0, 10, 50, 200, 1000, 4000].map(of);
    expect(new Set(steps).size).toBe(6);
    expect(of(9.9)).toBe(steps[0]);
    expect(steps).not.toContain(of(-1));
    expect(nationsView(emitted, 2024).key.map(({ colour }) => colour)).toEqual(steps);
  });

  it('Given a year, Then the countries with the most, and their share; past the record, its last', () => {
    expect(nationsView(emitted, 2024).title).toBe('CO₂ each country emitted in 2024');
    expect(nationsView(emitted, 2024).most).toBe(
      'China 29% · USA 12% · India 7% · Russia 5% · Brazil 5%',
    );
    expect(nationsView(emitted, 2080).title).toContain('in 2024');
    expect(nationsView(warming, 2024).most).toMatch(/^USA 18% · China 13% · Russia 7%/);
    expect(nationsView(emitted, 1700)).toMatchObject({ title: 'By country, from 1850', most: '' });
  });

  it('Given a country, Then its number in words, with its share unless it took CO₂ up', () => {
    expect(countryText(emitted, 'CHN', 2024)).toBe(
      'China emitted 12,042 million tonnes of CO₂ in 2024, 29% of the world’s: 12,290 million tonnes from fossil fuels and cement, −248 million tonnes from land use.',
    );
    expect(countryText(emitted, 'COD', 1916)).not.toContain('of the world’s');
    expect(countryText(warming, 'USA', 2024)).toBe(
      'USA’s CO₂, methane and nitrous oxide since 1850 had warmed the world by 0.296 °C by 2024, 18% of the world’s.',
    );
    expect(countryText(emitted, 'KSV', 2024)).toBe(
      'Kosovo emitted 8.1 million tonnes of CO₂ in 2024, under 1% of the world’s: 8.1 million tonnes from fossil fuels and cement, no figure for land use.',
    );
    expect(countryText(emitted, 'CHN', 1700)).toBeNull();
    expect(countryText(emitted, 'XXX', 2024)).toBeNull();
  });
});

describe('the countries on the globe', () => {
  it('Given countries, Then each is painted, and again only when a colour changes', () => {
    const show = vi.fn<(painter: HistoryPainter | null) => void>();
    const container = document.createElement('div');
    const layer = nationsLayer({
      container,
      historyPaint: () => ({ show }),
    } as unknown as LayerHost);
    const [shape] = shapes;
    if (shape === undefined) throw new Error('no shapes');
    const some: PaintedCountry[] = [{ shape, colour: '#fff' }];
    layer.update(some);
    layer.update([...some]);
    expect(show).toHaveBeenCalledTimes(1);
    const context = {
      canvas: { width: 360, height: 180 },
      ...Object.fromEntries(
        [
          'save',
          'restore',
          'fillRect',
          'beginPath',
          'moveTo',
          'lineTo',
          'closePath',
          'fill',
          'stroke',
        ].map((name) => [name, vi.fn()]),
      ),
    };
    const painter = show.mock.calls[0]?.[0];
    painter?.({ getContext: () => context } as unknown as HTMLCanvasElement, false);
    expect(context).toMatchObject({ fillStyle: '#fff' });
    painter?.({ getContext: () => null } as unknown as HTMLCanvasElement, false);
    layer.update([{ shape, colour: '#fff', selected: true }]);
    show.mock.calls[1]?.[0]?.({ getContext: () => context } as unknown as HTMLCanvasElement, false);
    expect(context).toMatchObject({ strokeStyle: '#fff', lineWidth: 3 });
    layer.update([{ shape, colour: '#000' }]);
    layer.update(null);
    expect(show).toHaveBeenCalledTimes(4);
    expect(show).toHaveBeenLastCalledWith(null);
    expect(container.dataset['nations']).toBe('off');
  });

  it('Given the layer on, Then the globe is lit and coloured, a place tapped says its country, and the switch swaps the numbers', async () => {
    const { context, drawn, refresh, setEvenLight, change, travelling } = testContext();
    const shown = mountCarbonBudget(context);
    const panel = () => drawn[0]?.at(-1) as BudgetPanelView;
    const painted = () => drawn[1]?.at(-1) as readonly PaintedCountry[] | null;
    shown.show?.(inYear(2020), JD);
    expect(setEvenLight).toHaveBeenLastCalledWith(true, 'carbonBudget');
    expect(shown.here?.(on)).toBeNull();
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(4);
    });
    shown.show?.(inYear(2020, { location: BEIJING }), JD);
    expect(painted()?.length).toBeGreaterThan(180);
    expect(panel().tapped).toMatch(/^China emitted 1\d,\d+ million tonnes/);
    expect(shown.here?.(on)).toMatchObject({ title: 'Carbon budget', why: 'carbonBudget' });

    // While the years play the globe is painted seldom, though the panel keeps up.
    const paints = drawn[1]?.length;
    travelling.mockReturnValue(true);
    shown.show?.(inYear(1990), JD);
    shown.show?.(inYear(1991), JD);
    expect(drawn[1]).toHaveLength((paints ?? 0) + 1);
    expect(panel().budget.text).toContain('In 1991');
    await vi.waitFor(() => {
      expect(drawn[1]).toHaveLength((paints ?? 0) + 2);
    });

    travelling.mockReturnValue(false);
    const warm = inYear(2020, { carbonBy: 'warming', location: BEIJING });
    shown.show?.(warm, JD);
    expect(panel().nations).toBe('Loading the countries…');
    expect(shown.load?.()).toMatchObject({ state: 'loading' });
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(5);
    });
    shown.show?.(warm, JD);
    expect(panel().tapped).toContain('had warmed the world by');
    expect(change).not.toHaveBeenCalled();

    shown.show?.(inYear(1700, { location: BEIJING }), JD);
    expect(painted()).toBeNull();
    expect(panel().tapped).toBeNull();
    shown.show?.(off, JD);
    expect(painted()).toBeNull();
    expect(setEvenLight).toHaveBeenLastCalledWith(false, 'carbonBudget');
  });

  it('Given the countries’ file does not load, Then the world’s chart stays and says so', async () => {
    const { context, drawn, refresh } = testContext((url) =>
      url.includes('national') ? Promise.reject(new Error('offline')) : fetchServed(url),
    );
    const shown = mountCarbonBudget(context);
    shown.show?.(inYear(2020), JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(4);
    });
    shown.show?.(inYear(2020), JD);
    expect(drawn[0]?.at(-1)).toMatchObject({ nations: 'Could not load the countries.' });
    expect(shown.load?.()).toMatchObject({ state: 'failed' });
  });

  it('Given no borders for today, Then the panel says the countries could not be loaded', async () => {
    const { context, drawn, refresh } = testContext();
    context.stateBorders.centuryFor = () => Promise.resolve(null);
    const shown = mountCarbonBudget(context);
    shown.show?.(inYear(2020), JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(4);
    });
    shown.show?.(inYear(2020), JD);
    expect(drawn[0]?.at(-1)).toMatchObject({ nations: 'Could not load the countries.' });
    expect(shown.here?.(on)).toBeNull();
  });

  it('Given the key, Then the panel shows its six steps, the one picked, and the country tapped', () => {
    const container = document.createElement('div');
    const panel = budgetPanel(vi.fn())({ container } as unknown as LayerHost);
    const budget = {
      first: 1850,
      last: 2026,
      bars: [],
      zeroY: 0,
      cursorX: null,
      key: [],
      shares: [],
      sharesTitle: '',
      text: '',
    };
    panel.update({
      budget,
      measure: 'warming',
      nations: nationsView(warming, 2024),
      tapped: null,
      glass: null,
    });
    expect(container.querySelectorAll('.budget-ramp li')).toHaveLength(6);
    expect(container.querySelector('[data-measure="warming"]')?.getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(container.querySelector('.budget-tapped')?.textContent).toContain('Tap a country');
    panel.update({
      budget,
      measure: 'emitted',
      nations: nationsView(emitted, 1700),
      tapped: 'X',
      glass: null,
    });
    expect(container.querySelector('.budget-tapped')?.textContent).toBe('X');
    expect(container.querySelector('.budget-most')).toBeNull();
  });
});
