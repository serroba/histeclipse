// @vitest-environment happy-dom
import coastIndex from '../../../public/data/sealevel-projections/index.json';
import type { SeaLevels } from './seaLevel';
import { describe, expect, it, vi } from 'vitest';
import levels from '../../../public/data/warming-levels/index.json';
import type { WarmingLevels, WarmingMap } from '../../data/warmingLevels';
import { WARMING_LEVELS, type WarmingVariable } from '../../data/warmingTypes';
import type { HistoryPainter, LayerHost } from '../../globe/layerHost';
import { DEFAULT_CLIMATE as CLIMATE } from '../../state/slices/climate';
import type { ClimateShown } from './shown';
import measurements from '../../../public/data/warming/index.json';
import { periodFor } from './record';
import { climatePanel, type ClimateView } from './panel';

const DEFAULT_CLIMATE: ClimateShown = { ...CLIMATE, page: 'map', year: 2050 };

const point = { latitude: -24.2, longitude: 134.1 };

function maps(variable: WarmingVariable): readonly WarmingMap[] {
  // The point is nearest the 1° node at 24°S 134°E. Use the Australian map values for
  // temperature and contrive a weak signal, conflicting signs and drier rain at 4°C.
  const at = 4 * (114 * 361 + 314);
  return WARMING_LEVELS.map((level, i) => {
    const temperature = variable === 'temperature';
    const pixels = new Uint8ClampedArray(4 * 361 * 181);
    const mask = new Uint8ClampedArray(pixels.length);
    pixels.set(temperature ? ([[31], [41], [63], [84]][i] ?? []) : [60 - i * 3, 55], at);
    mask[at] = temperature ? 0 : i < 2 ? 128 : 255;
    return {
      variable,
      level,
      pixels,
      mask,
      columns: 361,
      rows: 181,
      models: levels.variables[variable].levels.find((row) => row.level === level)?.models ?? 0,
      low: temperature ? 0 : -50,
      high: temperature ? 15 : 180,
    };
  });
}

const initial: ClimateView = {
  topic: 'here',
  selection: DEFAULT_CLIMATE,
  fields: {
    amoc: null,
    amocFailed: false,
    heat: null,
    heatFailed: false,
    sea: null,
    seaFailed: false,
    temperature: maps('temperature'),
    precipitation: maps('precipitation'),
  },
  index: null,
  pathways: null,
  emissionsFailed: false,
  point,
  data: maps('temperature'),
  failed: false,
  picked: false,
  thames: { plan: null, failed: false },
  heatWork: { maps: null, failed: false, at: () => null },
};

function setup() {
  const container = document.createElement('div');
  const change = vi.fn();
  const close = vi.fn();
  const clear = vi.fn();
  const sources = vi.fn();
  const plan = { play: vi.fn(), to: vi.fn(), leave: vi.fn(), stay: vi.fn() };
  const heat = {
    opened: vi.fn(),
    follow: vi.fn<(hear: (on: boolean) => void) => void>(),
    shown: vi.fn<() => number | null>(() => null),
  };
  const asks = { thames: { opened: vi.fn(), go: vi.fn() }, heat, plan };
  const see = vi.fn();
  const panel = climatePanel(change, close, clear, sources, asks, {
    period: (year) => periodFor(measurements, year),
    see,
    drag: vi.fn(),
  })({ container } as unknown as LayerHost);
  const find = (selector: string) => container.querySelector<HTMLElement>(selector);
  const button = (name: string) =>
    [...container.querySelectorAll('button')].find((item) => item.textContent === name);
  const values = () =>
    [...container.querySelectorAll('.climate-values span')].map((entry) => entry.textContent);
  /** The row that opens a subject's own page, in the topic it belongs to (#2404). */
  const lead = (page: 'map' | 'coasts' | 'amoc') => find(`.subject-lead[data-subject="${page}"]`);
  return { panel, see, close, clear, change, sources, asks, find, button, values, lead, container };
}

/** Open the subject a part of the evidence is in, as the reader does (#2182). */
function openGroup(part: HTMLElement | null): void {
  const group = part?.closest<HTMLDetailsElement>('.plan-group');
  if (!group) throw new Error('Not in a group');
  group.open = true;
  group.dispatchEvent(new Event('toggle'));
}

