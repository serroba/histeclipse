// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/first-life.json';
import type { StoryFinds } from '../../data/storyFinds';
import type { GeoPoint } from '../../core/geo';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { lifeMarksLayer } from './marksLayer';
import { lifeMarks } from './view';

const DATA = sites as StoryFinds;

function layer() {
  const shown: (readonly SurfacePin[] | null)[] = [];
  const moved: (readonly GeoPoint[])[] = [];
  const container = document.createElement('div');
  const made = lifeMarksLayer({
    container,
    pickable: () => undefined,
    surfaceLabels: () => ({
      show: (pins: readonly SurfacePin[] | null) => shown.push(pins),
      move: (points: readonly GeoPoint[]) => moved.push(points),
    }),
  } as unknown as LayerHost);
  return { made, shown, moved, container };
}

describe('First life’s finds on the globe (#1765)', () => {
  it('Given 3,465 million years ago, Then the Apex chert is a dashed dot of its kind, named, picked as firstlife:<id>', () => {
    const { made, shown, container } = layer();
    made.update(lifeMarks(DATA, 3465));
    const pins = shown.at(-1) ?? [];
    const apex = pins.find(
      (pin) => pin.element.dataset['pick'] === 'firstlife:apex-chert-microfossils',
    );
    expect(apex?.element.className).toBe(
      'empire-label find-mark first-life-mark is-evidence-microfossils is-disputed',
    );
    expect(apex?.element.textContent).toBe('The Apex chert “microfossils”');
    expect(container.dataset['firstLife']).toBe(String(pins.length));
  });

  it('Given the same finds as time plays on, Then they are moved, not laid out again; off shows none', () => {
    const { made, shown, moved, container } = layer();
    made.update(lifeMarks(DATA, 2719));
    made.update(lifeMarks(DATA, 2718));
    expect(shown).toHaveLength(1);
    expect(moved).toHaveLength(1);
    made.update(null);
    expect(shown.at(-1)).toBeNull();
    expect(container.dataset['firstLife']).toBe('off');
  });
});
