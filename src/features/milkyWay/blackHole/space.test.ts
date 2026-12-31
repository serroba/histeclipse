import { readFileSync } from 'node:fs';

import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import { bodyProblems } from '../../../closeUp/contract';
import { BlackHolesSchema, valueOf, type BlackHole } from '../../../data/blackHoles';
import { orbitAt, rocheLobe } from '../../../astro/blackHoleOrbits';
import { KM_PER_AU, skyAxes } from '../../../astro/starOrbits';
import { holeBody } from './parts';
import { holeSpace, type Triple } from './space';
import { LAUNCH, NECK, SEGMENTS, transfer } from './transfer';
import { besideView, between, earthView, held, nearestView, orbitView } from './views';
import { besideIt, long, often, passing, story } from './words';

const { holes } = v.parse(
  BlackHolesSchema,
  JSON.parse(readFileSync('public/data/black-holes.json', 'utf8')),
);
const named = (key: string): BlackHole => {
  const hole = holes.find((each) => each.key === key);
  if (hole === undefined) throw new Error(key);
  return hole;
};
/** Days once round so many Suns, so far out: Kepler's third law. */
const orbitDays = (suns: number, au: number) => 365.25 * Math.sqrt(au ** 3 / suns);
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

describe('lengths and times against something familiar', () => {
  it.each([
    [5.5e6, '4 Suns side by side'],
    [30_000, '2.4 Earths side by side'],
    [550, 'Earth is 23 times as wide'],
    // Said in Earth–Sun distances already.
    [6.7e8, ''],
  ])('%d km', (km, words) => {
    expect(besideIt(km)).toBe(words);
  });

  it.each([
    [0.0027, '370 times a second'],
    [1, 'once a second'],
    [67, 'every 67 seconds'],
    [330, 'every 5.5 minutes'],
    [8200, 'every 2.3 hours'],
  ])('something that takes %d s', (seconds, words) => {
    expect(often(seconds)).toBe(words);
  });

  it.each([
    [930, 'Sped up 930 times', '16 minutes pass every second'],
    [1.14e6, 'Sped up 1.1 million times', '13 days pass every second'],
    [1, 'Real time', 'As fast as it really goes'],
    [1 / 400, 'Slowed 400 times', '6.7 minutes to show 1 second'],
  ])('time at %d times its speed', (speed, times, felt) => {
    expect(passing(speed)).toEqual([times, felt]);
  });
});

describe('which binaries show overflow', () => {
  it('needs evidence beyond X-ray light', () => {
    expect(
      holes
        .filter((hole) => holeSpace(hole).stream)
        .map((hole) => hole.key)
        .sort(),
    ).toEqual(['maxi-j1820', 'v616-mon', 'xte-j1118']);
  });

  it('falls back when the measurements no longer support this model', () => {
    const hole = named('xte-j1118');
    const changes: Partial<BlackHole>[] = [
      { sources: ['marcel2026'] },
      { star: undefined },
      { star: { suns: { low: 0.18 } } },
      { star: { suns: { best: 0.8 } } },
      { star: { suns: { best: 0.18 }, width: 0.2 } },
      { periodDays: null },
      { periodDays: 1e-9 },
      { orbit: { eccentricity: 0.6 } },
    ];
    for (const change of changes) expect(holeSpace({ ...hole, ...change }).stream).toBeNull();
  });

  it('keeps the jets if the evidence for the feeding stream is missing', () => {
    const maxi = named('maxi-j1820');
    const fallback = holeSpace({
      ...maxi,
      sources: maxi.sources.filter((id) => id !== 'thomas2022Maxi'),
    });
    expect(fallback.stream).toBeNull();
    expect(fallback.outburst).not.toBeNull();
    expect(holeBody(fallback).parts.some((p) => p.of === 'the gas stream')).toBe(false);
  });

  it('rejects impossible mass fractions, a rim beyond the neck and a disc the stream misses', () => {
    expect(transfer(0, 0.5)).toBeNull();
    expect(transfer(1, 0.5)).toBeNull();
    expect(transfer(0.03, 1)).toBeNull();
    expect(transfer(0.03, 0.01)).toBeNull();
  });

  it('meets the disc near the inner edge of the spot in the XTE J1118+480 modulation maps', () => {
    const { stream } = holeSpace(named('xte-j1118'));
    if (!stream) throw new Error('No transfer');
    // Calvelo et al. give 0.75 ± 0.05 of the distance to L1.
    expect(stream.rim / stream.tip).toBeCloseTo(0.75, 1);
  });
});

