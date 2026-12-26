/**
 * The universe's age on one line of a phone's header (#2336), in whatever font the phone sets it.
 * The widest ordinary age is measured in that font at two sizes, and the size that fits the room
 * goes to the stylesheet as `--age-size`. A font too wide to read on one line keeps two.
 */

import { element } from '../../ui/dom';

/** After the age, in the header. */
export const AGE_TAIL = ' since the Big Bang';

/** The widest age an ordinary moment gives: a stage with a longer name takes a second line. */
const WIDEST = '13.8 billion years';

/** The smallest size worth reading on one line, and the header's own size, in pixels. */
const SMALL = 12;
const LARGE = 22;

/** Where one line would have to be smaller than `SMALL`: two lines, at this size. */
const WRAPPED = 15;

/** Kept clear at the line's end, for the rounding of sizes and widths. */
const SPARE = 4;

/**
 * The size at which a line fits `room`, from its widths at `SMALL` and at `LARGE`. A width grows
 * evenly with the size, though not from nothing: some fonts set small sizes wider. Null when
 * nothing was laid out to measure.
 */
export function sizeThatFits(room: number, atSmall: number, atLarge: number): number | null {
  const perPixel = (atLarge - atSmall) / (LARGE - SMALL);
  if (room <= 0 || perPixel <= 0) return null;
  const size = SMALL + (room - SPARE - atSmall) / perPixel;
  if (size < SMALL) return WRAPPED;
  return Math.min(LARGE, Math.floor(size * 10) / 10);
}

function widthAt(probe: HTMLElement, size: number): number {
  probe.style.fontSize = `${String(size)}px`;
  return probe.getBoundingClientRect().width;
}

/** Keep the age in `line` fitted to its room on a phone, as the room changes. */
export function keepAgeFitted(line: HTMLElement): void {
  const phone = window.matchMedia('(max-width: 600px)');
  let fitted = 0;
  const fit = (): void => {
    const room = line.clientWidth - parseFloat(getComputedStyle(line).paddingRight || '0');
    if (!phone.matches || room === fitted) return;
    // Measured in the line itself, so in its font and weights, and gone again before it is drawn.
    const probe = element(
      'span',
      { class: 'hud-cosmic-age-probe', 'aria-hidden': 'true' },
      element('strong', {}, WIDEST),
      AGE_TAIL,
    );
    line.append(probe);
    const size = sizeThatFits(room, widthAt(probe, SMALL), widthAt(probe, LARGE));
    probe.remove();
    if (size === null) return;
    fitted = room;
    line.style.setProperty('--age-size', `${String(size)}px`);
  };
  new ResizeObserver(fit).observe(line);
}
