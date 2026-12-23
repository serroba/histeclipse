import { describe, expect, it } from 'vitest';
import { ARMS, LY_PER_KPC } from '../../astro/milkyWay';
import { armTrace, armVantage } from './armView';
import { galaxyNames } from './galaxyPlacement';

describe.each(ARMS)('$name in 3D', (arm) => {
  it('frames the entire measured arc including its width on the narrow side', () => {
    const { trace, middle } = armTrace(arm, 0);
    const camera = armVantage(arm);
    const radius =
      (camera.distance * Math.tan((20 * Math.PI) / 180) * 6378.137) /
      9_460_730_472_580.8 /
      LY_PER_KPC;
    expect(camera.distance).toBeLessThan(3.6e14);
    expect(camera.distance).toBeGreaterThan(1e12);
    expect(trace).toContainEqual(middle);
    expect(trace.every((point) => point.distanceTo(middle) + arm.width < radius)).toBe(true);
  });

  it('keeps the highlighted arc aligned with its name as the pattern turns', () => {
    for (const ma of [0, 66]) {
      const label = galaxyNames(ma, true).find(({ key }) => key === arm.id);
      expect(armTrace(arm, ma).trace.at(-1)?.toArray()).toEqual(label?.at);
    }
  });
});
