// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/synapsids.json';
import type { StoryFinds } from '../../data/storyFinds';
import type { GeoPoint } from '../../core/geo';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { synapsidMarksLayer } from './marksLayer';
import { synapsidMarks } from './view';

const DATA = sites as StoryFinds;

function layer() {
  const shown: (readonly SurfacePin[] | null)[] = [];
  const moved: (readonly GeoPoint[])[] = [];
  const container = document.createElement('div');
  const made = synapsidMarksLayer({
    container,
    pickable: () => undefined,
    surfaceLabels: () => ({
      show: (pins: readonly SurfacePin[] | null) => shown.push(pins),
      move: (points: readonly GeoPoint[]) => moved.push(points),
    }),
  } as unknown as LayerHost);
  return { made, shown, moved, container };
}

describe('The road to mammals’ finds on the globe (#1759)', () => {
  it('Given 200 million years ago, Then Morganucodon is a dot coloured by its jaw stage, named, picked as synapsid:<id>', () => {
    const { made, shown, container } = layer();
    made.update(synapsidMarks(DATA, 200));
    const pins = shown.at(-1) ?? [];
    const morganucodon = pins.find(
      (pin) => pin.element.dataset['pick'] === 'synapsid:morganucodon',
    );
    expect(morganucodon?.element.className).toBe(
      'empire-label find-mark synapsid-mark is-stage-double',
    );
    expect(morganucodon?.element.textContent).toBe('Morganucodon in the Welsh fissures');
    expect(container.dataset['synapsids']).toBe(String(pins.length));
  });

  it('Given the same finds as time plays on, Then they are moved, not laid out again; off shows none', () => {
    const { made, shown, moved, container } = layer();
    made.update(synapsidMarks(DATA, 200));
    made.update(synapsidMarks(DATA, 199.5));
    expect(shown).toHaveLength(1);
    expect(moved).toHaveLength(1);
    made.update(null);
    expect(shown.at(-1)).toBeNull();
    expect(container.dataset['synapsids']).toBe('off');
  });
});
