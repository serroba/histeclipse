// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import type { Cave, CaveMark } from '../../data/caves';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { caveLayer } from './caveLayer';

function mark(id: number, name: string): CaveMark {
  const cave: Cave = {
    id,
    name,
    latitude: 10,
    longitude: 20,
    speleothems: [{ id, name: 'S', kind: 'stalagmite', youngest: 0, oldest: 1, dates: {} }],
    references: [],
  };
  return { cave, point: { latitude: 10, longitude: 20 }, growing: cave.speleothems };
}

function layer() {
  const shown: (readonly SurfacePin[] | null)[] = [];
  const container = document.createElement('div');
  const made = caveLayer({
    container,
    pickable: () => undefined,
    surfaceLabels: () => ({ show: (pins: readonly SurfacePin[] | null) => shown.push(pins) }),
  } as unknown as LayerHost);
  return { made, shown, container };
}

describe('the caves on the globe (#1493)', () => {
  it('Given caves growing then, Then one to tap at each, by its name, and how many', () => {
    const { made, shown, container } = layer();
    made.update([mark(7, 'Sanbao cave'), mark(9, 'Hulu cave')]);
    const pins = shown.at(-1) ?? [];
    expect(pins.map((pin) => pin.element.dataset['pick'])).toEqual(['cave:7', 'cave:9']);
    expect(pins[0]?.element.getAttribute('aria-label')).toBe('Sanbao cave: its record');
    expect(pins[0]?.point).toEqual({ latitude: 10, longitude: 20 });
    expect(container.dataset['caves']).toBe('2');
  });

  it('Given the same caves again, Then nothing is laid out again; off, none', () => {
    const { made, shown, container } = layer();
    made.update([mark(7, 'Sanbao cave')]);
    made.update([mark(7, 'Sanbao cave')]);
    expect(shown).toHaveLength(1);
    made.update(null);
    expect(shown.at(-1)).toBeNull();
    expect(container.dataset['caves']).toBe('off');
  });
});
