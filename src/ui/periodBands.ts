/**
 * The chart's units along a time slider, as chapters: coloured bands, each named where it is
 * wide enough, the one shown marked and bracketed; thin lines from each boundary up to the
 * slider's line; the span's two ends named beneath; and, over the slider, the moment and
 * chapter under the pointer. A tap on a band jumps to the unit's start.
 *
 * DOM glue, covered by the Playwright suite; the bands are worked out in `deepTime/chart.ts`,
 * and what a point on the slider reads in `readingAt`.
 */

import {
  BAND_SYMBOLS,
  bandsFor,
  bandsMeaning,
  INDUSTRIAL_PHASES,
  TODAY_MA,
  YEARS_AHEAD,
  type Band,
} from '../deepTime/chart';
import { formatMa } from '../time/format';
import { deepTicks, type Tick } from './axisMarks';
import { chapterShown, chapterText, chipSpan, underChip } from './chapterChip';
import { element } from './dom';
import { markTerm } from './terms';
import './periodBands.css';

interface AxisView {
  /** The slider runs from `oldest` Ma to `youngest` (today, unless it ends a little later). */
  readonly oldest: number;
  readonly youngest?: number;
  /** The moment shown, whose band is marked and bracketed. */
  readonly ma: number;
  /** While playing, the chapter rides above the thumb. */
  readonly playing?: boolean;
}

export interface PeriodBands {
  readonly root: HTMLElement;
  render(view: AxisView): void;
}

/** Each band's name if it fits, else its symbol (or first two letters), else its colour only. */
function fit(
  buttons: readonly { readonly button: HTMLButtonElement; readonly name: string }[],
): void {
  for (const { button, name } of buttons) {
    for (const text of [name, BAND_SYMBOLS[name] ?? name.slice(0, 2), '']) {
      button.textContent = text;
      if (button.scrollWidth <= button.clientWidth + 1) break;
    }
  }
}

/**
 * Whether `ma` lies in a unit from `base` to `top`: a base belongs to its own unit, as periodAt
 * has it, and a unit that runs to the present holds the years since 1950 too, up to today. The
 * unit the bar ends in (`youngest`) holds the bar's last moment: 2100 is on a path (#2179).
 */
function within(ma: number, base: number, top: number, youngest: number, tolerance = 0): boolean {
  if (ma - base > tolerance) return false;
  if (top === 0) return TODAY_MA - ma <= tolerance;
  return ma - top > tolerance || (Math.abs(ma - top) <= tolerance && top <= youngest);
}

/** Default wording: deep time's own, "250 million years ago" down to "Today". */
function deepWords(ma: number): string {
  return formatMa(ma);
}

/**
 * What a point `fraction` of the way along a slider from `oldest` to `youngest` Ma reads: the
 * moment there, in `words`, and the band it falls in.
 */
export function readingAt(
  fraction: number,
  oldest: number,
  youngest: number,
  bands: readonly Band[],
  words: (ma: number) => string = deepWords,
): string {
  const share = Math.min(1, Math.max(0, fraction));
  const ma = share === 1 ? youngest : oldest - share * (oldest - youngest);
  // Converting a slider fraction back to Ma can put an exact year just
  // outside its band. Bound that error by the scale of the two endpoints.
  const tolerance = 2 * Number.EPSILON * Math.max(Math.abs(oldest), Math.abs(youngest));
  // A base belongs to its own unit, as periodAt has it.
  const band = bands.find(({ unit }) =>
    within(ma, Math.min(unit.base, oldest), unit.top, youngest, tolerance),
  );
  const moment = words(ma);
  return band === undefined ? moment : `${moment} · ${band.unit.name}`;
}

/** Deep time's ends, short: "540 Ma", "2.6 Ma", "now". */
export function deepShort(ma: number): string {
  if (ma <= 0) return 'now';
  if (ma >= 1) return `${Number(ma.toPrecision(4)).toLocaleString('en')} Ma`;
  return `${Math.round(ma * 1000).toLocaleString('en')} ka`;
}

interface AxisOptions {
  /** The tree clock supplies its own readout, so only the band highlight moves. */
  readonly bandsOnly?: boolean;
  /** How a moment is said in full, under the pointer and in the ends' tooltips. */
  readonly words?: (ma: number) => string;
  /** How the ends are named on the bar, short enough for a phone. */
  readonly short?: (ma: number) => string;
  /** The round marks between the ends. */
  readonly marks?: (oldest: number, youngest: number) => readonly Tick[];
}

/** Pixels kept between the thumb's centre and a label, so the thumb never covers one. */
const THUMB_ROOM = 14;

/** Pixels kept between a round mark's value and an end's name. */
const LABEL_ROOM = 3;

