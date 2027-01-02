import { describe, expect, it } from 'vitest';
import { citedIds } from '../../../sources/cite';
import { SOURCES } from '../../../sources/registry';
import { famousCloseTarget } from '../closeTargets';
import { FAMOUS } from '../famousObjects';
import { RADII_PER_LIGHT_YEAR } from '../galaxyViews';
import { type Giant, GIANTS, nearestTo, yearsPerSecond } from './giants';
import {
  GIANT_WAYS,
  giantPace,
  giantStop,
  giantStops,
  giantStretchAt,
  wideFrom,
} from './giantStretches';

const ways = GIANTS.map((giant): [Giant, (typeof GIANT_WAYS)[string]] => [
  giant,
  GIANT_WAYS[giant.id] ?? [],
]);

describe('the way in to each giant', () => {
  it('goes from the whole of it to its black hole, each stretch inside the last', () => {
    expect(Object.keys(GIANT_WAYS)).toEqual(GIANTS.map(({ id }) => id));
    for (const [giant, way] of ways) {
      const item = FAMOUS.find(({ id }) => id === giant.id);
      if (!item) throw new Error(giant.id);
      const whole = wideFrom(famousCloseTarget(item).standOff * 1e6);
      const edges = way.flatMap(({ from, stop }) => [from, stop]);
      expect([whole, ...edges]).toEqual([whole, ...edges].toSorted((a, b) => b - a));
      expect(way.at(-1)?.stop).toBeGreaterThan(wideFrom(nearestTo(giant)));
      // The model is there by the time its story is told.
      expect(way[0]?.from).toBeLessThan(giant.takesOver[0]);
    }
  });

  it('cites only what the registry has, and says how each thing at a stop is known', () => {
    for (const [giant, way] of ways) {
      for (const { text, known, passed } of way) {
        for (const id of [...citedIds(text), ...citedIds(known ?? '')])
          expect(SOURCES).toHaveProperty(id);
        expect(known === undefined, giant.id).toBe(passed === true);
      }
      const all = way.map(({ known }) => known ?? '').join(' ');
      for (const grade of ['Worked out', 'Imagined']) expect(all, giant.id).toContain(grade);
    }
  });

  it('finds the stretch a view is in, and the stops', () => {
    expect(giantStretchAt('ton-618', 1e7)).toBeUndefined();
    expect(giantStretchAt('ton-618', 1e4)?.id).toBe('between');
    expect(giantStretchAt('ton-618', 24)?.id).toBe('gas');
    expect(giantStretchAt('ton-618', 0.1)?.id).toBe('hole');
    expect(giantStretchAt('oj-287', 1)).toBeUndefined();
    expect(giantStops('ton-618').map(({ id }) => id)).toEqual(['gas', 'hole']);
    expect(giantStops('oj-287')).toEqual([]);
    expect(wideFrom(giantStop(24) / RADII_PER_LIGHT_YEAR)).toBeCloseTo(24);
  });

  it('runs on the clock of what moves there: what goes round, or jets', () => {
    const [[ton, [, gas]], [phoenix, [jets]]] = [ways[0] ?? [], ways[1] ?? []] as [
      (typeof ways)[number],
      (typeof ways)[number],
    ];
    expect(giantPace(ton, gas, 24)).toBe(yearsPerSecond(66, 24));
    expect(giantPace(ton, undefined, 24, 41)).toBe(yearsPerSecond(41, 24));
    expect(giantPace(phoenix, jets, 1e5)).toBe(5e5);
  });
});
