// @vitest-environment happy-dom
import { BufferAttribute, BufferGeometry, Points } from 'three';
import { frames } from './fieldStars';
import { expect, it, vi } from 'vitest';
import * as v from 'valibot';
import served from '../../../public/data/nebulae/ngc6611-stars.json';
import { volume } from './cloud';
import { ClusterSchema, clusterLight } from './cluster';
import { particles } from './projection';

/** The Pillars' light from the site's copy of the cluster's stars. */
const cluster = () => Promise.resolve(clusterLight(v.parse(ClusterSchema, served).stars));

it.each(['carina', 'lagoon', 'pillars'] as const)(
  'uses the loaded %s field and a three-dimensional dust volume',
  async (id) => {
    const photo = document.createElement('img');
    vi.spyOn(photo, 'naturalWidth', 'get').mockReturnValue(1200);
    const model = particles(await volume(id, cluster), id, photo);
    const draw = vi.fn();
    expect(model.dust.visible).toBe(false);
    expect(model.atmosphere.visible).toBe(false);
    const release = vi.spyOn(model.atmosphere.material, 'dispose');
    model.listen(draw);
    expect(draw).toHaveBeenCalledOnce();
    expect(model.dust.visible).toBe(true);
    expect(model.atmosphere.visible).toBe(true);
    expect(model.atmosphere.renderOrder).toBeLessThan(model.dust.renderOrder);
    model.dust.geometry.computeBoundingBox();
    const bounds = model.dust.geometry.boundingBox;
    if (!bounds) throw new Error('Missing dust volume');
    expect(bounds.max.z - bounds.min.z).toBeGreaterThan(0.5);
    model.dispose();
    expect(release).toHaveBeenCalledOnce();
  },
  // Building each volume takes seconds on a busy machine.
  15_000,
);

it('redraws when an image loads late and ignores events after disposal', async () => {
  const cloud = await volume('carina');
  for (const cancelled of [false, true]) {
    const photo = document.createElement('img');
    const model = particles(cloud, 'carina', photo);
    const draw = vi.fn();
    model.listen(draw);
    if (cancelled) model.dispose();
    photo.dispatchEvent(new Event('load'));
    expect(model.dust.visible).toBe(!cancelled);
    expect(model.atmosphere.visible).toBe(!cancelled);
    expect(draw).toHaveBeenCalledTimes(cancelled ? 0 : 1);
    if (!cancelled) model.dispose();
  }
});

it.each([
  ['carina', 3620, 'NGC 3324', 0.481147, 0.365036],
  ['lagoon', 367, 'Herschel 36', 0.429527, 0.575524],
  ['pillars', 882, undefined, 0, 0],
] as const)(
  'registers the %s infrared field to the telescope view',
  async (id, count, name, u, v) => {
    const cloud = await volume(id, cluster);
    const model = particles(cloud, id, document.createElement('img'));
    const stars = model.atmosphere.children[0];
    if (!(stars instanceof Points)) throw new Error('Missing catalogue layer');
    const geometry: unknown = stars.geometry;
    if (!(geometry instanceof BufferGeometry)) throw new Error('Missing source geometry');
    const position: unknown = geometry.getAttribute('position');
    if (!(position instanceof BufferAttribute)) throw new Error('Missing source positions');
    expect(position.count).toBe(count);
    const f = frames[id];
    for (let i = 0; i < count; i++) {
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i);
      const a = f.x + (x * f.z) / (1 - z / 3.12),
        b = f.y + (y * f.w) / (1 - z / 3.12);
      if (i === 0 && name) {
        expect(a).toBeCloseTo(u, 4);
        expect(b).toBeCloseTo(v, 4);
        const marker = cloud.landmarks.find((tag) => tag.name === name);
        expect(Array.from(new Float32Array(marker?.at ?? []))).toEqual([x, y, z]);
      }
      if (Math.min(a, b) < -0.00001 || Math.max(a, b) > 1.00001 || !Number.isFinite(a + b))
        throw new Error('Source beyond field');
    }
    model.dispose();
  },
);

it.each([
  ['carina', 'J10372707'],
  ['lagoon', 'J18034510'],
] as const)('tracks the second named %s catalogue source through the model', async (id, name) => {
  const cloud = await volume(id, cluster);
  const model = particles(cloud, id, document.createElement('img'));
  const stars = model.atmosphere.children[0];
  if (!(stars instanceof Points)) throw new Error('Missing catalogue layer');
  const geometry: unknown = stars.geometry;
  if (!(geometry instanceof BufferGeometry)) throw new Error('Missing geometry');
  const points: unknown = geometry.getAttribute('position');
  if (!(points instanceof BufferAttribute)) throw new Error('Missing positions');
  const marker = cloud.landmarks.find((item) => item.name === name);
  expect(Array.from(new Float32Array(marker?.at ?? []))).toEqual([
    points.getX(1),
    points.getY(1),
    points.getZ(1),
  ]);
  model.dispose();
});
