// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';
import { EnergyMetabolismSchema } from '../../data/energyMetabolism';
import { astronomicalYear } from '../../time/year';
import { loadEmpireCentury } from '../../data/empires';
import type { LayerFactory, LayerHost } from '../../globe/layerHost';
import { defaultViewState, type ViewState } from '../../state/viewState';
import type { FeatureContext } from '../feature';
import { mountEnergy } from './body';
import { energyHere, type EnergyNeeds } from './needs';
import { fixedGroup, MISSING, paint, steps } from './model';

const read = (path: string) => Promise.resolve(new Response(readFileSync('public' + path, 'utf8')));
const century = await loadEmpireCentury('/data/empires/2000.json', read);
const file = v.parse(
  EnergyMetabolismSchema,
  JSON.parse(readFileSync('public/data/energy-metabolism.json', 'utf8')),
);
const off = defaultViewState(new Date('2024-06-01T00:00Z'));
const on: ViewState = { ...off, layers: new Set(['energy']) };

function setup(missing = false) {
  const container = document.createElement('div');
  const host = { container, historyPaint: () => ({ show: vi.fn() }) } as unknown as LayerHost;
  const setCamera = vi.fn();
  const visit = vi.fn();
  const refresh = vi.fn();
  const fetchJson = vi.fn(read);
  let state = off;
  const context = {
    base: '/',
    fetchJson,
    notify: vi.fn(),
    refresh,
    change: (update: (state: ViewState) => ViewState) => {
      state = update(state);
    },
    camera: { setCamera },
    globe: { addLayer: <T>(make: LayerFactory<T>) => make(host) },
    yearsTrack: { visit },
    evenLight: { setEvenLight: vi.fn() },
    stateBorders: { centuryFor: () => Promise.resolve(missing ? null : century) },
  } as unknown as FeatureContext<EnergyNeeds>;
  const instance = mountEnergy(context);
  const show = (next: ViewState = state) => {
    state = next;
    instance.show?.(state, 0);
  };
  const pick = (id: string) => {
    const list = container.querySelector('select');
    if (!list) throw new Error('No country list');
    list.value = id;
    list.dispatchEvent(new Event('change'));
    show();
  };
  return {
    state: () => state,
    container,
    instance,
    refresh,
    show,
    fetchJson,
    visit,
    pick,
    setCamera,
  };
}

