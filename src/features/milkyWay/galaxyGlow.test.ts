import { describe, expect, it } from 'vitest';

import { centreGlow, glowAlpha } from './galaxyGlow';

describe('the glow at the Galaxy’s centre', () => {
  it('fades from the middle to nothing at its edge', () => {
    expect(glowAlpha(0)).toBe(1);
    expect(glowAlpha(0.3)).toBeLessThan(glowAlpha(0.1));
    expect(glowAlpha(1)).toBe(0);
    expect(glowAlpha(1.4)).toBe(0);
  });

  it('is a sprite the bulge’s inner part wide, hidden until the Galaxy shows', () => {
    const glow = centreGlow();
    expect(glow.scale.x).toBeCloseTo(1.6);
    expect(glow.material.opacity).toBe(0);
    expect((glow.material.map?.image as { width: number } | undefined)?.width).toBe(64);
  });
});
