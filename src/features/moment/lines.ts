/**
 * The date panel's two lines: the moment, and under it what the moment is written in. A dated
 * moment gives its day, year and time of day, then the calendar and ΔT; past today the year is
 * "projected" and the second line leads with the path the years follow (#2179); in deep time
 * the age stands alone over the period's name.
 *
 * The parts are marked for a phone's folded panel (#2406, hudFold.css), which keeps one line
 * while a layer's panel is open: past today the year and the path, without the day, the time or
 * ΔT; of a dated moment the day and time alone; in deep time the age and the period.
 */

import { element } from '../../ui/dom';

/** Words that explain themselves on a tap (#1571): what is read, and what it means. */
type Term = readonly [words: string, meaning: string];

export interface Dated {
  /** "22 April", and its year apart: "621 BCE". */
  readonly day: string;
  readonly year: string;
  /** "07:20 UT". */
  readonly time: string;
  /** Past today: no one has measured it, and the line names the path in place of the calendar. */
  readonly ahead: boolean;
  readonly calendar: Term;
  /** The same day in another calendar, " · " before it, or nothing. */
  readonly other: string;
  /** "ΔT 72 s ± 4 s". */
  readonly deltaT: string;
}

export interface MomentLines {
  /** The parts, in the order the header holds them. */
  readonly date: HTMLElement;
  readonly time: HTMLElement;
  readonly detail: HTMLElement;
  /** Write a dated moment. */
  readonly dated: (moment: Dated) => void;
  /** Name the path the years past today follow: picked without the moment changing. */
  readonly path: (words: string) => void;
  /** Write deep time: how long ago, over the period's name or a story's own words. */
  readonly deep: (when: string, what: Term | string) => void;
}

const PATH_MEANING =
  'No one has measured the years after today. Here they follow one of five paths for the world’s emissions that climate scientists use, from very low to very high. They are paths, not forecasts: which one the world follows depends on choices not yet made. Pick the path beside the speed.';

const DELTA_T_MEANING =
  'ΔT: how far Earth’s slowing spin has put clock time behind a perfectly even time. It decides where on Earth an ancient eclipse fell; the ± is how uncertain it is.';

/** A term few readers know: it explains itself on hover, or on a tap. */
function term([words, meaning]: Term, name = 'term'): HTMLElement {
  return element('abbr', { class: name, title: meaning, tabindex: '0' }, words);
}

/** The lines, with `deltaTWhy`, the way to ΔT's book, after its figure. */
export function momentLines(deltaTWhy: Node): MomentLines {
  // The date in two parts: past today the folded line keeps the year alone.
  const day = element('span', { class: 'hud-day' });
  const year = document.createTextNode('');
  const date = element('time', { class: 'hud-date' }, day, year);
  // Its meaning, and the date line's terms', in the page's one term tip (#1571, #1593).
  const time = element('span', {
    class: 'hud-time term',
    title: 'UT: Universal Time, the time of day at Greenwich, England',
    tabindex: '0',
  });
  const detail = element('p', { class: 'hud-detail' });
  // Made once: named again when another path is picked, which is no change of moment.
  const path = term(['', PATH_MEANING], 'term hud-path');

  /** Mark what the folded line leaves out past today, and whether the second line leads on. */
  function mark(ahead: boolean, keeps: boolean): void {
    for (const part of [day, time]) part.toggleAttribute('data-ahead', ahead);
    detail.toggleAttribute('data-keeps', keeps);
  }

  return {
    date,
    time,
    detail,
    dated(moment) {
      day.textContent = `${moment.day} `;
      // Said in the date itself, which stays while the years play: nothing past today is a record.
      year.data = moment.ahead ? `${moment.year} · projected` : moment.year;
      time.textContent = moment.time;
      mark(moment.ahead, moment.ahead);
      detail.replaceChildren(
        // Past today the line names the path in place of the calendar, which no one asks of 2050.
        moment.ahead ? path : term(moment.calendar),
        element(
          'span',
          { class: 'hud-aside' },
          `${moment.other} · `,
          term([moment.deltaT, DELTA_T_MEANING]),
          ' ',
          deltaTWhy,
        ),
      );
    },
    path(words) {
      path.textContent = words;
    },
    deep(when, what) {
      day.textContent = '';
      year.data = when;
      time.textContent = '';
      mark(false, true);
      detail.replaceChildren(typeof what === 'string' ? what : term(what));
    },
  };
}
