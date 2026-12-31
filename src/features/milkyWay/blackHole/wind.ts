/**
 * Cygnus X-1. In the frame turning with the pair, the black hole is at (0,0,0), the star at
 * (1,0,0), y points along its orbit and z out of the plane. As in transfer.ts, units are the
 * separation, combined mass and time to turn one radian. All speeds below start in km/s.
 */
import type { HoleOrbit, Triple } from './space';

export interface Wind {
  readonly fraction: number;
  readonly pace: number;
  readonly radius: number;
  readonly rim: number;
  readonly launch: number;
  readonly terminal: number;
}

// The initial speed is assumed. The terminal speed and exponent come from the
// high/soft state fit of Ramachandran et al. (2025).
const LAUNCH = 20;
const TERMINAL = 1200;
const BETA = 1.7;

/** The same radial law in km/s for the reader and in orbital units for the integrator. */
function speedAt(base: number, launch: number, gain: number) {
  return launch + gain * base ** BETA;
}

export function windSpeedKmS(stellarRadii: number): number {
  return speedAt(Math.max(0, 1 - 1 / stellarRadii), LAUNCH, TERMINAL - LAUNCH);
}

export function stellarWind(
  fraction: number,
  rim: number,
  radius: number,
  orbit: HoleOrbit,
  horizonKm: number,
): Wind {
  const speed = (2 * Math.PI * orbit.a * horizonKm) / (orbit.periodDays * 86_400);
  return {
    fraction,
    pace: Math.sqrt((1 - fraction) / rim ** 3),
    radius: radius / orbit.a,
    rim,
    launch: LAUNCH / speed,
    terminal: TERMINAL / speed,
  };
}

/** v dv/dr for the radial wind law. This already includes the net effect of starlight and
 * stellar gravity. It leaves out changes in the gas caused by X-rays and collisions. */
function outward(wind: Wind, r: number) {
  const base = Math.max(0, 1 - wind.radius / r);
  const gain = wind.terminal - wind.launch;
  const speed = speedAt(base, wind.launch, gain);
  return (speed * gain * BETA * base ** (BETA - 1) * wind.radius) / r ** 2;
}

export interface Parcel {
  readonly at: Triple;
  readonly time: number;
}

/** Launch across the surface. A second set samples a cone facing the black hole for the
 * focused-wind interpretation. Its opening angle and how many streaks to draw are illustrative. */
export function direction(index: number, count: number, focused: boolean): Triple {
  const x = -1 + (focused ? 0.08 : 2) * ((index + 0.5) / count);
  const side = Math.sqrt(1 - x * x);
  const angle = index * Math.PI * (3 - Math.sqrt(5));
  return [x, side * Math.cos(angle), side * Math.sin(angle)];
}

/** Integrate a parcel from the surface to the vicinity of the disc or out of view.
 * Reaching a sphere the size of the model disc makes no prediction of a landing site. */
export function pathOf(wind: Wind, [dx, dy, dz]: Triple): Parcel[] {
  const { radius, fraction, launch } = wind;
  let x = 1 + radius * dx,
    y = radius * dy,
    z = radius * dz;
  let vx = launch * dx,
    vy = launch * dy,
    vz = launch * dz;
  const path: Parcel[] = [{ at: [x, y, z], time: 0 }];
  const dt = 0.005;
  for (let i = 1; i <= 360; i++) {
    const r = Math.hypot(x - 1, y, z);
    const d = Math.hypot(x, y, z);
    const push = outward(wind, r) / r;
    const pull = (1 - fraction) / d ** 3;
    // Wind, black-hole gravity, centrifugal and Coriolis accelerations.
    const ax = push * (x - 1) - pull * x + x - fraction + 2 * vy;
    const ay = push * y - pull * y + y - 2 * vx;
    vx += dt * ax;
    vy += dt * ay;
    vz += dt * (push - pull) * z;
    x += vx * dt;
    y += vy * dt;
    z += vz * dt;
    const next = Math.hypot(x - 1, y, z);
    const end = next < radius || next > 2.2 || Math.hypot(x, y, z) <= wind.rim;
    if (i % 5 === 0 || end) path.push({ at: [x, y, z], time: i * dt });
    if (end) break;
  }
  return path;
}
