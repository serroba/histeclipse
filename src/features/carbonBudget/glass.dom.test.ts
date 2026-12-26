// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { loadCarbonBudget } from '../../data/carbonBudget';
import { loadEmissionPathways } from '../../data/emissionPathways';
import { defaultViewState, withLayer } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { mountCarbonBudget } from './body';
import { glassPart } from './glass';
import { glassView, type GlassView } from './glassModel';
import type { BudgetPanelView } from './panel';
import { fetchServed, testContext } from './testContext';

const years = await loadCarbonBudget('/data/carbon-budget/global.json', fetchServed);
const paths = await loadEmissionPathways('/data/emission-pathways.json', fetchServed);
const viewIn = (year: number): GlassView => {
  const view = glassView(years, paths, year);
  if (view === null) throw new Error(`no glass in ${String(year)}`);
  return view;
};
const levelOf = (view: GlassView, id: string): number =>
  view.glasses.find((each) => each.id === id)?.level ?? Number.NaN;

describe('the glass of all CO₂ added (#2062)', () => {
  it('Given a year counted, Then one glass, and how far it is below the next line', () => {
    const { glasses, lines, title, text } = viewIn(2025);
    expect(glasses.map(({ id, amount, doing }) => [id, amount, doing])).toEqual([
      ['measured', '2,780', '250 below the 1.5\u00a0°C line'],
    ]);
    expect(lines.map(({ name }) => name)).toEqual(['1.5\u00a0°C', '2\u00a0°C']);
    expect(title).toBe('All CO₂ added since 1850, by 2025, billion tonnes');
    expect(text).toBeNull();
    expect(viewIn(1900).glasses[0]?.level).toBeLessThan(0.05);
  });

  it('Given a year before the count, or no count, Then no glass', () => {
    expect(glassView(years, paths, 1849)).toBeNull();
    expect(glassView([], paths, 2000)).toBeNull();
  });

  it('Given a year past the count, Then four glasses, each no higher than its tallest runs', () => {
    const { glasses, text } = viewIn(2060);
    expect(glasses.map(({ name }) => name.replaceAll('\u00a0', ' '))).toEqual([
      'Near 1.5 °C',
      'Past 1.5 °C and back',
      'Under 2 °C',
      'Under 3 °C',
    ]);
    for (const { counted, level, peak, range } of glasses) {
      expect(counted).toBeLessThanOrEqual(level);
      expect(level).toBeLessThanOrEqual(peak);
      expect(range?.low).toBeLessThanOrEqual(level);
      expect(range?.high).toBeGreaterThanOrEqual(level);
      expect(range?.high).toBeLessThan(1);
    }
    expect(text).toBe(
      'By 2060: 2,990 to 4,110 billion tonnes of CO₂ added since 1850, by the path taken. Modelled, not a forecast; 2,780 were counted by 2025.',
    );
  });

  it('Given overshoot, Then the glass goes past the line, and comes down with its highest kept', () => {
    const line = viewIn(2060).lines[0]?.at ?? 1;
    expect(levelOf(viewIn(2058), 'C2')).toBeGreaterThan(line);
    const last = viewIn(2100);
    expect(levelOf(last, 'C2')).toBeLessThan(line);
    const [near, back, under2, under3] = last.glasses;
    expect(back?.doing).toBe('down 310');
    expect(back?.peak).toBeGreaterThan(line);
    expect(near?.level).toBeLessThan(line);
    expect(under2?.level).toBeGreaterThan(line);
    expect(under3?.doing).toBe('still filling');
    expect(viewIn(2075).glasses[2]?.doing).toBe('holding steady');
  });

  it('Given a year past the paths, Then their last, named', () => {
    expect(viewIn(2200)).toEqual(viewIn(2100));
  });

  it('Given each group, Then it says when it reaches net zero, how warm it gets and who does not get there', () => {
    const said = (year: number, at: number): string =>
      viewIn(year).glasses[at]?.about?.replaceAll('\u00a0', ' ') ?? '';
    expect(said(2060, 1)).toContain('Net zero in about 2058: from then on');
    expect(said(2060, 1)).toContain('Warming: 1.6 °C in 2060, 1.4 °C in 2100.');
    expect(said(2060, 1)).not.toContain('do not get there');
    expect(said(2100, 2)).toContain(
      'of its runs do not get there by 2100. Warming in 2100: 1.6 °C.',
    );
    expect(said(2060, 3)).toContain('None of its runs reaches net zero this century');
  });

  it('Given no estimate of what is left, Then no line, and nothing said of a newer one', () => {
    const none = glassView(years, { ...paths, left: [] }, 2020);
    expect(none?.lines).toEqual([]);
    expect(none?.note).not.toContain('newer');
    expect(none?.glasses[0]?.doing).toBe('past every line');
  });
});

