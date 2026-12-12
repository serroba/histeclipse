// @vitest-environment happy-dom
import { Group, Mesh } from 'three';
import { describe, expect, it, vi } from 'vitest';

import type { LayerHost } from '../../globe/layerHost';
import { iceLayer } from './iceLayer';

function layer() {
  const onEarth = new Group();
  const container = document.createElement('div');
  const requestRender = vi.fn();
  const made = iceLayer({ onEarth, container, requestRender } as unknown as LayerHost);
  const [group] = onEarth.children;
  if (group === undefined) throw new Error('no ice drawn');
  return { made, group, container, requestRender, onEarth };
}

describe('a snowball’s ice on the globe', () => {
  it('draws a cap from each pole as far as the moment says', () => {
    const { made, group, container, requestRender } = layer();
    made.update({ reach: 40 });
    expect(group.visible).toBe(true);
    const [north, south] = group.children.filter((each) => each instanceof Mesh);
    expect(north?.geometry).toBe(south?.geometry);
    expect(south?.rotation.x).toBeCloseTo(Math.PI);
    expect(container.dataset['snowballIce']).toBe('40');
    expect(requestRender).toHaveBeenCalled();
    made.update({ reach: 40.2 });
    expect(north?.geometry).toBe(south?.geometry);
  });

  it('draws none before the ice spreads, or off, and lets go when done', () => {
    const { made, group, container, onEarth } = layer();
    made.update({ reach: 0 });
    expect(group.visible).toBe(false);
    made.update(null);
    expect(container.dataset['snowballIce']).toBe('off');
    made.dispose?.();
    expect(onEarth.children).toHaveLength(0);
  });
});
