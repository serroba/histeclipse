import { PerspectiveCamera, Points, Scene, type ShaderMaterial, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';

import type { StarPoints } from '../../data/nearbyStars';
import type { LayerHost } from '../../globe/layerHost';
import { starsLayer, starsMatrix, starsShown } from './starsLayer';

type Triple = readonly [number, number, number];

const RADIUS = 6378.137;
const SCALED = (km: Triple): Triple => [km[0] / RADIUS, km[1] / RADIUS, km[2] / RADIUS];

/** A globe's host, as much of it as the layer reads: its hooks run by `frame`. */
function host(toScene: ((km: Triple) => Triple) | null = SCALED) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 1e-4, 2e15);
  const hooks: (() => void)[] = [];
  const requestRender = vi.fn();
  let map = toScene;
  const fake = {
    scene,
    camera,
    afterRender: (place: () => void) => hooks.push(place),
    requestRender,
    spaceToScene: () => map,
  } as unknown as LayerHost;
  return {
    fake,
    scene,
    camera,
    requestRender,
    setMap: (next: ((km: Triple) => Triple) | null) => {
      map = next;
    },
    frame: () => {
      for (const hook of hooks) hook();
    },
  };
}

/** Two stars: Sirius-like, 8.6 ly along x, and a faint one 100 ly along z. */
const STARS: StarPoints = {
  count: 2,
  positions: new Float32Array([8.6, 0, 0, 0, 0, 100]),
  absolute: new Float32Array([1.4, 5]),
  colours: new Float32Array([0.8, 0.9, 1, 1, 0.9, 0.7]),
};

const SUN_KM: Triple = [1.2e8, -8e7, -3.5e7];
const starsOf = (scene: Scene) => scene.getObjectByName('nearby-stars') as Points | undefined;
const opacityOf = (points: Points | undefined) =>
  (points?.material as ShaderMaterial | undefined)?.uniforms['opacity']?.value as
    number | undefined;
/** Let the stars' fetch resolve. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('how much of the nearby stars shows', () => {
  it('shows none near the planets, all past 210 AU, and some between', () => {
    expect(starsShown(1e5)).toBe(0);
    expect(starsShown(1e6)).toBe(0);
    expect(starsShown(5e6)).toBe(1);
    expect(starsShown(1e14)).toBe(1);
    const between = starsShown(2e6);
    expect(between).toBeGreaterThan(0);
    expect(between).toBeLessThan(1);
  });
});

describe('the stars’ matrix', () => {
  it('puts the Sun at its place, a light-year along each axis', () => {
    const matrix = starsMatrix(SCALED, SUN_KM);
    const origin = SCALED(SUN_KM);
    expect(matrix.slice(12, 15)).toEqual([...origin]);
    expect(matrix[15]).toBe(1);
    const perLy = 9_460_730_472_580.8 / RADIUS;
    expect(matrix[0]).toBeCloseTo(perLy, -3);
    expect(matrix[5]).toBeCloseTo(perLy, -3);
    expect(matrix[10]).toBeCloseTo(perLy, -3);
    expect(matrix[1]).toBeCloseTo(0, -3);
    expect([matrix[3], matrix[7], matrix[11]]).toEqual([0, 0, 0]);
  });
});

describe('the nearby stars in the globe’s own space', () => {
  it('fetches nothing near Earth, then the stars once, heading out', async () => {
    const { fake, scene, camera, frame } = host();
    const want = vi.fn(() => Promise.resolve(STARS));
    const layer = starsLayer(want)(fake);
    camera.position.set(0, 0, 1e4);
    layer.update({ sunKm: SUN_KM });
    expect(want).not.toHaveBeenCalled();
    camera.position.set(0, 0, 5e5);
    frame();
    frame();
    expect(want).toHaveBeenCalledOnce();
    await settle();
    const stars = starsOf(scene);
    expect(stars).toBeDefined();
    // Still too near for them to show.
    expect(stars?.visible).toBe(false);
    expect(stars?.layers.isEnabled(1)).toBe(true);
    // Out among them.
    camera.position.set(0, 0, 1e8);
    frame();
    expect(stars?.visible).toBe(true);
    expect(opacityOf(stars)).toBe(1);
    // Placed: the Sun's place in the scene is the cloud's origin.
    const sun = new Vector3().setFromMatrixPosition(stars?.matrix ?? new Points().matrix);
    expect(sun.toArray()).toEqual([...SCALED(SUN_KM)]);
    // In deep time, or off the globe: gone.
    layer.update(null);
    expect(stars?.visible).toBe(false);
    expect(opacityOf(stars)).toBe(0);
  });

  it('asks for nothing with nothing to show, and draws none if the stars cannot be had', async () => {
    const { fake, scene, camera, frame } = host();
    const want = vi.fn(() => Promise.resolve(null));
    const layer = starsLayer(want)(fake);
    camera.position.set(0, 0, 1e8);
    layer.update(null);
    expect(want).not.toHaveBeenCalled();
    layer.update({ sunKm: SUN_KM });
    expect(want).toHaveBeenCalledOnce();
    await settle();
    frame();
    expect(starsOf(scene)).toBeUndefined();
  });

  it('waits for the scene’s map of space before it shows them', async () => {
    const { fake, scene, camera, frame, setMap } = host(null);
    const layer = starsLayer(() => Promise.resolve(STARS))(fake);
    camera.position.set(0, 0, 1e8);
    layer.update({ sunKm: SUN_KM });
    await settle();
    const stars = starsOf(scene);
    frame();
    expect(stars?.visible).toBe(false);
    setMap(SCALED);
    layer.update({ sunKm: SUN_KM });
    expect(stars?.visible).toBe(true);
    // And hides them if the map goes.
    setMap(null);
    layer.update({ sunKm: SUN_KM });
    expect(stars?.visible).toBe(false);
  });
});

it('places hosts in the star cloud frame only while nearby navigation is available', async () => {
  const { fake, camera, scene, setMap } = host();
  camera.position.set(0, 0, 7.12e11);
  const mark = vi.fn();
  const markers = vi.fn(() => mark);
  const layer = starsLayer(() => Promise.resolve(STARS), markers)(fake);
  layer.update({ sunKm: SUN_KM, nearby: true });
  await settle();
  const stars = starsOf(scene);
  expect(markers).toHaveBeenCalledWith(fake, STARS, stars);
  expect(mark).toHaveBeenLastCalledWith(stars?.matrix);
  layer.update({ sunKm: SUN_KM, nearby: false });
  expect(mark).toHaveBeenLastCalledWith(null);
  expect(stars?.visible).toBe(true);
  layer.update({ sunKm: SUN_KM, nearby: true });
  expect(mark).toHaveBeenLastCalledWith(stars?.matrix);
  setMap(null);
  layer.update({ sunKm: SUN_KM, nearby: true });
  expect(mark).toHaveBeenLastCalledWith(null);
  expect(stars?.visible).toBe(false);
});