describe('annual final energy on Earth', () => {
  it('keeps measured zeros and estimates but excludes any gap or change of scope', () => {
    const group = fixedGroup(file);
    expect(group?.covered.count).toEqual(file.covered.count.map(() => 147));
    expect(group?.countries).not.toHaveProperty('IDN');
    expect(group?.countries).not.toHaveProperty('RUS');
    expect(group?.countries).not.toHaveProperty('AUS');
    const country = file.countries['DNK'];
    if (!country) throw new Error('Missing Denmark');
    const zero = { ...country, tj: country.tj.map(() => 0), estimates: [1990] };
    expect(fixedGroup({ ...file, countries: { DNK: zero } })?.covered.tj[0]).toBe(0);
    expect(fixedGroup({ ...file, countries: {} })).toBeNull();
  });

  it('keeps the comparison open across years and measures without loading detail', async () => {
    const { container, show, refresh, fetchJson } = setup();
    show(on);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    show(on);
    const comparison = container.querySelector<HTMLDetailsElement>('.energy-comparison');
    if (!comparison) throw new Error('Missing comparison');
    expect(comparison.open).toBe(false);
    expect(comparison.querySelector('summary')?.textContent).toContain('Coverage varies');
    comparison.open = true;
    expect(comparison.textContent).toContain('147 areas · 52.01%');
    expect(comparison.textContent).toContain('1990 · 908.4 W/person');
    expect(comparison.textContent).toContain('2024 · 1,464 W/person');
    const first = defaultViewState(new Date('1990-06-01')).time;
    show({ ...on, energyBy: 'total', time: first });
    expect(comparison.open).toBe(true);
    expect(comparison.textContent).toContain('1990 · 78,060,000 TJ');
    expect(comparison.textContent).toContain('147 areas · 51.42%');
    expect(comparison.textContent).not.toContain('2024');
    show({ ...on, time: defaultViewState(new Date('1980-01-01')).time });
    expect(comparison.hidden).toBe(true);
    expect(fetchJson).toHaveBeenCalledOnce();
  });

  it('keeps a real zero in the first band and distinguishes an absent rate from a missing year', () => {
    const shapes = ['AUS', 'DNK', 'XYZ'].map((code) => ({ code, rings: [] }));
    const row = file.countries['DNK'];
    if (!row) throw new Error('Missing Denmark');
    const zero = { ...file, countries: { ...file.countries, DNK: { ...row, tj: [0] } } };
    expect(paint(zero, shapes, 1990, 'person', 'DNK')?.map((c) => c.colour)).toEqual([
      MISSING,
      steps('person')[0]?.colour,
      MISSING,
    ]);
    expect(paint(file, shapes, 2024, 'total', null)?.[0]?.colour).not.toBe(MISSING);
    expect(paint(file, shapes, 2025, 'total', null)).toBeNull();
    expect(energyHere(off)).toBe(false);
    expect(energyHere(on)).toBe(true);
    expect(energyHere({ ...on, ma: 1 })).toBe(false);
  });
  it('keeps the requested measure and reports only the area under a globe tap', async () => {
    const { container, instance, refresh, show, fetchJson, visit, pick, setCamera } = setup();
    show(off);
    expect(fetchJson).not.toHaveBeenCalled();
    show(on);
    expect(instance.load?.()?.state).toBe('loading');
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    show(on);
    show(on);
    expect(container.textContent).toContain('63.19%');
    expect(container.querySelectorAll('.energy-panel > select option')).toHaveLength(219);
    show({ ...on, location: { latitude: -10, longitude: -52 } });
    const here = instance.here?.(on);
    expect(here && 'text' in here ? here.text : null).toContain('Brazil');
    pick('DNK');
    expect(setCamera).toHaveBeenCalledOnce();
    expect(instance.here?.(on)).toBeNull();
    container.querySelectorAll<HTMLButtonElement>('button[aria-pressed]')[1]?.click();
    show();
    expect(instance.said?.()).toContain('TJ');
    pick('TUV');
    expect(container.textContent).toContain('no separate outline');
    pick('all');
    expect(container.querySelector<HTMLElement>('.energy-history')?.hidden).toBe(true);
    show({ ...on, time: defaultViewState(new Date('1980-01-01')).time });
    container
      .querySelector<HTMLButtonElement>('.energy-panel > button:not(.globe-panel-fold)')
      ?.click();
    expect(visit).toHaveBeenCalledWith(1990, expect.objectContaining({ first: 1990 }));
    expect(fetchJson).toHaveBeenCalledOnce();
    show(off);
    expect(container.dataset['energy']).toBe('off');
    expect(instance.said?.()).toBeNull();
  });
  it('opts in to one layer at a time and restores the starting country, year and camera', async () => {
    const { state, show, refresh, fetchJson, container, setCamera } = setup();
    const before = {
      ...on,
      energyArea: 'DNK',
      time: defaultViewState(new Date('1990-06-01')).time,
    };
    show(before);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    show();
    expect(container.textContent).toContain('The first night map is from 1992');
    const back = container.querySelector<HTMLElement>('.energy-return');
    const choices = container.querySelectorAll<HTMLButtonElement>('.energy-compare button');
    expect(choices).toHaveLength(4);
    for (const [i, layer] of (
      ['nightLights', 'extraction', 'carbonBudget', 'empires'] as const
    ).entries()) {
      choices[i]?.click();
      show();
      expect(state().layers).toEqual(new Set([layer]));
      expect(state().time.date.year).toBe(i === 0 ? 1992 : 1990);
      expect(state().camera).toEqual(before.camera);
      expect(back?.hidden).toBe(false);
      expect(back?.textContent).toContain('Back to Denmark · 1990');
      back?.querySelector<HTMLButtonElement>('button:not(.globe-panel-fold)')?.click();
      show();
      expect(state()).toEqual(before);
      expect(back?.hidden).toBe(true);
      expect(setCamera).toHaveBeenCalledWith(before.camera, 'instant');
    }
    expect(fetchJson).toHaveBeenCalledOnce();
  });
  it('offers a retry for missing outlines while country charts still work', async () => {
    const { container, instance, show, refresh } = setup(true);
    show(on);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    show({ ...on, energyArea: 'DNK' });
    expect(container.textContent).toContain('Outlines unavailable');
    expect(container.textContent).toContain('Denmark · 2024');
    expect(instance.load?.()?.state).toBe('failed');
  });

  it('keeps the country list in reach in short panels, including outside the record', async () => {
    const { show, refresh, pick, container, visit } = setup();
    show(on);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    const panel = container.querySelector<HTMLElement>('.energy-panel');
    const list = panel?.querySelector('select');
    if (!panel || !list) throw new Error('Missing panel');
    Object.defineProperty(panel, 'scrollHeight', { value: 700 });
    Object.defineProperty(list, 'offsetTop', { value: 170 });
    show();
    pick('DNK');
    expect(panel.scrollTop).toBe(164);
    pick('all');
    expect(panel.scrollTop).toBe(0);
    show({ ...on, energyArea: 'DNK', time: defaultViewState(new Date('2026-06-01')).time });
    expect(panel.scrollTop).toBe(0);
    const button = panel.querySelector<HTMLButtonElement>('button:not(.globe-panel-fold)');
    button?.click();
    expect(visit).toHaveBeenCalledWith(2024, expect.objectContaining({ last: 2024 }));
    show(off);
    button?.click();
    expect(visit).toHaveBeenCalledOnce();
  });

  it('uses a tapped position for emissions and cancels the return after leaving Earth', async () => {
    const { show, refresh, container, state } = setup();
    const location = { latitude: -10, longitude: -52 };
    show({ ...on, location });
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    show();
    const choices = container.querySelectorAll<HTMLButtonElement>('.energy-compare button');
    const back = container.querySelector<HTMLElement>('.energy-return');
    choices[2]?.click();
    show();
    expect(state().location).toEqual(location);
    expect(back?.textContent).toContain('Brazil');
    show();
    show({ ...state(), time: defaultViewState(new Date('2026-06-01')).time });
    expect(back?.textContent).toContain('Record');
    show({ ...state(), ma: 1 });
    expect(back?.hidden).toBe(true);
    back?.querySelector<HTMLButtonElement>('button:not(.globe-panel-fold)')?.click();
    expect(state().ma).toBe(1);
    show({ ...on, energyArea: 'TUV' });
    choices[2]?.click();
    show();
    expect(state().location).toBeNull();
    show(off);
    expect(back?.hidden).toBe(true);
  });
});

