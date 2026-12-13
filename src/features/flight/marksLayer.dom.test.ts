// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/flight.json';
import type { StoryFinds } from '../../data/storyFinds';
import type { GeoPoint } from '../../core/geo';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { flightMarksLayer } from './marksLayer';
import { flightMarks } from './view';

const DATA = sites as StoryFinds;

function layer() {
  const shown: (readonly SurfacePin[] | null)[] = [];
  const moved: (readonly GeoPoint[])[] = [];
  const container = document.createElement('div');
  const made = flightMarksLayer({
    container,
    pickable: () => undefined,
    surfaceLabels: () => ({
      show: (pins: readonly SurfacePin[] | null) => shown.push(pins),
      move: (points: readonly GeoPoint[]) => moved.push(points),
    }),
  } as unknown as LayerHost);
  return { made, shown, moved, container };
}

describe('Flight, four times’ finds on the globe (#1763)', () => {
  it('Given 150 million years ago, Then Archaeopteryx is a dot coloured by its wing, named, picked as flight:<id>', () => {
    const { made, shown, container } = layer();
    made.update(flightMarks(DATA, 150));
    const pins = shown.at(-1) ?? [];
    const archaeopteryx = pins.find(
      (pin) => pin.element.dataset['pick'] === 'flight:archaeopteryx-flight',
    );
    expect(archaeopteryx?.element.className).toBe(
      'empire-label find-mark flight-mark is-stage-feathers',
    );
    expect(archaeopteryx?.element.textContent).toBe('Archaeopteryx, wing bones built for flapping');
    expect(container.dataset['flight']).toBe(String(pins.length));
  });

  it('Given the same finds as time plays on, Then they are moved, not laid out again; off shows none', () => {
    const { made, shown, moved, container } = layer();
    made.update(flightMarks(DATA, 150));
    made.update(flightMarks(DATA, 149.5));
    expect(shown).toHaveLength(1);
    expect(moved).toHaveLength(1);
    made.update(null);
    expect(shown.at(-1)).toBeNull();
    expect(container.dataset['flight']).toBe('off');
  });
});
