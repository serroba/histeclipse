// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/trees.json';
import type { StoryFinds } from '../../data/storyFinds';
import type { GeoPoint } from '../../core/geo';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { treeMarksLayer } from './marksLayer';
import { treeMarks } from './view';

const DATA = sites as StoryFinds;

function layer() {
  const shown: (readonly SurfacePin[] | null)[] = [];
  const moved: (readonly GeoPoint[])[] = [];
  const container = document.createElement('div');
  const made = treeMarksLayer({
    container,
    pickable: () => undefined,
    surfaceLabels: () => ({
      show: (pins: readonly SurfacePin[] | null) => shown.push(pins),
      move: (points: readonly GeoPoint[]) => moved.push(points),
    }),
  } as unknown as LayerHost);
  return { made, shown, moved, container };
}

describe('the trees’ finds on the globe (#1602)', () => {
  it('Given Wuda 298 million years ago, Then its forest is a dot coloured by its branch, named, picked as tree:<id>', () => {
    const { made, shown, container } = layer();
    made.update(treeMarks(DATA, 298));
    const pins = shown.at(-1) ?? [];
    const wuda = pins.find((pin) => pin.element.dataset['pick'] === 'tree:wuda');
    expect(wuda?.element.className).toBe('empire-label find-mark tree-mark is-branch-many');
    expect(wuda?.element.textContent).toBe('Wuda, a forest buried in ash');
    expect(wuda?.element.getAttribute('aria-label')).toBe('Wuda, a forest buried in ash: details');
    expect(container.dataset['trees']).toBe(String(pins.length));
  });

  it('Given the same finds as time plays on, Then they are moved, not laid out again; off shows none', () => {
    const { made, shown, moved, container } = layer();
    made.update(treeMarks(DATA, 298));
    made.update(treeMarks(DATA, 297.5));
    expect(shown).toHaveLength(1);
    expect(moved).toHaveLength(1);
    made.update(null);
    expect(shown.at(-1)).toBeNull();
    expect(container.dataset['trees']).toBe('off');
  });
});
