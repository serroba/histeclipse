// Short, independent experiments. Their clocks are elapsed seconds, not mission time.
const radians = Math.PI / 180;

/** A toy detector with a noise floor and a hard white limit. Each stop doubles the light. */
export function exposure(stops: number, relativeLight: number): number {
  const signal = relativeLight * 2 ** stops;
  return signal < 0.01 ? 0 : Math.min(1, signal);
}

interface Point {
  x: number;
  y: number;
}

/** Sun behind a level camera, 25° up. The right patch rises or falls along the ray. */
export function shadow(
  x: number,
  offset: number,
  slope: number,
): { foot: Point; top: Point; tip: Point; length: number } {
  const grade = Math.tan(radians * slope);
  const run = 1 / (Math.tan(25 * radians) + grade);
  // Pinhole projection. Eyes at 1.6 m, 4 m from two upright metre rods.
  const project = (distance: number, height: number) => ({
    x: 150 + (165 * (x - offset)) / (4 + distance),
    y: 10 + (165 * (1.6 - height)) / (4 + distance),
  });
  return {
    foot: project(0, 0),
    top: project(0, 1),
    tip: project(run, run * grade),
    length: Math.hypot(run, run * grade),
  };
}

/** An impulse on the supporting pole. A single damped torsional mode in radians/second. */
export function twist(time: number, impulse: number): number {
  const frequency = 2 * Math.PI;
  return (impulse / frequency) * Math.exp(-0.55 * time) * Math.sin(frequency * time);
}

/** Same upward speed for a vertical jump and a dust grain also moving at 1.5 m/s sideways. */
export function flight(
  seconds: number,
  upward: number,
  gravity: number,
): { height: number; range: number; duration: number } {
  const duration = (2 * upward) / gravity;
  const time = Math.min(seconds, duration);
  return {
    height: Math.max(0, time * (upward - (gravity * time) / 2)),
    range: 1.5 * time,
    duration,
  };
}

/** The Rayleigh separation for a circular pupil in green light. Angles in radians. */
export function separation(
  aperture: number,
  distanceKm: number,
): { minimum: number; angle: number; stage: number } {
  const angle = (1.22 * 550e-9) / aperture;
  const distance = distanceKm * 1000;
  return { minimum: angle * distance, angle, stage: 4.3 / distance };
}
