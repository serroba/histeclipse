// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/dinosaurs.json';
import type { StoryFinds } from '../../data/storyFinds';
import type { GeoPoint } from '../../core/geo';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { dinosaurMarksLayer } from './marksLayer';
import { dinosaurMarks } from './view';

const DATA = sites as StoryFinds;

function layer() {
  const shown: (readonly SurfacePin[] | null)[] = [];
  const moved: (readonly GeoPoint[])[] = [];
  const container = document.createElement('div');
  const made = dinosaurMarksLayer({
    container,
    pickable: () => undefined,
    surfaceLabels: () => ({
      show: (pins: readonly SurfacePin[] | null) => shown.push(pins),
      move: (points: readonly GeoPoint[]) => moved.push(points),
    }),
  } as unknown as LayerHost);
  return { made, shown, moved, container };
}

describe('the dinosaurs’ finds on the globe (#1767)', () => {
  it('Given 230 million years ago, Then Eoraptor is a dashed dot coloured by its lineage, named, picked as dinosaur:<id>', () => {
    const { made, shown, container } = layer();
    made.update(dinosaurMarks(DATA, 230));
    const pins = shown.at(-1) ?? [];
    const eoraptor = pins.find((pin) => pin.element.dataset['pick'] === 'dinosaur:eoraptor');
    expect(eoraptor?.element.className).toBe(
      'empire-label find-mark dinosaur-mark is-lineage-early is-disputed',
    );
    expect(eoraptor?.element.textContent).toBe('Eoraptor, placed and moved');
    expect(container.dataset['dinosaurs']).toBe(String(pins.length));
  });

  it('Given the same finds as time plays on, Then they are moved, not laid out again; off shows none', () => {
    const { made, shown, moved, container } = layer();
    made.update(dinosaurMarks(DATA, 150));
    made.update(dinosaurMarks(DATA, 149.5));
    expect(shown).toHaveLength(1);
    expect(moved).toHaveLength(1);
    made.update(null);
    expect(shown.at(-1)).toBeNull();
    expect(container.dataset['dinosaurs']).toBe('off');
  });
});
