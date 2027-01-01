// @vitest-environment happy-dom
import { PerspectiveCamera, Points, Scene, type ShaderMaterial } from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { LayerHost } from '../../globe/layerHost';
import { galaxyLayer } from './galaxyLayer';

// The rule chooses names a few times a second at most (`nameBoard.ts`): here every frame is late
// enough for a choice, and a kind's names are drawn the frame after it offers them.
let clock = 0;
beforeEach(() => {
  vi.spyOn(performance, 'now').mockImplementation(() => (clock += 1000));
});

type Triple = readonly [number, number, number];

/** A globe's host, as much of it as the layer reads: its hooks run by `frame`. */
function host(
  toScene: ((km: Triple) => Triple) | null = (km) => [km[0] / 6378, km[1] / 6378, km[2] / 6378],
) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 1e-4, 2e15);
  const container = document.createElement('div');
  // A name is drawn only where its mark is on screen (`nameRule.ts`).
  Object.defineProperty(container, 'clientWidth', { value: 800 });
  Object.defineProperty(container, 'clientHeight', { value: 800 });
  const hooks: (() => void)[] = [];
  const requestRender = vi.fn();
  const frameGalaxy = vi.fn();
  const fake = {
    scene,
    camera,
    container,
    holdPoint: vi.fn(),
    frameGalaxy,
    pickable: vi.fn(),
    afterRender: (place: () => void) => hooks.push(place),
    requestRender,
    spaceToScene: () => toScene,
  } as unknown as LayerHost<'holdPoint' | 'frameGalaxy'>;
  return {
    fake,
    frameGalaxy,
    scene,
    camera,
    container,
    requestRender,
    frame: () => {
      camera.updateMatrixWorld(true);
      for (const hook of [...hooks, ...hooks]) hook();
    },
  };
}

const SUN_KM: Triple = [1.2e8, -8e7, -3.5e7];
const galaxyOf = (scene: Scene) => scene.getObjectByName('galaxy');

