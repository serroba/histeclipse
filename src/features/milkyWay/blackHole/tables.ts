/** The tables of numbers the close-up's shader reads: light's ways past the hole, its disc's
 * rings, and the colours of heat. */

import { DataTexture, FloatType, RedFormat, RGBAFormat, type ShaderMaterial } from 'three';

import { heatColor } from '../../../sky/starColor';
import { pathTable, turnTable } from './rays';
import { RINGS, ringTurns } from './turning';

/** Nearer than this the hole is more than a few pixels wide, and its disc's paths are bent. */
export const CLOSE = 30_000;

export const table = (wide: number, high: number): DataTexture => {
  const texture = new DataTexture(new Float32Array(wide * high), wide, high, RedFormat, FloatType);
  texture.needsUpdate = true;
  return texture;
};

export function heatRamp(): DataTexture {
  const data = new Uint8Array(256 * 4);
  for (let k = 0; k < 256; k += 1) {
    const colour = heatColor(10 ** (3 + (2 * k) / 255), 0.85);
    data.set([...colour.map((c) => Math.round(c * 255)), 255], k * 4);
  }
  const texture = new DataTexture(data, 256, 1);
  texture.needsUpdate = true;
  return texture;
}

type Tables = Record<string, { value: DataTexture } | undefined>;

/** Follow the rays again once the camera is 1% nearer or farther. */
export function tables(material: ShaderMaterial, fed: boolean): (away: number) => void {
  let from = 0;
  const { turns, paths } = material.uniforms as Tables;
  return (away: number) => {
    if (Math.abs(away - from) < 0.01 * from) return;
    from = away;
    if (turns !== undefined) {
      turns.value.image.data = turnTable(away);
      turns.value.needsUpdate = true;
    }
    if (fed && away < CLOSE && paths !== undefined) {
      paths.value.image.data = pathTable(away);
      paths.value.needsUpdate = true;
    }
  };
}

export const ringTable = (): DataTexture =>
  new DataTexture(new Float32Array(4 * RINGS), RINGS, 1, RGBAFormat, FloatType);

/** Turn the disc's rings to where they are once the pair has turned `phase`. */
export function turnRings(material: ShaderMaterial, pace: number, phase: number): void {
  const { turned } = material.uniforms as Tables;
  if (turned === undefined) return;
  ringTurns(pace, phase, turned.value.image.data as Float32Array);
  turned.value.needsUpdate = true;
}
