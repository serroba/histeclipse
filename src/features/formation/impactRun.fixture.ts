/** A small simulated impact for tests, written as the exporter writes the real ones. */

const REACH = 32;
const STEPS = 4095;

interface Written {
  readonly times: readonly number[];
  readonly kinds: readonly number[];
  /** Each keyframe's places: x, y, z for every particle in turn. */
  readonly frames: readonly (readonly number[])[];
  /** Each keyframe's heats, 0 to 255. */
  readonly heats: readonly (readonly number[])[];
  readonly settles: readonly number[];
}

export function writeRun({ times, kinds, frames, heats, settles }: Written): ArrayBuffer {
  const count = kinds.length;
  const head = JSON.stringify({ count, times, reach: REACH, ball: 0.06, drop: 0.04 });
  const start = 4 + head.length;
  const pad = ' '.repeat((4 - ((start + count) % 4)) % 4);
  const text = new TextEncoder().encode(head + pad);
  const each = count * times.length;
  const body = 4 + text.length + count;
  const settled = 4 * Math.ceil((body + 7 * each) / 4);
  const bytes = new Uint8Array(settled + 4 * count);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, text.length, true);
  bytes.set(text, 4);
  bytes.set(kinds, 4 + text.length);
  const whole = frames
    .flat()
    .map((x) => Math.round(Math.sign(x) * Math.sqrt(Math.abs(x) / REACH) * STEPS));
  whole.forEach((value, k) => {
    const last = whole[k - 3 * count] ?? 0;
    const prior = whole[k - 6 * count] ?? 0;
    const change = (value - 2 * last + prior) & 0xffff;
    bytes[body + k] = change & 0xff;
    bytes[body + 3 * each + k] = change >> 8;
  });
  const warm = heats.flat();
  warm.forEach((heat, k) => {
    bytes[body + 6 * each + k] = heat - (warm[k - count] ?? 0);
  });
  settles.forEach((r, k) => {
    view.setFloat32(settled + 4 * k, r, true);
  });
  return bytes.buffer;
}

const HOUR = 3600;
const TIMES = [-2 * HOUR, -HOUR, 0, HOUR, 2 * HOUR, 3 * HOUR];
/** A place `r` out from the axis, turned `angle` the way Earth turns. */
const round = (r: number, angle: number): number[] => [
  r * Math.cos(angle),
  0,
  -r * Math.sin(angle),
];

/**
 * Three particles over five hours: Earth's rock, still at the north pole; Theia's iron, coming in
 * along x; and Theia's rock on a round orbit, 60 degrees each hour, which settles at 3.5.
 */
export const SMALL: Written = {
  times: TIMES,
  kinds: [4, 3, 2],
  frames: TIMES.map((_, k) => [0, 1, 0, 10 - 2 * k, 0, 0, ...round(4, (k * Math.PI) / 3)]),
  heats: TIMES.map((_, k) => [0, 50 * k, 255]),
  settles: [0, 0, 3.5],
};
