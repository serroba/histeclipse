import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { SCALES, scaleAt, type Scale } from './distanceScale';

/** About the Sun's radius and Jupiter's, in Earth radii. */
const SUN = 109;
const JUPITER = 11.2;

describe('the scale of a view', () => {
  it('reads Earth close up, with the Moon, across the Solar System and out in the Galaxy', () => {
    expect(scaleAt(1.01, 1)).toBe('surface');
    expect(scaleAt(4.5, 1)).toBe('surface');
    expect(scaleAt(150, 1)).toBe('local');
    expect(scaleAt(60_000, 1)).toBe('solar');
    expect(scaleAt(3.75e6, 1)).toBe('solar');
    expect(scaleAt(3.6e14, 1)).toBe('galaxy');
    expect(scaleAt(3.6e19, 1)).toBe('galaxy');
  });

  it('measures the surface in the body’s own radii, and farther out in Earth’s', () => {
    // Twenty radii out: past the surface for Earth, still close up for Jupiter.
    expect(scaleAt(25, 1)).toBe('local');
    expect(scaleAt(15, JUPITER)).toBe('surface');
    expect(scaleAt(40, JUPITER)).toBe('local');
    // The Sun close up; the inner planets' distance is the Solar System, from any body.
    expect(scaleAt(3, SUN)).toBe('surface');
    expect(scaleAt(60_000 / SUN, SUN)).toBe('solar');
  });

  it('keeps the scale it was in until a boundary is passed by the margin', () => {
    // Just past the surface's edge, 20 Earth radii.
    expect(scaleAt(21, 1)).toBe('local');
    expect(scaleAt(21, 1, 'surface')).toBe('surface');
    expect(scaleAt(26, 1, 'surface')).toBe('local');
    // And coming back in.
    expect(scaleAt(19, 1)).toBe('surface');
    expect(scaleAt(19, 1, 'local')).toBe('local');
    expect(scaleAt(15, 1, 'local')).toBe('surface');
    // Far from any boundary the scale before does not matter.
    expect(scaleAt(3.6e14, 1, 'surface')).toBe('galaxy');
    expect(scaleAt(4.5, 1, 'galaxy')).toBe('surface');
  });

  it('only goes outward as the camera does, whatever the body', async () => {
    const scale = fc.constantFrom(...SCALES, null);
    await fc.assert(
      fc.property(
        fc.double({ min: 1, max: 3.6e19, noNaN: true }),
        fc.double({ min: 1, max: 1e3, noNaN: true }),
        fc.double({ min: 0.001, max: SUN, noNaN: true }),
        scale,
        (near, factor, radius, before: Scale | null) => {
          const inner = SCALES.indexOf(scaleAt(near, radius, before));
          const outer = SCALES.indexOf(scaleAt(near * factor, radius, before));
          expect(outer).toBeGreaterThanOrEqual(inner);
        },
      ),
    );
  });

  it('settles: a view keeps the scale it is given', async () => {
    await fc.assert(
      fc.property(
        fc.double({ min: 1, max: 3.6e19, noNaN: true }),
        fc.double({ min: 0.001, max: SUN, noNaN: true }),
        fc.constantFrom(...SCALES, null),
        (distance, radius, before: Scale | null) => {
          const once = scaleAt(distance, radius, before);
          expect(scaleAt(distance, radius, once)).toBe(once);
        },
      ),
    );
  });
});
