// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/grasslands.json';
import type { StoryFinds } from '../../data/storyFinds';
import type { GeoPoint } from '../../core/geo';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { grassMarksLayer } from './marksLayer';
import { grassMarks } from './view';

const DATA = sites as StoryFinds;

function layer() {
  const shown: (readonly SurfacePin[] | null)[] = [];
  const moved: (readonly GeoPoint[])[] = [];
  const container = document.createElement('div');
  const made = grassMarksLayer({
    container,
    pickable: () => undefined,
    surfaceLabels: () => ({
      show: (pins: readonly SurfacePin[] | null) => shown.push(pins),
      move: (points: readonly GeoPoint[]) => moved.push(points),
    }),
  } as unknown as LayerHost);
  return { made, shown, moved, container };
}

describe('the grasslands’ finds on the globe (#1781)', () => {
  it('Given 30 million years ago, Then the John Day soils are a dashed fossil-soil dot, picked as grass:<id>', () => {
    const { made, shown, container } = layer();
    made.update(grassMarks(DATA, 30));
    const pins = shown.at(-1) ?? [];
    const johnDay = pins.find(
      (pin) => pin.element.dataset['pick'] === 'grass:john-day-bunch-to-sod-grassland',
    );
    expect(johnDay?.element.className).toBe(
      'empire-label find-mark grass-mark is-evidence-soils is-disputed',
    );
    expect(container.dataset['grasslands']).toBe(String(pins.length));
  });

  it('Given the same finds as time plays on, Then they are moved, not laid out again; off shows none', () => {
    const { made, shown, moved, container } = layer();
    made.update(grassMarks(DATA, 107));
    made.update(grassMarks(DATA, 106.9));
    expect(shown).toHaveLength(1);
    expect(moved).toHaveLength(1);
    made.update(null);
    expect(shown.at(-1)).toBeNull();
    expect(container.dataset['grasslands']).toBe('off');
  });
});
