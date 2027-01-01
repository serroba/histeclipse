// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { type BufferGeometry, Group, InstancedMesh } from 'three';
import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';
import { EnergyMetabolismSchema } from '../../data/energyMetabolism';
import { astronomicalYear } from '../../time/year';
import { loadEmpireCentury } from '../../data/empires';
import type { LayerFactory, LayerHost } from '../../globe/layerHost';
import { defaultViewState, type ViewState } from '../../state/viewState';
import type { FeatureContext } from '../feature';
import { parseViewState, serializeViewState } from '../../state/url';
import { displayFor, type EnergyChapter } from '../../state/slices/energy';
import { chapters, chapterView } from './chapterStops';
import { mountEnergy } from './body';
import { energyHere } from '../energyPlace';
import { type EnergyNeeds } from './needs';
import { formatted, fixedGroup, MISSING, paint, steps } from './model';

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
  const earth = new Group();
  const pins = vi.fn();
  const host = {
    container,
    onEarth: earth,
    surfaceLabels: () => ({ show: pins }),
    requestRender: vi.fn(),
    historyPaint: () => ({ show: vi.fn() }),
  } as unknown as LayerHost;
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
    earth,
    pins,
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

describe('metabolic rates anchored to Earth', () => {
  it('draws only supported columns, hides them on a map and keeps the world ring separate', async () => {
    const { earth, show, container, state, instance, pins, visit } = setup();
    show(on);
    expect(earth.children).toHaveLength(0);
    container.querySelector<HTMLButtonElement>('.energy-globe-entry')?.click();
    show();
    const root = earth.children[0];
    const mesh = root?.children[0];
    if (!(mesh instanceof InstancedMesh)) throw new Error('No rate columns');
    async function ready() {
      await vi.waitFor(() => {
        expect(instance.load?.()).toBeNull();
      });
      show();
    }
    await ready();
    expect(mesh.count).toBeGreaterThan(130);
    const panel = container.querySelector<HTMLElement>('.metabolism-panel');
    function choose(label: string, value: string) {
      const menu = panel?.querySelector<HTMLSelectElement>('select[aria-label="' + label + '"]');
      if (!menu) throw new Error(label);
      menu.value = value;
      menu.dispatchEvent(new Event('change'));
      show();
    }
    expect(panel?.textContent).toContain('219 areas mapped');
    expect(panel?.textContent).toContain('Dashed spikes · 33 estimates');
    expect(panel?.querySelector('.spike-scale')?.textContent).toContain('10,000+');
    choose('3D display', 'coverage');
    expect(panel?.textContent).toContain('186 matched');
    expect(panel?.textContent).toContain('33 estimated');
    expect(panel?.textContent).toContain('1 no population match');
    expect(panel?.querySelector('optgroup[label="No population match"]')?.textContent).toContain(
      'Ukraine',
    );
    expect(mesh.count).toBe(224);
    expect(panel?.textContent).toContain('1 local proxy');
    choose('First area', 'LIE');
    expect(panel?.textContent).toContain('Local proxy ≈3,130 W/resident');
    expect(panel?.textContent).toContain('Swiss oil');
    choose('First area', 'MHL');
    expect(panel?.textContent).toContain('Marshall Islands · ≈2,370 W/person');
    choose('First area', 'DNK');
    choose('Power measure', 'power');
    expect(panel?.textContent).toContain('219 reported');
    expect(panel?.textContent).toContain('1 derived');
    choose('Power measure', 'person');
    choose('3D display', 'clear');
    expect(pins).toHaveBeenLastCalledWith([]);
    choose('3D display', 'pair');
    expect(mesh.count).toBe(2);
    choose('First area', 'TWN');
    expect(panel?.textContent).toContain('Taiwan · ≈2,730 W/person');
    expect(panel?.textContent).toContain('Taiwan national series');
    expect(panel?.textContent).not.toContain('Charts and methods');
    choose('First area', 'IND');
    expect(mesh.count).toBe(2);
    expect(panel?.textContent).toContain('India · ≈643 W/person');
    expect(panel?.textContent).toContain('1 estimate (≈)');
    expect(panel?.querySelector('.energy-steps')?.textContent).toContain('≈643');
    choose('First area', 'AUS');
    expect(panel?.textContent).toContain('Australia · ≈3,800 W/person');
    expect(panel?.textContent).toContain('Energy excludes overseas territories');
    const bars: BufferGeometry = mesh.geometry as BufferGeometry;
    expect(bars.getAttribute('dashed').getX(0)).toBe(1);
    choose('Power measure', 'power');
    expect(panel?.textContent).not.toContain('≈');
    expect(bars.getAttribute('dashed').getX(0)).toBe(0);
    choose('Power measure', 'person');
    choose('First area', 'UKR');
    expect(mesh.count).toBe(1);
    expect(panel?.textContent).toContain('1 area mapped');
    expect(panel?.querySelector('.energy-steps')?.textContent).toContain('—');
    choose('First area', 'DNK');
    choose('3D display', 'columns');
    expect(panel?.querySelector('.energy-ramp')).toBeNull();
    expect(mesh.count).toBeGreaterThan(130);
    choose('3D display', 'spikes');
    panel?.querySelector<HTMLButtonElement>('.energy-period button')?.click();
    expect(state().camera.distance).toBe(5.6);
    panel?.querySelector<HTMLButtonElement>('[data-year="1990"]')?.click();
    expect(visit).toHaveBeenCalledWith(1990, { first: 1990, last: 2024 });
    choose('First area', 'CHN');
    expect(state().energyPeer).toBe('DNK');
    choose('First area', 'SWE');
    choose('Second area', 'DNK');
    choose('Power measure', 'power');
    expect(state().energyArea).toBe('SWE');
    expect(panel?.textContent).toContain('220 areas mapped');
    expect(panel?.textContent).toContain(' GW');
    show({ ...state(), projection: 'map' });
    expect(root?.visible).toBe(false);
    const jump = async (year: number) => {
      choose('Explore metabolism', String(year));
      await ready();
    };
    show({ ...state(), explore: 'compare-energy' });
    await jump(1850);
    expect(state().explore).toBeNull();
    expect(root?.visible).toBe(true);
    expect(state().layers.has('empires')).toBe(true);
    choose('Power measure', 'person');
    expect(panel?.textContent).toContain('3,010 W/person');
    expect(mesh.count).toBe(5);
    expect(mesh.instanceMatrix.array[5]).not.toBe(0);
    choose('Energy inputs', 'fuels');
    expect(panel?.textContent).not.toContain('3,010 W/person');
    choose('Energy inputs', 'all');
    choose('Energy inputs', 'coal');
    expect(state().energyBasis).toBe('coal');
    panel?.querySelector<HTMLButtonElement>('.metabolism-reading button')?.click();
    expect(panel?.querySelector('input')).toBeNull();
    expect(panel?.dataset['line']).toMatch(/E&W .*\nSweden /);
    await jump(100);
    expect(mesh.count).toBe(1);
    expect(mesh.instanceMatrix.array[5]).toBeCloseTo(0);
    expect(panel?.textContent).toContain('330 W/person');
    expect(panel?.textContent).toContain('crosses imperial borders');
    expect(root?.children).toHaveLength(3);
    for (const year of [105, 113, 125, 138, 144, 145, 146, 1700, 1750]) {
      await jump(year);
      expect(mesh.count).toBe(2);
      expect(root?.children).toHaveLength(2);
      if (year === 125) expect(panel?.textContent).toContain('14.26 mu/person');
      if (year === 1700) expect(panel?.textContent).toContain('650,000 tons');
    }
    for (const year of [-60, -1, 2, 31, 101, 600, 850]) {
      await jump(year);
      expect(mesh.count).toBe(1);
      expect(panel?.textContent).toContain('Violet pins');
    }
    show({
      ...state(),
      time: { ...state().time, date: { ...state().time.date, year: astronomicalYear(901) } },
    });
    expect(mesh.count).toBe(0);
    expect(panel?.textContent).toContain('No observation');
    expect(panel?.textContent).toContain('Return to 900 CE');
    await jump(1915);
    expect(panel?.textContent).toContain('Annual inputs');
    expect(panel?.querySelectorAll('.metabolism-reading')).toHaveLength(2);
    expect(panel?.dataset['line']).toContain('E&W to 1914');
    panel?.querySelector<HTMLButtonElement>('.metabolism-reading button:last-child')?.click();
    expect(visit).toHaveBeenCalledWith(1914, { first: 1800, last: 1969 });
    await jump(1949);
    expect(panel?.textContent).toContain('6,916 W/person');
    expect(mesh.count).toBe(1);
    await jump(1970);
    expect(mesh.count).toBe(2);
    panel?.querySelector<HTMLButtonElement>('.metabolism-reading button')?.click();
    expect(state().energyView).toBe('accounts');
    expect(panel?.textContent).toContain('Includes international aviation');
    show(inYear(1989, 'societies'));
    expect(panel?.textContent).toContain('National accounts · 1989');
    show(inYear(1990, 'accounts'));
    expect(panel?.textContent).toContain('Excludes international aviation');
    show(inYear(2025, 'accounts'));
    expect(mesh.count).toBe(2);
    await jump(2025);
    expect(mesh.count).toBe(0);
    expect(root?.children).toHaveLength(11);
    expect(panel?.textContent).toContain('19.04 TW');
    show({ ...state(), time: defaultViewState(new Date('1965-06-01')).time });
    expect(panel?.textContent).toContain('World supply · 1965');
    expect(panel?.textContent).toContain('No comparable decade');
    show({ ...state(), time: defaultViewState(new Date('1964-06-01')).time });
    expect(panel?.textContent).toContain('No observation');
    panel?.querySelector<HTMLButtonElement>('.metabolism-actions button:last-child')?.click();
    show();
    expect(root?.visible).toBe(false);
    expect(root?.children).toHaveLength(2);
    expect(pins).toHaveBeenLastCalledWith(null);
    expect(state()).toEqual(on);
  });
});

