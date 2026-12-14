// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/horses.json';
import type { StoryFinds } from '../../data/storyFinds';
import type { GeoPoint } from '../../core/geo';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { horseMarksLayer } from './marksLayer';
import { horseMarks } from './view';

const DATA = sites as StoryFinds;

function layer() {
  const shown: (readonly SurfacePin[] | null)[] = [];
  const moved: (readonly GeoPoint[])[] = [];
  const container = document.createElement('div');
  const made = horseMarksLayer({
    container,
    pickable: () => undefined,
    surfaceLabels: () => ({
      show: (pins: readonly SurfacePin[] | null) => shown.push(pins),
      move: (points: readonly GeoPoint[]) => moved.push(points),
    }),
  } as unknown as LayerHost);
  return { made, shown, moved, container };
}

describe('the horses’ finds on the globe (#1772)', () => {
  it('Given 11.86 million years ago, Then Ashfall’s Pliohippus is a dashed one-toed dot, picked as horse:<id>', () => {
    const { made, shown, container } = layer();
    made.update(horseMarks(DATA, 11.86));
    const pins = shown.at(-1) ?? [];
    const pliohippus = pins.find(
      (pin) => pin.element.dataset['pick'] === 'horse:pliohippus-pernix-ashfall',
    );
    expect(pliohippus?.element.className).toBe(
      'empire-label find-mark horse-mark is-stage-4 is-disputed',
    );
    expect(container.dataset['horses']).toBe(String(pins.length));
  });

  it('Given the same finds as time plays on, Then they are moved, not laid out again; off shows none', () => {
    const { made, shown, moved, container } = layer();
    made.update(horseMarks(DATA, 47.6));
    made.update(horseMarks(DATA, 47.5));
    expect(shown).toHaveLength(1);
    expect(moved).toHaveLength(1);
    made.update(null);
    expect(shown.at(-1)).toBeNull();
    expect(container.dataset['horses']).toBe('off');
  });
});
