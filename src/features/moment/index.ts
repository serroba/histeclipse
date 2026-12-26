/**
 * The moment shown as a part of the page (#451): the header's date line (the date, the time of
 * day, the calendar and ΔT, each term explained on a tap), deep time's header, and the Sun, the
 * Moon and the planets placed for the moment. Where the observer stands is `observer.ts`.
 */

import type { Globe } from '../../globe/globe';
import type { PartContext } from '../part';
import { earthFixedToJ2000, sunPositionJ2000 } from '../../astro/precession';
import { subsolarPoint } from '../../astro/sun';
import { geoToVector } from '../../globe/geo';
import { defaultViewState, momentJulianDay, type ViewState } from '../../state/viewState';
import {
  calendarMeaning,
  formatCalendar,
  formatDate,
  formatDuration,
  formatTimeOfDay,
} from '../../time/format';
import { julianDayNumber, type JulianDay } from '../../time/julianDay';
import { formatInCalendar } from '../../time/calendars';
import { element } from '../../ui/dom';
import { periodAt, periodMeaning, periodWords } from '../../deepTime/periods';
import { formatMa } from '../../time/format';
import type { StoryDate } from '../../deepTime/storyDate';
import { errorMessage } from '../../util/errors';
import { SCENARIO_LABELS, type ScenarioId } from '../../data/warmingTypes';
import { onPaths } from '../../time/present';
import './moment.css';

/** What the moment asks of the rest of the page. */
// Where the observer stands and what they see: the page uses these too (#487).
export { bodiesSeen, namedPlace, observerOf, placeName } from './observer';

export interface MomentContext extends PartContext {
  readonly globe: Pick<Globe, 'setSunDirection' | 'setSpace'>;
  /** When the page was opened: "today", where a moment beyond ΔT goes instead. */
  readonly now: Date;
  /** The moment shown changed: what is placed by it shows again. */
  atMoment(state: ViewState, terrestrial: JulianDay): void;
  /** The point under the Sun, as the page's data says it for the tests. */
  subsolar(point: string): void;
}

export interface MomentPart {
  /** The date line's parts, in the order the header holds them. */
  readonly dateText: HTMLElement;
  readonly timeText: HTMLElement;
  readonly detailText: HTMLElement;
  /** Show the moment, the header and what is placed by it. */
  readonly show: (state: ViewState) => void;
  /** Name the path the years past today follow (#2179): picked without the moment changing. */
  readonly showPath: (state: ViewState) => void;
  /** The header in deep time, with the date a story lends, if any. */
  readonly deepHeader: (ma: number, story?: StoryDate | null, when?: string) => void;
  /** The moment last shown, in Terrestrial Time; null before the first. */
  readonly terrestrial: () => JulianDay | null;
}

/** What the date line names past today (#2179): the path the years follow. */
function pathWords(scenario: ScenarioId): string {
  return `${SCENARIO_LABELS[scenario]} path`;
}

const PATH_MEANING =
  'No one has measured the years after today. Here they follow one of five paths for the world’s emissions that climate scientists use, from very low to very high. They are paths, not forecasts: which one the world follows depends on choices not yet made. Pick the path beside the speed.';

