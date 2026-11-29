/**
 * How a moon is turned (#335, #1329): to keep one face to what it goes round, as nearly every
 * moon drawn does. Its map's longitude 0 is under its planet and its north is the pole it goes
 * anticlockwise about. Pluto keeps a face to Charon as Charon does to it, so the pair are turned
 * together.
 */

import { Matrix4, type Quaternion, Vector3 } from 'three';

import type { MoonName } from '../astro/moonOrbits';

/**
 * A body that keeps its face to its moon, as the moon does to it: Pluto to Charon. Its map's
 * longitude 0 is under the moon, and its north the pole the moon goes round.
 */
export const FACES_ITS_MOON: Readonly<Partial<Record<MoonName, MoonName>>> = { pluto: 'charon' };

const toward = new Vector3();
const pole = new Vector3();
const side = new Vector3();
const basis = new Matrix4();

/**
 * Turn a moon at `position` from its planet, a moment later at `next`, to face the planet: its
 * +X (longitude 0) towards it, its +Y (north) up its orbit's pole. With `partner`, turn that
 * too, the other way: its +X towards the moon, its +Y up the same pole.
 */
export function faceEachOther(
  position: Vector3,
  next: Vector3,
  moon: Quaternion,
  partner?: Quaternion,
): void {
  toward.copy(position).negate().normalize();
  // Which way it goes round: position × motion, squared to the line between the two.
  side.copy(next).sub(position);
  pole.crossVectors(position, side);
  pole.addScaledVector(toward, -pole.dot(toward)).normalize();
  side.crossVectors(toward, pole);
  moon.setFromRotationMatrix(basis.makeBasis(toward, pole, side));
  if (partner === undefined) return;
  toward.negate();
  side.crossVectors(toward, pole);
  partner.setFromRotationMatrix(basis.makeBasis(toward, pole, side));
}
