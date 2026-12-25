// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import type { ActiveLayer } from '../../state/activeLayers';
import { STORIES } from '../../state/layerCatalog';
import type { Layer } from '../../state/viewState';
import { createLayerRail, railGroups, railOrder } from './layerRail';

const ids = (span: Parameters<typeof railGroups>[0]): Layer[] =>
  railGroups(span).flatMap((group) => group.map((each) => each.id));

describe('the layers on the zoom rail (#1156)', () => {
  it('offers each span only the layers with data in it, leaving the rail’s own buttons to it', () => {
    expect(ids('eons')).toEqual(['milkyWay', 'plates', 'snowball', 'temperature', 'sealevel']);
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

  it('keeps space shortcuts at planetary distances and restores selected local layers on return', () => {
    const rail = createLayerRail({ onLayer: vi.fn() });
    const on = new Set<Layer>(['empires', 'eclipses']);
    rail.render('years', on, []);
    rail.render('years', on, [], true, true);
    expect(
      [...rail.root.querySelectorAll<HTMLElement>('[data-layer]')].map((b) => b.dataset['layer']),
    ).toEqual(['comets', 'heliosphere', 'milkyWay', 'telescopes']);
    rail.render('years', on, []);
    expect(rail.root.querySelector('[data-layer="empires"]')?.getAttribute('aria-pressed')).toBe(
      'true',
    );
  });

  it('puts the layers on first as the span is shown, and keeps the order as they are turned', () => {
    const order = railOrder('ice', new Set<Layer>(['humans', 'sealevel']));
    expect(order[0]?.map((each) => each.id)).toEqual(['humans', 'sealevel']);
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
      'milkyWay',
      'snowball',
      'temperature',
      'sealevel',
    ]);
    const [plates, , , temperature] = buttons;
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