describe('the glasses drawn', () => {
  it('Given one tapped, Then it is explained, in every year, until tapped again', () => {
    const { root, show } = glassPart();
    document.body.append(root);
    show(viewIn(2060));
    const glass = (id: string) => root.querySelector<HTMLButtonElement>(`[data-glass="${id}"]`);
    const about = () => root.querySelector('.glass-about')?.textContent;
    expect(root.querySelectorAll('button.glass-one')).toHaveLength(4);
    expect(root.querySelectorAll('.glass-range')).toHaveLength(5);
    expect(about()).toContain('Tap a glass');
    const explained = vi.spyOn(HTMLElement.prototype, 'scrollIntoView').mockReturnValue();
    glass('C2')?.focus();
    glass('C2')?.click();
    expect(explained).toHaveBeenCalled();
    expect(glass('C2')?.getAttribute('aria-pressed')).toBe('true');
    expect(document.activeElement).toBe(glass('C2'));
    show(viewIn(2090));
    expect(about()).toContain('in 2090');
    expect(root.querySelectorAll('.glass-taken').length).toBeGreaterThan(1);
    glass('C2')?.click();
    expect(about()).toContain('Tap a glass');
    show(null);
    expect(root.hidden).toBe(true);
    root.remove();
  });

  it('Given a year counted, Then one glass to look at, with no key and nothing to tap', () => {
    const { root, show } = glassPart();
    show(viewIn(2010));
    expect(root.querySelectorAll('.glass-one')).toHaveLength(1);
    expect(root.querySelector('button')).toBeNull();
    expect(root.querySelector('.glass-key')).toBeNull();
    expect(root.querySelector('.glass-modelled')).toBeNull();
  });
});

describe('the glass in the carbon budget', () => {
  const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
  const on = { ...off, layers: withLayer(off.layers, 'carbonBudget', true) };
  const at = (year: number) => ({ ...on, time: moveToYear(on.time, astronomicalYear(year)) });
  const shownIn = async (fetching?: (url: string) => Promise<Response>) => {
    const { context, drawn, refresh } = testContext(fetching);
    const feature = mountCarbonBudget(context);
    feature.show?.(at(2060), 0);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(4);
    });
    feature.show?.(at(2060), 0);
    return { feature, view: drawn[0]?.at(-1) as BudgetPanelView };
  };

  it('Given 2060, Then the chip and the panel say what the paths add', async () => {
    const { feature, view } = await shownIn();
    expect(feature.said?.()).toMatch(/^By 2060: 2,990 to 4,110 billion/);
    expect(view.glass?.glasses).toHaveLength(4);
    expect(view.budget.text).toMatch(/^In 2026 \(projected\)/);
  });

  it('Given the paths do not load, Then the measured years still show, and the chip offers another try', async () => {
    const { feature, view } = await shownIn((url) =>
      url.includes('emission-pathways') ? Promise.reject(new Error('offline')) : fetchServed(url),
    );
    expect(view.glass).toBeNull();
    expect(feature.said?.()).toMatch(/^In 2026 \(projected\)/);
    expect(feature.load?.()).toMatchObject({ state: 'failed' });
  });
});
