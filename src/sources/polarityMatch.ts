/**
 * Matching a section of rock to the magnetic barcode (#1490): the field's reversals of the last
 * 4.3 million years, as GTS 2020 gives them (the first of `public/data/polarity.json`'s
 * boundaries, which the test holds them to), and a section cut from them, to slide along them
 * until it fits. Only one place does: the barcode's stretches differ in length.
 */

/** The field's reversals, Ma, today first: today's field is normal, and each older one swaps. */
export const BARCODE: readonly number[] = [
  0, 0.773, 0.99, 1.07, 1.18, 1.215, 1.775, 1.934, 2.116, 2.14, 2.595, 3.032, 3.116, 3.207, 3.33,
  3.596, 4.187, 4.3,
];

/** How far back the barcode reaches, Ma. */
export const BARCODE_END = BARCODE[BARCODE.length - 1] ?? 0;

/** The example section: its top and its base, Ma. */
export const SECTION = { top: 0.6, base: 2.8 } as const;

/** The section's length, million years. */
export const SECTION_LENGTH = SECTION.base - SECTION.top;

/** Where its top can be slid to, Ma: from today to where its base reaches the barcode's end. */
export const SLIDE_END = BARCODE_END - SECTION_LENGTH;

/** The field `ma` million years ago, within the barcode. */
export function polarityAt(ma: number): 'normal' | 'reversed' {
  const flips = BARCODE.filter((age) => age > 0 && age <= ma).length;
  return flips % 2 === 0 ? 'normal' : 'reversed';
}

/** Its stretches, each with its polarity, young to old, from `young` to `old` Ma. */
export function stretches(
  young: number,
  old: number,
): readonly {
  readonly young: number;
  readonly old: number;
  readonly polarity: 'normal' | 'reversed';
}[] {
  const edges = [young, ...BARCODE.filter((age) => age > young && age < old), old];
  return edges.slice(1).map((end, at) => {
    const start = edges[at] ?? young;
    return { young: start, old: end, polarity: polarityAt((start + end) / 2) };
  });
}

const SAMPLES = 440;

/** How much of the section matches the barcode with its top placed at `top` Ma, 0 to 1. */
export function matchShare(top: number): number {
  let same = 0;
  for (let at = 0; at < SAMPLES; at += 1) {
    const depth = ((at + 0.5) / SAMPLES) * SECTION_LENGTH;
    if (polarityAt(SECTION.top + depth) === polarityAt(top + depth)) same += 1;
  }
  return same / SAMPLES;
}
