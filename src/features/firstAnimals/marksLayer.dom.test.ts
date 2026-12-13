// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/first-animals.json';
import type { StoryFinds } from '../../data/storyFinds';
import type { GeoPoint } from '../../core/geo';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { animalMarksLayer } from './marksLayer';
import { animalMarks } from './view';

const DATA = sites as StoryFinds;

function layer() {
  const shown: (readonly SurfacePin[] | null)[] = [];
  const moved: (readonly GeoPoint[])[] = [];
  const container = document.createElement('div');
  const made = animalMarksLayer({
    container,
    pickable: () => undefined,
    surfaceLabels: () => ({
      show: (pins: readonly SurfacePin[] | null) => shown.push(pins),
      move: (points: readonly GeoPoint[]) => moved.push(points),
    }),
  } as unknown as LayerHost);
  return { made, shown, moved, container };
}

describe('First animals’ finds on the globe (#1757)', () => {
  it('Given 558 million years ago, Then Dickinsonia is a dot coloured by its body plan, named, picked as firstanimal:<id>', () => {
    const { made, shown, container } = layer();
    made.update(animalMarks(DATA, 558));
    const pins = shown.at(-1) ?? [];
    const dickinsonia = pins.find(
      (pin) => pin.element.dataset['pick'] === 'firstanimal:dickinsonia-white-sea-steroids',
    );
    expect(dickinsonia?.element.className).toBe(
      'empire-label find-mark first-animal-mark is-stage-quilted',
    );
    expect(dickinsonia?.element.textContent).toBe('Dickinsonia and its cholesterol, White Sea');
    expect(container.dataset['firstAnimals']).toBe(String(pins.length));
  });

  it('Given the same finds as time plays on, Then they are moved, not laid out again; off shows none', () => {
    const { made, shown, moved, container } = layer();
    made.update(animalMarks(DATA, 518));
    made.update(animalMarks(DATA, 517.5));
    expect(shown).toHaveLength(1);
    expect(moved).toHaveLength(1);
    made.update(null);
    expect(shown.at(-1)).toBeNull();
    expect(container.dataset['firstAnimals']).toBe('off');
  });
});
