import { describe, expect, it } from 'vitest';

import fossil from '../../../public/data/extraction/fossil-co2.json';
import pathways from '../../../public/data/ssp-pathways/index.json';
import type { Pathways } from '../../data/emissions';
import { haloFrame } from './haloShape';
import { fuelCurve } from './curve';
import { haloProfile, reachToFit, stepBack, type Screen } from './haloFit';
import type { Extraction } from './model';
import { pathsAhead } from './paths';

const curve = fuelCurve(
  fossil as unknown as Extraction,
  pathsAhead(pathways as unknown as Pathways),
);

/** A window with the date panel to `top` and the years bar from `bottom`, the Earth between. */
function screen(width: number, height: number, perRadius: number, top: number, bottom: number) {
  const middle = (top + height - bottom) / 2;
  return { width, height, perRadius, above: middle - top, below: height - bottom - middle };
}

/** The usual zoom at each size, as the page lays it out with Extraction on. */
const PHONE = screen(375, 812, 120, 180, 225);
const LAPTOP = screen(1280, 800, 256, 0, 167);
const TALL = screen(656, 800, 205, 225, 178);
const WIDE = screen(1024, 768, 244, 224, 165);

const profileFor = ({ width, height }: Screen) => haloProfile(curve, height > width);

describe('the halo’s fit at the usual zoom (#2186)', () => {
  it('fits the paths in the room below the globe as a phone’s controls fold', () => {
    const compact = screen(360, 740, 110, 82, 190);
    const open = screen(360, 740, 110, 82, 286);
    const profile = profileFor(compact);
    expect(stepBack(compact, profile)).toBe(1);
    expect(stepBack(open, profile)).toBe(1);
    expect(reachToFit(compact, profile)).toBeGreaterThan(reachToFit(open, profile));
    const tall = screen(412, 915, 130, 85, 190);
    const frame = haloFrame(curve, true, reachToFit(tall, profile));
    const low = Math.min(...curve.paths.flatMap((path) => path.values));
    expect(frame.base + low * frame.scale).toBeGreaterThan(1.03);
    for (const each of [PHONE, LAPTOP]) {
      const profile = profileFor(each);
      expect(stepBack(each, profile)).toBe(1);
      const bare = { width: each.width, height: each.height, perRadius: each.perRadius };
      const reach = reachToFit(each, profile);
      if (each === PHONE) expect(reach).toBeGreaterThan(reachToFit(bare, profile));
      else expect(reach).toBe(reachToFit(bare, profile));
    }
  });

  it('steps back in a mid-size window, until every year stands between the panels', () => {
    for (const each of [TALL, WIDE]) {
      const profile = profileFor(each);
      const times = stepBack(each, profile);
      expect(times).toBeGreaterThan(1.4);
      expect(times).toBeLessThan(2.2);
      const perRadius = each.perRadius / times;
      const reach = reachToFit({ ...each, perRadius }, profile);
      // Room for five names, one under another.
      expect(reach * perRadius).toBeGreaterThan(50);
      for (const [angle, share] of profile.points) {
        const up = Math.sin(angle) * (1.12 + reach * share) * perRadius;
        expect(up).toBeLessThanOrEqual(each.above);
        expect(-up).toBeLessThanOrEqual(each.below);
      }
    }
  });

  it('goes no further than the Earth can be read from, however little room there is', () => {
    expect(stepBack(screen(656, 400, 205, 225, 170), profileFor(TALL))).toBe(2.2);
  });
});
