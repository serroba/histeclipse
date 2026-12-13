/**
 * A glow at the Galaxy's centre, where the bulge's stars crowd round Sagittarius A*: a soft
 * warm light, brighter than the points alone can draw it. The black hole itself is far too
 * small to show at this scale; its card has the pictures.
 */

import {
  AdditiveBlending,
  DataTexture,
  RGBAFormat,
  Sprite,
  SpriteMaterial,
  UnsignedByteType,
} from 'three';

/** The texture's side, px. */
const SIDE = 64;
/** The glow's width in the Galaxy's own units, kpc: the bulge's inner part. */
const WIDTH_KPC = 1.6;

/** A warm light fading from the middle: each texel's alpha, from its distance out (0–1). */
export function glowAlpha(out: number): number {
  return out >= 1 ? 0 : Math.exp(-((out * 3.2) ** 2)) * (1 - out);
}

function glowTexture(): DataTexture {
  const data = new Uint8Array(SIDE * SIDE * 4);
  for (let row = 0; row < SIDE; row++) {
    for (let col = 0; col < SIDE; col++) {
      const out = Math.hypot(col + 0.5 - SIDE / 2, row + 0.5 - SIDE / 2) / (SIDE / 2);
      // White at the core, warming to the bulge's gold outward.
      data.set(
        [255, Math.round(236 - 40 * out), Math.round(200 - 90 * out), 255 * glowAlpha(out)],
        (row * SIDE + col) * 4,
      );
    }
  }
  const texture = new DataTexture(data, SIDE, SIDE, RGBAFormat, UnsignedByteType);
  texture.needsUpdate = true;
  return texture;
}

/** The glow, centred on the Galaxy's own origin, faded with the Galaxy by its opacity. */
export function centreGlow(): Sprite {
  const sprite = new Sprite(
    new SpriteMaterial({
      map: glowTexture(),
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    }),
  );
  sprite.name = 'galaxy-centre-glow';
  sprite.scale.setScalar(WIDTH_KPC);
  return sprite;
}