describe('world primary energy', () => {
  const globalAt = (year: number): ViewState => ({
    ...on,
    energyView: 'world',
    time: defaultViewState(new Date(String(year) + '-06-01')).time,
  });

  it('opens only on request, shows source shares and restores the country and date', async () => {
    const { show, state, setCamera, container, instance, refresh, fetchJson, visit } = setup();
    const previous: ViewState = { ...on, energyBy: 'total', energyArea: 'DNK' };
    show(previous);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    show();
    expect(fetchJson).toHaveBeenCalledOnce();
    container.querySelector<HTMLButtonElement>('.energy-world-entry')?.click();
    show();
    expect(state().yearsWindow).toEqual({ first: 1965, last: 2025 });
    expect(instance.load?.()?.state).toBe('loading');
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(4);
    });
    show();
    const world = container.querySelector<HTMLElement>('.world-energy');
    expect(world?.hidden).toBe(false);
    expect(container.dataset['energy']).toBe('off');
    expect(instance.here?.(state())).toBeNull();
    expect(instance.load?.()).toBeNull();
    show(globalAt(2022));
    expect(world?.textContent).toContain('126.4 TWh above');
    expect(world?.querySelectorAll('.world-mix tbody tr')).toHaveLength(9);
    expect(world?.querySelectorAll('svg path')).toHaveLength(9);
    show(globalAt(2024));
    expect(instance.said?.()).toContain('18.73 TW');
    world?.querySelector<HTMLButtonElement>('.world-readings > button:not([hidden])')?.click();
    expect(visit).toHaveBeenCalledWith(2025, { first: 1965, last: 2025 });
    show(globalAt(1965));
    expect(instance.said?.()).toContain('149.7 EJ · 1,430 W/person');
    const slider = world?.querySelector('input');
    if (!slider) throw new Error('No world slider');
    slider.value = '2000';
    slider.dispatchEvent(new Event('input'));
    expect(visit).toHaveBeenCalledWith(2000, { first: 1965, last: 2025 });
    show(globalAt(2025));
    expect(world?.textContent).toContain('TWh below');
    expect(world?.textContent).toContain('+301% since 1965');
    expect(world?.querySelector('a[href="accounts/#primary"]')).not.toBeNull();
    expect(world?.querySelector('a[href="accounts/#reconciliation"]')).not.toBeNull();
    expect(instance.said?.()).toContain('19.04 TW · 600.3 EJ · 2,317 W/person');
    world?.querySelector<HTMLButtonElement>('.world-years button')?.click();
    expect(visit).toHaveBeenCalledWith(1800, { first: 1800, last: 2025 });
    show(globalAt(1800));
    expect(instance.said?.()).toContain('About 20 exajoules');
    expect(world?.querySelector<HTMLElement>('.world-mix')?.hidden).toBe(true);
    world?.querySelector<HTMLButtonElement>('button:not(.globe-panel-fold)')?.click();
    show();
    expect(state()).toEqual(previous);
    expect(setCamera).toHaveBeenCalledWith(previous.camera, 'instant');
    expect(fetchJson).toHaveBeenCalledTimes(3);
  });

  it('opens an early link without requesting borders, country data or population', async () => {
    const { show, state, container, instance, fetchJson, visit, refresh } = setup();
    show(globalAt(1800));
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
    });
    show();
    const world = container.querySelector<HTMLElement>('.world-energy');
    expect(world?.textContent).toContain('including traditional biomass');
    expect(world?.querySelector('a[href="accounts/#profiles"]')).not.toBeNull();
    show({
      ...globalAt(1800),
      time: { ...on.time, date: { ...on.time.date, year: astronomicalYear(-60) } },
    });
    expect(instance.said?.()).toContain('No figure for 61 BCE');
    expect(world?.querySelector('a[href="accounts/#profiles/western-han"]')).not.toBeNull();
    show(globalAt(100));
    expect(world?.querySelector('a[href="accounts/#profiles/rome"]')?.textContent).toContain(
      'scenario',
    );
    expect(instance.said?.()).not.toContain('W/person');
    show(globalAt(1900));
    expect(instance.said?.()).toContain('Nearly 45 EJ');
    expect(world?.textContent).toContain('about half');
    expect(world?.textContent).toContain('CC BY-SA 4.0');
    show(globalAt(1950));
    expect(instance.said?.()).toContain('About 100 EJ');
    show(globalAt(1850));
    expect(instance.said?.()).toContain('No figure for 1850');
    world?.querySelector<HTMLButtonElement>('.world-readings > button')?.click();
    expect(visit).toHaveBeenCalledWith(1965, { first: 1965, last: 2025 });
    show(globalAt(2026));
    expect(world?.textContent).toContain('Go to annual supply · 2025');
    expect(fetchJson.mock.calls).toEqual([['/data/world-energy.json']]);
    world?.querySelector<HTMLButtonElement>('button:not(.globe-panel-fold)')?.click();
    expect(state().energyView).toBe('countries');
    expect(state().time.date.year).toBe(2024);
  });

  it('offers a retry for invalid data and retains supply when population is unavailable', async () => {
    const { show, fetchJson, instance, refresh, container } = setup();
    fetchJson.mockResolvedValueOnce(new Response('{}')).mockResolvedValueOnce(new Response('{}'));
    show(globalAt(1800));
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
    });
    show();
    expect(container.textContent).toContain('World supply unavailable');
    const report = instance.load?.();
    if (report?.state !== 'failed') throw new Error('Missing retry');
    report.retry();
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(3);
    });
    show();
    expect(instance.said?.()).toContain('About 20');
    fetchJson.mockResolvedValueOnce(new Response('{}')).mockResolvedValueOnce(new Response('{}'));
    show(globalAt(2000));
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(4);
    });
    show();
    expect(instance.said?.()).toContain('EJ');
    expect(instance.said?.()).not.toContain('W/person');
    expect(instance.load?.()?.state).toBe('failed');
  });
});