function inYear(year: number, energyView: ViewState['energyView']): ViewState {
  return {
    ...on,
    energyView,
    time: { ...on.time, date: { ...on.time.date, year: astronomicalYear(year) } },
  };
}

describe('entry points for 3D rates', () => {
  it.each([
    [2026, 'countries', 'planet', 2025],
    [2020, 'world', 'planet', 2020],
    [1980, 'countries', 'accounts', 1980],
    [1916, 'world', 'societies', 1916],
    [1852, 'world', 'societies', 1852],
    [100, 'world', 'societies', 100],
    [851, 'world', 'societies', 851],
  ] as const)(
    'returns from the globe to the initial energy account in %s',
    (year, from, to, target) => {
      const { show, state, container } = setup();
      const initial = inYear(year, from);
      show(initial);
      container
        .querySelector<HTMLButtonElement>(
          (from === 'world' ? '.world-energy ' : '[data-testid="energy-panel"] ') +
            '.energy-globe-entry',
        )
        ?.click();
      show();
      expect(state().energyView).toBe(to);
      expect(state().time.date.year).toBe(target);
      container.querySelector<HTMLButtonElement>('.metabolism-actions button:last-child')?.click();
      expect(state()).toEqual(initial);
    },
  );
  it('keeps a missing year empty when opened by link with no borders available', async () => {
    const { show, container, instance, state } = setup(true);
    show({ ...inYear(1990, 'societies'), energyArea: 'NAM', energyPeer: 'RUS', projection: 'map' });
    await vi.waitFor(() => {
      expect(instance.load?.()?.state).toBe('failed');
    });
    show();
    const panel = container.querySelector('.metabolism-panel');
    expect(panel?.textContent).toContain('Russian Federation · ≈5,210 W/person');
    expect(panel?.textContent).toContain('Namibia · Unavailable');
    expect(panel?.textContent).toContain('Return to 1991');
    expect(panel?.textContent).toContain('Unavailable');
    expect(panel?.textContent).toContain('No matching outline');
    panel?.querySelector<HTMLButtonElement>(':scope > button:not(.globe-panel-fold)')?.click();
    expect(state().projection).toBe('globe');
    panel?.querySelector<HTMLButtonElement>('.metabolism-actions button')?.click();
    expect(state().layers.has('empires')).toBe(true);
    panel?.querySelector<HTMLButtonElement>('.metabolism-actions button:last-child')?.click();
    expect(state().energyView).toBe('countries');
  });
  it('resolves a modern globe tap and leaves the second area distinct', async () => {
    const { show, container, instance } = setup();
    show({ ...inYear(2024, 'societies'), location: { latitude: 35, longitude: 105 } });
    await vi.waitFor(() => {
      expect(instance.load?.()).toBeNull();
    });
    show();
    expect(container.querySelector<HTMLSelectElement>('[aria-label="First area"]')?.value).toBe(
      'CHN',
    );
    expect(container.querySelector<HTMLSelectElement>('[aria-label="Second area"]')?.value).toBe(
      'DNK',
    );
  });
  it('keeps evidence separate from a missing reconstruction and recovers on a single retry', async () => {
    const { show, container, instance, fetchJson, state } = setup();
    fetchJson.mockResolvedValueOnce(new Response('', { status: 503 }));
    show(inYear(1850, 'societies'));
    await vi.waitFor(() => {
      expect(instance.load?.()?.state).toBe('failed');
    });
    show();
    const panel = container.querySelector('.metabolism-panel');
    expect(panel?.textContent).toContain('Some data could not load');
    expect(panel?.textContent).not.toContain('3,010 W/person');
    const load = instance.load?.();
    if (load?.state === 'failed') load.retry();
    await vi.waitFor(() => {
      expect(instance.load?.()).toBeNull();
    });
    show();
    expect(panel?.textContent).toContain('3,010 W/person');
    panel?.querySelector<HTMLButtonElement>('.metabolism-actions button:last-child')?.click();
    expect(state().energyView).toBe('world');
  });
  it('marks unavailable power, unmatched population and calendar approximations', () => {
    expect(formatted(file, 1990, 'power', 'RUS')).toBe('No figure');
    expect(formatted(file, 1990, 'total', 'RUS')).toBe('No figure');
    expect(formatted(file, 1990, 'person', 'RUS')).toBe('No figure');
    expect(formatted(file, 2024, 'power', 'DNK')).toContain('GW');
    expect(formatted(file, 2024, 'total', 'DNK')).toContain('TJ');
  });
});

