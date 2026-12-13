// @vitest-environment happy-dom
import { Group, Mesh, Scene, ShaderMaterial, SphereGeometry, Texture, TextureLoader } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { LayerHost } from '../../globe/layerHost';
import { LAVA_FLOWS_PART } from './lavaFlowsPart';
import { LAVA_SKIN_FILES } from '../../globe/skin';
import { LAVA_SKIN_RADIUS, lavaSkinLayer } from './lavaSkin';

afterEach(() => {
  vi.restoreAllMocks();
});

function layer(withGround = true) {
  const scene = new Scene();
  const paleoYounger = { value: new Texture() };
  if (withGround) {
    const earth = new Mesh(
      new SphereGeometry(1),
      new ShaderMaterial({ uniforms: { paleoYounger } }),
    );
    earth.name = 'earth';
    scene.add(earth);
  }
  const onEarth = new Group();
  const container = document.createElement('div');
  const requestRender = vi.fn();
  const lava = LAVA_FLOWS_PART.uniforms();
  const made = lavaSkinLayer('/base/')({
    scene,
    onEarth,
    container,
    requestRender,
    earthPart: () => lava,
  } as unknown as LayerHost);
  const [shell] = onEarth.children;
  if (!(shell instanceof Mesh) || !(shell.material instanceof ShaderMaterial))
    throw new Error('no shell');
  return {
    made,
    shell,
    uniforms: shell.material.uniforms,
    lava,
    paleoYounger,
    container,
    requestRender,
    onEarth,
    scene,
  };
}

describe('the flood lavas’ skin close up (#1577)', () => {
  it('reads the lava part’s uniforms and the ground’s, live, from a shell just above it', () => {
    const { shell, uniforms, lava, paleoYounger, scene } = layer();
    expect(shell.geometry).toMatchObject({ parameters: { radius: LAVA_SKIN_RADIUS } });
    expect(uniforms['lavaCover']).toBe(lava.lavaCover);
    expect(uniforms['lavaVents']).toBe(lava.lavaVents);
    expect(uniforms['paleoYounger']).toBe(paleoYounger);
    // The ground swaps a map in: the shell sees it, by name.
    const earth = scene.getObjectByName('earth');
    if (!(earth instanceof Mesh) || !(earth.material instanceof ShaderMaterial))
      throw new Error('no ground');
    const swapped = { value: new Texture() };
    earth.material.uniforms['paleoYounger'] = swapped;
    expect(uniforms['paleoYounger']).toBe(swapped);
  });

  it('shows while a province erupts, fetching its skin once, and lets go when done', () => {
    const urls: string[] = [];
    const loaded: (() => void)[] = [];
    vi.spyOn(TextureLoader.prototype, 'load').mockImplementation((url, onLoad) => {
      urls.push(url);
      loaded.push(() => onLoad?.(new Texture()));
      return new Texture();
    });
    const { made, shell, uniforms, container, requestRender, onEarth } = layer(false);
    made.update(false);
    expect(shell.visible).toBe(false);
    expect(urls).toEqual([]);
    made.update(true);
    made.update(true);
    expect(shell.visible).toBe(true);
    expect(container.dataset['lavaSkin']).toBe('true');
    expect(urls).toEqual(LAVA_SKIN_FILES.map((file) => `/base/textures/${file}`));
    loaded.forEach((load) => {
      load();
    });
    expect(uniforms['skinReady']?.value).toBe(1);
    expect(requestRender).toHaveBeenCalled();
    made.dispose?.();
    expect(onEarth.children).toHaveLength(0);
  });
});