describe.each([
  { key: 'v616-mon', minutes: 465, hours: 2.2, hit: 640, spot: 'gonzalez2010V616' },
  { key: 'maxi-j1820', minutes: 987, hours: 4.6, hit: 560, spot: null },
  { key: 'xte-j1118', minutes: 245, hours: 1.13, hit: 470, spot: 'calvelo2009' },
])('$key feeding from its star', ({ key, minutes, hours, hit, spot }) => {
  const space = holeSpace(named(key));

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
    expect(Math.round(orbit.periodDays * 1440)).toBe(minutes);
  });

  it('lets the gas creep out of the star, then fall ever faster until impact', () => {
    const { orbit, stream } = space;
    if (!orbit || !stream) throw new Error('No transfer');
    const { path, when } = stream;
    expect(when).toHaveLength(SEGMENTS + 1);
    expect(when[0]).toBe(0);
    const second = (2 * Math.PI) / (orbit.periodDays * 86_400);
    const km = orbit.a * space.horizonKm;
    const point = (i: number) => path.slice(2 * i, 2 * i + 2);
    const speeds = Array.from({ length: SEGMENTS }, (_, i) => {
      const [x = 0, y = 0] = point(i);
      const [nextX = 0, nextY = 0] = point(i + 1);
      const time = ((when[i + 1] ?? 0) - (when[i] ?? 0)) / second;
      return (Math.hypot(nextX - x, nextY - y) * km) / time;
    });
    expect(speeds).toEqual([...speeds].sort((a, b) => a - b));
    expect(speeds[0]).toBeLessThan(25);
    expect(LAUNCH * second * km).toBeLessThan(10);
    expect(speeds.at(-1)).toBeGreaterThan(0.9 * hit);
    expect(stream.impact * second * km).toBeCloseTo(hit, -1);
    expect((when.at(-1) ?? 0) / second / 3600).toBeCloseTo(hours, 1);
  });

  it('opens a narrow neck at the tip, where the star’s pull vanishes', () => {
    const { stream } = space;
    if (!stream) throw new Error('No transfer');
    const { tip, fraction: mu, surface, pull } = stream;
    const level = (x: number, z: number) =>
      (1 - mu) / Math.hypot(x, z) + mu / Math.hypot(x - 1, z) + 0.5 * (x - mu) ** 2 - surface;
    // Inside the surface up to the neck's half width, and outside past it.
    expect(level(tip, 0)).toBeGreaterThan(0);
    expect(level(tip, 0.9 * NECK)).toBeGreaterThan(0);
    expect(level(tip, 1.1 * NECK)).toBeLessThan(0);
    // The pull on the star's far side is near that of a ball as big.
    const far = 1 + 1.1 * rocheLobe(mu / (1 - mu));
    const slope = (level(far, 0) - level(far + 0.0001, 0)) / 0.0001;
    expect(slope / pull).toBeGreaterThan(0.3);
    expect(slope / pull).toBeLessThan(1.1);
  });

  it('turns the disc’s rim faster than the pair, by Kepler’s third law', () => {
    const { orbit, disc, stream } = space;
    if (!orbit || !disc || !stream) throw new Error('No transfer');
    const { suns } = space.hole;
    const days = orbitDays(valueOf(suns), (disc.outer * space.horizonKm) / KM_PER_AU);
    expect(orbit.periodDays / days).toBeCloseTo(stream.pace, 1);
  });

  it('distinguishes evidence for impact, computed path and illustrative disc', () => {
    const { parts } = holeBody(space);
    if (spot === null) {
      expect(parts.find((p) => p.of === 'the hot spot')).toBeUndefined();
      expect(parts.find((p) => p.of === 'the gas stream')).toMatchObject({
        grade: 'modelled',
        sources: ['torres2020', 'thomas2022Maxi', 'torres2019'],
      });
    } else
      expect(parts.find((p) => p.of === 'the hot spot')).toMatchObject({
        grade: 'seen',
        sources: [spot],
      });
    expect(parts.find((p) => p.of === 'the gas')?.grade).toBe('modelled');
    expect(parts.find((p) => p.of === 'the disc')?.grade).toBe('imagined');
  });
});
