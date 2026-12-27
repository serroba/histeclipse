/** The Sun's radius, km (IAU 2015 nominal). */
export const SUN_RADIUS_KM = 695_700;

const SUN_K = 5772;
const SUN_V = 4.83;

/** Effective temperature in kelvin from a B−V colour index (Ballesteros 2012). */
export function temperatureFromBV(bv: number): number {
  return 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));
}

/** Convert radii in solar units to physical diameters. */
export function diameterKm(radii: number, figures = 3): string {
  return Number((2 * SUN_RADIUS_KM * radii).toPrecision(figures)).toLocaleString('en');
}

/**
 * An illustration from the two Hipparcos bands, never a catalogue measurement.
 * At the centre of V (~550 nm), blackbody flux is proportional to projected area
 * divided by exp(hc/λkT) − 1. Take the ratio to the Sun to remove the zero point.
 * Skip colours beyond the useful range of the approximation.
 */
export function fromLight(
  absolute: number,
  bv: number,
): { radius: number; mass: number | null } | null {
  if (!Number.isFinite(bv) || !Number.isFinite(absolute) || bv < -0.25 || bv > 1.6) return null;
  const kelvin = temperatureFromBV(bv);
  const exponent = 0.01438777 / 550e-9;
  const visible = 10 ** (0.4 * (SUN_V - absolute));
  const area = (visible * Math.expm1(exponent / kelvin)) / Math.expm1(exponent / SUN_K);
  const radius = Math.sqrt(area);
  // L ∝ R²T⁴. Only offer a conditional L ≈ M⁴ comparison near the main sequence
  // and near solar mass. Exclude giants even when their colour looks Sun-like.
  const mass = (Math.sqrt(radius) * kelvin) / SUN_K;
  const ratio = radius / mass ** 0.8;
  const plausible = mass >= 0.65 && mass <= 2.3 && ratio > 0.75 && ratio < 1.45;
  return { radius, mass: plausible ? mass : null };
}