describe('world electricity on the shared clock', () => {
  const electricity = (year: number): ViewState => ({
    ...on,
    energyView: 'electricity',
    time: defaultViewState(new Date(String(year) + '-06-01')).time,
  });

  it('requests only production and keeps measurements on opposite sides of the gap', async () => {
    const { show, instance, fetchJson, container, visit, refresh, state } = setup();
    show(electricity(1900));
    expect(instance.load?.()?.state).toBe('loading');
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
    });
    show();
    expect(instance.said?.()).toContain('6.359 TWh');
    const chart = container.querySelector<HTMLElement>('.generation');
    expect(chart?.closest('.world-energy')?.getAttribute('aria-label')).toBe('World energy');
    expect(chart?.textContent).toContain('mix gross and net');
    const slider = chart?.querySelector('input');
    if (!slider) throw new Error('Missing generation slider');
    slider.value = '1920';
    slider.dispatchEvent(new Event('input'));
    expect(visit).toHaveBeenCalledWith(1920, { first: 1900, last: 2025 });
    show(electricity(1959));
    expect(instance.said?.()).toContain('2,095 TWh');
    for (const year of [1960, 1979, 1984]) {
      show(electricity(year));
      expect(instance.said?.()).toContain('No figure for ' + String(year));
      expect(chart?.querySelectorAll(':scope > div[hidden] .energy-plot')).toHaveLength(2);
      expect(chart?.textContent).toContain('1960–1984 blank');
    }
    show(electricity(1800));
    expect(chart?.textContent).toContain('Explore reconstructed');
    chart?.querySelector<HTMLButtonElement>('.world-years button')?.click();
    expect(visit).toHaveBeenLastCalledWith(1900, { first: 1900, last: 2025 });
    show(electricity(1985));
    expect(instance.said?.()).toContain('9,886 TWh');
    show(electricity(2025));
    expect(instance.said?.()).toContain('32,200 TWh');
    expect(fetchJson.mock.calls).toEqual([['/data/world-electricity.json']]);
    const change = container.querySelector<HTMLButtonElement>('.world-switch');
    change?.click();
    expect(state().energyView).toBe('world');
    expect(state().time.date.year).toBe(2025);
    expect(state().yearsWindow).toEqual({ first: 1965, last: 2025 });
    show();
    change?.click();
    show();
    expect(state().yearsWindow).toEqual({ first: 1900, last: 2025 });
    expect(instance.load?.()).toBeNull();
    expect(instance.said?.()).toContain('32,200 TWh');
  });

  it('shows generation failure separately from the primary series', async () => {
    const { show, container, instance, fetchJson, refresh } = setup();
    fetchJson.mockResolvedValueOnce(new Response('', { status: 404 }));
    show(electricity(1800));
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
    });
    show();
    expect(instance.load?.()?.state).toBe('failed');
    expect(container.textContent).toContain('World generation unavailable');
    container.querySelector<HTMLButtonElement>('.world-switch')?.click();
    show();
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    show();
    expect(instance.said?.()).toContain('About 20');
    expect(instance.load?.()).toBeNull();
    const table = container.querySelector('.world-readings details table');
    expect(table?.textContent).toContain('780 W/person');
    expect(table?.textContent).toContain('660 W/person');
    expect(table?.textContent).toContain('560 W/person');
  });
});

