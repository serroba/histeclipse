import { describe, expect, it } from 'vitest';

import { PATH_TINT, SCENARIOS } from './warmingTypes';

type Rgb = readonly [number, number, number];

/** What an eye with no red, green or blue cones sees ([Machado et al. 2009](doi:10.1109/TVCG.2009.113)). */
const EYES: Readonly<Record<string, readonly [Rgb, Rgb, Rgb]>> = {
  'no red cones': [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  'no green cones': [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  'no blue cones': [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
  'all three': [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
};

const dot = (a: Rgb, b: Rgb): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const linear = (colour: Rgb): Rgb => {
  const part = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return [part(colour[0]), part(colour[1]), part(colour[2])];
};

/** Light in OKLab, where equal distances look about equally different. */
function oklab(light: Rgb): Rgb {
  const l = Math.cbrt(dot([0.4122214708, 0.5363325363, 0.0514459929], light));
  const m = Math.cbrt(dot([0.2119034982, 0.6806995451, 0.1073969566], light));
  const s = Math.cbrt(dot([0.0883024619, 0.2817188376, 0.6299787005], light));
  return [
    dot([0.2104542553, 0.793617785, -0.0040720468], [l, m, s]),
    dot([1.9779984951, -2.428592205, 0.4505937099], [l, m, s]),
    dot([0.0259040371, 0.7827717662, -0.808675766], [l, m, s]),
  ];
}

function seen(colour: Rgb, [red, green, blue]: readonly [Rgb, Rgb, Rgb]): Rgb {
  const light = linear(colour);
  const held = (row: Rgb) => Math.min(1, Math.max(0, dot(row, light)));
  return oklab([held(red), held(green), held(blue)]);
}

const luminance = (colour: Rgb): number => dot([0.2126, 0.7152, 0.0722], linear(colour));

describe('the paths’ colours', () => {
  const pairs = SCENARIOS.flatMap((a, at) => SCENARIOS.slice(at + 1).map((b) => [a, b] as const));

  // On this scale 8 is enough for lines side by side; 14 leaves room for thin ones.
  it.each(Object.entries(EYES))('any two tell apart to an eye with %s', (_, eye) => {
    for (const [a, b] of pairs) {
      const [one, other] = [seen(PATH_TINT[a], eye), seen(PATH_TINT[b], eye)];
      const apart = 100 * Math.hypot(...one.map((part, axis) => part - (other[axis] ?? 0)));
      expect(apart, `${a} and ${b}`).toBeGreaterThan(13.5);
    }
  });

  it('each reads as text on the dark page, 4.5 to 1 or better', () => {
    const page = luminance([9 / 255, 16 / 255, 32 / 255]);
    for (const id of SCENARIOS)
      expect((luminance(PATH_TINT[id]) + 0.05) / (page + 0.05), id).toBeGreaterThan(4.5);
  });
});
