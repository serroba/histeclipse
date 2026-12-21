/**
 * The bar's time away from Earth and the Moon (#447): the body's own cycle as Earth sees it, a
 * planet's from conjunction to conjunction, the Sun's Earth's year (#329), with its days to pick
 * and its own player. At Earthrise, the Moon's month (#1465), from new Moon to new Moon, and
 * standing on the Moon, when Earth rises and sets there.
 */

import type { MoonStand } from '../../state/slices/display';
import { momentAt } from '../../eclipses/describe';
import { momentJulianDay, type ViewState } from '../../state/viewState';
import { shortDate } from '../../time/calendars';
import {
  calendarDate,
  historicalCalendar,
  julianDayNumber,
  type JulianDay,
} from '../../time/julianDay';
import { astronomicalYear, formatYear } from '../../time/year';
import { createDayTrack, type DayMoment, type DayView } from '../../ui/dayTrack';
import type { PartContext } from '../part';
import { cycleBody } from './body';
import { cycleNames, MARK_WORDS, markedCycle, type CycleBody, type Marked } from './marked';

/** Hours a second the cycle can play at: an hour or six for the moons, a day or more for the
 * planets. */
const CYCLE_SPEEDS = [1, 6, 24, 120, 240, 720] as const;
/** The speed a cycle starts at: the Moon's month at a day a second, a planet's ten. */
const START_SPEED = { moon: 24, other: 240 } as const;

/** What the cycle asks of the rest of the page. */
export interface CycleContext extends PartContext {
  /** The moment shown, in Terrestrial Time, once there is one. */
  moment(): JulianDay | null;
  /** Universal Time at a moment in Terrestrial Time. */
  /** The years' own track, and its speed beside the date: they give way while a cycle, or an
   * eclipse's player, runs the time, and stop playing. */
  readonly history: { readonly root: HTMLElement; readonly extras: HTMLElement; stop(): void };
}

export interface CyclePart {
  readonly root: HTMLElement;
  readonly extras: HTMLElement;
  /** The cycle of the body in view, or none. */
  readonly show: (state: ViewState) => void;
  /** The time changed elsewhere (the year typed, the slider): play stops. */
  readonly render: (state: ViewState) => void;
}

/** A moment of the cycle as written: "16 Jan 2025". */
function cycleDate(jd: JulianDay): string {
  const { year } = calendarDate(jd, historicalCalendar(jd));
  return `${shortDate('western', jd)} ${formatYear(astronomicalYear(year))}`;
}

/** What the track shows of a body's cycle, at `jd` (UT). */
function cycleView(
  body: CycleBody,
  moments: readonly DayMoment[],
  jd: number,
  playing: boolean,
  speed: number,
): DayView {
  return {
    ...cycleNames(body),
    jd,
    first: moments[0]?.jd ?? jd,
    last: moments.at(-1)?.jd ?? jd,
    moments,
    since: (moments[0]?.name ?? 'the cycle’s start').toLowerCase(),
    playing,
    speed,
  };
}

/** The cycle the bar holds: whose, from where on the Moon, its moments in TT and as shown. */
interface Kept {
  readonly body: CycleBody;
  readonly stand: MoonStand;
  readonly at: Marked;
  readonly moments: readonly DayMoment[];
}

export function mountCycle(context: CycleContext): CyclePart {
  const { store } = context;
  const track = createDayTrack(
    {
      className: 'cycle-track',
      speeds: CYCLE_SPEEDS,
      play: 'Play the cycle',
      stop: 'Stop the cycle',
    },
    {
      onDay(jd) {
        stop();
        setMoment(jd);
      },
      onPlay(play) {
        if (play) start();
        else stop();
      },
      onSpeed(next) {
        speed = next;
        show(store.get());
      },
    },
  );
  let cycle: Kept | null = null;
  let playing = false;
  let speed: number = START_SPEED.other;
  let frame = 0;
  let tick = 0;
  // Where play has got to, UT, unrounded; shown a whole day at a time, so the time of day (and
  // so how the bodies are turned) holds still as the days go by.
  let head = 0;
  let shown: ViewState['time'] | null = null;

  function show(state: ViewState): void {
    const body = cycleBody(state);
    // With an eclipse open its own player runs the time; on a planet or the Sun, the cycle.
    const hidden = state.selection !== null || body !== null;
    context.history.root.hidden = hidden;
    context.history.extras.hidden = hidden;
    const jdTT = context.moment();
    const found = body === null || jdTT === null ? null : cycleFor(body, jdTT, state.stand);
    if (body === null || found === null) {
      if (body === null) stop();
      track.render(null);
      return;
    }
    cycle = found;
    context.history.stop();
    track.render(cycleView(body, found.moments, momentJulianDay(state.time), playing, speed));
  }
  /**
   * The cycle kept, or one worked out afresh for the moment and where the view stands; null
   * while its theory loads. Into the Moon's month or out of it, play starts at its pace.
   */
  function cycleFor(body: CycleBody, jdTT: number, stand: MoonStand): Kept | null {
    const kept = cycle?.body === body && cycle.stand === stand ? cycle : null;
    if (kept !== null && jdTT >= kept.at.start && jdTT < kept.at.end) return kept;
    const at = markedCycle(context.ephemerides, body, jdTT, stand);
    if (at === null) return null;
    if (cycle?.body !== body && (body === 'moon' || cycle?.body === 'moon')) {
      speed = body === 'moon' ? START_SPEED.moon : START_SPEED.other;
    }
    const moments = at.events.map(({ mark, jdTT: when }) => {
      const jd = context.deltaT().universalTime(julianDayNumber(when));
      const [name, meaning] = MARK_WORDS[mark];
      return { name, meaning, jd, date: cycleDate(jd) };
    });
    return { body, stand, at, moments };
  }
  function setMoment(jd: number): void {
    const time = momentAt(julianDayNumber(jd));
    shown = time;
    store.set((state) => ({ ...state, time, selection: null }));
  }
  function start(): void {
    playing = true;
    head = momentJulianDay(store.get().time);
    tick = performance.now();
    frame = requestAnimationFrame(step);
    show(store.get());
  }
  function step(now: number): void {
    if (!playing) return;
    // A frame after a stall (a hidden tab) counts as a quarter of a second at most.
    const seconds = Math.min(Math.max(now - tick, 0) / 1000, 0.25);
    tick = now;
    const at = momentJulianDay(store.get().time);
    head += (speed / 24) * seconds;
    // A day or more a second steps whole days, so each planet's turning holds still; slower
    // steps whole minutes, the finest time kept, so moons glide round (#335).
    const size = speed >= 24 ? 1 : 1 / 1440;
    const steps = Math.floor((head - at) / size + 1e-9);
    if (steps >= 1) setMoment(at + steps * size);
    frame = requestAnimationFrame(step);
  }
  function stop(): void {
    if (!playing) return;
    playing = false;
    cancelAnimationFrame(frame);
    show(store.get());
  }

  return {
    root: track.root,
    extras: track.extras,
    show,
    render(state) {
      if (playing && (state.interior !== null || state.time !== shown)) stop();
    },
  };
}