describe('wood fuels on the shared clock', () => {
  const wood = (year: number): ViewState => ({
    ...on,
    energyView: 'biomass',
    time: defaultViewState(new Date(String(year) + '-06-01')).time,
  });

  it('preserves gaps, reports both units and never requests a national file', async () => {
    const { show, instance, fetchJson, container, visit, refresh } = setup();
    show(wood(1800));
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
    });
    show();
    const panel = container.querySelector('.wood-fuels');
    expect(instance.said?.()).toContain('No figure for 1800');
    expect(panel?.textContent).toContain('13.9–17.3 GJ');
    expect(panel?.textContent).toContain('10.7–13.4 GJ');
    expect(panel?.querySelectorAll('div[hidden] .energy-plot')).toHaveLength(2);
    const jump = panel?.querySelector<HTMLButtonElement>('button');
    jump?.click();
    expect(visit).toHaveBeenLastCalledWith(1961, { first: 1961, last: 2025 });
    show(wood(1961));
    expect(jump?.hidden).toBe(true);
    expect(instance.said?.()).toContain('1.499 billion m³');
    expect(instance.said?.()).toContain('million t');
    show(wood(2025));
    expect(Array.from(panel?.querySelectorAll('input') ?? [], (input) => input.value)).toEqual([
      '2025',
      '2025',
    ]);
    show(wood(2026));
    expect(instance.said?.()).toContain('No figure for 2026');
    jump?.click();
    expect(visit).toHaveBeenLastCalledWith(2025, { first: 1961, last: 2025 });
    expect(fetchJson.mock.calls).toEqual([['/downloads/wood-fuels/world.csv']]);
  });

  it('offers a way back after an unavailable forestry file', async () => {
    const { show, instance, fetchJson, container, refresh, state } = setup();
    fetchJson.mockResolvedValueOnce(new Response('', { status: 503 }));
    show(wood(1961));
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
    });
    show();
    expect(instance.load?.()?.state).toBe('failed');
    expect(container.textContent).toContain('Wood fuels unavailable');
    container.querySelector<HTMLButtonElement>('.world-switch')?.click();
    expect(state().energyView).toBe('world');
  });
});

