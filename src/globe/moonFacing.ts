/**
 * How a moon is turned (#335): to keep one face to what it goes round, as every moon drawn does
 * but tumbling Hyperion. Its map's longitude 0 is under its planet and its north is the pole it
 * goes anticlockwise about.
 */

import { Matrix4, type Quaternion, Vector3 } from 'three';

const toward = new Vector3();
const pole = new Vector3();
const side = new Vector3();
const basis = new Matrix4();

/**
 * Turn a moon at `position` from its planet, a moment later at `next`, to face the planet: its
 * +X (longitude 0) towards it, its +Y (north) up its orbit's pole, its +Z the way it goes.
 */
export function faceItsPlanet(position: Vector3, next: Vector3, moon: Quaternion): void {
  toward.copy(position).negate().normalize();
  // Which way it goes round: position × motion, squared to the line between the two.
  side.copy(next).sub(position);
  pole.crossVectors(position, side);
  pole.addScaledVector(toward, -pole.dot(toward)).normalize();
  side.crossVectors(toward, pole);
  moon.setFromRotationMatrix(basis.makeBasis(toward, pole, side));
}
