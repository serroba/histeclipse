/**
 * The round marks between a time slider's ends (`periodBands.ts`): the roundest step for the span,
 * kept clear of the ends' names, and deep time's own in Ma or ka.
 */

/** A round mark between the slider's ends, at `ma`, and what it says. */
export interface Tick {
  readonly ma: number;
  readonly label: string;
}

/** The roundest step (1, 2 or 5 times a power of ten) giving about `count` marks over `range`. */
export function roundStep(range: number, count: number): number {
  const rough = range / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((each) => each * power).find((each) => each >= rough);
  return step ?? 10 * power;
}

/** No closer to an end than this share of the slider, where the end's own name is. */
export const END_ROOM = 0.16;

/** Deep time's round marks: in Ma, or ka under a million years. */
export function deepTicks(oldest: number, youngest: number): Tick[] {
  const step = roundStep(oldest - youngest, 5);
  const ticks: Tick[] = [];
  for (let ma = step; ma < oldest; ma += step) {
    const share = (oldest - ma) / (oldest - youngest);
    if (share < END_ROOM || share > 1 - END_ROOM) continue;
    // Rounded to the step, so sums of 0.1 do not show as 0.30000000000000004.
    const value = Number(ma.toPrecision(6));
    ticks.push({
      ma: value,
      label:
        value >= 1
          ? `${value.toLocaleString('en')} Ma`
          : `${Math.round(value * 1000).toLocaleString('en')} ka`,
    });
  }
  return ticks;
}
