/**
 * How far out the view is, in four scales (#1914), as the time has its spans: close to the body
 * in focus, with its moons round it, across the Solar System, and our Galaxy and beyond. What the
 * page offers can then follow where the camera is as well as when.
 *
 * The boundaries lie between the zoom rail's stops (`ui/railScale.ts`), so each stop sits well
 * inside one scale. Near the body they are in its own radii, as the body fills the view the same
 * way whatever its size; farther out, in Earth radii, the scene's unit. Pure.
 */

/** Nearest first. */
export const SCALES = ['surface', 'local', 'solar', 'galaxy'] as const;
export type Scale = (typeof SCALES)[number];

/**
 * Out to here the body fills enough of the view to read its surface, in its own radii: between
 * the rail's whole body (3) and Earth with the Moon's orbit (150), near their geometric mean.
 */
const SURFACE_RADII = 20;
/**
 * Out to here the view is the body and its moons, in Earth radii: the geometric mean of the
 * Moon's orbit stop (150) and the inner planets' (60,000).
 */
const LOCAL_EARTH_RADII = 3_000;
/**
 * Out to here the view is the Solar System, in Earth radii: where the rail's Solar System
 * stretch joins the way out to the Galaxy, past Neptune and the Kuiper belt.
 */
const SOLAR_EARTH_RADII = 10_000_000;

/**
 * How far past a boundary the view must go before it leaves the scale it was in: a camera
 * resting on a boundary then keeps one scale, rather than flipping as it settles.
 */
const MARGIN = 1.25;

/** The boundaries between the scales, in Earth radii, nearest first, for a body of `radius`. */
function boundaries(radius: number): readonly number[] {
  const surface = SURFACE_RADII * radius;
  const local = Math.max(surface, LOCAL_EARTH_RADII);
  return [surface, local, Math.max(local, SOLAR_EARTH_RADII)];
}

/**
 * The scale of a view `distance` from the centre of a body, in its radii, for a body of `radius`
 * Earth radii. With the scale it was in `before`, it stays there until a boundary is passed by
 * the margin.
 */
export function scaleAt(distance: number, radius: number, before: Scale | null = null): Scale {
  const reach = distance * radius;
  const was = before === null ? null : SCALES.indexOf(before);
  let index = 0;
  for (const [k, boundary] of boundaries(radius).entries()) {
    // Boundary k lies between scale k and the one beyond it.
    const shifted = was === null ? boundary : was <= k ? boundary * MARGIN : boundary / MARGIN;
    if (reach > shifted) index = k + 1;
  }
  return SCALES[index] ?? 'galaxy';
}