describe('world food availability', () => {
  const food = (year: number): ViewState => ({
    ...on,
    energyView: 'food',
    time: defaultViewState(new Date(String(year) + '-06-01')).time,
  });
  it('uses one clock for both editions, with explicit gaps and no population or country requests', async () => {
    const { show, instance, fetchJson, container, visit, refresh } = setup();
    show(food(1800));
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
    });
    show();
    const panel = container.querySelector('.food-supply');
    expect(instance.said?.()).toContain('No world food estimate for 1800');
    const jump = panel?.querySelector<HTMLButtonElement>(':scope > button');
    jump?.click();
    expect(visit).toHaveBeenLastCalledWith(1961, { first: 1961, last: 2024 });
    show(food(1961));
    expect(instance.said?.()).toContain('Earlier 2,196.09');
    expect(instance.said?.()).not.toContain('Current');
    const slider = panel?.querySelector('input');
    if (!slider) throw new Error('Missing food chart');
    slider.value = '2013';
    slider.dispatchEvent(new Event('input'));
    expect(visit).toHaveBeenLastCalledWith(2013, { first: 1961, last: 2024 });
    show(food(2013));
    expect(slider.getAttribute('aria-valuetext')).toContain('Earlier 2,883.95 · Current 2,863.33');
    expect(panel?.querySelectorAll('svg path')).toHaveLength(2);
    panel?.querySelector<HTMLButtonElement>('.world-years button:last-child')?.click();
    expect(visit).toHaveBeenLastCalledWith(2024, { first: 1961, last: 2024 });
    show(food(2024));
    expect(instance.said?.()).toContain('Current 3,024.16');
    expect(instance.said?.()).not.toContain('Earlier');
    show(food(2025));
    expect(instance.said?.()).toContain('No world food estimate for 2025');
    expect(jump?.textContent).toBe('Go to 2024');
    expect(fetchJson.mock.calls).toEqual([['/downloads/food/availability.csv']]);
  });
  it('leaves a route to the map after a failed food request', async () => {
    const { show, fetchJson, container, refresh, state } = setup();
    fetchJson.mockResolvedValueOnce(new Response('', { status: 503 }));
    show(food(1800));
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
    });
    show();
    expect(container.textContent).toContain('Food supply unavailable');
    container.querySelector<HTMLButtonElement>('.world-actions button')?.click();
    expect(state().energyView).toBe('countries');
    expect(state().time.date.year).toBe(1990);
  });
});

