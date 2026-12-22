/** Packed by scripts/m51.py. Positions in 1/1024 kpc, RGB as sqrt(flux), A as radius. */
export interface Packets {
  readonly xyz: Int16Array<ArrayBuffer>;
  readonly light: Uint8Array<ArrayBuffer>;
}

export interface Field {
  readonly populations: Packets;
  readonly knots: Packets;
  readonly dust: Packets;
}

export function readField(bytes: ArrayBuffer): Field {
  const header = new DataView(bytes);
  if (header.getUint32(0) !== 0x4d353153) throw new Error('Unknown M51 model');
  let at = 16;
  const read = (index: number) => {
    const count = header.getUint32(index, true);
    const xyz = new Int16Array(bytes, at, count * 3);
    at += count * 6;
    const light = new Uint8Array(bytes, at, count * 4);
    at += count * 4;
    return { xyz, light };
  };
  const field = { populations: read(4), knots: read(8), dust: read(12) };
  if (at !== bytes.byteLength) throw new Error('Invalid M51 field length');
  return field;
}

/** Expand compact signed offsets in the worker. The luminosity function is
 * fixed for every visit and the first three samples are shared on all devices. */
export function children(parent: Packets, offsets: Int8Array, seed: number): Packets {
  if (!parent.xyz.length || offsets.length % parent.xyz.length !== 0)
    throw new Error('Invalid M51 star block');
  const xyz = new Int16Array(offsets.length);
  const light = new Uint8Array((offsets.length / 3) * 4);
  let state = seed;
  for (let i = 0, j = 0; i < offsets.length; i += 3, j += 4) {
    const a = i % parent.xyz.length;
    const b = j % parent.light.length;
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const t = (state >>> 8) / 16777216;
    const tint = ((state & 255) / 255 - 0.5) * 0.55;
    for (let k = 0; k < 3; k++) {
      xyz[i + k] = (parent.xyz[a + k] ?? 0) + (offsets[i + k] ?? 0);
      light[j + k] = Math.min(255, (parent.light[b + k] ?? 0) * (1 + (k - 1) * tint));
    }
    light[j + 3] = Math.round(255 * t);
  }
  return { xyz, light };
}