export function createPeriodBands(
  /** A band tapped: its unit's start and end, Ma (the start may lie before the bar's). */
  onBand: (base: number, top: number) => void,
  /** Deep time's wording, short ends and marks by default. */
  { words = deepWords, short = deepShort, marks = deepTicks, bandsOnly = false }: AxisOptions = {},
): PeriodBands {
  const row = element('div', {
    class: 'period-bands',
    role: 'group',
    'aria-label': 'Geological periods',
  });
  // Chapter lines from each boundary up to the slider's line, and a bracket over the one shown.
  const ticks = element('div', { class: 'period-ticks' });
  const bracket = element('div', { class: 'period-bracket', hidden: '' });
  const start = element('span', { 'data-testid': 'scale-start' });
  const end = element('span', { 'data-testid': 'scale-end' });
  const scale = element('div', { class: 'period-scale' }, start, end);
  const reading = element('div', {
    class: 'period-reading',
    'data-testid': 'scale-reading',
    hidden: '',
  });
  // The round marks between the ends, above the line.
  const rounds = element('div', { class: 'period-rounds' });
  // The chapter over the thumb, its full name and how long it lasted: while playing, and at rest
  // where its band is too narrow for its name (#1742).
  const chapter = element('div', {
    class: 'period-chapter',
    'data-testid': 'scale-chapter',
    hidden: '',
  });
  // Laid over the bands, inset as they are, so a share of its width is a share of the slider.
  // Decorative: the bands' names and the slider's value text say the same to a screen reader.
  const overlay = element(
    'div',
    { class: 'period-overlay', 'aria-hidden': 'true' },
    ticks,
    rounds,
    bracket,
    chapter,
    reading,
  );
  // What the bands are, on a tap (#1571): a tap on a band itself goes to it.
  const info = element('span', { class: 'period-info', 'aria-label': 'What these bands are' }, 'ⓘ');
  const root = element('div', { class: 'period-axis' }, overlay, row, scale, info);

  let drawnFor = '';
  let span = { oldest: 1, youngest: 0 };
  let bands: readonly Band[] = [];
  let buttons: {
    readonly button: HTMLButtonElement;
    readonly name: string;
    readonly base: number;
    readonly top: number;
    readonly left: number;
    readonly width: number;
  }[] = [];
  // Names are fitted to the bands' widths once laid out, and again when the bar resizes; the
  // widths the labels are kept clear of the thumb by are measured then too, not every frame.
  let rowWidth = 0;
  let labelWidths: { start: number; end: number; marks: number[] } = {
    start: 0,
    end: 0,
    marks: [],
  };
  function measure(): void {
    // The ends' row is inset as the bands are, and keeps its width when the bands rest (away
    // from Earth, the Holocene's chapters do).
    rowWidth = scale.getBoundingClientRect().width;
    labelWidths = {
      start: start.getBoundingClientRect().width,
      end: end.getBoundingClientRect().width,
      marks: [...rounds.querySelectorAll('.period-round-label')].map(
        (label) => label.getBoundingClientRect().width,
      ),
    };
  }
  new ResizeObserver(() => {
    fit(buttons);
    measure();
    // A name that fitted may not now, or the other way about (#1742).
    chipWidth = 0;
    place();
  }).observe(row);

  // Under the pointer anywhere over the slider and its bands: the moment and its chapter, on a
  // hairline. Listened for on the lane around the bands, once they are in it.
  let listening = false;
  function listen(): void {
    const lane = root.parentElement;
    if (listening || lane === null) return;
    listening = true;
    const show = (event: PointerEvent): void => {
      // The ends' row is inset as the bands are, and stays when the bands rest.
      const box = scale.getBoundingClientRect();
      if (box.width === 0) return;
      const fraction = (event.clientX - box.left) / box.width;
      if (fraction < 0 || fraction > 1) {
        reading.hidden = true;
        return;
      }
      // With the chapters resting (away from Earth), the reading names the moment alone.
      const shown = row.getClientRects().length > 0 ? bands : [];
      reading.textContent = readingAt(fraction, span.oldest, span.youngest, shown, words);
      reading.style.setProperty('--at', String(fraction));
      reading.hidden = false;
    };
    lane.addEventListener('pointermove', show);
    lane.addEventListener('pointerdown', show);
    lane.addEventListener('pointerleave', () => {
      reading.hidden = true;
    });
    // A finger lifted: the reading stays a moment, then goes.
    lane.addEventListener('pointerup', (event) => {
      if (event.pointerType !== 'mouse') {
        window.setTimeout(() => {
          reading.hidden = true;
        }, 1200);
      }
    });
  }

  // The moment shown and its chapter, kept so the chip and the labels are placed again when the
  // bands' names are refitted to a new width.
  let moment = { share: 0, playing: false };
  let current: (typeof buttons)[number] | undefined;
  let chipWidth = 0;
  /**
   * The chapter over the thumb, while playing, and at rest where its band shows a short form or
   * nothing (#1742): a phone has no hover to give "GA" or "Me" its name. It pulses as a new one
   * begins. Then no label under the thumb or the chip: an end's name, or a mark's value, steps
   * aside while either is near.
   */
  function place(): void {
    if (bandsOnly) return;
    const here = current;
    const shown =
      here !== undefined && chapterShown(moment.playing, here.name, here.button.textContent);
    chapter.hidden = !shown;
    if (shown) {
      // A chapter that runs to the present ends today, where the bar runs on past it (#2179).
      const text = chapterText(here.name, here.base, here.top, Math.max(span.youngest, TODAY_MA));
      if (chapter.textContent !== text) {
        chapter.textContent = text;
        chipWidth = 0;
        // A short rise, unless the reader asks for less motion.
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          chapter.animate(
            [
              { opacity: 0.3, translate: '0 6px' },
              { opacity: 1, translate: '0 0' },
            ],
            { duration: 350, easing: 'ease-out' },
          );
        }
      }
      // Measured once per name and width, not every frame.
      if (chipWidth === 0) chipWidth = chapter.getBoundingClientRect().width;
      chapter.style.setProperty('--at', String(moment.share));
    }
    const chip = shown ? chipSpan(moment.share, rowWidth, chipWidth) : null;
    const thumb = moment.share * rowWidth;
    start.classList.toggle(
      'is-covered',
      thumb < labelWidths.start + THUMB_ROOM || underChip(chip, 0, labelWidths.start),
    );
    end.classList.toggle(
      'is-covered',
      rowWidth - thumb < labelWidths.end + THUMB_ROOM ||
        underChip(chip, rowWidth - labelWidths.end, rowWidth),
    );
    [...rounds.children].forEach((mark, index) => {
      const at = Number((mark as HTMLElement).dataset['share']) * rowWidth;
      const half = (labelWidths.marks[index] ?? 0) / 2;
      // Nor under an end's name: 2000 sits beside 2100 on a small phone's bar (#2179).
      const onEnd =
        at - half < labelWidths.start + LABEL_ROOM ||
        at + half > rowWidth - labelWidths.end - LABEL_ROOM;
      mark.classList.toggle(
        'is-covered',
        onEnd || Math.abs(at - thumb) < half + THUMB_ROOM || underChip(chip, at - half, at + half),
      );
    });
  }

  return {
    root,
    render({ oldest, ma, youngest = 0, playing = false }) {
      listen();
      const key = `${String(oldest)}:${String(youngest)}`;
      if (key !== drawnFor) {
        drawnFor = key;
        span = { oldest, youngest };
        bands = bandsFor(oldest, undefined, youngest);
        buttons = bands.map(({ unit, left, width }) => {
          const from = Math.min(unit.base, oldest);
          // In the bar's own words: years over the years' bar, Ma over deep time's.
          const text = `${words(from)} to ${unit.top === 0 ? 'today' : words(unit.top)}`;
          const button = element(
            'button',
            {
              type: 'button',
              class: 'period-band',
              'aria-label': `${unit.name}, ${text}`,
              title: `${unit.name}: ${text}`,
            },
            unit.name,
          );
          button.style.left = `${String(left * 100)}%`;
          button.style.width = `${String(width * 100)}%`;
          button.style.backgroundColor = unit.colour;
          // The years ahead are no phase of history: hatched, as what is not measured is.
          if (unit === YEARS_AHEAD) button.classList.add('is-ahead');
          button.addEventListener('click', () => {
            onBand(unit.base, unit.top);
          });
          return { button, name: unit.name, base: unit.base, top: unit.top, left, width };
        });
        row.replaceChildren(...buttons.map(({ button }) => button));
        // A line at each boundary between two chapters (not at the span's two ends).
        ticks.replaceChildren(
          ...buttons.slice(1).map(({ left }) => {
            const tick = element('span', { class: 'period-tick' });
            tick.style.left = `${String(left * 100)}%`;
            return tick;
          }),
        );
        const listed = marks(oldest, youngest);
        // One chapter's band says nothing; three marks or fewer have room for values on a phone.
        root.classList.toggle('is-one-chapter', buttons.length === 1);
        root.classList.toggle(
          'is-phases',
          bands.some(({ unit }) => INDUSTRIAL_PHASES.includes(unit)),
        );
        root.classList.toggle('is-few-marks', listed.length <= 3);
        rounds.replaceChildren(
          ...listed.map((tick) => {
            const mark = element(
              'span',
              { class: 'period-round' },
              element('span', { class: 'period-round-label' }, tick.label),
            );
            const share = (oldest - tick.ma) / (oldest - youngest);
            mark.dataset['share'] = String(share);
            mark.style.left = `${String(share * 100)}%`;
            return mark;
          }),
        );
        start.textContent = short(oldest);
        end.textContent = short(youngest);
        start.title = words(oldest);
        end.title = words(youngest);
        fit(buttons);
        measure();
      }
      const next = buttons.find(({ base, top }) => within(ma, base, top, youngest));
      if (current !== next) {
        current?.button.removeAttribute('aria-current');
        current = next;
        current?.button.setAttribute('aria-current', 'true');
      } else if (bandsOnly) {
        return;
      }
      const phases = root.classList.contains('is-phases');
      markTerm(info, phases ? null : bandsMeaning(current?.name ?? null));
      // Playing, the chapter takes the marks' place above the line.
      root.classList.toggle('is-playing', playing);
      moment = { share: Math.min(1, Math.max(0, (oldest - ma) / (oldest - youngest))), playing };
      place();
      bracket.hidden = current === undefined;
      if (current !== undefined) {
        bracket.style.left = `${String(current.left * 100)}%`;
        bracket.style.width = `${String(current.width * 100)}%`;
      }
    },
  };
}