describe('Climate futures panel', () => {
  it('has no clock but one story’s own: in a measured year it says so and offers the years ahead (#2182)', () => {
    const { panel, find, button, change } = setup();
    panel.update({ outside: 2000 });
    expect(find('.climate-panel')?.hidden).toBe(false);
    expect(find('.climate-ahead-years')?.hidden).toBe(true);
    expect(find('.climate-past')?.textContent).toContain('1996–2000 average with 1850–1900');
    button('Go to 2050')?.click();
    expect(change).toHaveBeenCalledExactlyOnceWith({ year: 2050 });
    // Past the paths' end, their last year is offered, not carried on (#2061).
    panel.update({ outside: 2126 });
    expect(find('.climate-ahead-years')?.hidden).toBe(true);
    expect(find('.climate-past')?.textContent).toContain(
      'The paths end in 2100. No projection for 2126.',
    );
    expect(find('.climate-panel')?.dataset['line']).toBe('2126 · Projections end in 2100');
    button('Go to 2100')?.click();
    expect(change).toHaveBeenLastCalledWith({ year: 2100 });
    const index = levels as unknown as WarmingLevels;
    panel.update({ ...initial, index, selection: { ...DEFAULT_CLIMATE, page: 'timeline' } });
    expect(find('.climate-past')?.hidden).toBe(true);
    expect(find('.climate-ahead-years')?.hidden).toBe(false);
    // Only the story that runs past the bar's end has one (#2061).
    expect(find('.climate-panel input[type=range]')?.closest('.overshoot')).toBeTruthy();
    expect(find('.climate-panel')?.querySelectorAll('input[type=range]')).toHaveLength(1);
    expect(button('Play')?.closest('.overshoot')).toBeTruthy();
  });

  it('names the measured years and only moves to the nearest period when asked (#2461)', () => {
    const { panel, button, find, see, change } = setup();
    panel.update({ outside: 2020 });
    expect(find('.climate-panel')?.dataset['line']).toBe('Temperature record · 2016–2020');
    button('Show measured temperatures')?.click();
    expect(see).toHaveBeenLastCalledWith(2020);
    panel.update({ outside: 1800 });
    expect(find('.climate-past')?.textContent).toContain('No temperature map for 1800 CE');
    expect(see).toHaveBeenCalledOnce();
    button('Go to 1851 for measurements')?.click();
    expect(see).toHaveBeenLastCalledWith(1851);
    panel.update({ outside: 2026 });
    expect(find('.climate-panel')?.dataset['line']).toContain('Nearest record 2020–2024');
    button('Go to 2024 for measurements')?.click();
    expect(see).toHaveBeenLastCalledWith(2024);
    expect(change).not.toHaveBeenCalled();
    panel.dispose?.();
  });

  it('starts short: the evidence is shut by subject, and catches up when opened (#2182)', () => {
    const { panel, find, button } = setup();
    const index = levels as unknown as WarmingLevels;
    const selection = { ...DEFAULT_CLIMATE, page: 'timeline' as const };
    panel.update({ ...initial, index, selection });
    // The stories' rows and the world's: the place's subjects are rows of their topics (#2404).
    const groups = [...(find('.climate-timeline')?.querySelectorAll('.plan-group') ?? [])];
    expect(groups).toHaveLength(5);
    expect(find('.climate-timeline')?.querySelectorAll('.topic-page > .plan-metric')).toHaveLength(
      20,
    );
    expect(find('.climate-timeline')?.querySelectorAll('details[open]')).toHaveLength(0);
    const crossed = () => find('.climate-milestone')?.textContent;
    expect(crossed()).toBe('');
    button('Heat')?.click();
    openGroup(find('.climate-milestone'));
    expect(crossed()).toContain('1.5°C');
    panel.update({ ...initial, index, selection: { ...selection, year: 2060 } });
    expect(crossed()).toContain('2°C');
  });

  it('asks the same question on the subject and the way into it (#2404)', async () => {
    const { panel, container } = setup();
    const view = { ...initial, index: levels as unknown as WarmingLevels, picked: true };
    const selection = { ...DEFAULT_CLIMATE, page: 'timeline' as const };
    panel.update({ ...view, selection, topic: 'sea' });
    const rows = container.querySelectorAll(
      '.topic-page:not([data-topic="stories"]) > details > summary, .subject-lead, .story-shelf .story-card',
    );
    expect(rows).toHaveLength(28);
    for (const row of rows) expect(row.textContent).toMatch(/\?$/);
    const ocean = container.querySelector<HTMLDetailsElement>('.ocean-plan');
    if (!ocean) throw new Error('Missing ocean subject');
    ocean.open = true;
    ocean.dispatchEvent(new Event('toggle'));
    const next = ocean.querySelector<HTMLButtonElement>('.topic-next');
    expect(next?.textContent).toContain('Coasts');
    // A slower sea-level response adds a nearer stop after the reader has opened Ocean.
    const fields = {
      ...initial.fields,
      sea: { index: coastIndex, maps: [] } as unknown as SeaLevels,
    };
    panel.update({ ...view, fields, selection, topic: 'sea' });
    const target = container.querySelector('.sea-horizon > summary');
    await vi.waitFor(() => {
      expect(next?.querySelector('strong')?.textContent).toBe(target?.textContent);
    });
    expect(target?.textContent).toContain('2150');
    next?.click();
    expect(ocean.open).toBe(false);
    expect(target?.parentElement?.hasAttribute('open')).toBe(true);
    panel.dispose?.();
  });

  it('shows the year one topic at a time, the place first (#2404)', () => {
    const { panel, find, button, change } = setup();
    const view = { ...initial, index: levels as unknown as WarmingLevels, picked: true };
    const selection = { ...DEFAULT_CLIMATE, page: 'timeline' as const };
    panel.update({ ...view, selection });
    const row = find('.topic-row');
    const names = [...(row?.querySelectorAll('button') ?? [])].map((each) => each.textContent);
    expect(names).toEqual([
      'Here',
      'Heat',
      'Water',
      'Food',
      'Sea and ice',
      'Living things',
      'Stories',
    ]);
    const shown = () =>
      [...(find('.climate-timeline')?.querySelectorAll<HTMLElement>('.topic-page') ?? [])]
        .filter((page) => page.hidden === false)
        .map((page) => page.dataset['topic']);
    const marked = () => row?.querySelector('[aria-pressed="true"]')?.textContent;
    expect(shown()).toEqual(['here']);
    expect(marked()).toBe('Here');
    // The place's readings stand on its own page, with the questions the others answer.
    const here = find('.topic-page[data-topic="here"]');
    expect(here?.querySelector('.plan-place')?.textContent).toContain('Pinned · 24.2°S 134.1°E');
    expect(here?.querySelector('.plan-fields')).toBeTruthy();
    expect(here?.querySelectorAll('.topic-leads button')).toHaveLength(6);
    // A topic not shown is not kept up to date: it catches up when it is picked. Here that is
    // the regions' row, which is put away where the place has no source for them.
    const regions = find('.regional-plan');
    expect(regions?.hidden).toBe(false);
    here?.querySelectorAll<HTMLButtonElement>('.topic-leads button')[1]?.click();
    expect(change).toHaveBeenLastCalledWith({ topic: 'water' });
    panel.update({ ...view, selection, topic: 'water' });
    expect(shown()).toEqual(['water']);
    expect(marked()).toBe('Water');
    expect(find('.topic-page[data-topic="water"] .topic-asks')?.textContent).toBe(
      'More floods, or more drought?',
    );
    expect(regions?.hidden).toBe(true);
    // A topic's rows are its subjects: opened by its name, one starts at the top of the panel.
    const subject = find('.topic-page[data-topic="water"] > .plan-metric');
    if (!(subject instanceof HTMLDetailsElement)) throw new Error('No row under Water');
    const name = subject.querySelector<HTMLElement>(':scope > summary');
    if (!name) throw new Error('A row with no name');
    const scrolled = vi.spyOn(name, 'scrollIntoView');
    name.click();
    subject.open = true;
    subject.dispatchEvent(new Event('toggle'));
    expect(scrolled).toHaveBeenLastCalledWith({ block: 'start' });
    // The stories' page is their shelf, over their rows.
    button('Stories')?.click();
    expect(shown()).toEqual(['stories']);
    const stories = find('.topic-page[data-topic="stories"]');
    expect(stories?.querySelectorAll('.story-shelf .story-card')).toHaveLength(4);
    expect(stories?.querySelectorAll(':scope > .plan-group')).toHaveLength(4);
    // The topic picked is kept while the year's page gives way to another and comes back.
    panel.update({ ...view, selection: { ...selection, page: 'map' } });
    panel.update({ ...view, selection, topic: 'stories' });
    expect(shown()).toEqual(['stories']);
  });

  it('tells the globe when Heat and work opens, and opens and shuts with the bar’s pick (#2403)', () => {
    const { asks, find, button } = setup();
    const row = find('.heat-work')?.closest<HTMLDetailsElement>('.plan-group');
    if (!row) throw new Error('No row for heat and work');
    openGroup(row);
    expect(asks.heat.opened).toHaveBeenLastCalledWith(true);
    const hear = asks.heat.follow.mock.calls[0]?.[0];
    hear?.(false);
    expect(row.open).toBe(false);
    // Opened by the bar from another topic, it is told on the stories' page (#2404).
    button('Water')?.click();
    const stories = find('.topic-page[data-topic="stories"]');
    expect(stories?.hidden).toBe(true);
    hear?.(true);
    expect(row.open).toBe(true);
    expect(stories?.hidden).toBe(false);
  });

  it('carries the latest crossing back to the map and keeps the selected level before the first', () => {
    const { panel, find, button, change, lead } = setup();
    const index = levels as unknown as WarmingLevels;
    const selection = {
      ...DEFAULT_CLIMATE,
      page: 'timeline' as const,
      scenario: 'SSP5-8.5' as const,
      year: 2085,
    };
    panel.update({ ...initial, index, selection });
    expect(find('.climate-timeline')?.hidden).toBe(false);
    lead('map')?.click();
    expect(change).toHaveBeenLastCalledWith({ page: 'map', level: 4 });
    // Before the first crossing the level stays the one picked. "When?" is no page of its own
    // (#2403): the bar marks the path's crossings, and its table is under the Levels'.
    panel.update({ ...initial, index, selection: { ...selection, year: 2020 } });
    lead('map')?.click();
    expect(change).toHaveBeenLastCalledWith({ page: 'map', level: 2 });
    expect(button('When?')).toBeUndefined();
    lead('amoc')?.click();
    expect(change).toHaveBeenLastCalledWith({ page: 'amoc' });
    panel.update({ ...initial, index, selection: { ...selection, page: 'amoc' } });
    expect(find('.amoc-outlook')?.hidden).toBe(false);
    expect(find('.climate-options')?.hidden).toBe(true);
    find('.subject-back')?.click();
    expect(change).toHaveBeenLastCalledWith({ page: 'timeline', topic: 'sea' });
    panel.update(null);
  });
  it('has no tabs: Levels, Coasts and the AMOC are rows in their topics, with a way back (#2404)', () => {
    const { panel, find, button, change, lead, container } = setup();
    document.body.replaceChildren(container);
    const index = levels as unknown as WarmingLevels;
    const selection = { ...DEFAULT_CLIMATE, page: 'timeline' as const, year: 2060 };
    const topic = (id: string) => find(`.topic-page[data-topic="${id}"]`);
    panel.update({ ...initial, index, selection });
    expect(find('.climate-pages')).toBeNull();
    for (const tab of ['Levels', 'Coasts', 'AMOC', 'In 2060']) expect(button(tab)).toBeUndefined();
    // On the year's page there is no way back to show: each subject is a row in its topic.
    expect(find('.subject-head')?.hidden).toBe(true);
    expect(lead('map')?.closest('.topic-page')).toBe(topic('heat'));
    expect(lead('coasts')?.closest('.topic-page')).toBe(topic('sea'));
    expect(lead('amoc')?.closest('.topic-page')).toBe(topic('sea'));
    expect(lead('coasts')?.textContent).toBe('Coasts · Where could the sea reach?');
    // Opened by its row: the subject has the panel, under its name, and starts at its head.
    const scrolled = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
    lead('coasts')?.focus();
    lead('coasts')?.click();
    expect(change).toHaveBeenLastCalledWith({ page: 'coasts' });
    panel.update({ ...initial, index, selection: { ...selection, page: 'coasts' } });
    expect(find('.subject-head')?.hidden).toBe(false);
    expect(find('.subject-name')?.textContent).toBe('Coasts');
    expect(find('.subject-back')?.textContent).toBe('‹ Sea and ice');
    expect(find('.subject-back')?.getAttribute('aria-label')).toBe('Back to Sea and ice');
    expect(find('.climate-timeline')?.hidden).toBe(true);
    expect(scrolled.mock.contexts).toEqual([find('.subject-back')]);
    // The row tapped is put away with the year's page: the way back is held in its place.
    expect(document.activeElement).toBe(find('.subject-back'));
    // Another subject's page by a link or the bar: its own name and topic.
    panel.update({ ...initial, index, selection: { ...selection, page: 'map' } });
    expect(find('.subject-name')?.textContent).toBe('Warming levels');
    expect(find('.subject-back')?.textContent).toBe('‹ Heat');
    expect(document.activeElement).toBe(find('.subject-back'));
    // Back: the year's page on the topic the row is in, and the row held.
    find('.subject-back')?.click();
    expect(change).toHaveBeenLastCalledWith({ page: 'timeline', topic: 'heat' });
    panel.update({ ...initial, index, selection, topic: 'heat' });
    expect(find('.subject-head')?.hidden).toBe(true);
    expect(topic('heat')?.hidden).toBe(false);
    expect(topic('here')?.hidden).toBe(true);
    expect(scrolled.mock.contexts.at(-1)).toBe(lead('map'));
    expect(document.activeElement).toBe(lead('map'));
    // The same page again moves nothing.
    scrolled.mockClear();
    panel.update({ ...initial, index, selection, topic: 'heat' });
    expect(scrolled).not.toHaveBeenCalled();
    // A page that changes with the focus elsewhere leaves it there.
    button('Close')?.focus();
    panel.update({ ...initial, index, selection: { ...selection, page: 'amoc' } });
    expect(find('.subject-name')?.textContent).toBe('AMOC');
    expect(document.activeElement).toBe(button('Close'));
    scrolled.mockRestore();
    panel.update(null);
    document.body.replaceChildren();
  });
  it('tracks the pinned region on the timeline only when a source is present', async () => {
    const { panel, find, change } = setup();
    const view = {
      ...initial,
      topic: 'water' as const,
      selection: { ...DEFAULT_CLIMATE, page: 'timeline' as const },
      index: levels as unknown as WarmingLevels,
      picked: true,
    };
    panel.update(view);
    const details = find('.regional-plan');
    if (!(details instanceof HTMLDetailsElement)) throw new Error('Missing regional controls');
    expect(details.hidden).toBe(true);
    const regions = vi.fn(() =>
      Promise.resolve([
        {
          id: 'CAU',
          name: 'Fixture coast',
          rings: [
            [
              [130, -28],
              [135, -28],
              [135, -20],
              [130, -20],
            ],
          ] as const,
          read: () => Promise.resolve([]),
        },
      ]),
    );
    panel.update({ ...view, regions });
    expect(details.hidden).toBe(false);
    expect(regions).not.toHaveBeenCalled();
    details.open = true;
    details.dispatchEvent(new Event('toggle'));
    await vi.waitFor(() => {
      expect(details.textContent).toContain('Fixture coast');
    });
    details.querySelector('button')?.click();
    expect(change).toHaveBeenLastCalledWith({ year: 2030 });
    panel.update({ ...view, regions, point: { latitude: -24.2, longitude: 135.01 } });
    expect(details.textContent).toContain('No region covers');
    expect(details.textContent).not.toContain('Fixture coast');
    expect(regions).toHaveBeenCalledOnce();
    panel.dispose?.();
  });

  it('puts a path that has an estimate in the place of the one that has none (#2393)', () => {
    const { panel, find, change } = setup();
    const view = {
      ...initial,
      topic: 'water' as const,
      index: levels as unknown as WarmingLevels,
      picked: true,
    };
    const selection = {
      ...DEFAULT_CLIMATE,
      page: 'timeline' as const,
      year: 2050,
      scenario: 'SSP2-4.5' as const,
    };
    const inland = vi.fn(() => Promise.resolve(null));
    panel.update({ ...view, selection, inland });
    const row = find('.inland-plan');
    if (!(row instanceof HTMLDetailsElement)) throw new Error('Missing river flow');
    row.open = true;
    const offer = () => row.querySelector<HTMLButtonElement>('.other-paths button:not([hidden])');
    expect(row.textContent).toContain('No estimate on the Intermediate path. See it on:');
    offer()?.click();
    expect(change).toHaveBeenLastCalledWith({ scenario: 'SSP1-2.6' });
    // Compared with a path that has none, it is that one that gives way.
    panel.update({
      ...view,
      selection: { ...selection, scenario: 'SSP5-8.5', compare: 'SSP2-4.5' },
      inland,
    });
    offer()?.click();
    expect(change).toHaveBeenLastCalledWith({ compare: 'SSP1-2.6' });
  });
  it('shares a point and a clock across columns while keeping map gaps independent', () => {
    const { panel, find, change, button } = setup();
    const view = { ...initial, index: levels as unknown as WarmingLevels, picked: true };
    const selection = {
      ...DEFAULT_CLIMATE,
      page: 'timeline' as const,
      year: 2085,
      scenario: 'SSP1-1.9' as const,
      compare: 'SSP5-8.5' as const,
    };
    panel.update({ ...view, selection });
    expect(find('.annual-map')?.textContent).toContain('Annual warming at 1.5°C');
    expect(find('.annual-map')?.textContent).toContain('24°S 134°E · 1° grid · ≈111 × 102 km');
    const table = find('.plan-compare table');
    const column = (n: number) =>
      [...(table?.querySelectorAll('tbody td:nth-child(' + String(n) + ') strong') ?? [])].map(
        (cell) => cell.textContent,
      );
    expect(column(2).slice(0, 2)).toEqual(['1.5°C', '+1.8°C']);
    expect(column(3).slice(0, 2)).toEqual(['4°C', '+4.9°C']);
    expect(table?.textContent).toContain('Models disagree');
    expect(table?.textContent).toContain('Weak signal');
    expect(find('.scenario-choices option:disabled')?.getAttribute('value')).toBe('SSP5-8.5');
    find('[aria-label="Swap scenarios"]')?.click();
    expect(change).toHaveBeenLastCalledWith({ scenario: 'SSP5-8.5', compare: 'SSP1-1.9' });
    panel.update({ ...view, selection: { ...selection, year: 2065 } });
    expect(table?.textContent).toContain('No 3°C map');
    const method = find('.plan-compare details');
    expect(method?.textContent).toContain('23.75°S 133.75°E');
    expect(method?.textContent).toContain('No estimate is available at 3°C');
    panel.update({ ...view, selection, point: { latitude: 1.35, longitude: 103.82 } });
    expect(method?.textContent).toContain('1.25°N 103.75°E');
    panel.update({ ...view, selection: { ...selection, year: 2030 } });
    expect(find('.annual-map')?.textContent).toContain('Local maps start');
    expect(column(2).slice(0, 2)).toEqual(['—', '—']);
    expect(column(3).slice(0, 2)).toEqual(['1.5°C', '+1.8°C']);
    find('tbody button')?.click();
    expect(change).toHaveBeenLastCalledWith({ variable: 'temperature' });
    find('.compare-years button')?.click();
    expect(change).toHaveBeenLastCalledWith({ year: 2050 });
    const other = find('[aria-label="Compare with"]');
    if (!(other instanceof HTMLSelectElement)) throw new Error('Missing comparison picker');
    other.value = 'SSP3-7.0';
    other.dispatchEvent(new Event('change'));
    expect(change).toHaveBeenLastCalledWith({ compare: 'SSP3-7.0' });
    button('Done')?.click();
    expect(change).toHaveBeenLastCalledWith({ compare: null });
    panel.update({ ...view, selection: { ...selection, compare: null, scenario: 'SSP5-8.5' } });
    button('Compare two paths')?.click();
    expect(change).toHaveBeenLastCalledWith({ compare: 'SSP1-2.6' });
  });
  it('gives the panel to one step of London’s plan while it is followed, and opens the whole plan from it (#2395)', () => {
    const { panel, find, button, asks } = setup();
    const view = { ...initial, index: levels as unknown as WarmingLevels };
    const selection = { ...DEFAULT_CLIMATE, page: 'timeline' as const, year: 2050 };
    panel.update({ ...view, selection });
    const row = [...(find('.climate-panel')?.querySelectorAll('details.plan-group') ?? [])].find(
      (group) => group.querySelector('summary')?.textContent === 'One city’s plan · London',
    ) as HTMLDetailsElement;
    button('Play the plan’s 6 steps on the estuary')?.click();
    expect(asks.plan.play).toHaveBeenCalledOnce();
    const rise = { sea: null, failed: false, paths: ['SSP2-4.5' as const] };
    panel.update({ step: 2, rise, area: null });
    expect(find('.plan-rise')?.textContent).toContain('Loading the paths’ sea levels…');
    expect(find('.plan-steps')?.hidden).toBe(false);
    expect(find('.plan-step-at')?.textContent).toBe('2050Step 3 of 6');
    // The panel's own heading and the year's evidence give way to it.
    expect(find('.climate-panel > header')?.hidden).toBe(true);
    expect(find('.climate-ahead-years')?.hidden).toBe(true);
    button('Next')?.click();
    expect(asks.plan.to).toHaveBeenLastCalledWith(3);
    button('Leave')?.click();
    expect(asks.plan.leave).toHaveBeenCalledOnce();
    // Left: the evidence is back, and the plan's row is as it was.
    panel.update({ ...view, selection });
    expect(find('.plan-steps')?.hidden).toBe(true);
    expect(find('.climate-panel > header')?.hidden).toBe(false);
    expect(find('.climate-ahead-years')?.hidden).toBe(false);
    expect(row.open).toBe(false);
    // The whole plan, asked for from a step, opens the row once the evidence is back.
    panel.update({ step: 3, rise, area: null });
    button('The whole plan')?.click();
    expect(asks.plan.stay).toHaveBeenCalledOnce();
    expect(row.open).toBe(false);
    const stories = find('.topic-page[data-topic="stories"]');
    expect(stories?.hidden).toBe(true);
    panel.update({ ...view, selection: { ...selection, year: 2070 } });
    expect(row.open).toBe(true);
    // It is one of the stories: their page is the one shown (#2404).
    expect(stories?.hidden).toBe(false);
    // Shut by the reader, it is not opened again by the next year.
    row.open = false;
    panel.update({ ...view, selection: { ...selection, year: 2071 } });
    expect(row.open).toBe(false);
  });

  it('compares the pinned point across scenarios without inventing readings before 1.5°C', () => {
    const { panel, find, change, clear } = setup();
    const view = { ...initial, index: levels as unknown as WarmingLevels, picked: true };
    const selection = {
      ...DEFAULT_CLIMATE,
      page: 'timeline' as const,
      year: 2085,
      scenario: 'SSP5-8.5' as const,
    };
    panel.update({ ...view, selection });
    expect(find('.plan-place strong')?.textContent).toBe('Pinned · 24.2°S 134.1°E');
    expect(find('.plan-fields')?.textContent).toContain('+4.9°C');
    expect(find('.plan-fields')?.textContent).toContain('Models disagree');
    find('.plan-fields button:last-child')?.click();
    expect(change).toHaveBeenCalledWith({ variable: 'precipitation' });
    panel.update({ ...view, selection: { ...selection, scenario: 'SSP1-1.9' } });
    expect(find('.plan-fields')?.textContent).toContain('+1.8°C');
    expect(find('.plan-fields')?.textContent).toContain('Weak signal');
    panel.update({ ...view, selection: { ...selection, year: 2020 } });
    expect(find('.plan-fields strong')?.textContent).toBe('—');
    find('.plan-place button')?.click();
    expect(clear).toHaveBeenCalledOnce();
    panel.update({
      ...view,
      selection,
      failed: true,
      fields: { ...view.fields, temperature: null },
    });
    expect(find('.plan-fields')?.textContent).toContain('Unavailable');
    expect(find('.plan-fields')?.textContent).toContain('−4%');
  });
  it('loads crossing dates independently of the local raster', () => {
    const { panel, find, change } = setup();
    // On the Levels' page, under the level's map and readings (#2403).
    const selection = { ...DEFAULT_CLIMATE, page: 'map' as const };
    const view = { ...initial, data: null, selection };
    panel.update(view);
    expect(find('.climate-panel')?.textContent).toContain('Loading crossing periods');
    panel.update({ ...view, failed: true });
    expect(find('.climate-panel')?.textContent).toContain('Could not load the crossing periods');
    panel.update({ ...view, index: levels as unknown as WarmingLevels });
    // Shut until asked for, so the Levels' page is no longer and says one thing aloud.
    const fold = find('.climate-timing')?.closest('details');
    expect(fold?.open).toBe(false);
    expect(fold?.querySelector('summary')?.textContent).toBe('When each path passes this level');
    expect(find('.timing-detail')?.textContent).toBe(' · ');
    openGroup(find('.climate-timing'));
    expect(find('.timing-detail')?.textContent).toContain('SSP2-4.5');
    // Not on the year's page, whose crossings the bar marks.
    panel.update({
      ...view,
      index: levels as unknown as WarmingLevels,
      selection: { ...selection, page: 'timeline' as const, year: 2050 },
    });
    expect(fold?.hidden).toBe(true);
    panel.update({ ...view, index: levels as unknown as WarmingLevels });
    expect(fold?.hidden).toBe(false);
    find('.timing-path')?.click();
    expect(change).toHaveBeenLastCalledWith({ scenario: 'SSP1-1.9' });
  });
  it('gives one line for the place pinned: where, when, and what the map says there (#2403)', () => {
    const { panel, find, asks } = setup();
    const index = levels as unknown as WarmingLevels;
    const line = () => find('.climate-panel')?.dataset['line'];
    const year = { ...DEFAULT_CLIMATE, page: 'timeline' as const, year: 2050 };
    const pinned = { ...initial, index, picked: true };
    // No place is pinned: the view's centre is not one the reader chose.
    panel.update({ ...initial, index, selection: year });
    expect(line()).toBeUndefined();
    // On the year's page, the level the path has passed by the bar's year.
    panel.update({ ...pinned, selection: year });
    expect(line()).toBe('24.2°S 134.1°E in 2050 · +1.8°C warmer');
    const left = { path: 'SSP1-2.6', level: 1.5 } as const;
    const right = { path: 'SSP5-8.5', level: 4 } as const;
    panel.update({ ...pinned, selection: year, curtain: { left, right } });
    expect(line()).toBe('Low +1.8°C · Very high +4.9°C');
    panel.update({
      ...pinned,
      selection: year,
      curtain: { left: right, right: { ...left, level: null } },
    });
    expect(line()).toBe('Very high +4.9°C · Low no map');
    panel.update({ ...pinned, selection: { ...year, year: 2060 } });
    expect(line()).toBe('24.2°S 134.1°E in 2060 · +2.4°C warmer');
    panel.update({ ...pinned, selection: { ...year, variable: 'precipitation' } });
    expect(line()).toMatch(/^24[.]2°S 134[.]1°E in 2050 · [+−]?\d+% rain$/);
    // On the Levels' page, the level picked, at no year.
    panel.update({ ...pinned, selection: { ...year, page: 'map', level: 4 } });
    expect(line()).toBe('24.2°S 134.1°E at 4°C · +4.9°C warmer');
    // None before the path's first level, without the crossings or the map, or on a page that
    // draws no field.
    for (const none of [
      { ...pinned, selection: { ...year, year: 2026 } },
      { ...pinned, index: null, selection: year },
      { ...pinned, selection: year, fields: { ...initial.fields, temperature: null } },
      { ...pinned, selection: { ...year, page: 'coasts' as const } },
      { ...pinned, selection: { ...year, page: 'amoc' as const } },
    ]) {
      panel.update(none);
      expect(line()).toBeUndefined();
    }
    // The hours heat takes are on the globe: a field's figure is not what is drawn.
    asks.heat.shown.mockReturnValue(1);
    panel.update({ ...pinned, selection: year });
    expect(line()).toBeUndefined();
    asks.heat.shown.mockReturnValue(null);
    panel.update({ ...pinned, selection: year });
    expect(line()).toBe('24.2°S 134.1°E in 2050 · +1.8°C warmer');
    // Gone with the panel.
    panel.update(null);
    expect(line()).toBeUndefined();
    panel.update({ ...pinned, selection: year });
    const root = find('.climate-panel');
    panel.dispose?.();
    expect(root?.dataset['line']).toBeUndefined();
  });

  it('lines up the four changes for one point and updates controls in place', () => {
    const { panel, find, button, change, values } = setup();
    panel.update(initial);
    expect(find('.climate-panel')?.hidden).toBe(false);
    expect(find('.climate-place')?.textContent).toContain('Annual change near 24°S 134°E');
    expect(values()).toEqual(['+1.8°C', '+2.4°C', '+3.7°C', '+4.9°C']);
    expect(find('.climate-values .is-selected')?.textContent).toBe('+2.4°C');
    expect(find('.climate-scale:not([hidden])')?.textContent).toContain('0°C');
    expect(button('2°C')?.getAttribute('aria-description')).toContain('Models agree');
    expect(find('.climate-status')?.textContent).toContain(
      'Mean of 137 simulations over 20-year periods',
    );
    const four = button('4°C');
    expect(four?.getAttribute('aria-description')).toContain('Mean of 48 simulations');
    four?.click();
    expect(change).toHaveBeenCalledWith({ level: 4 });
    panel.update({ ...initial, selection: { ...DEFAULT_CLIMATE, level: 4 } });
    expect(button('4°C')).toBe(four);
    expect(find('.climate-status')?.textContent).toContain('Mean of 48 simulations');
    expect(four?.getAttribute('aria-pressed')).toBe('true');
    expect(button('2°C')?.getAttribute('aria-pressed')).toBe('false');
    expect(find('.climate-values .is-selected')?.textContent).toBe('+4.9°C');
    panel.update({ ...initial, point: { latitude: 0, longitude: 0 } });
    expect(find('.climate-place')?.textContent).toContain('near 0° 0°');
    panel.update({ ...initial, point: { latitude: 60, longitude: -120 } });
    expect(find('.climate-place')?.textContent).toContain('near 60°N 120°W');
    expect(find('.climate-guide')?.textContent).toContain('≈111 × 56 km');
    panel.update({ ...initial, point: { latitude: -90, longitude: 180 } });
    expect(find('.climate-guide')?.textContent).toContain('half cell at the pole');
    panel.update(null);
    expect(find('.climate-panel')?.hidden).toBe(true);
    panel.dispose?.();
    expect(find('.climate-panel')).toBeNull();
  });

  it('changes units and explains weak and conflicting signals even without hatching', () => {
    const { panel, find, button, change, values } = setup();
    panel.update(initial);
    button('Rainfall')?.click();
    expect(change).toHaveBeenCalledWith({ variable: 'precipitation' });
    const selection = { ...DEFAULT_CLIMATE, variable: 'precipitation' } as const;
    const data = maps('precipitation');
    panel.update({ ...initial, data, selection });
    expect(button('Rainfall')?.getAttribute('aria-pressed')).toBe('true');
    expect(find('.climate-scale:not([hidden])')?.textContent).toContain('−40%');
    expect(values()).toEqual(['+5%', '+2%', '−1%', '−4%']);
    expect(find('[role=status]')?.textContent).toContain('Natural variation');
    expect(find('.climate-key')?.hidden).toBe(false);
    const checkbox = find('.climate-panel input[type=checkbox]') as HTMLInputElement;
    expect(checkbox.checked).toBe(true);
    checkbox.checked = false;
    checkbox.dispatchEvent(new Event('change'));
    expect(change).toHaveBeenCalledWith({ agreement: false });
    panel.update({ ...initial, data, selection: { ...selection, agreement: false, level: 3 } });
    expect(find('.climate-key')?.hidden).toBe(true);
    expect(find('[role=status]')?.textContent).toContain('Models disagree');
  });

  it('clears stale readings when loading a different map or on failure', () => {
    const { panel, find, values, button } = setup();
    panel.update(initial);
    panel.update({ ...initial, selection: { ...DEFAULT_CLIMATE, variable: 'precipitation' } });
    expect(values()).toEqual(['—', '—', '—', '—']);
    expect(find('[role=status]')?.textContent).toContain('Loading');
    expect(button('2°C')?.hasAttribute('aria-description')).toBe(false);
    expect(find('.climate-status')?.textContent).not.toContain('simulations');
    panel.update({ ...initial, failed: true, data: null });
    expect(find('[role=status]')?.textContent).toContain('Could not load');
  });

  it('offers to unpin a picked place, open methods or close the layer', () => {
    const { panel, button, clear, sources, close } = setup();
    panel.update(initial);
    expect(button('Unpin')?.hidden).toBe(true);
    panel.update({ ...initial, picked: true });
    expect(button('Unpin')?.hidden).toBe(false);
    button('Unpin')?.click();
    button('IPCC sources')?.click();
    button('Close')?.click();
    expect(clear).toHaveBeenCalledOnce();
    expect(sources).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
  });
});

