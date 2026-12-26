/** GPU layout produced in the build worker. No float maps or Gaussian fits need to be
 * retained on the page. The textures are directly uploadable RGBA half floats. */
import { DataUtils } from 'three';
import { nth } from '../../closeUp/gaussians';
import { crossed, roundTable, type BodyVolume } from '../../closeUp/volume';

interface Level {
  readonly width: number;
  readonly height: number;
  readonly data: Uint16Array<ArrayBuffer>;
}
export interface TextureMap {
  readonly levels?: Level[];
  readonly size: number;
  readonly data: Uint16Array<ArrayBuffer>;
}

interface DensityGrid {
  readonly size: number;
  readonly slices: number;
  readonly data: Uint8Array<ArrayBuffer>;
}

export interface PreparedBody extends Pick<
  BodyVolume,
  'id' | 'frame' | 'box' | 'layers' | 'focus' | 'reddening' | 'fadeRadius' | 'onOurLine'
> {
  readonly edgeLight?: number;
  readonly grid: DensityGrid | null;
  readonly extent: number;
  readonly disc: TextureMap | null;
  readonly young: TextureMap | null;
  readonly round: TextureMap | null;
}

/** Two prefiltered levels for long steps through the arms. The renderer can upload
 * them directly, including on phones without half-float render targets. */
function mipmaps(size: number, data: Uint16Array<ArrayBuffer>): Level[] {
  const levels: Level[] = [{ width: size, height: size, data }];
  let source = data;
  for (const width of [size / 2, size / 4]) {
    const next = new Uint16Array(width * width * 4);
    const read = (index: number) => DataUtils.fromHalfFloat(nth(source, index));
    for (let i = 0; i < next.length; i++) {
      const top =
        Math.floor(i / (4 * width)) * 16 * width + Math.floor((i / 4) % width) * 8 + (i % 4);
      const bottom = top + 8 * width;
      next[i] = DataUtils.toHalfFloat(
        (read(top) + read(top + 4) + read(bottom) + read(bottom + 4)) / 4,
      );
    }
    levels.push({ width, height: width, data: next });
    source = next;
  }
  return levels;
}

function pack(
  size: number,
  rgb: Float32Array | undefined,
  alpha: Float32Array | undefined,
  filter: boolean,
): TextureMap {
  const data = new Uint16Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    if (rgb)
      for (let c = 0; c < 3; c++) data[i * 4 + c] = DataUtils.toHalfFloat(nth(rgb, i * 3 + c));
    if (alpha) data[i * 4 + 3] = DataUtils.toHalfFloat(nth(alpha, i));
  }
  return filter ? { data, size, levels: mipmaps(size, data) } : { data, size };
}

/** Integrate each vertical cell rather than sampling its centre. The coarsest arm maps
 * give a 160 × 160 × 32 grid for motion, just over 3 MiB. Square-root encoding gives
 * the faint arms more precision. The bulge stays analytic even in the preview. */
function densityGrid(body: BodyVolume, disc?: Level, young?: Level): DensityGrid | null {
  if (!disc || !young) return null;
  const size = disc.width;
  const slices = 32;
  const data = new Uint8Array(size * size * slices * 4);
  const dz = (2 * body.box[2]) / slices;
  const encode = (v: number) => Math.min(255, Math.round(Math.sqrt(v) * 255));
  for (let i = 0; i < size * size; i++) {
    const old = [0, 1, 2, 3].map((c) => DataUtils.fromHalfFloat(nth(disc.data, 4 * i + c)));
    const fresh = [0, 1, 2, 3].map((c) => DataUtils.fromHalfFloat(nth(young.data, 4 * i + c)));
    const bend = nth(fresh, 3);
    for (let k = 0; k < slices; k++) {
      const z = k * dz - body.box[2];
      const a = z - 0.5 * bend;
      const b = z - bend;
      const thick = crossed(body.layers.old, a, a + dz, 1);
      const thin = crossed(body.layers.young, b, b + dz, 1);
      const at = 4 * (i + size * size * k);
      for (let c = 0; c < 3; c++)
        data[at + c] = encode((nth(old, c) * thick + nth(fresh, c) * thin) / 4);
      data[at + 3] = encode((nth(old, 3) * crossed(body.layers.dust, b, b + dz, 1)) / 32);
    }
  }
  return { size, slices, data };
}

/** A body's Gaussians as a table the shader reads, by radius and height. */
function roundMap({ round, box }: BodyVolume) {
  if (round.length === 0) return null;
  const size = 96;
  const table = roundTable(round, size, Math.hypot(box[0], box[1]), box[2]);
  return { size, data: Uint16Array.from(table, (v) => DataUtils.toHalfFloat(v)) };
}

/** How a body is drawn, where it does not say. */
const drawing = ({ fadeRadius = 0, onOurLine = false, edgeLight, bumps }: BodyVolume) => ({
  fadeRadius,
  onOurLine,
  // The grid's bodies keep detail in their cores as longer paths through them add light.
  edgeLight: edgeLight ?? (bumps === undefined ? 1 : 0.54),
});

export function prepareBody(body: BodyVolume): PreparedBody {
  const { id, frame, box, layers, focus, reddening, old, young, dust, bumps } = body;
  const face = old ?? dust;
  const filter = body.filtered ?? bumps !== undefined;
  const disc = face ? pack(face.size, old?.values, dust?.values, filter) : null;
  const knots = young ? pack(young.size, young.values, bumps?.values, filter) : null;
  return {
    id,
    frame,
    box,
    layers,
    focus,
    reddening,
    ...drawing(body),
    extent: face?.extent ?? 1,
    disc,
    young: knots,
    grid: densityGrid(body, disc?.levels?.[2], knots?.levels?.[2]),
    round: roundMap(body),
  };
}
