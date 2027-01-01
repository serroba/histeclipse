import { expect, it } from 'vitest';
import { nearest } from '../../../globe/focus';
import { citedIds } from '../../../sources/cite';
import { WHYS } from '../../../sources/content';
import { SOURCES } from '../../../sources/registry';
import { RADII_PER_LIGHT_YEAR } from '../galaxyViews';
import {
  CLUSTER_WAY_IN,
  clusterStop,
  clusterStretchAt,
  clusterVantage,
  widthFrom,
} from './clusterWayIn';

it('goes from the cluster to the crowd in it to the fast stars, each stop in its own stretch', () => {
  expect(CLUSTER_WAY_IN.map(({ id }) => id)).toEqual(['cluster', 'crowd', 'fast']);
  for (const stretch of CLUSTER_WAY_IN) {
    expect(clusterStretchAt(stretch.stop)).toBe(stretch);
    expect(widthFrom(clusterStop(stretch))).toBeCloseTo(stretch.stop, 6);
  }
  expect(clusterStretchAt(1000)).toBeUndefined();
});

it('lets the camera get to every stop, and a little nearer', () => {
  for (const stretch of CLUSTER_WAY_IN)
    expect(nearest('galactic:omega-centauri', false)).toBeLessThan(clusterStop(stretch));
});

it('arrives on Earth’s side of the cluster, all of it in view', () => {
  const { target, distance } = clusterVantage();
  expect(target.latitude).toBeCloseTo(47.48, 1);
  expect(target.longitude).toBeCloseTo(21.7, 1);
  expect(distance).toBeCloseTo(85.2 * RADII_PER_LIGHT_YEAR, -9);
});

it('cites only papers the registry and the Milky Way’s why have', () => {
  const ids = CLUSTER_WAY_IN.flatMap(({ text, known }) => citedIds(`${text} ${known}`));
  expect(ids).toContain('haberle2024Catalogue');
  for (const id of ids) {
    expect(SOURCES).toHaveProperty(id);
    expect(WHYS.milkyWay.sources).toContain(id);
  }
});
