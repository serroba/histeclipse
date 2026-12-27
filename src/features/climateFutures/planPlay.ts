/**
 * London's plan followed one step at a time on the estuary (#2395). Play goes to the estuary
 * and to the first step still to come; a step moves the bar's year; Leave puts back the year
 * and the view from before Play. Going there and coming away are steps in the browser's
 * history, so its Back leaves too (`urlSync.ts`); the steps between are not.
 */

import { atYearAhead } from '../../state/yearsAhead';
import { DEFAULT_CAMERA, type GlobeCamera, type ViewState } from '../../state/viewState';
import { LAST_YEAR } from '../../time/present';
import type { FeatureContext } from '../feature';
import { MIDDLE } from './overThames';
import { STEPS } from './thamesModel';
import { wholeThames } from './thamesRisk';

/** What the panel asks while the plan is followed, and to follow it. */
export interface PlanAsks {
  /** Go to the estuary, at the first step still to come. */
  readonly play: () => void;
  /** Go to a step: the bar goes to its year. */
  readonly to: (step: number) => void;
  /** Back to the year and the view from before Play. */
  readonly leave: () => void;
  /** Stop following the steps and stay on the estuary, where the whole plan is read. */
  readonly stay: () => void;
}

/** The first step still to come in a year; the last one, once all are due. */
export function firstToCome(year: number): number {
  const next = STEPS.findIndex((step) => step.year > year);
  return next === -1 ? STEPS.length - 1 : next;
}

/** The year the bar stands at for a step: its own, or the bar's last for one past its end. */
export function barYear(step: number): number {
  return Math.min(STEPS[step]?.year ?? LAST_YEAR, LAST_YEAR);
}

/** The view at a step of the plan. */
export function atStep(state: ViewState, step: number): ViewState {
  return { ...atYearAhead(state, barYear(step)), planStep: step };
}

/** What Play left, to put back. */
type Before = Pick<ViewState, 'time' | 'yearsWindow' | 'camera'>;

/** The view away from the plan: as it was before Play, where that is known. */
export function away(state: ViewState, before: Before | null): ViewState {
  if (before === null) return { ...state, planStep: null };
  return { ...state, planStep: null, time: before.time, yearsWindow: before.yearsWindow };
}

/** The whole Earth over London: where a link that opened on a step is left for. */
const FROM_AFAR: GlobeCamera = { target: MIDDLE, distance: DEFAULT_CAMERA.distance };

export function planPlay(
  context: Pick<FeatureContext<'camera'>, 'change' | 'camera'>,
  /** Fly to the estuary. */
  go: (camera: GlobeCamera) => void,
  /** Whether the view is wider than it is tall: the areas are seen from nearer. */
  wide: () => boolean = () => window.innerWidth > window.innerHeight,
): PlanAsks {
  // None for a link that opened on a step, or once Leave has put it back.
  let before: Before | null = null;
  return {
    play() {
      context.change((state) => {
        before = { time: state.time, yearsWindow: state.yearsWindow, camera: state.camera };
        return atStep(state, firstToCome(state.time.date.year));
      });
      go(wholeThames(wide()));
    },
    to(step) {
      context.change((state) => atStep(state, step));
    },
    leave() {
      const from = before;
      before = null;
      context.change((state) => away(state, from));
      context.camera.setCamera(from?.camera ?? FROM_AFAR);
    },
    stay() {
      before = null;
      context.change((state) => away(state, null));
    },
  };
}
