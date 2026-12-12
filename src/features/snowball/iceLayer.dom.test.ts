// @vitest-environment happy-dom
import { Group, Mesh, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';

import type { LayerHost } from '../../globe/layerHost';
import { capDegrees, iceLayer } from './iceLayer';

function layer() {
  const onEarth = new Group();
  const container = document.createElement('div');
  const requestRender = vi.fn();
  const made = iceLayer({ onEarth, container, requestRender } as unknown as LayerHost);
  const [shell] = onEarth.children;
  if (!(shell instanceof Mesh) || !(shell.material instanceof ShaderMaterial))
    throw new Error('no ice drawn');
  return { made, shell, uniforms: shell.material.uniforms, container, requestRender, onEarth };
}

describe('a snowball’s ice on the globe', () => {
  it('reaches as far from each pole as the moment says, its dust with it (#1567)', () => {
    const { made, shell, uniforms, container, requestRender } = layer();
    made.update({ reach: 40, dust: 0.25 });
    expect(shell.visible).toBe(true);
    expect(uniforms['reach']?.value).toBe(40);
    expect(uniforms['iceDust']?.value).toBe(0.25);
    expect(uniforms['iceDetail']?.value).not.toBeNull();
    expect(container.dataset['snowballIce']).toBe('40');
    expect(requestRender).toHaveBeenCalled();
  });

  it('draws none before the ice spreads, or off, and lets go when done', () => {
    const { made, shell, container, onEarth } = layer();
    made.update({ reach: 0, dust: 0 });
    expect(shell.visible).toBe(false);
    made.update(null);
    expect(container.dataset['snowballIce']).toBe('off');
    made.dispose?.();
    expect(onEarth.children).toHaveLength(0);
  });

  it('reaches the equator frozen over, 10° short in Jormungand, none before it spread', () => {
    expect(capDegrees(-1, 1)).toBe(90);
    expect(capDegrees(10, 1)).toBe(80);
    expect(capDegrees(25, 0.5)).toBe(32.5);
    expect(capDegrees(25, -1)).toBe(0);
    expect(capDegrees(25, 2)).toBe(65);
  });
});
