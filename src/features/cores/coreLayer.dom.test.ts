// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import type { Core, CoreMark } from '../../data/cores';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { coreLayer } from './coreLayer';

function mark(index: number, name: string, peak: CoreMark['peak'] = null): CoreMark {
  const core: Core = {
    name,
    latitude: 10,
    longitude: 20,
    estimated: false,
    cored: 2000,
    setting: null,
    peaks: {},
    events: [],
    releases: [],
    models: [],
    rate: null,
    paper: 0,
  };
  return { core, index, point: { latitude: 10, longitude: 20 }, peak };
}

function layer() {
  const shown: (readonly SurfacePin[] | null)[] = [];
  const container = document.createElement('div');
  const made = coreLayer({
    container,
    pickable: () => undefined,
    surfaceLabels: () => ({ show: (pins: readonly SurfacePin[] | null) => shown.push(pins) }),
  } as unknown as LayerHost);
  return { made, shown, container };
}

describe('the sediment cores on the globe (#1502)', () => {
  it('Given cores holding the year, Then one to tap at each, ringed where it marks the year, and how many', () => {
    const { made, shown, container } = layer();
    made.update([mark(3, 'Lake Butrint', '1963'), mark(8, 'Ise Bay')]);
    const pins = shown.at(-1) ?? [];
    expect(pins.map((pin) => pin.element.dataset['pick'])).toEqual(['core:3', 'core:8']);
    expect(pins[0]?.element.getAttribute('aria-label')).toBe(
      'Lake Butrint: its core, which marks 1963',
    );
    expect(pins[0]?.element.classList.contains('is-peak')).toBe(true);
    expect(pins[1]?.element.getAttribute('aria-label')).toBe('Ise Bay: its core');
    expect(container.dataset['cores']).toBe('2');
    expect(container.dataset['corePeaks']).toBe('1');
  });

  it('Given the same cores again, Then nothing is laid out again; off, none', () => {
    const { made, shown, container } = layer();
    made.update([mark(3, 'Lake Butrint')]);
    made.update([mark(3, 'Lake Butrint')]);
    expect(shown).toHaveLength(1);
    made.update(null);
    expect(shown.at(-1)).toBeNull();
    expect(container.dataset['cores']).toBe('off');
    expect(container.dataset['corePeaks']).toBe('0');
  });
});
