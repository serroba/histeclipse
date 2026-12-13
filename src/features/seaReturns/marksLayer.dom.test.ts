// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/sea-returns.json';
import type { StoryFinds } from '../../data/storyFinds';
import type { GeoPoint } from '../../core/geo';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { seaMarksLayer } from './marksLayer';
import { seaMarks } from './view';

const DATA = sites as StoryFinds;

function layer() {
  const shown: (readonly SurfacePin[] | null)[] = [];
  const moved: (readonly GeoPoint[])[] = [];
  const container = document.createElement('div');
  const made = seaMarksLayer({
    container,
    pickable: () => undefined,
    surfaceLabels: () => ({
      show: (pins: readonly SurfacePin[] | null) => shown.push(pins),
      move: (points: readonly GeoPoint[]) => moved.push(points),
    }),
  } as unknown as LayerHost);
  return { made, shown, moved, container };
}

describe('Back to the water’s finds on the globe (#1753)', () => {
  it('Given 47.5 million years ago, Then Maiacetus is a dot coloured by its stage, named, picked as seareturn:<id>', () => {
    const { made, shown, container } = layer();
    made.update(seaMarks(DATA, 47.5));
    const pins = shown.at(-1) ?? [];
    const maiacetus = pins.find((pin) => pin.element.dataset['pick'] === 'seareturn:maiacetus');
    expect(maiacetus?.element.className).toBe(
      'empire-label find-mark sea-return-mark is-stage-both',
    );
    expect(maiacetus?.element.textContent).toBe('Maiacetus, the mother whale and her foetus');
    expect(container.dataset['seaReturns']).toBe(String(pins.length));
  });

  it('Given the same finds as time plays on, Then they are moved, not laid out again; off shows none', () => {
    const { made, shown, moved, container } = layer();
    made.update(seaMarks(DATA, 47.5));
    made.update(seaMarks(DATA, 47));
    expect(shown).toHaveLength(1);
    expect(moved).toHaveLength(1);
    made.update(null);
    expect(shown.at(-1)).toBeNull();
    expect(container.dataset['seaReturns']).toBe('off');
  });
});
