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
  /** How big Earth's surface is drawn, Earth radii. */
  readonly ball?: number;
}

export function writeRun({
  times,
  kinds,
  frames,
  heats,
  settles,
  ball = 0.06,
}: Written): ArrayBuffer {
  const count = kinds.length;
  const head = JSON.stringify({ count, times, reach: REACH, ball, drop: 0.04 });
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

/** Enough particles to look at: a molten Earth, still, in a ring of Theia's droplets going round. */
export function molten(): Written {
  const surface = 2000;
  const droplets = 400;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const earth = Array.from({ length: surface }, (_, k) => {
    const y = 1 - (2 * k + 1) / surface;
    const [x = 0, , z = 0] = round(Math.sqrt(1 - y * y), k * golden);
    return [x, y, z];
  }).flat();
  const ring = (hours: number): number[] =>
    Array.from({ length: droplets }, (_, k) =>
      round(1.4 + 0.6 * ((k * 0.618) % 1), k * golden + hours / 2),
    ).flat();
  const kinds = [...Array<number>(surface).fill(4), ...Array<number>(droplets).fill(2)];
  return {
    times: TIMES,
    kinds,
    frames: TIMES.map((_, k) => [...earth, ...ring(k)]),
    heats: TIMES.map(() => kinds.map((_, k) => 90 + (k % 100))),
    settles: kinds.map((kind) => (kind === 2 ? 3 : 0)),
    ball: 0.09,
  };
}
