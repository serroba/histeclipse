import * as v from 'valibot';
import { expect, it } from 'vitest';
import served from '../../../public/data/nebulae/ngc6611-stars.json';
import { volume } from './cloud';
import { nebulae } from './catalogue';
import { ClusterSchema, clusterLight } from './cluster';
import { lightSource } from './light';

/** The Pillars' light from the site's copy of the cluster's stars. */
const cluster = () => Promise.resolve(clusterLight(v.parse(ClusterSchema, served).stars));

it.each(nebulae)('builds a repeatable, spatially extended $name model', async ({ id }) => {
  const { xyz, rgb, sizes, landmarks, light } = await volume(id, cluster);
  expect(light).toEqual(id === 'pillars' ? await cluster() : lightSource(id));
  expect(sizes.length).toBeGreaterThan(150000);
  expect(sizes.length).toBeLessThan(230000);
  expect(xyz.length).toBe(sizes.length * 3);
  expect(rgb.length).toBe(xyz.length);
  expect(sizes.every((v) => v > 0 && Number.isFinite(v))).toBe(true);
  expect(xyz.every(Number.isFinite)).toBe(true);
  expect(rgb.every((v) => Number.isFinite(v) && v >= 0)).toBe(true);
  for (let k = 0; k < 3; k++) {
    let min = Infinity,
      max = -Infinity;
    for (let i = k; i < xyz.length; i += 3) {
      const value = Number(xyz[i]);
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
    // The collimated jet spans a much narrower band in the vertical axis.
    if (id === 'hh47' && k === 1) {
      expect(max - min).toBeGreaterThan(0.4);
      expect(max - min).toBeLessThan(0.65);
    } else expect(max - min).toBeGreaterThan(0.68);
  }
  expect(landmarks.length).toBeGreaterThan(1);
  expect((await volume(id, cluster)).xyz.slice(0, 100)).toEqual(xyz.slice(0, 100));
});
it('keeps the four separate depth groups of the STScI print model', async () => {
  const { xyz, landmarks } = await volume('pillars', cluster);
  expect(xyz.length).toBe(192000 * 3);
  for (const {
    at: [x, y, z],
  } of landmarks) {
    expect(
      xyz.some(
        (a, i) =>
          i % 3 === 0 && Math.hypot(a - x, Number(xyz[i + 1]) - y, Number(xyz[i + 2]) - z) < 0.12,
      ),
    ).toBe(true);
  }
});

it('inclines the approaching HH 47 jet by 37 degrees', async () => {
  const { landmarks } = await volume('hh47');
  const start = landmarks.find((tag) => tag.name === 'Cavity')?.at;
  const end = landmarks.find((tag) => tag.name === 'HH 47A')?.at;
  if (!start || !end) throw new Error('Missing jet ends');
  expect((Math.atan2(end[2] - start[2], end[0] - start[0]) * 180) / Math.PI).toBeCloseTo(37, 3);
});
it('separates the two outer loops from the tilted waist of SN 1987A', async () => {
  const { xyz } = await volume('sn1987a');
  const bins = [0, 0, 0];
  for (let i = 0; i < xyz.length; i += 3) {
    const y = Number(xyz[i + 1]) * Math.cos(0.15) - Number(xyz[i]) * Math.sin(0.15);
    const tilt = (43 * Math.PI) / 180;
    const h = y * Math.sin(tilt) - Number(xyz[i + 2]) * Math.cos(tilt);
    if (h < -0.4) bins[0] = Number(bins[0]) + 1;
    if (h > 0.4) bins[2] = Number(bins[2]) + 1;
    if (Math.abs(h) < 0.1) bins[1] = Number(bins[1]) + 1;
  }
  expect(Math.min(...bins)).toBeGreaterThan(27000);
});