export function mountMoment(context: MomentContext): MomentPart {
  const { store, globe } = context;
  const dateText = element('time', { class: 'hud-date' });
  // Its meaning, and the date line's terms', in the page's one term tip (#1571, #1593).
  const timeText = element('span', {
    class: 'hud-time term',
    title: 'UT: Universal Time, the time of day at Greenwich, England',
    tabindex: '0',
  });
  const detailText = element('p', { class: 'hud-detail' });
  // The moment last shown (TT), for the body bar: it works out only the body in view.
  let bodiesAt: JulianDay | null = null;

  function showTime(state: ViewState): void {
    const universal = momentJulianDay(state.time);
    let terrestrial;
    try {
      terrestrial = context.deltaT().terrestrialTime(universal);
    } catch (error) {
      context.notify(`${errorMessage(error)}. Showing today instead.`);
      store.set({ ...state, time: defaultViewState(context.now).time, selection: null });
      return;
    }
    // Earth's face, and day and night on it, may keep to whole days while time plays fast: its
    // turning at that moment, the Sun and the rest where they are at this one.
    const face = julianDayNumber(context.timeline.earthFace(universal));
    const sun = subsolarPoint(face, terrestrial);
    globe.setSunDirection(geoToVector(sun));
    globe.setSpace({
      earthFixedToJ2000: earthFixedToJ2000(face, terrestrial),
      sunKm: sunPositionJ2000(terrestrial),
      moonKm: context.ephemerides.moonAt(terrestrial),
      planetsKm: context.ephemerides.planetPositions(terrestrial),
      jdTT: terrestrial,
    });
    bodiesAt = terrestrial;
    context.atMoment(state, terrestrial);
    context.subsolar(`${sun.latitude.toFixed(3)},${sun.longitude.toFixed(3)}`);
    if (state.ma !== null) {
      showDeepTimeText(state.ma);
      return;
    }
    const ahead = onPaths(state.time.date.year);
    showPath(state);
    // Said in the date itself, which stays while the years play: nothing past today is a record.
    // Past the paths' end the date is the clock's alone (#2061).
    dateText.textContent = ahead ? `${formatDate(state.time)} · projected` : formatDate(state.time);
    timeText.textContent = formatTimeOfDay(state.time);
    const seconds = context.deltaT().seconds(universal);
    const uncertainty = context.deltaT().uncertaintySeconds(universal);
    // In another calendar, the same day written its way too (by day, from midnight).
    const other = state.years === 'western' ? '' : ` · ${formatInCalendar(state.years, universal)}`;
    // ΔT is a term few readers know: it explains itself on hover, or on a tap.
    detailText.replaceChildren(
      // Past today the line names the path in place of the calendar, which no one asks of 2050.
      ahead
        ? pathTerm
        : element(
            'abbr',
            { class: 'term', title: calendarMeaning(state.time), tabindex: '0' },
            formatCalendar(state.time),
          ),
      `${other} · `,
      element(
        'abbr',
        { class: 'term', title: DELTA_T_MEANING, tabindex: '0' },
        `ΔT ${formatDuration(seconds)} ± ${formatDuration(uncertainty)}`,
      ),
      ' ',
      deltaTWhy,
    );
  }

  // The path the years past today follow (#2179), made once: named again when another is
  // picked, which is no change of moment.
  const pathTerm = element('abbr', { class: 'term hud-path', title: PATH_MEANING, tabindex: '0' });
  function showPath(state: ViewState): void {
    pathTerm.textContent = pathWords(state.climate.scenario);
  }

  // ΔT's book, made once: the date line is written again as time moves.
  const deltaTWhy = context.why('delta-t', 'ΔT');
  const DELTA_T_MEANING =
    'ΔT: how far Earth’s slowing spin has put clock time behind a perfectly even time. It decides where on Earth an ancient eclipse fell; the ± is how uncertain it is.';

  /**
   * The header in deep time: how long ago, and the period by the ICS chart; or, while a story
   * has the globe, the date it lends (#492); `when`, the moment as it reads playing (#1166).
   */
  function showDeepTimeText(ma: number, story: StoryDate | null = null, when?: string): void {
    const period = periodAt(story?.ma ?? ma);
    dateText.textContent = story?.when ?? when ?? formatMa(ma);
    timeText.textContent = '';
    // The period's name explains itself on a tap, as the date line's terms do (#1571); a
    // story's own words, where it has them, come first.
    const named =
      period === null
        ? 'Deep time'
        : element(
            'abbr',
            { class: 'term', title: periodMeaning(period), tabindex: '0' },
            periodWords(period),
          );
    detailText.replaceChildren(story?.what ?? named);
  }

  return {
    dateText,
    timeText,
    detailText,
    show: showTime,
    showPath,
    deepHeader: showDeepTimeText,
    terrestrial: () => bodiesAt,
  };
}
