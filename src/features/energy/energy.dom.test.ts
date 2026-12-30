// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';
import { EnergyMetabolismSchema } from '../../data/energyMetabolism';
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
    expect(choices).toHaveLength(3);
    for (const [i, layer] of (['nightLights', 'extraction', 'carbonBudget'] as const).entries()) {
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