describe('paired calendar in the sheet', () => {
  it('visits the existing clock, keeps its cursor and shows only matched national rates', async () => {
    const { show, container, refresh, visit, fetchJson } = setup();
    const state: ViewState = {
      ...on,
      energyView: 'societies',
      energyArea: 'DNK',
      energyPeer: 'SWE',
    };
    show(state);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    show();
    const details = container.querySelector<HTMLDetailsElement>('.pair-chart');
    if (!details) throw new Error('Missing calendar');
    expect(details.querySelector('svg')).toBeNull();
    details.open = true;
    show({ ...state, energyBy: 'power' });
    const chart = details.querySelector<HTMLElement>('[role=slider]');
    if (!chart) throw new Error('Missing cursor');
    expect(chart.getAttribute('aria-valuetext')).toContain('GW');
    expect(chart.querySelectorAll('.cursor')).toHaveLength(1);
    expect(chart.querySelectorAll('path')).toHaveLength(2);
    chart.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    expect(visit).toHaveBeenCalledWith(2023, { first: 1990, last: 2024 });
    chart.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    expect(visit).toHaveBeenCalledOnce();
    vi.spyOn(chart, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 20, 336, 156));
    chart.dispatchEvent(new MouseEvent('click', { clientX: 188 }));
    expect(visit).toHaveBeenLastCalledWith(2005, { first: 1990, last: 2024 });
    show({ ...state, energyArea: 'TWN' });
    expect(details.textContent).toContain('No matched values');
    show({ ...state, energyArea: 'AUS' });
    expect(chart.getAttribute('aria-valuetext')).toContain('Australia —');
    expect(chart.querySelector('path.left')).toBeNull();
    expect(chart.querySelector('path.right')).not.toBeNull();
    expect(fetchJson.mock.calls.map(([url]) => url)).toEqual(['/data/energy-metabolism.json']);
    details.querySelector('button')?.click();
    expect(details.open).toBe(false);
  });

  it('keeps Sweden through the 1914 gap and starts a separate national series in 1970', async () => {
    const { show, container, instance } = setup();
    const at = async (year: number, energyView: ViewState['energyView']) => {
      show({ ...on, energyView, time: defaultViewState(new Date(String(year) + '-06-01')).time });
      await vi.waitFor(() => {
        show();
        expect(instance.load?.()).toBeNull();
      });
      const chart = container.querySelector<HTMLDetailsElement>('.pair-chart');
      if (!chart) throw new Error('Missing chart');
      chart.open = true;
      show({
        ...on,
        energyView,
        energyBy: 'power',
        time: defaultViewState(new Date(String(year) + '-06-01')).time,
      });
      return chart;
    };
    const first = await at(1915, 'societies');
    expect(first.textContent).toContain('1800–1914');
    expect(first.textContent).toContain('1800–1969');
    expect(first.querySelector('circle.left')).toBeNull();
    expect(first.querySelector('circle.right')).not.toBeNull();
    expect(first.querySelector('path.left')?.getAttribute('d')?.split('M')).toHaveLength(4);
    const second = await at(1949, 'accounts');
    expect(second.textContent).toContain('1970–2025');
    expect(second.querySelector('circle.right')).toBeNull();
    expect(second.textContent).not.toContain('1800–1969');
    expect((await at(100, 'societies')).hidden).toBe(true);
  });
});

