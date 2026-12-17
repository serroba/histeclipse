// @vitest-environment happy-dom
import { Group, Mesh, ShaderMaterial, Texture, TextureLoader } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { LayerHost } from '../../globe/layerHost';
import { LAVA_SKIN_FILES, SKIN_RADIUS } from '../../globe/skin';
import { FREEZE_YEARS, RAIN_YEARS, surfaceAt, type Surface } from './coolingModel';
import { CLOUD_RADIUS, coolingSkinLayer } from './coolingSkin';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function surface(years: number): Surface {
  const found = surfaceAt(years);
  if (found === null) throw new Error('no surface');
  return found;
}

/** The layer, its frames run by hand, and reduced motion as `lessMotion` says. */
function layer(lessMotion = false) {
  const urls: string[] = [];
  const loaded: (() => void)[] = [];
  vi.spyOn(TextureLoader.prototype, 'load').mockImplementation((url, onLoad) => {
    urls.push(url);
    loaded.push(() => onLoad?.(new Texture()));
    return new Texture();
  });
  vi.stubGlobal('matchMedia', () => ({ matches: lessMotion }));
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.push(callback);
    return frames.length;
  });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  let now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const onEarth = new Group();
  const container = document.createElement('div');
  const requestRender = vi.fn();
  const made = coolingSkinLayer('/base/')({
    onEarth,
    container,
    requestRender,
  } as unknown as LayerHost);
  const [ground, cloud] = onEarth.children;
  if (
    !(ground instanceof Mesh) ||
    !(ground.material instanceof ShaderMaterial) ||
    !(cloud instanceof Mesh) ||
    !(cloud.material instanceof ShaderMaterial)
  )
    throw new Error('no shells');
  /** Run the frames asked for, `ms` apart, until none is asked. */
  const run = (ms: number): number => {
    let ran = 0;
    while (frames.length > 0 && ran < 200) {
      now += ms;
      frames.shift()?.(now);
      ran += 1;
    }
    return ran;
  };
  /** Run the one frame asked for, `ms` after the last. */
  const frame = (ms: number): void => {
    now += ms;
    frames.shift()?.(now);
  };
  return {
    made,
    frame,
    ground,
    cloud,
    uniforms: ground.material.uniforms,
    cloudUniforms: cloud.material.uniforms,
    urls,
    loaded,
    container,
    requestRender,
    onEarth,
    run,
  };
}

