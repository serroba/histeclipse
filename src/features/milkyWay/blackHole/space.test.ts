import { readFileSync } from 'node:fs';

import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import { bodyProblems } from '../../../closeUp/contract';
import { BlackHolesSchema, type BlackHole } from '../../../data/blackHoles';
import { orbitAt } from '../../../astro/blackHoleOrbits';
import { skyAxes } from '../../../astro/starOrbits';
import { holeBody } from './parts';
import { holeSpace, type Triple } from './space';
import { besideView, between, earthView, held, nearestView, orbitView } from './views';
import { long, story } from './words';

const { holes } = v.parse(
  BlackHolesSchema,
  JSON.parse(readFileSync('public/data/black-holes.json', 'utf8')),
);
const named = (key: string): BlackHole => {
  const hole = holes.find((each) => each.key === key);
  if (hole === undefined) throw new Error(key);
  return hole;
};
const long3 = (a: Triple) => Math.hypot(...a);
const dot = (a: Triple, b: Triple) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

describe('every weighed black hole, close up', () => {
  it.each(holes.map((hole) => [hole.key, hole] as const))('%s is laid out whole', (_, hole) => {
    const space = holeSpace(hole);
    expect(bodyProblems(holeBody(space))).toEqual([]);
    expect(story(space).join(' ')).not.toMatch(/NaN|Infinity|undefined/);
    for (const way of [space.toEarth, space.toCentre, ...space.galaxyAxes])
      expect(long3(way)).toBeCloseTo(1, 6);
    expect(space.orbit === null).toBe(hole.kind === 'lone');
    expect(space.disc === null).toBe(hole.kind !== 'xray');
    if (space.star === null || space.orbit === null) return;
    const nearest = space.orbit.a * (1 - space.orbit.e);
    // The star keeps clear of the black hole, and of the gas round it.
    expect(space.star.radius).toBeLessThan(nearest);
    expect(space.star.radius).toBeGreaterThan(0);
    if (space.disc !== null) expect(space.disc.outer + space.star.radius).toBeLessThan(nearest);
  });
});

describe('an orbit placed in space', () => {
  it('has the star as far, and as far along our line of sight, as measured', () => {
    const hole = named('gaia-bh1');
    const space = holeSpace(hole);
    const { eccentricity, tilt, node, periapsis, nearestJd } = hole.orbit ?? {};
    if (
      eccentricity === undefined ||
      tilt === undefined ||
      node === undefined ||
      periapsis === undefined ||
      nearestJd === undefined
    )
      throw new Error('BH1 lost its orbit');
    const placed = {
      a: 1,
      periodDays: hole.periodDays ?? 1,
      eccentricity,
      tilt,
      node,
      periapsis,
      nearestJd,
    };
    for (const jd of [2461401, 2461440, 2461500]) {
      const [, , away] = orbitAt(placed, jd);
      const at = space.orbit?.at(jd) ?? [0, 0, 0];
      const scale = space.orbit?.a ?? 1;
      expect(-dot(at, space.toEarth) / scale).toBeCloseTo(away, 6);
      expect(long3(at) / scale).toBeCloseTo(long3(orbitAt(placed, jd)), 6);
    }
    expect(skyAxes(hole)).toHaveLength(3);
  });

  it('is nearest on the day it was measured nearest', () => {
    const hole = named('gaia-bh1');
    const { orbit } = holeSpace(hole);
    expect(long3(orbit?.at(hole.orbit?.nearestJd ?? 0) ?? [0, 0, 0])).toBeCloseTo(
      (orbit?.a ?? 0) * (1 - (orbit?.e ?? 0)),
      0,
    );
  });

  it('does not claim to know where a star no one has placed is', () => {
    const body = holeBody(holeSpace(named('v404-cygni')));
    expect(body.parts.find(({ part }) => part === 'motion')?.grade).toBe('imagined');
    const whole = holeBody(holeSpace(named('gaia-bh1')));
    expect(whole.parts.find(({ part }) => part === 'motion')?.grade).toBe('workedOut');
  });
});

describe('where it is seen from', () => {
  const space = holeSpace(named('gaia-bh1'));

  it('goes from the whole orbit to beside the black hole, never out of reach', () => {
    const limits = nearestView(space);
    const whole = orbitView(space);
    if (whole === null) throw new Error('no orbit');
    const beside = besideView(space);
    expect(held(whole, limits)).toEqual(whole);
    expect(held(beside, limits)).toEqual(beside);
    expect(held({ ...beside, away: 0.1, up: 9 }, limits)).toMatchObject({
      away: limits.nearest,
      up: 1.5,
    });
    expect(between(whole, beside, 0)).toEqual(whole);
    expect(between(whole, beside, 1).away).toBeCloseTo(beside.away, 6);
    expect(between(whole, beside, 0.5).away).toBeCloseTo(Math.sqrt(whole.away * beside.away), 3);
  });

  it('turns the short way round', () => {
    const at = (round: number) => ({ round, up: 0, away: 10 });
    expect(between(at(3), at(-3), 1).round).toBeCloseTo(3 + (2 * Math.PI - 6), 9);
  });

  it('stands on Earth’s side for the view from Earth', () => {
    const { round, up } = earthView(space, 10);
    const eye: Triple = [
      Math.cos(up) * Math.cos(round),
      Math.sin(up),
      Math.cos(up) * Math.sin(round),
    ];
    expect(dot(eye, space.toEarth)).toBeCloseTo(1, 6);
  });

  it('has no orbit to show round one alone', () => {
    const lone = holeSpace(named('ogle-2011-blg-0462'));
    expect(orbitView(lone)).toBeNull();
    expect(nearestView(lone).farthest).toBeGreaterThan(besideView(lone).away);
  });
});

describe('lengths in words', () => {
  it.each([
    [582, '580 km'],
    [33e6, '33 million km'],
    [6.7e8, '4.5 Earth–Sun distances'],
  ])('%d km', (km, words) => {
    expect(long(km)).toBe(words);
  });
});

describe('A0620−00 feeding from its star', () => {
  const space = holeSpace(named('v616-mon'));

  it('leaves the Roche surface at the balance point and bends forward to the rim', () => {
    const { orbit, disc, stream } = space;
    if (!orbit || !disc || !stream) throw new Error('No transfer');
    const { tip, fraction: mu, path } = stream;
    expect(tip - mu - (1 - mu) / tip ** 2 + mu / (1 - tip) ** 2).toBeCloseTo(0, 10);
    expect(path[0]).toBeCloseTo(tip, 6);
    expect(path[1]).toBe(0);
    expect(path.at(-1)).toBeGreaterThan(0.1);
    let previous = 1;
    for (let i = 0; i < path.length; i += 2) {
      const r = Math.hypot(...path.slice(i, i + 2));
      expect(r).toBeLessThan(previous);
      previous = r;
    }
    expect(previous).toBeCloseTo(disc.outer / orbit.a, 6);
    expect(Math.round(orbit.periodDays * 1440)).toBe(465);
    expect(holeSpace(named('cygnus-x1')).stream).toBeNull();
  });

  it('distinguishes the measured spot, computed path and illustrative disc', () => {
    const { parts } = holeBody(space);
    expect(parts.find((p) => p.of === 'the hot spot')).toMatchObject({
      grade: 'seen',
      sources: ['gonzalez2010V616'],
    });
    expect(parts.find((p) => p.of === 'the gas')?.grade).toBe('modelled');
    expect(parts.find((p) => p.of === 'the disc')?.grade).toBe('imagined');
  });
});
