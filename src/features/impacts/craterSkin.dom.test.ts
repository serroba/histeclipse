// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { Mesh, ShaderMaterial, Texture, TextureLoader, type Object3D } from 'three';

import type { LayerHost } from '../../globe/layerHost';
import { SKIN_RADIUS } from '../../globe/skin';
import { CRATER_SKIN_FILES, craterSkinLayer } from './craterSkin';
import { STRIKE_GROUND_PART } from './strikeGroundPart';

describe('Chicxulub close up (#1583)', () => {
  it('reads the strike’s own uniforms, fetches its skin once, and shows it once both are in', () => {
    const urls: string[] = [];
    const loaded: (() => void)[] = [];
    const load = vi.spyOn(TextureLoader.prototype, 'load').mockImplementation((url, onLoad) => {
      urls.push(url);
      loaded.push(() => onLoad?.(new Texture()));
      return new Texture();
    });
    const part = STRIKE_GROUND_PART.uniforms();
    const added: Object3D[] = [];
    const requestRender = vi.fn();
    const container = document.createElement('div');
    const layer = craterSkinLayer('/base/')({
      container,
      requestRender,
      onEarth: { add: (object: Object3D) => added.push(object) },
      earthPart: () => part,
    } as unknown as LayerHost);
    const [shell] = added;
    if (!(shell instanceof Mesh) || !(shell.material instanceof ShaderMaterial)) {
      throw new Error('no shell');
    }
    expect(shell.geometry).toMatchObject({ parameters: { radius: SKIN_RADIUS } });
    // The part's very objects: what its layer sets, the shell sees.
    expect(shell.material.uniforms['strikeCrater']).toBe(part.strikeCrater);
    expect(shell.material.uniforms['strikeSpread']).toBe(part.strikeSpread);
    layer.update(false);
    expect(shell.visible).toBe(false);
    expect(urls).toEqual([]);
    layer.update(true);
    layer.update(true);
    expect(shell.visible).toBe(true);
    expect(container.dataset['craterSkin']).toBe('true');
    expect(urls).toEqual(CRATER_SKIN_FILES.map((file) => `/base/textures/${file}`));
    expect(shell.material.uniforms['skinReady']?.value).toBe(0);
    for (const done of loaded) done();
    expect(shell.material.uniforms['skinReady']?.value).toBe(1);
    layer.dispose?.();
    expect(shell.parent).toBeNull();
    load.mockRestore();
  });
});
