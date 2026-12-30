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
import { MISSING, paint, steps } from './model';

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
  return { container, instance, refresh, show, fetchJson, visit, pick, setCamera };
}

describe('annual final energy on Earth', () => {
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
});
