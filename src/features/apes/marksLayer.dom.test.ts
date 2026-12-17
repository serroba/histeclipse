// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/apes.json';
import type { StoryFinds } from '../../data/storyFinds';
import type { GeoPoint } from '../../core/geo';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { apeMarksLayer } from './marksLayer';
import { apeMarks } from './view';

const DATA = sites as StoryFinds;

function layer() {
  const shown: (readonly SurfacePin[] | null)[] = [];
  const moved: (readonly GeoPoint[])[] = [];
  const container = document.createElement('div');
  const made = apeMarksLayer({
    container,
    pickable: () => undefined,
    surfaceLabels: () => ({
      show: (pins: readonly SurfacePin[] | null) => shown.push(pins),
      move: (points: readonly GeoPoint[]) => moved.push(points),
    }),
  } as unknown as LayerHost);
  return { made, shown, moved, container };
}

describe('the apes before Homo’s finds on the globe (#1786)', () => {
  it('Given 7 million years ago, Then the TM 266 femur is a dashed argued dot, picked as ape:<id>', () => {
    const { made, shown, container } = layer();
    made.update(apeMarks(DATA, 7));
    const pins = shown.at(-1) ?? [];
    const femur = pins.find((pin) => pin.element.dataset['pick'] === 'ape:tm266-femur-ulnae');
    expect(femur?.element.className).toBe(
      'empire-label find-mark ape-mark is-walk-argued is-disputed',
    );
    expect(container.dataset['apes']).toBe(String(pins.length));
  });

  it('Given the same finds as time plays on, Then they are moved, not laid out again; off shows none', () => {
    const { made, shown, moved, container } = layer();
    made.update(apeMarks(DATA, 17));
    made.update(apeMarks(DATA, 16.9));
    expect(shown).toHaveLength(1);
    expect(moved).toHaveLength(1);
    made.update(null);
    expect(shown.at(-1)).toBeNull();
    expect(container.dataset['apes']).toBe('off');
  });
});
