import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import file from '../../../public/data/thames-areas.json';
import { areaAt, ThamesAreasSchema } from '../../data/thamesAreas';
import { finerCorners } from '../../util/packedRings';
import { STEPS } from './thamesModel';
import { BARRIER, reachOf } from './thamesReach';

const plan = v.parse(ThamesAreasSchema, file);
const names = (lit: readonly boolean[] | null): readonly string[] =>
  plan.areas.filter((_, index) => lit?.[index] === true).map(({ name }) => name);
const at = (year: number) => reachOf(plan, STEPS.find((step) => step.year === year) ?? null);

/** The latitude of every corner of an area's edge. */
const latitudes = ({ pieces }: (typeof plan.areas)[number]): number[] =>
  pieces.flat().flatMap((ring) => finerCorners(ring, plan.perDegree).filter((_, i) => i % 2 === 0));

/** How far south the areas lit reach. */
const southmost = (lit: readonly boolean[] | null): number =>
  Math.min(...plan.areas.filter((_, i) => lit?.[i] === true).flatMap(latitudes));

/** Metres from the barrier to the nearest point of an area's edge. */
function metresTo(name: string): number {
  const area = plan.areas.find((each) => each.name === name);
  if (area === undefined) throw new Error(`no ${name}`);
  const east = Math.cos((BARRIER.latitude * Math.PI) / 180);
  // Metres east and north of the barrier, for each corner in turn.
  const edges = area.pieces.flat().map((ring) => {
    const flat = finerCorners(ring, plan.perDegree);
    return Array.from({ length: flat.length / 2 }, (_, i): [number, number] => [
      111_320 * east * ((flat[2 * i + 1] ?? 0) - BARRIER.longitude),
      111_320 * ((flat[2 * i] ?? 0) - BARRIER.latitude),
    ]);
  });
  const toSide = ([ax, ay]: [number, number], [bx, by]: [number, number]): number => {
    const [dx, dy] = [bx - ax, by - ay];
    const along = Math.min(1, Math.max(0, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(ax + along * dx, ay + along * dy);
  };
  return Math.min(
    ...edges.flatMap((edge) => edge.slice(1).map((corner, i) => toSide(edge[i] ?? corner, corner))),
  );
}

describe('where a step of London’s plan applies (#2396)', () => {
  it('lights the areas downstream of the barrier at 2040 and 2070, with both beside it', () => {
    const { lit, walls, barrier } = at(2040);
    expect(names(lit)).toHaveLength(13);
    expect(names(lit).slice(0, 2)).toEqual(['Greenwich', 'Royal Docks']);
    // Not the three whose defences stay as they are, though they lie downstream too.
    expect(names(lit)).not.toContain('Hadleigh Marshes');
    expect(walls?.says).toBe('Some walls here stand 30 to 60 cm higher');
    // Said east of the barrier, under their middle, and south of them all: not over them.
    expect(walls?.point.longitude).toBeGreaterThan(BARRIER.longitude + 0.2);
    expect(walls?.point.latitude).toBeLessThan(southmost(lit));
    expect(walls?.point.latitude).toBeGreaterThan(southmost(lit) - 0.07);
    // The barrier's future is chosen by then too: the step is about it as well.
    expect(barrier).toBe(true);
    expect(at(2070).lit).toEqual(lit);
    expect(at(2070).walls?.says).toBe('Walls here go up another 100 to 150 cm');
    expect(at(2070).barrier).toBe(true);
  });

  it('lights the areas upstream at 2050 and 2090, with both beside it again', () => {
    const { lit, walls, barrier } = at(2050);
    expect(names(lit)).toEqual([
      ...plan.areas.slice(0, 7).map(({ name }) => name),
      'Greenwich',
      'Royal Docks',
    ]);
    expect(walls?.point.longitude).toBeLessThan(BARRIER.longitude - 0.1);
    expect(walls?.point.latitude).toBeLessThan(southmost(lit));
    expect(walls?.says).toBe('Some walls here stand about 50 cm higher');
    expect(barrier).toBe(false);
    expect(at(2090).lit).toEqual(lit);
    expect(at(2090).barrier).toBe(false);
  });

  it('leaves every area as it is at a step about the barrier alone, and with no step', () => {
    for (const year of [2030, 2120]) {
      expect(at(year).lit).toBeNull();
      expect(at(year).walls).toBeNull();
      expect(at(year).barrier).toBe(true);
    }
    expect(reachOf(plan, null)).toEqual({ lit: null, walls: null, barrier: false });
  });

  it('says on the map what the step says in the panel, with “here” for the side', () => {
    const sides = ['downstream of the barrier', 'downstream', 'upstream'];
    for (const { what, walls } of STEPS) {
      if (walls === undefined) continue;
      expect(sides.some((side) => what.includes(walls.here.replace('here', side)))).toBe(true);
    }
  });

  it('puts the barrier in the river between Greenwich’s area and the Royal Docks’', () => {
    expect(areaAt(plan, BARRIER)).toBeNull();
    expect(metresTo('Greenwich')).toBeLessThan(400);
    expect(metresTo('Royal Docks')).toBeLessThan(400);
    expect(metresTo('Thamesmead')).toBeGreaterThan(1000);
  });
});