it('isolates the coast controls and keeps a global estimate when the terrain fails', () => {
  const { panel, find, button, change, lead } = setup();
  panel.update(initial);
  // Before the levels are loaded, a subject's row opens its page as it is.
  lead('map')?.click();
  expect(change).toHaveBeenLastCalledWith({ page: 'map' });
  lead('coasts')?.click();
  expect(change).toHaveBeenCalledWith({ page: 'coasts' });
  const selection = { ...DEFAULT_CLIMATE, page: 'coasts' as const, year: 2100 };
  panel.update({ ...initial, selection });
  const root = find('.coast-map');
  expect(root?.textContent).toContain('Loading sea level');
  panel.update({ ...initial, selection, fields: { ...initial.fields, seaFailed: true } });
  expect(root?.textContent).toContain('Sea level unavailable');
  const fields = {
    ...initial.fields,
    sea: { index: coastIndex, maps: [] } as unknown as SeaLevels,
  };
  panel.update({ ...initial, selection, fields, coastFailed: true });
  expect(root?.textContent).toContain('Terrain unavailable');
  expect(root?.textContent).toContain('Global median 56 cm');
  expect(root?.textContent).toContain('2100 · Intermediate path');
  expect(root?.querySelector('select')).toBeNull();
  const stress = root?.querySelector('input');
  if (!stress) throw new Error('Missing stress test');
  stress.checked = true;
  stress.dispatchEvent(new Event('change'));
  expect(root?.textContent).toContain('1.61 m');
  // The storyline is given for each tenth year; the bar may be at any.
  panel.update({ ...initial, selection: { ...selection, year: 2093 }, fields, coastFailed: true });
  expect(root?.textContent).toContain('every tenth year only');
  expect(root?.textContent).toContain('Regional maps cover 2050 and 2100');
  button('2050')?.click();
  expect(change).toHaveBeenLastCalledWith({ year: 2050 });
  panel.update(initial);
  expect(root?.hidden).toBe(true);
});

