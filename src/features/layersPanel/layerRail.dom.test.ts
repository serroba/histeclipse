// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import type { ActiveLayer } from '../../state/activeLayers';
import { CURVES, STORIES } from '../../state/layerCatalog';
import { defaultViewState, type Layer } from '../../state/viewState';
import { createLayerRail, outAt, railGroups, railOrder } from './layerRail';

const ids = (span: Parameters<typeof railGroups>[0]): Layer[] =>
  railGroups(span).flatMap((group) => group.map((each) => each.id));

describe('the layers on the zoom rail (#1156)', () => {
  it('offers each span only the layers with data in it, leaving the rail’s own buttons to it', () => {
    expect(ids('eons')).toEqual(['plates', 'snowball', 'temperature']);
    expect(ids('ice')).toContain('humans');
    expect(ids('ice')).not.toContain('fossils');
    expect(ids('all')).toContain('fossils');
    expect(ids('years')).toContain('eclipses');
    for (const own of ['orbits', 'spacecraft'] as const) {
      expect(ids('years')).not.toContain(own);
    }
    // In the panel's groups: none empty.
    for (const group of railGroups('years')) expect(group.length).toBeGreaterThan(0);
  });

  it('offers no story of life, on any span: they are Life’s (#2246)', () => {
    const offered = new Set((['years', 'ice', 'all', 'eons'] as const).flatMap(ids));
    for (const { id } of STORIES) expect(offered.has(id), id).toBe(false);
  });

  it('offers no curve through time, on any span: they are the time bar’s (#2245)', () => {
    const offered = new Set((['years', 'ice', 'all', 'eons'] as const).flatMap(ids));
    for (const { id } of CURVES) expect(offered.has(id), id).toBe(false);
  });

  it('keeps space shortcuts at planetary distances and restores selected local layers on return', () => {
    const rail = createLayerRail({ onLayer: vi.fn() });
    const on = new Set<Layer>(['empires', 'eclipses']);
    rail.render('years', on, []);
    rail.render('years', on, [], true, { planets: true });
    expect(
      [...rail.root.querySelectorAll<HTMLElement>('[data-layer]')].map((b) => b.dataset['layer']),
    ).toEqual(['telescopes']);
    rail.render('years', on, []);
    expect(rail.root.querySelector('[data-layer="empires"]')?.getAttribute('aria-pressed')).toBe(
      'true',
    );
  });

  it('offers the Galaxy’s map only out among the stars, first, on every span (#2245)', () => {
    for (const span of ['years', 'ice', 'all', 'eons'] as const) {
      expect(ids(span), span).not.toContain('milkyWay');
      expect(railGroups(span, { planets: true }).flat(), span).not.toContainEqual(
        expect.objectContaining({ id: 'milkyWay' }),
      );
      expect(railGroups(span, { stars: true })[0], span).toEqual([
        { id: 'milkyWay', label: 'Map of the Galaxy' },
      ]);
    }
    const onLayer = vi.fn();
    const rail = createLayerRail({ onLayer });
    const map = () => rail.root.querySelector<HTMLButtonElement>('[data-layer="milkyWay"]');
    rail.render('years', new Set(), [], true, { planets: true });
    expect(map()).toBeNull();
    rail.render('years', new Set(), [], true, { planets: true, stars: true });
    expect(map()?.getAttribute('aria-label')).toBe('Map of the Galaxy');
    map()?.click();
    expect(onLayer).toHaveBeenCalledWith('milkyWay', true);
  });

  it('tells the Solar System from the stars past it, and in deep time the stars alone', () => {
    const today = defaultViewState(new Date('2026-06-01T00:00:00Z'));
    const at = (distance: number, ma: number | null = null) =>
      outAt({ ...today, ma, camera: { ...today.camera, distance } });
    expect(at(3)).toEqual({ planets: false, stars: false });
    expect(at(60_000)).toEqual({ planets: true, stars: false });
    expect(at(3.6e14)).toEqual({ planets: true, stars: true });
    expect(at(3.6e14, 66)).toEqual({ planets: false, stars: true });
  });

  it('puts the layers on first as the span is shown, and keeps the order as they are turned', () => {
    const order = railOrder('ice', new Set<Layer>(['humans', 'temperature']));
    expect(order[0]?.map((each) => each.id)).toEqual(['humans', 'temperature']);
    expect(
      order
        .flat()
        .map((each) => each.id)
        .sort(),
    ).toEqual([...ids('ice')].sort());
    expect(railOrder('ice', new Set())).toEqual(railGroups('ice'));
    const rail = createLayerRail({ onLayer: vi.fn() });
    rail.render('ice', new Set<Layer>(['humans']), []);
    const before = [...rail.root.querySelectorAll<HTMLElement>('[data-layer]')].map(
      (button) => button.dataset['layer'],
    );
    rail.render('ice', new Set<Layer>(['humans', 'temperature']), []);
    const after = [...rail.root.querySelectorAll<HTMLElement>('[data-layer]')].map(
      (button) => button.dataset['layer'],
    );
    expect(after).toEqual(before);
  });

  it('Given a span, Then its icons, pressed while on; a tap turns one on or off', () => {
    const onLayer = vi.fn();
    const rail = createLayerRail({ onLayer });
    rail.render('eons', new Set<Layer>(['plates']), []);
    expect(rail.offered()).toBe(true);
    const buttons = [...rail.root.querySelectorAll<HTMLButtonElement>('.rail-layer[data-layer]')];
    expect(buttons.map((button) => button.dataset['layer'])).toEqual([
      'plates',
      'snowball',
      'temperature',
    ]);
    const [plates, , temperature] = buttons;
    expect(plates?.getAttribute('aria-pressed')).toBe('true');
    expect(temperature?.getAttribute('aria-pressed')).toBe('false');
    temperature?.click();
    expect(onLayer).toHaveBeenLastCalledWith('temperature', true);
    plates?.click();
    expect(onLayer).toHaveBeenLastCalledWith('plates', false);
  });

  it('Given a layer on that draws nothing here, Then it is marked and says why with its name', () => {
    const rail = createLayerRail({ onLayer: vi.fn() });
    const loading: ActiveLayer = {
      layer: 'temperature',
      label: 'Temperature',
      coverage: 'loading',
      draws: false,
      why: 'loading…',
      reach: '',
      goTo: null,
      retry: null,
      list: false,
      brief: null,
    };
    rail.render('eons', new Set<Layer>(['temperature']), [loading]);
    const button = rail.root.querySelector<HTMLButtonElement>('[data-layer="temperature"]');
    expect(button?.dataset['coverage']).toBe('loading');
    expect(button?.getAttribute('aria-label')).toBe('Temperature: loading…');
    rail.render('eons', new Set<Layer>(['temperature']), [
      { ...loading, coverage: 'available', draws: true, why: null },
    ]);
    expect(button?.dataset['coverage']).toBeUndefined();
    expect(button?.getAttribute('aria-label')).toBe('Temperature');
  });

  it('Given another span, Then its own icons, and no All layers: the header’s Layers opens the panel (#1636)', () => {
    const rail = createLayerRail({ onLayer: vi.fn() });
    rail.render('eons', new Set(), []);
    rail.render('ice', new Set(), []);
    const shown = [...rail.root.querySelectorAll<HTMLElement>('.rail-layer-list [data-layer]')];
    expect(shown.map((button) => button.dataset['layer'])).toEqual(ids('ice'));
    const buttons = [...rail.root.querySelectorAll<HTMLButtonElement>('button')];
    expect(buttons.every((button) => button.dataset['layer'] !== undefined)).toBe(true);
    expect(buttons.map((button) => button.getAttribute('aria-label'))).not.toContain('All layers');
  });
});
