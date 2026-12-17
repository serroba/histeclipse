/**
 * The chapter chip over a time slider's thumb (`periodBands.ts`): what it says, when it shows,
 * and which labels on its row it covers. While playing it always shows; at rest it shows when the
 * band the moment is in is too narrow for its name, so a short form under the bar (GA, Me, Up)
 * always has its full name on screen, on a phone too, where no hover tooltip is (#1742).
 */

/** How long a unit from `base` to `top` Ma lasted, in words that suit its length. */
export function lengthText(base: number, top: number): string {
  const ma = base - top;
  if (ma >= 1) return `${Number(ma.toPrecision(3)).toLocaleString('en')} Myr`;
  const years = Number((ma * 1e6).toPrecision(3));
  return `${years.toLocaleString('en')} years`;
}

/**
 * The chip's words: the chapter's full name and how long it lasted. A unit with a top of 0 runs
 * to the present, so it lasts to the bar's end (`youngest`) where that is later than 1950: the
 * Great Acceleration from 1950 is 76 years long in 2026, not 0 (#1742).
 */
export function chapterText(name: string, base: number, top: number, youngest: number): string {
  const end = top === 0 ? Math.min(0, youngest) : top;
  return `${name} · ${lengthText(base, end)}`;
}

/** Whether the chip shows: always while playing; at rest, when the band shows less than its name. */
export function chapterShown(playing: boolean, name: string, shownText: string): boolean {
  return playing || shownText !== name;
}

/** Pixels kept clear between the chip and a label beside it. */
const CHIP_ROOM = 4;

/**
 * Where the chip lies along a row `rowWidth` wide, in pixels, over a thumb `share` of the way
 * along: flush at the ends and centred in the middle, as its CSS places it.
 */
export function chipSpan(
  share: number,
  rowWidth: number,
  chipWidth: number,
): { readonly from: number; readonly to: number } {
  const from = share * (rowWidth - chipWidth);
  return { from, to: from + chipWidth };
}

/** Whether a label from `from` to `to` pixels along the row is under the chip (`span`). */
export function underChip(
  span: { readonly from: number; readonly to: number } | null,
  from: number,
  to: number,
): boolean {
  return span !== null && from < span.to + CHIP_ROOM && to > span.from - CHIP_ROOM;
}
