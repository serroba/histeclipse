// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/tetrapods.json';
import type { StoryFinds } from '../../data/storyFinds';
import type { GeoPoint } from '../../core/geo';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { tetrapodMarksLayer } from './marksLayer';
import { tetrapodMarks } from './view';

const DATA = sites as StoryFinds;

function layer() {
  const shown: (readonly SurfacePin[] | null)[] = [];
  const moved: (readonly GeoPoint[])[] = [];
  const container = document.createElement('div');
  const made = tetrapodMarksLayer({
    container,
    pickable: () => undefined,
    surfaceLabels: () => ({
      show: (pins: readonly SurfacePin[] | null) => shown.push(pins),
      move: (points: readonly GeoPoint[]) => moved.push(points),
    }),
  } as unknown as LayerHost);
  return { made, shown, moved, container };
}

describe('the four-limbed animals’ finds on the globe (#1728)', () => {
  it('Given 381 million years ago, Then Tiktaalik is a dot coloured by its limbs, named, picked as tetrapod:<id>', () => {
    const { made, shown, container } = layer();
    made.update(tetrapodMarks(DATA, 381));
    const pins = shown.at(-1) ?? [];
    const tiktaalik = pins.find((pin) => pin.element.dataset['pick'] === 'tetrapod:tiktaalik');
    expect(tiktaalik?.element.className).toBe(
      'empire-label find-mark tetrapod-mark is-stage-wrist-fin',
    );
    expect(tiktaalik?.element.textContent).toBe('Tiktaalik');
    expect(tiktaalik?.element.getAttribute('aria-label')).toBe('Tiktaalik: details');
    expect(container.dataset['tetrapods']).toBe(String(pins.length));
  });

  it('Given the same finds as time plays on, Then they are moved, not laid out again; off shows none', () => {
    const { made, shown, moved, container } = layer();
    made.update(tetrapodMarks(DATA, 381));
    made.update(tetrapodMarks(DATA, 380.5));
    expect(shown).toHaveLength(1);
    expect(moved).toHaveLength(1);
    made.update(null);
    expect(shown.at(-1)).toBeNull();
    expect(container.dataset['tetrapods']).toBe('off');
  });
});
