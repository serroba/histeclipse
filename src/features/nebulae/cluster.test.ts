import * as v from 'valibot';
import { afterEach, describe, expect, it, vi } from 'vitest';
import served from '../../../public/data/nebulae/ngc6611-stars.json';
import { volume } from './cloud';
import {
  CLUSTER_FILE,
  ClusterSchema,
  DEPTH,
  clusterLight,
  loadClusterLight,
  type ClusterStar,
} from './cluster';
import { frames, position } from './fieldStars';

const stars = v.parse(ClusterSchema, served).stars;

function star(name: string): ClusterStar {
  const found = stars.find((each) => each.name === name);
  if (!found) throw new Error('Missing ' + name);
  return found;
}

/** A star of 10⁴⁹ photons a second where the view would draw it at (x, y, DEPTH). */
function at(x: number, y: number): ClusterStar {
  const f = frames.pillars,
    perspective = 1 - DEPTH / 3.12;
  return {
    ...star('W205'),
    logQ: 49,
    u: f.x + (x * f.z) / perspective,
    v: f.y + (y * f.w) / perspective,
  };
}

const angle = ([x, y]: readonly number[]) => (Math.atan2(Number(y), Number(x)) * 180) / Math.PI;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("NGC 6611's O stars", () => {
  // McLeod et al. 2016 (doi:10.1093/mnras/stw1864) find log Q0 = 49.87 from the same stars.
  it('give as much ionising light as published for them, within a tenth', () => {
    expect(stars).toHaveLength(13);
    const total = Math.log10(stars.reduce((sum, each) => sum + 10 ** each.logQ, 0));
    expect(total).toBeCloseTo(49.95, 2);
    expect(Math.abs(total - 49.87)).toBeLessThan(0.1);
  });

  it('stand beyond the right (west) edge of the picture, but for two on it', () => {
    const on = stars.filter((each) => each.u >= 0 && each.u <= 1 && each.v >= 0 && each.v <= 1);
    expect(on.map((each) => each.name)).toEqual(['W401', 'W367']);
    expect(star('W205').u).toBeGreaterThan(1);
  });
});

describe('one star in the stead of the cluster', () => {
  it('lies up and to the right of the Pillars, well beyond them, at the modelled depth', () => {
    const light = clusterLight(stars);
    // 39° up from straight right on the picture; the modelled light came from 52°.
    expect(angle(light)).toBeGreaterThan(36);
    expect(angle(light)).toBeLessThan(42);
    expect(Math.hypot(light[0], light[1])).toBeGreaterThan(2.4);
    expect(Math.hypot(light[0], light[1])).toBeLessThan(2.9);
    expect(light[2]).toBe(DEPTH);
  });

  it('is the star itself when there is one', () => {
    const one = star('W205');
    const [x, y] = clusterLight([one]);
    const [px, py] = position('pillars', one.u, one.v, DEPTH);
    expect(x).toBeCloseTo(px, 6);
    expect(y).toBeCloseTo(py, 6);
  });

  it('weighs each star by its light at the Pillars, its photons over its distance squared', () => {
    const [x, y] = clusterLight([at(2, 0), at(0, 4)]);
    // The nearer star's light is four times the farther's there.
    expect(y / x).toBeCloseTo(1 / 4, 6);
    // Two stars' photons from where one would give the Pillars as much: √(2 / (1/4 + 1/16)).
    expect(Math.hypot(x, y)).toBeCloseTo(Math.sqrt(32 / 5), 6);
  });

  it('leaves out the stars standing on the picture, whose distance nothing measures', () => {
    const bright = { ...star('W401'), logQ: 50.9 };
    expect(clusterLight([...stars, bright])).toEqual(clusterLight(stars));
    expect(() => clusterLight([bright])).toThrow('No star of NGC 6611 lies beyond the picture');
  });

  it('lies between the tips of pillar 1, behind the one and in front of the other', async () => {
    const { landmarks, light } = await volume('pillars', () =>
      Promise.resolve(clusterLight(stars)),
    );
    const depth = (name: string) => Number(landmarks.find((tag) => tag.name === name)?.at[2]);
    expect(depth('1A')).toBeLessThan(DEPTH);
    expect(depth('1B')).toBeGreaterThan(DEPTH);
    expect(light).toEqual(clusterLight(stars));
  });
});

describe("loading the cluster's light", () => {
  it("reads the site's copy of the stars", async () => {
    const fetchJson = vi.fn(() => Promise.resolve(Response.json(served)));
    await expect(loadClusterLight(fetchJson)).resolves.toEqual(clusterLight(stars));
    expect(fetchJson).toHaveBeenCalledWith('/' + CLUSTER_FILE);
  });

  it('fails as the Pillars do when the stars cannot load', async () => {
    const missing = () => Promise.resolve(new Response('', { status: 404 }));
    await expect(loadClusterLight(missing)).rejects.toThrow('HTTP 404');
    await expect(volume('pillars', () => loadClusterLight(missing))).rejects.toThrow('HTTP 404');
  });

  it("goes through the browser's fetch, asked once more after a server error", async () => {
    const answers = [new Response('', { status: 503 }), Response.json(served)];
    const fetch = vi.fn(() =>
      Promise.resolve(answers.shift() ?? new Response('', { status: 500 })),
    );
    vi.stubGlobal('fetch', fetch);
    await expect(loadClusterLight()).resolves.toEqual(clusterLight(stars));
    expect(fetch).toHaveBeenLastCalledWith('/' + CLUSTER_FILE, { cache: 'reload' });
  });
});
