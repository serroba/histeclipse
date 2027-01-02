import { PerspectiveCamera, Points, Scene, type ShaderMaterial, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';

import type { LayerHost } from '../../globe/layerHost';
import { starsIn, starsLayer, starsMatrix, starsShown, type LitStars } from './starsLayer';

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
const STARS: LitStars = {
  count: 2,
  positions: new Float32Array([8.6, 0, 0, 0, 0, 100]),
  absolute: new Float32Array([1.4, 5]),
  colours: new Float32Array([0.8, 0.9, 1, 1, 0.9, 0.7]),
  deep: new Float32Array([0.6, 0.7, 1, 1, 0.9, 0.8]),
  light: new Float32Array([4.3, 2.5]),
  groups: new Float32Array([0, 1]),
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
  expect(mark).toHaveBeenLastCalledWith(stars?.matrix, false);
  layer.update({ sunKm: SUN_KM, nearby: false });
  expect(mark).toHaveBeenLastCalledWith(null, false);
  expect(stars?.visible).toBe(true);
  layer.update({ sunKm: SUN_KM, nearby: true });
  expect(mark).toHaveBeenLastCalledWith(stars?.matrix, false);
  setMap(null);
  layer.update({ sunKm: SUN_KM, nearby: true });
  expect(mark).toHaveBeenLastCalledWith(null, false);
  expect(stars?.visible).toBe(false);
});

it('draws by the stars’ own light out among them, and says when Planetary systems is open', async () => {
  const { fake, camera, scene, requestRender } = host();
  const perLy = 9_460_730_472_580.8 / RADIUS;
  camera.position.set(0, 0, 100 * perLy);
  const mark = vi.fn();
  const layer = starsLayer(
    () => Promise.resolve(STARS),
    () => mark,
  )(fake);
  layer.update({ sunKm: SUN_KM, nearby: true });
  await settle();
  const stars = starsOf(scene);
  const uniforms = (stars?.material as ShaderMaterial).uniforms;
  const draw = () => {
    (stars?.onBeforeRender as unknown as (...all: unknown[]) => void)(null, scene, camera);
  };
  expect(stars?.geometry.getAttribute('deep').count).toBe(2);
  expect(stars?.geometry.getAttribute('light').array).toEqual(STARS.light);
  // At rest: the hosts are marked, and each star keeps its own light.
  expect(mark).toHaveBeenLastCalledWith(stars?.matrix, false);
  expect(uniforms['planets']?.value).toBe(0);
  // A hundred light-years out the stars are drawn by their light alone.
  draw();
  expect(uniforms['byLight']?.value).toBe(1);
  expect(uniforms['crowd']?.value).toBe(0);
  expect(uniforms['roomy']?.value).toBeGreaterThan(0);
  // Among the planets, as seen from here; with the Galaxy whole, as before too.
  for (const lightYears of [0.5, 100_000]) {
    camera.position.set(0, 0, lightYears * perLy);
    draw();
    expect(uniforms['byLight']?.value).toBe(0);
  }
  // Planetary systems opened: the marks and the shader are told, and the view is drawn again.
  const open = { nebulae: true, atCentre: false, topic: 'planets' } as const;
  requestRender.mockClear();
  layer.update(starsIn(SUN_KM, open));
  expect(mark).toHaveBeenLastCalledWith(stars?.matrix, true);
  expect(uniforms['planets']?.value).toBe(1);
  expect(requestRender).toHaveBeenCalledTimes(1);
  layer.update(starsIn(SUN_KM, { ...open, topic: 'rest' }));
  expect(mark).toHaveBeenLastCalledWith(stars?.matrix, false);
  expect(uniforms['planets']?.value).toBe(0);
  // A kind picked from the chart (#2341): one number to the shader, each star's kind with it.
  expect(stars?.geometry.getAttribute('kind').array).toEqual(STARS.groups);
  expect(uniforms['lit']?.value).toBe(0);
  requestRender.mockClear();
  layer.update(starsIn(SUN_KM, { nebulae: true, atCentre: false, lit: 2 }));
  expect(uniforms['lit']?.value).toBe(2);
  expect(requestRender).toHaveBeenCalledTimes(1);
  // The same again draws nothing; with none picked the number is 0.
  layer.update(starsIn(SUN_KM, { nebulae: true, atCentre: false, lit: 2 }));
  expect(requestRender).toHaveBeenCalledTimes(1);
  layer.update(starsIn(SUN_KM, { nebulae: true, atCentre: false }));
  expect(uniforms['lit']?.value).toBe(0);
});

it('marks the part measured star by star before the stars arrive, and gives it them (#2340)', async () => {
  const { fake, camera, frame } = host();
  const part = { place: vi.fn(), stars: vi.fn(), drawn: vi.fn() };
  const layer = starsLayer(
    () => Promise.resolve(STARS),
    undefined,
    () => part,
  )(fake);
  camera.position.set(0, 0, 5e5);
  layer.update(starsIn(SUN_KM, { nebulae: true, atCentre: false }));
  // The Sun's place in the scene, with no star yet.
  const placed = part.place.mock.lastCall?.[0] as number[] | null;
  expect(placed?.slice(12, 15)).toEqual([...SCALED(SUN_KM)]);
  expect(part.stars).not.toHaveBeenCalled();
  frame();
  await settle();
  expect(part.stars).toHaveBeenCalledWith(STARS);
  // At the Galaxy's centre, and in deep time where the stars are not drawn, no mark.
  layer.update(starsIn(SUN_KM, { nebulae: false, atCentre: true }));
  expect(part.place).toHaveBeenLastCalledWith(null);
  layer.update({ sunKm: SUN_KM });
  expect(part.place.mock.lastCall?.[0]).not.toBeNull();
  layer.update(null);
  expect(part.place).toHaveBeenLastCalledWith(null);
});
