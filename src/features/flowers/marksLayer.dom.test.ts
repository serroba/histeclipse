// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/flowers.json';
import type { StoryFinds } from '../../data/storyFinds';
import type { GeoPoint } from '../../core/geo';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { flowerMarksLayer } from './marksLayer';
import { flowerMarks } from './view';

const DATA = sites as StoryFinds;

function layer() {
  const shown: (readonly SurfacePin[] | null)[] = [];
  const moved: (readonly GeoPoint[])[] = [];
  const container = document.createElement('div');
  const made = flowerMarksLayer({
    container,
    pickable: () => undefined,
    surfaceLabels: () => ({
      show: (pins: readonly SurfacePin[] | null) => shown.push(pins),
      move: (points: readonly GeoPoint[]) => moved.push(points),
    }),
  } as unknown as LayerHost);
  return { made, shown, moved, container };
}

describe('the flowering plants’ finds on the globe (#1599)', () => {
  it('Given Portugal 123 million years ago, Then its pollen is a dot coloured by its kind, named, picked as flower:<id>', () => {
    const { made, shown, container } = layer();
    made.update(flowerMarks(DATA, 123));
    const pins = shown.at(-1) ?? [];
    const pollen = pins.find((pin) => pin.element.dataset['pick'] === 'flower:tricolpate-portugal');
    expect(pollen?.element.className).toBe('empire-label find-mark flower-mark is-kind-pollen');
    expect(pollen?.element.textContent).toBe('The oldest well-dated eudicot pollen');
    expect(pollen?.element.getAttribute('aria-label')).toBe(
      'The oldest well-dated eudicot pollen: details',
    );
    expect(container.dataset['flowers']).toBe(String(pins.length));
  });

  it('Given the Jurassic of China, Then the claims are hatched as argued', () => {
    const { made, shown } = layer();
    made.update(flowerMarks(DATA, 166));
    const classes = (shown.at(-1) ?? []).map((pin) => pin.element.className);
    expect(classes.length).toBeGreaterThan(0);
    for (const name of classes) expect(name).toContain('is-argued');
  });

  it('Given the same finds as time plays on, Then they are moved, not laid out again; off shows none', () => {
    const { made, shown, moved, container } = layer();
    made.update(flowerMarks(DATA, 123));
    made.update(flowerMarks(DATA, 122.5));
    expect(shown).toHaveLength(1);
    expect(moved).toHaveLength(1);
    made.update(null);
    expect(shown.at(-1)).toBeNull();
    expect(container.dataset['flowers']).toBe('off');
  });
});