describe('Earth cooling, close up (#1730)', () => {
  it('draws the surface on a shell just above the ground and the steam on one above it', () => {
    const { ground, cloud, uniforms, cloudUniforms } = layer();
    expect(ground.geometry).toMatchObject({ parameters: { radius: SKIN_RADIUS } });
    expect(cloud.geometry).toMatchObject({ parameters: { radius: CLOUD_RADIUS } });
    expect(ground.visible).toBe(false);
    expect(cloud.visible).toBe(false);
    // The cloud reads the same steam, heat and melt as the ground's.
    expect(cloudUniforms['steam']).toBe(uniforms['steam']);
  });

  it('shows a moment straight away, fetching the lava’s basalt once, saying its stage', () => {
    const { made, ground, cloud, uniforms, urls, loaded, container, requestRender } = layer();
    made.update({ surface: surface(10), land: 0.02 });
    made.update({ surface: surface(10), land: 0.02 });
    expect(ground.visible).toBe(true);
    expect(cloud.visible).toBe(true);
    expect(container.dataset['coolingSkin']).toBe('magma');
    expect(uniforms['melt']?.value).toBe(1);
    expect(uniforms['land']?.value).toBe(0.02);
    expect(urls).toEqual(LAVA_SKIN_FILES.map((file) => `/base/textures/${file}`));
    loaded.forEach((load) => {
      load();
    });
    expect(uniforms['skinReady']?.value).toBe(1);
    expect(requestRender).toHaveBeenCalled();
  });

  it('eases to a new moment over frames, so the rain is seen to fall, and churns as it goes', () => {
    const { made, uniforms, container, run } = layer();
    made.update({ surface: surface(FREEZE_YEARS), land: 0 });
    run(16);
    made.update({ surface: surface(FREEZE_YEARS + RAIN_YEARS), land: 0 });
    expect(container.dataset['coolingSkin']).toBe('ocean');
    // Not there at once.
    expect(uniforms['ocean']?.value).toBeLessThan(0.2);
    const frames = run(16);
    expect(frames).toBeGreaterThan(10);
    expect(uniforms['ocean']?.value).toBe(1);
    expect(uniforms['churn']?.value).toBeGreaterThan(0);
  });

  it('for a reader who asks for less motion, goes straight there and stands still', () => {
    const { made, uniforms, run } = layer(true);
    made.update({ surface: surface(FREEZE_YEARS), land: 0 });
    made.update({ surface: surface(FREEZE_YEARS + RAIN_YEARS), land: 0 });
    run(16);
    expect(uniforms['ocean']?.value).toBe(1);
    expect(uniforms['churn']?.value).toBe(0);
  });

  it('plays an ocean-boiling impact over a few seconds: the ocean gone to steam, then back (#1732)', () => {
    const { made, uniforms, container, requestRender, run } = layer();
    const ocean = { surface: surface(3e8), land: 0 };
    made.update(ocean);
    run(100);
    const seen: { ocean: number; steam: number; boiling: string | undefined }[] = [];
    requestRender.mockImplementation(() => {
      seen.push({
        ocean: Number(uniforms['ocean']?.value),
        steam: Number(uniforms['steam']?.value),
        boiling: container.dataset['coolingBoil'],
      });
    });
    made.update({ ...ocean, boil: 0 });
    const frames = run(100);
    // About seven seconds of frames a tenth of a second apart.
    expect(frames).toBeGreaterThan(60);
    expect(Math.min(...seen.map((each) => each.ocean))).toBeLessThan(0.05);
    expect(Math.max(...seen.map((each) => each.steam))).toBeGreaterThan(0.95);
    expect(seen.some((each) => each.boiling === 'on')).toBe(true);
    // Rained back, it stands as it was.
    expect(uniforms['ocean']?.value).toBe(1);
    expect(container.dataset['coolingBoil']).toBe('off');
    // The same boiling again does not replay; moved back before it, none.
    made.update({ ...ocean, boil: 0 });
    expect(run(100)).toBeLessThan(5);
    made.update({ ...ocean, boil: null });
    expect(uniforms['ocean']?.value).toBe(1);
    // Taken away while boiling, it says so.
    made.update({ ...ocean, boil: 1 });
    run(16);
    made.update(null);
    expect(container.dataset['coolingBoil']).toBe('off');
  });

  it('plays the boiling in full though the frame after the impact comes late (#1459)', () => {
    const { made, container, requestRender, run, frame } = layer();
    const ocean = { surface: surface(3e8), land: 0 };
    made.update(ocean);
    run(100);
    const boiling: (string | undefined)[] = [];
    requestRender.mockImplementation(() => boiling.push(container.dataset['coolingBoil']));
    made.update({ ...ocean, boil: 0 });
    // A slow machine stalls for six seconds as the impact strikes: more than the boiling lasts.
    frame(6000);
    expect(container.dataset['coolingBoil']).toBe('on');
    run(100);
    expect(boiling.filter((each) => each === 'on').length).toBeGreaterThan(20);
    expect(container.dataset['coolingBoil']).toBe('off');
  });

  it('for a reader who asks for less motion, plays no boiling', () => {
    const { made, uniforms, run } = layer(true);
    made.update({ surface: surface(3e8), land: 0, boil: 1 });
    run(100);
    expect(uniforms['ocean']?.value).toBe(1);
  });

  it('is taken away with none, and shown afresh at the next moment, not eased in', () => {
    const { made, ground, uniforms, container } = layer();
    made.update({ surface: surface(10), land: 0 });
    made.update(null);
    expect(ground.visible).toBe(false);
    expect(container.dataset['coolingSkin']).toBe('off');
    made.update({ surface: surface(FREEZE_YEARS + RAIN_YEARS), land: 0 });
    expect(uniforms['ocean']?.value).toBe(1);
  });

  it('lets go of everything when disposed', () => {
    const { made, onEarth } = layer();
    made.update({ surface: surface(10), land: 0 });
    made.dispose?.();
    expect(onEarth.children).toHaveLength(0);
  });
});
