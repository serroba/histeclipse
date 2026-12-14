// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/reefs.json';
import type { StoryFinds } from '../../data/storyFinds';
import type { GeoPoint } from '../../core/geo';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { reefMarksLayer } from './marksLayer';
import { reefMarks } from './view';

const DATA = sites as StoryFinds;

function layer() {
  const shown: (readonly SurfacePin[] | null)[] = [];
  const moved: (readonly GeoPoint[])[] = [];
  const container = document.createElement('div');
  const made = reefMarksLayer({
    container,
    pickable: () => undefined,
    surfaceLabels: () => ({
      show: (pins: readonly SurfacePin[] | null) => shown.push(pins),
      move: (points: readonly GeoPoint[]) => moved.push(points),
    }),
  } as unknown as LayerHost);
  return { made, shown, moved, container };
}

describe('the reef builders’ finds on the globe (#1770)', () => {
  it('Given 262 million years ago, Then the Capitan is a dashed dot coloured as rudists and others, picked as reef:<id>', () => {
    const { made, shown, container } = layer();
    made.update(reefMarks(DATA, 262));
    const pins = shown.at(-1) ?? [];
    const capitan = pins.find((pin) => pin.element.dataset['pick'] === 'reef:capitan-reef');
    expect(capitan?.element.className).toBe(
      'empire-label find-mark reef-mark is-builders-others is-disputed',
    );
    expect(container.dataset['reefs']).toBe(String(pins.length));
  });

  it('Given the same finds as time plays on, Then they are moved, not laid out again; off shows none', () => {
    const { made, shown, moved, container } = layer();
    made.update(reefMarks(DATA, 430));
    made.update(reefMarks(DATA, 429.5));
    expect(shown).toHaveLength(1);
    expect(moved).toHaveLength(1);
    made.update(null);
    expect(shown.at(-1)).toBeNull();
    expect(container.dataset['reefs']).toBe('off');
  });
});