it('draws new coastlines on changes, reuses the shelf and releases the layer on exit', async () => {
  const container = document.createElement('div');
  const canvas = document.createElement('canvas');
  const ctx = {
    scale: vi.fn(),
    translate: vi.fn(),
    drawImage: vi.fn(),
    beginPath: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    clip: vi.fn(),
    fillStyle: '',
    putImageData: vi.fn(),
    createImageData: () => ({ data: new Uint8ClampedArray(24) }),
    strokeStyle: '',
  };
  const show = vi.fn((draw: HistoryPainter | null) => draw?.(canvas, false));
  const panel = climatePanel(
    vi.fn(),
    vi.fn(),
    vi.fn(),
    vi.fn(),
    {
      thames: { opened: vi.fn(), go: vi.fn() },
      heat: { opened: vi.fn(), follow: vi.fn(), shown: () => null },
      plan: { play: vi.fn(), to: vi.fn(), leave: vi.fn(), stay: vi.fn() },
    },
    { period: vi.fn(), see: vi.fn(), drag: vi.fn() },
  )({
    container,
    historyPaint: () => ({ show }),
  } as unknown as LayerHost);
  vi.stubGlobal(
    'Path2D',
    class {
      addPath = vi.fn();
      moveTo = vi.fn();
      lineTo = vi.fn();
    },
  );
  const get = vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  try {
    const selection = { ...DEFAULT_CLIMATE, page: 'coasts' as const };
    const fields = {
      ...initial.fields,
      sea: {
        index: coastIndex,
        maps: [],
        coastField: () =>
          Promise.resolve(() => ({
            regional: { median: -0.5, low: -1, high: 0, cell: point, distanceKm: 0 },
            reason: null,
          })),
      } as unknown as SeaLevels,
    };
    const view = { ...initial, selection, fields, picked: true };
    panel.update(view);
    const shelf = { columns: 3, rows: 2, values: [-1, 5, -1, -1, 5, -1], lowest: 0 };
    panel.update({ ...view, shelf });
    panel.update({ ...view, shelf, point: { latitude: 0, longitude: 0 } });
    expect(show).toHaveBeenCalledOnce();
    expect(ctx.strokeStyle).toBe('#58fff1');
    expect(ctx.fillStyle).toBe('#00b9bf');
    expect(ctx.fill).toHaveBeenCalledWith(expect.anything(), 'evenodd');
    // The bar moved: the coast of that year is drawn (#2182).
    const later = { ...view, shelf, selection: { ...selection, year: 2100 } };
    panel.update(later);
    expect(show).toHaveBeenCalledTimes(2);
    const [, regional, control] = container.querySelectorAll<HTMLInputElement>(
      '.coast-map input[type=checkbox]',
    );
    if (!regional) throw new Error('Missing regional control');
    regional.checked = true;
    regional.dispatchEvent(new Event('change'));
    expect(show).toHaveBeenLastCalledWith(null);
    // The regional sample arrives. Clip the exposed-ground colour to the reference sea.
    await Promise.resolve();
    expect(ctx.clip).toHaveBeenCalledOnce();
    expect(ctx.fillStyle).toBe('#ffae59');
    if (!control) throw new Error('No reference');
    control.checked = true;
    control.dispatchEvent(new Event('change'));
    // The reference was baked into the shelf. No further strokes are needed.
    expect(ctx.stroke).toHaveBeenCalledTimes(5);
    expect(ctx.putImageData).toHaveBeenCalledOnce();
    panel.update(null);
    expect(show).toHaveBeenLastCalledWith(null);
    get.mockReturnValue(null);
    panel.update({ ...view, shelf: { ...shelf } });
    expect(ctx.stroke).toHaveBeenCalledTimes(5);
    expect(ctx.fill).toHaveBeenCalledTimes(4);
  } finally {
    get.mockRestore();
    vi.unstubAllGlobals();
  }
});
