// @vitest-environment happy-dom
import { Group, Mesh, ShaderMaterial, Texture, TextureLoader } from 'three';
import { describe, expect, it, vi } from 'vitest';

import type { LayerHost } from '../../globe/layerHost';
import { ICE_SKIN_FILES, SKIN_RADIUS } from '../../globe/skin';
import { capDegrees, iceLayer, iceLayerFor } from './iceLayer';

function layer(factory = iceLayer) {
  const onEarth = new Group();
  const container = document.createElement('div');
  const requestRender = vi.fn();
  const made = factory({ onEarth, container, requestRender } as unknown as LayerHost);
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

  it('fetches its skin once, the first time there is ice, and shows it once both are in (#1573)', () => {
    const urls: string[] = [];
    const loaded: (() => void)[] = [];
    const load = vi.spyOn(TextureLoader.prototype, 'load').mockImplementation((url, onLoad) => {
      urls.push(url);
      loaded.push(() => onLoad?.(new Texture()));
      return new Texture();
    });
    const { made, uniforms, requestRender, shell } = layer(
      iceLayerFor('snowballPlayIce', '/base/'),
    );
    expect(shell.geometry).toMatchObject({ parameters: { radius: SKIN_RADIUS } });
    made.update({ reach: 0, dust: 0 });
    expect(urls).toEqual([]);
    made.update({ reach: 90, dust: 0 });
    made.update({ reach: 90, dust: 0.5 });
    expect(urls).toEqual(ICE_SKIN_FILES.map((file) => `/base/textures/${file}`));
    expect(uniforms['skinDetail']?.value).toBeInstanceOf(Texture);
    expect(uniforms['skinReady']?.value).toBe(0);
    loaded[0]?.();
    expect(uniforms['skinReady']?.value).toBe(0);
    requestRender.mockClear();
    loaded[1]?.();
    expect(uniforms['skinReady']?.value).toBe(1);
    expect(requestRender).toHaveBeenCalled();
    made.dispose?.();
    load.mockRestore();
  });

  it('writes its reach to the attribute it was given', () => {
    const { made, container } = layer(iceLayerFor('snowballPlayIce', '/'));
    made.update({ reach: 65, dust: 0 });
    expect(container.dataset['snowballPlayIce']).toBe('65');
    expect(container.dataset['snowballIce']).toBeUndefined();
  });
});