describe('energy chapters', () => {
  it('opens shareable evidence, account and context links and restores the exact departure', async () => {
    const { state, show, container, setCamera } = setup();
    const initial: ViewState = {
      ...inYear(1850, 'societies'),
      yearsWindow: { first: 1840, last: 1900 },
      energyBasis: 'coal',
      energyDisplay: 'columns',
      location: { latitude: 54, longitude: -3 },
      energyArea: 'AUS',
      energyPeer: 'CHN',
    };
    show(initial);
    const menu = () =>
      container.querySelector('section:not([hidden]) > .energy-chapters:not([hidden])');
    const visit = (id: EnergyChapter) => {
      const step = menu()?.querySelector<HTMLAnchorElement>('a[href*="energyChapter=' + id + '"]');
      if (!step) throw new Error('Missing chapter ' + id);
      const { state: shared, warnings } = parseViewState(step.search, new Date());
      expect(warnings).toEqual([]);
      expect(step.textContent).toContain(chapters[id].basis);
      step.click();
      show();
      expect(serializeViewState(state())).toEqual(serializeViewState(shared));
      expect(state().time.date.year).toBe(chapters[id].year);
      expect(state().yearsWindow).toEqual(chapters[id].span);
      expect(displayFor(state())).toBe('columns');
      expect(menu()?.querySelector('button')?.textContent).toContain('Back to 1850');
    };
    visit('rome');
    visit('industry');
    visit('sweden');
    visit('accounts');
    visit('denmark');
    expect(state().energyArea).toBe('DNK');
    expect(state().energyPeer).toBe('SWE');
    visit('extraction');
    expect(state().layers).toEqual(new Set(['extraction']));
    visit('nightLights');
    expect(state().layers).toEqual(new Set(['nightLights']));
    visit('electricity');
    menu()?.querySelector('button')?.click();
    show();
    expect(state()).toEqual(initial);
    expect(setCamera).toHaveBeenLastCalledWith(initial.camera, 'instant');
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  });
  it('offers a named return on a fresh link and keeps exploration native for a new tab', () => {
    const { state, show, container } = setup();
    const side = chapterView(on, 'extraction');
    show(side);
    const panel = container.querySelector('[aria-label="Energy chapter"]');
    const jump = panel?.querySelector('a');
    jump?.dispatchEvent(new MouseEvent('click', { ctrlKey: true, cancelable: true }));
    expect(state()).toBe(side);
    const back = panel?.querySelector<HTMLButtonElement>('.energy-chapters button');
    expect(back?.textContent).toContain('Return to 1850');
    back?.click();
    show();
    expect(state().time.date.year).toBe(1850);
    const next = container.querySelector<HTMLButtonElement>(
      '.metabolism-panel .energy-chapters button',
    );
    expect(next?.textContent).toContain('Denmark and Sweden');
    next?.click();
    expect(displayFor(state())).toBe('pair');
  });
});

it.each([
  [chapterView(on, 'extraction'), 'Fuel extraction'],
  [chapterView(on, 'nightLights'), 'Night lights'],
  [inYear(1965, 'planet'), 'World supply'],
  [inYear(105, 'societies'), 'Historical evidence'],
  [inYear(2023, 'societies'), 'Final use'],
  [chapterView(on, 'denmark'), 'DNK · SWE'],
  [chapterView(on, 'rome'), 'Rome'],
] as const)('names the chapter of departure for $1', (origin, label) => {
  const { show, container } = setup();
  show(origin);
  const menu = () =>
    container.querySelector('section:not([hidden]) > .energy-chapters:not([hidden])');
  menu()?.querySelector('a')?.click();
  show();
  expect(menu()?.querySelector('button')?.textContent).toContain(label);
});
