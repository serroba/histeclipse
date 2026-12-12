// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { Mesh, Texture, TextureLoader, type Group, type ShaderMaterial, type Vector3 } from 'three';

import type { LayerHost } from '../../globe/layerHost';
import { ANOXIC_SEAS_PART } from './anoxicSeasPart';
import { seasLayer } from './seasLayer';

function layer() {
  const added: Group[] = [];
  const container = document.createElement('div');
  const uniforms = ANOXIC_SEAS_PART.uniforms();
  const made = seasLayer({
    container,
    requestRender: vi.fn(),
    onEarth: { add: (group: Group) => added.push(group) },
    earthPart: () => uniforms,
  } as unknown as LayerHost);
  const group = added[0];
  if (group === undefined) throw new Error('nothing added');
  const [ice] = group.children;
  if (!(ice instanceof Mesh)) throw new Error('no ice');
  return { made, group, ice, uniforms, container };
}

const patches = [{ place: { latitude: 10, longitude: 0 }, reach: 5 }];

describe('the cold and the suffocating seas on the globe (#1202)', () => {
  it('shows the ice as far as it reaches, and the oxygen-poor water as strongly as it spreads', () => {
    const { made, group, ice, uniforms, container } = layer();
    const pole = { latitude: -80, longitude: 0 };
    made.update({ ice: pole, patches, seas: { ice: 30, anoxia: 0.5 } });
    expect(group.visible).toBe(true);
    expect(container.dataset['seas']).toBe('on');
    expect(ice.visible).toBe(true);
    const sheet = ice.material as ShaderMaterial;
    expect(sheet.uniforms['iceReach']?.value).toBeCloseTo((30 * Math.PI) / 180);
    // Centred on the place, near the South Pole.
    expect((sheet.uniforms['iceCentre']?.value as Vector3).y).toBeLessThan(-0.98);
    expect(uniforms.anoxiaStrength.value).toBe(0.5);
    // Its patches round the place, each reaching a few degrees.
    const [first] = uniforms.anoxiaPatches.value;
    expect(first?.w).toBeCloseTo((5 * Math.PI) / 180);
    expect(Math.hypot(first?.x ?? 0, first?.y ?? 0, first?.z ?? 0)).toBeCloseTo(1);
    // Patches it is not given draw nothing.
    expect(uniforms.anoxiaPatches.value[1]?.w).toBe(0);
    // The same places again: nothing turned anew; the ice melted to nothing: hidden.
    made.update({ ice: pole, patches, seas: { ice: 0, anoxia: 0 } });
    expect(ice.visible).toBe(false);
    expect(uniforms.anoxiaStrength.value).toBe(0);
  });

  it('has no ice where the crisis had none, and goes when taken away', () => {
    const { made, group, ice, uniforms, container } = layer();
    made.update({ ice: null, patches: [], seas: { ice: 0, anoxia: 1 } });
    expect(ice.visible).toBe(false);
    expect(uniforms.anoxiaPatches.value.every((patch) => patch.w === 0)).toBe(true);
    made.update(null);
    expect(uniforms.anoxiaStrength.value).toBe(0);
    expect(group.visible).toBe(false);
    expect(container.dataset['seas']).toBe('off');
    expect(() => made.dispose?.()).not.toThrow();
  });
});

describe('the ice sheet close up (#1582)', () => {
  it('fetches the ice skin once, the first time the sheet shows, and draws it once both are in', () => {
    const urls: string[] = [];
    const loaded: (() => void)[] = [];
    const load = vi.spyOn(TextureLoader.prototype, 'load').mockImplementation((url, onLoad) => {
      urls.push(url);
      loaded.push(() => onLoad?.(new Texture()));
      return new Texture();
    });
    const { made, ice } = layer();
    const { uniforms } = ice.material as ShaderMaterial;
    const pole = { latitude: -80, longitude: 0 };
    made.update({ ice: pole, patches: [], seas: { ice: 0, anoxia: 0 } });
    expect(urls).toEqual([]);
    made.update({ ice: pole, patches: [], seas: { ice: 14, anoxia: 0 } });
    made.update({ ice: pole, patches: [], seas: { ice: 30, anoxia: 0 } });
    expect(urls).toEqual([
      `${import.meta.env.BASE_URL}textures/ice-skin-detail.webp`,
      `${import.meta.env.BASE_URL}textures/ice-skin-normals.webp`,
    ]);
    expect(uniforms['skinReady']?.value).toBe(0);
    for (const done of loaded) done();
    expect(uniforms['skinReady']?.value).toBe(1);
    made.dispose?.();
    expect(ice.parent).toBeNull();
    load.mockRestore();
  });
});