describe('human and animal labour', () => {
  const labour = (year: number): ViewState => ({
    ...on,
    energyView: 'labour',
    time: defaultViewState(new Date(String(year) + '-06-01')).time,
  });
  it('keeps the clock through gaps and reads only the world table', async () => {
    const { show, refresh, container, instance, fetchJson, visit } = setup();
    show(labour(1850));
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
    });
    show();
    const panel = container.querySelector('.labour-time');
    expect(instance.said?.()).toContain('No world hours estimate for 1850');
    expect(panel?.textContent).toContain('1,700,744');
    const jump = panel?.querySelector<HTMLButtonElement>(':scope > button');
    jump?.click();
    expect(visit).toHaveBeenCalledWith(2005, { first: 2005, last: 2024 });
    show(labour(2005));
    expect(instance.said?.()).toContain('120.06 billion hours per week');
    show(labour(2024));
    expect(instance.said?.()).toContain('40.91 hours per week per employed person');
    expect(panel?.querySelectorAll('details')).toHaveLength(13);
    expect(panel?.textContent).toContain('308½ days across 17 entries');
    expect(panel?.textContent).toContain('wages went to their enslavers');
    expect(panel?.textContent).toContain('Ireland and the United Kingdom may overlap');
    show(labour(2025));
    expect(jump?.textContent).toBe('Go to 2024');
    expect(panel?.textContent).toContain('projections');
    expect(fetchJson.mock.calls).toEqual([['/downloads/labour/world.csv']]);
  });
  it('loads each historical comparison on demand and keeps it independent of the globe', async () => {
    const { show, refresh, container, instance, fetchJson, visit } = setup();
    show(labour(1850));
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
    });
    show();
    const [farm, sample] = container.querySelectorAll<HTMLDetailsElement>('.labour-history');
    if (!farm || !sample) throw new Error('Missing labour comparisons');
    function toggle(node: HTMLDetailsElement, open: boolean) {
      node.open = open;
      node.dispatchEvent(new Event('toggle'));
    }
    toggle(farm, true);
    await vi.waitFor(() => {
      expect(farm.textContent).toContain('51.3%');
    });
    const range = farm.querySelector('input');
    if (!range) throw new Error('Missing farm slider');
    range.value = '2012';
    range.dispatchEvent(new Event('input'));
    expect(farm.textContent).toContain('85.2%');
    expect(farm.textContent).toContain('excluding Oceania');
    expect(farm.textContent).toContain('79.7%');
    expect(farm.textContent).toContain('Draught animals 5.4%');
    toggle(farm, false);
    toggle(farm, true);
    expect(fetchJson).toHaveBeenCalledTimes(2);
    expect(visit).not.toHaveBeenCalled();
    expect(instance.said?.()).toContain('No world hours estimate for 1850');
    fetchJson.mockResolvedValueOnce(new Response('', { status: 503 }));
    toggle(sample, true);
    await vi.waitFor(() => {
      expect(sample.textContent).toContain('reopen to retry');
    });
    toggle(sample, false);
    toggle(sample, true);
    await vi.waitFor(() => {
      expect(sample.textContent).toContain('2,141.6 h');
    });
    show(labour(2024));
    expect(range.value).toBe('2012');
    expect(instance.said?.()).toContain('40.91 hours per week');
  });
  it('keeps the country map available when the labour table fails', async () => {
    const { show, refresh, container, fetchJson, state } = setup();
    fetchJson.mockResolvedValueOnce(new Response('', { status: 503 }));
    show(labour(2024));
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
    });
    show();
    expect(container.textContent).toContain('Labour unavailable');
    container.querySelector<HTMLButtonElement>('.world-actions button')?.click();
    expect(state().energyView).toBe('countries');
    expect(state().time.date.year).toBe(2024);
  });
});
