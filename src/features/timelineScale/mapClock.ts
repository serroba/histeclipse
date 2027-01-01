/**
 * The universe's clock played over the map itself (`cosmicClock.ts`): along its own axis, or at the
 * pace of a light followed on its way to us.
 */

import {
  COSMIC_END,
  COSMIC_START,
  COSMIC_MARKS,
  LIGHT_PACE,
  cosmicAgeAt,
  cosmicAgeParam,
  cosmicFraction,
  cosmicMarkAt,
} from '../../deepTime/cosmicTime';
import { followsLight } from '../../state/slices/display';
import type { Store } from '../../state/store';
import type { ViewState } from '../../state/viewState';
import type { Transport } from '../../ui/transport';
import { animationLoop } from '../../util/animationLoop';

/** Seconds to play from the oldest light to today. */
const PLAY_SECONDS = 40;
/** The slider's steps from the oldest light to today. */
export const STEPS = 1000;

/** The age `state` is at, Gyr: today unless the address says otherwise. */
export function ageOf(state: ViewState): number {
  return state.ageGyr ?? COSMIC_END;
}

/** Keep `ageGyr` as the address does: absent today. Moving the clock leaves any stage before
 * the oldest light (#1954). */
export function setAge(store: Pick<Store<ViewState>, 'get' | 'set'>, ageGyr: number): void {
  const next = ageGyr >= COSMIC_END ? null : cosmicAgeParam(ageGyr);
  const state = store.get();
  if (state.ageGyr !== next || state.epoch !== null)
    store.set({ ...state, ageGyr: next, epoch: null });
}

/** Whether the clock plays over the map itself: the galaxies lit as we observe them, or a light
 * followed. Otherwise playing it tells the universe's story. */
export function onTheMap({ galaxies, cosmos }: ViewState): boolean {
  return galaxies === 'observed' || followsLight(cosmos);
}

/** How the clock runs: the slider's axis, and where playing a while takes it along that. */
interface Pace {
  at(fraction: number): number;
  fraction(ageGyr: number): number;
  on(fraction: number, seconds: number): number;
}

const UNIVERSE: Pace = {
  at: cosmicAgeAt,
  fraction: cosmicFraction,
  on: (fraction, seconds) => fraction + seconds / PLAY_SECONDS,
};

/** While a light is followed: as much time in every second, so its speed is its own. The axis
 * leaves the later ages, where it is under way, more room. */
const LIGHT: Pace = {
  at: (fraction) =>
    fraction >= 1 ? COSMIC_END : COSMIC_START + (COSMIC_END - COSMIC_START) * fraction ** 2,
  fraction: (ageGyr) => Math.sqrt(Math.max(0, ageGyr - COSMIC_START) / (COSMIC_END - COSMIC_START)),
  on: (fraction, seconds) => LIGHT.fraction(LIGHT.at(fraction) + seconds * LIGHT_PACE),
};

const paceOf = ({ cosmos }: ViewState): Pace => (followsLight(cosmos) ? LIGHT : UNIVERSE);

interface MapClock {
  readonly play: () => void;
  readonly stop: () => void;
  /** The slider put at a step of its axis. */
  slide(value: number): void;
  /** The transport, where `state` has the clock. */
  show(state: ViewState, transport: Transport): void;
}

/** The clock played over the map itself: its playhead, and what moves it. */
export function mapClock(
  store: Pick<Store<ViewState>, 'get' | 'set'>,
  render: (state: ViewState) => void,
): MapClock {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Where the playhead is along the axis, finer than the address keeps the age.
  let head = 0;
  let playing = false;
  const loop = animationLoop((seconds) => {
    const pace = paceOf(store.get());
    head = Math.min(1, pace.on(head, seconds));
    setAge(store, pace.at(head));
    if (head >= 1) stop();
  }, 0.04);
  function stop(): void {
    if (!playing) return;
    playing = false;
    loop.stop();
    render(store.get());
  }
  function play(): void {
    const pace = paceOf(store.get());
    head = pace.fraction(ageOf(store.get()));
    if (motion.matches) {
      // No motion: each press goes to the next mark.
      const current = cosmicMarkAt(ageOf(store.get()));
      const next = COSMIC_MARKS[COSMIC_MARKS.indexOf(current) + 1];
      setAge(store, (next ?? COSMIC_MARKS[0])?.ageGyr ?? COSMIC_END);
      return;
    }
    if (head >= 1) head = 0;
    playing = true;
    setAge(store, pace.at(head));
    loop.start();
  }
  function slide(value: number) {
    stop();
    head = value / STEPS;
    setAge(store, paceOf(store.get()).at(head));
  }
  function show(state: ViewState, transport: Transport) {
    if (!playing) head = paceOf(state).fraction(ageOf(state));
    transport.render(playing, Math.round(head * STEPS));
  }
  return { play, stop, slide, show };
}