describe('the Galaxy in the globe’s own space', () => {
  it('adds itself hidden, and shows nothing until there is a moment to place it at', () => {
    const { fake, scene } = host(null);
    const layer = galaxyLayer(fake);
    expect(galaxyOf(scene)?.visible).toBe(false);
    layer.update({ ma: 0, sunKm: SUN_KM });
    expect(galaxyOf(scene)?.visible).toBe(false);
  });

  it('draws another galaxy’s wind on ours, over stars dimmed for it, and takes it off again', () => {
    const { fake, camera, scene, frame } = host();
    const layer = galaxyLayer(fake);
    camera.position.z = 2e14;
    const today = { ma: 0, sunKm: SUN_KM };
    const light = (): number => {
      frame();
      const stars = galaxyOf(scene)?.children.find((each) => each instanceof Points) as Points;
      const { uniforms } = stars.material as ShaderMaterial;
      return Object.values(uniforms).reduce(
        (sum, { value }) => sum + (typeof value === 'number' ? value : 0),
        0,
      );
    };
    const drawn = () => scene.getObjectByName('wind-edge')?.visible;
    layer.update(today);
    const whole = light();
    expect(drawn()).toBe(false);
    layer.update({ ...today, wind: 'padma' });
    expect(light()).toBeLessThan(whole);
    expect(drawn()).toBe(true);
    layer.update(today);
    expect(light()).toBe(whole);
    expect(drawn()).toBe(false);
  });

  it('keeps the wave on one bearing with stars behind the Solar System, then restores normal framing', () => {
    const { fake, camera, scene, frameGalaxy, container, frame } = host();
    const layer = galaxyLayer(fake);
    const today = { ma: 0, sunKm: SUN_KM };
    camera.position.z = 2e14;
    layer.update({ ...today, followingWave: true });
    expect(frameGalaxy).toHaveBeenLastCalledWith(null);
    camera.position.z = 1e6;
    frame();
    expect(galaxyOf(scene)?.visible).toBe(true);
    expect(container.dataset['galactic']).toBeUndefined();
    camera.position.z = 4.7;
    frame();
    expect(galaxyOf(scene)?.visible).toBe(false);
    layer.update(today);
    expect(frameGalaxy).toHaveBeenLastCalledWith(galaxyOf(scene)?.matrix);
    camera.position.z = 1e6;
    frame();
    expect(galaxyOf(scene)?.visible).toBe(false);
  });

  it('before it formed on the universe’s clock, is not drawn, yet the view out there stays its own (#1950)', () => {
    const { fake, scene, camera, container, frame } = host();
    const layer = galaxyLayer(fake);
    camera.position.set(0, 0, 3.6e14);
    layer.update({ ma: 0, sunKm: SUN_KM, formed: 0 });
    frame();
    expect(galaxyOf(scene)?.visible).toBe(false);
    expect(container.dataset['galactic']).toBe('true');
    layer.update({ ma: 0, sunKm: SUN_KM, formed: 1 });
    frame();
    expect(galaxyOf(scene)?.visible).toBe(true);
  });

  it('on a phone names one kind of thing at a time, the rest of the stars dimmed (#2322)', () => {
    const { fake, scene, camera, container, frame } = host();
    const layer = galaxyLayer(fake);
    camera.position.set(0, 0, 3.6e14);
    const names = () =>
      [...container.querySelectorAll<HTMLElement>('.galaxy-space-name')]
        .filter((label) => label.hidden === false)
        .map((label) => label.textContent);
    const light = () =>
      (galaxyOf(scene)?.children ?? [])
        .filter((child): child is Points => child instanceof Points)
        .map((points) => (points.material as { opacity: number }).opacity);
    const today = { ma: 0, sunKm: SUN_KM } as const;
    layer.update({ ...today, topic: 'rest' });
    frame();
    expect(names()).toEqual(['Sun', 'Sagittarius A*']);
    const [old = 0, young = 0] = light();
    layer.update({ ...today, topic: 'arms' });
    frame();
    expect(names()).toContain('Outer arm');
    expect(light()[0]).toBeLessThan(old);
    expect(light()[1]).toBe(young);
    // In among the stars there is one kind no longer: everything is named, and bright.
    // Looked at widely, so that a black hole off to one side is on screen to be named.
    camera.position.set(0, 0, 5e12);
    camera.fov = 150;
    camera.updateProjectionMatrix();
    frame();
    expect(names()).toContain('Gaia BH1');
    expect(light()).toEqual([old, young]);
  });

  it('offers the magnetar at its position in Stars today, and leaves it out of other topics', () => {
    const { fake, camera, container, frame } = host();
    const layer = galaxyLayer(fake);
    camera.position.set(0, 0, 3.6e14);
    const pin = () => container.querySelector('[data-pick="galaxy:flare"]');
    layer.update({ ma: 0, sunKm: SUN_KM, topic: 'stars' });
    frame();
    expect(pin()?.textContent).toBe('SGR 1806−20');
    layer.update({ ma: 0, sunKm: SUN_KM, topic: 'arms' });
    frame();
    expect(pin()).toBeNull();
    layer.update({ ma: 10, sunKm: SUN_KM, topic: 'stars' });
    frame();
    expect(pin()).toBeNull();
  });

  it('turns grey, light kept, while colour says how we know it (#2339)', () => {
    const { fake, scene, camera, container, frame, requestRender } = host();
    const layer = galaxyLayer(fake);
    camera.position.set(0, 0, 3.6e14);
    /** The grey of the old stars, the patterns and the glow, as three.js is handed each when it
     * compiles the shader. */
    const greys = () =>
      (galaxyOf(scene)?.children ?? []).slice(0, 3).map((child) => {
        const shader = { uniforms: {} as Record<string, { value: number }>, fragmentShader: '' };
        const { material } = child as unknown as {
          material: { onBeforeCompile(shader: unknown, renderer: unknown): void };
        };
        material.onBeforeCompile(shader, null);
        return shader.uniforms['grey']?.value;
      });
    const today = { ma: 0, sunKm: SUN_KM } as const;
    layer.update(today);
    frame();
    expect(greys()).toEqual([0, 0, 0]);
    requestRender.mockClear();
    layer.update({ ...today, known: true });
    expect(greys()).toEqual([1, 1, 1]);
    // The mark of the measured stars is told, to stand out on the grey.
    expect(container.hasAttribute('data-known')).toBe(true);
    expect(requestRender).toHaveBeenCalled();
    layer.update({ ...today, known: false });
    expect(greys()).toEqual([0, 0, 0]);
    expect(container.hasAttribute('data-known')).toBe(false);
  });

  it('shows as the camera leaves the nearby stars, names its parts, and hides the Solar System’s markers', () => {
    const { fake, scene, camera, container, frame } = host();
    const layer = galaxyLayer(fake);
    camera.position.set(0, 0, 1e7);
    layer.update({ ma: 0, sunKm: SUN_KM });
    const galaxy = galaxyOf(scene);
    expect(galaxy?.visible).toBe(false);
    expect(container.dataset['galactic']).toBeUndefined();
    // Out past the Galaxy.
    camera.position.set(0, 0, 3.6e14);
    frame();
    expect(galaxy?.visible).toBe(true);
    expect(container.dataset['galactic']).toBe('true');
    // Out there the camera draws the Galaxy alone.
    expect(camera.layers.mask).toBe(1 << 1);
    expect(galaxy?.layers.isEnabled(1)).toBe(true);
    const clouds = galaxy?.children.filter((child): child is Points => child instanceof Points);
    expect(clouds).toHaveLength(2);
    const opacity = (points: Points | undefined) =>
      (points?.material as { opacity: number } | undefined)?.opacity;
    expect(opacity(clouds?.[0])).toBe(1);
    expect(opacity(clouds?.[1])).toBe(1);
    const labels = [
      ...container.querySelectorAll<HTMLElement>('[data-testid="galaxy-labels"] button'),
    ].filter((label) => label.hidden === false);
    expect(labels.map((label) => label.textContent)).toContain('Sagittarius A*');
    // Never more of them than a wide screen's budget, and none of them a button kept hidden.
    expect(labels.length).toBeLessThanOrEqual(12);
    // At the black hole: its glow and the names left out, the stars kept.
    layer.update({ ma: 0, sunKm: SUN_KM, atCentre: true });
    frame();
    const named = [
      ...container.querySelectorAll<HTMLElement>('[data-testid="galaxy-labels"] button'),
    ];
    expect(named.filter((label) => label.hidden === false)).toEqual([]);
    expect(galaxy?.children.find((child) => !(child instanceof Points))?.visible).toBe(false);
    expect(galaxy?.visible).toBe(true);
    layer.update({ ma: 0, sunKm: SUN_KM });
    // Back in, among the planets: gone, and the markers back.
    camera.position.set(0, 0, 1e5);
    frame();
    expect(galaxy?.visible).toBe(false);
    expect(container.dataset['galactic']).toBeUndefined();
    expect(camera.layers.mask).toBe(1);
  });

  it('defers hidden star positions until zooming out and uses the latest scrubbed age', () => {
    const { fake, scene, camera, frame, requestRender } = host();
    const layer = galaxyLayer(fake);
    const clouds = galaxyOf(scene)?.children as Points[];
    const position = clouds[0]?.geometry.getAttribute('position');
    camera.position.set(0, 0, 3);
    layer.update({ ma: 0, sunKm: SUN_KM });
    requestRender.mockClear();
    for (const ma of [70, 80, 125]) layer.update({ ma, sunKm: SUN_KM });
    expect(position?.array.every((v) => v === 0)).toBe(true);
    expect(requestRender).not.toHaveBeenCalled();
    camera.position.set(0, 0, 3.6e14);
    frame();
    expect(position?.array.some((v) => v !== 0)).toBe(true);
    expect((clouds[1]?.material as { opacity: number }).opacity).toBeCloseTo(0.5);
    // Once for the stars placed; the names offered ask for their own frame (`nameBoard.ts`).
    expect(requestRender).toHaveBeenCalled();
  });

  it('holds the camera on the magnetar for the visit, then releases it', () => {
    const { fake, camera } = host();
    const layer = galaxyLayer(fake);
    camera.position.set(0, 0, 3.6e14);
    const today = { ma: 0, sunKm: SUN_KM };
    layer.update({ ...today, selected: 'flare' });
    expect(fake.holdPoint).toHaveBeenCalledWith('galactic:flare', expect.anything());
    layer.update(today);
    expect(fake.holdPoint).toHaveBeenLastCalledWith('galactic:flare', null);
  });

  it('centres the stellar black hole at its named location without drawing an arm', () => {
    const { fake, scene, camera } = host();
    const layer = galaxyLayer(fake);
    camera.position.set(0, 0, 3.6e14);
    layer.update({ ma: 0, sunKm: SUN_KM, selected: 'gaia-bh1' });
    expect(fake.holdPoint).toHaveBeenCalledWith('galactic:gaia-bh1', expect.anything());
    expect(scene.getObjectByName('selected-arm')?.visible).toBe(false);
  });

  it('holds the selected arm and releases it on the way back', () => {
    const { fake, scene, camera } = host();
    const layer = galaxyLayer(fake);
    camera.position.set(0, 0, 3.6e14);
    const selected = 'local';
    const guide = scene.getObjectByName('selected-arm');
    layer.update({ ma: 0, sunKm: SUN_KM, selected });
    expect(guide?.visible).toBe(true);
    const held = vi.mocked(fake.holdPoint);
    const first = held.mock.calls.at(-1)?.[1];
    expect(held).toHaveBeenCalledWith('galactic:local', expect.anything());
    layer.update({ ma: 0, sunKm: SUN_KM, selected });
    expect(held.mock.calls.at(-1)?.[1]).toEqual(first);
    layer.update({ ma: 66, sunKm: SUN_KM, selected });
    expect(held.mock.calls.at(-1)?.[1]).not.toEqual(first);
    layer.update({ ma: 66, sunKm: SUN_KM });
    expect(guide?.visible).toBe(false);
    expect(held).toHaveBeenLastCalledWith('galactic:local', null);
  });

  it('turns back in deep time: the stars moved, the patterns fading past 50 million years', () => {
    const { fake, scene, camera, frame } = host();
    const layer = galaxyLayer(fake);
    camera.position.set(0, 0, 3.6e14);
    layer.update({ ma: 0, sunKm: SUN_KM });
    frame();
    const clouds = galaxyOf(scene)?.children as Points[];
    const first = Array.from(
      (clouds[0]?.geometry.getAttribute('position').array ?? []) as Float32Array,
    ).slice(0, 3);
    layer.update({ ma: 125, sunKm: SUN_KM });
    frame();
    const then = Array.from(
      (clouds[0]?.geometry.getAttribute('position').array ?? []) as Float32Array,
    ).slice(0, 3);
    expect(then).not.toEqual(first);
    expect((clouds[1]?.material as { opacity: number }).opacity).toBeCloseTo(0.5);
    // Without a moment, nothing.
    layer.update(null);
    expect(galaxyOf(scene)?.visible).toBe(false);
  });
});
