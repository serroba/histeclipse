/**
 * What goes round a giant black hole, far too small or too far for any telescope to show one by
 * one: clouds of gas, dust or stars. Each is put where chance has it, the same every time, and
 * goes round at the speed gravity gives it there.
 *
 * Lengths are in light-years, in the black hole's own axes: y is its axis. Pure: numbers only.
 */

import { Color, Vector3 } from 'three';
import { seeded } from '../../../astro/galaxyModel';
import type { Window } from './giants';

export interface SwarmOf {
  readonly look: 'light' | 'smoke';
  readonly count: number;
  /** Nearest and farthest. */
  readonly within: readonly [number, number];
  /** How they crowd: 1, as many at every distance; under 1, more of them far out. */
  readonly crowd: number;
  /** The most an orbit leans from the plane, degrees: 90, every way. */
  readonly lean: number;
  /** Smallest and largest. */
  readonly sizes: readonly [number, number];
  readonly tint: readonly [number, number, number];
  /** How bright each is, or how much each hides, 0 to 1. */
  readonly bright: number;
  /** How much its colour tells whether it comes towards us or goes away, 0 to 1. */
  readonly shifts: number;
  /** The views they show in: coming, and gone again once inside them. */
  readonly shows: Window;
  readonly gone: Window;
}

export interface Swarm {
  /** Three numbers each: where it is, and its colour. */
  readonly at: Float32Array;
  readonly colour: Float32Array;
  readonly size: Float32Array;
  /** Move each on by so many years round a black hole with this horizon, and colour it as it
   * goes past someone at `eye`. */
  step(years: number, horizon: number, eye: readonly [number, number, number]): void;
}

const TOWARDS = new Color(0.45, 0.68, 1);
const AWAY = new Color(1, 0.42, 0.3);

/** An orbit: how far out, how far round now, and two directions a quarter turn apart in it. */
interface Orbit {
  readonly r: number;
  round: number;
  readonly out: Vector3;
  readonly on: Vector3;
}

function orbit(of: SwarmOf, random: () => number): Orbit {
  const [near, far] = of.within;
  const r = near + (far - near) * random() ** of.crowd;
  // Even over the sphere's poles for every way; near the plane for a flatter swarm.
  const most = Math.sin((of.lean * Math.PI) / 180);
  const up = (2 * random() - 1) * most;
  const lean = Math.asin(up);
  const node = 2 * Math.PI * random();
  const [c, s] = [Math.cos(node), Math.sin(node)];
  return {
    r,
    round: 2 * Math.PI * random(),
    out: new Vector3(c, 0, s),
    on: new Vector3(-s * Math.cos(lean), Math.sin(lean), c * Math.cos(lean)),
  };
}

/** Takes its colour to that of going at `towards` of its way to the eye (1 straight at it, −1
 * straight off). */
function shift(colour: Color, shifts: number, towards: number): Color {
  return colour.lerp(towards > 0 ? TOWARDS : AWAY, shifts * Math.min(1, Math.abs(towards) * 1.3));
}

export function swarm(of: SwarmOf, seed: number): Swarm {
  const random = seeded(seed);
  const orbits = Array.from({ length: of.count }, () => orbit(of, random));
  const [small, large] = of.sizes;
  const size = Float32Array.from(orbits, () => small + (large - small) * random() ** 3);
  const at = new Float32Array(3 * of.count);
  const colour = new Float32Array(3 * of.count);
  const [place, way, tint] = [new Vector3(), new Vector3(), new Color()];
  return {
    at,
    colour,
    size,
    step(years, horizon, eye) {
      const pull = Math.sqrt(horizon / 2);
      const from = new Vector3(...eye);
      for (const [k, one] of orbits.entries()) {
        one.round = (one.round + (years * pull) / one.r ** 1.5) % (2 * Math.PI);
        const [c, s] = [Math.cos(one.round), Math.sin(one.round)];
        place.copy(one.out).multiplyScalar(c).addScaledVector(one.on, s).multiplyScalar(one.r);
        way.copy(one.on).multiplyScalar(c).addScaledVector(one.out, -s);
        place.toArray(at, 3 * k);
        const towards = way.dot(from.sub(place).normalize());
        from.set(...eye);
        shift(tint.setRGB(...of.tint), of.shifts, towards).toArray(colour, 3 * k);
      }
    },
  };
}
