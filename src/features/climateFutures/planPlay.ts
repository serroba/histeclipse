/**
 * London's plan followed one step at a time on the estuary (#2395). Play goes to the estuary
 * and to the first step still to come; a step moves the bar's year; Leave puts back the year
 * and the view from before Play. Going there and coming away are steps in the browser's
 * history, so its Back leaves too (`urlSync.ts`); the steps between are not.
 *
 * The bar and the plan tell one time (#2397). Play shows the years ahead alone on the bar, so
 * that the plan's dates have room on its track; and a year the bar is moved to, by a drag or by
 * the years playing, is told as the last step due by it.
 */

import { atStep, stepDue } from '../../state/londonPlan';
import { DEFAULT_CAMERA, type GlobeCamera, type ViewState } from '../../state/viewState';
import type { YearsWindow } from '../../state/yearsWindow';
import { LAST_YEAR, PRESENT_YEAR } from '../../time/present';
import type { FeatureContext, FeatureCore } from '../feature';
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

/** The years the bar shows while the plan plays: from today to its end, the plan's own stretch. */
export const PLAN_YEARS: YearsWindow = { first: PRESENT_YEAR, last: LAST_YEAR };

/**
 * The step follows the bar's year (#2397). `seen` is told each view as it is shown: where the
 * year moved under a step that stayed, the plan goes to the last step due by the year. A step
 * taken (Next, a stop on the bar, a link) moves the year itself, and is left as it is.
 */
export function planFollows(
  context: Pick<FeatureCore, 'change'>,
  later: (run: () => void) => void = queueMicrotask,
): { seen(state: Pick<ViewState, 'planStep' | 'time'>): void } {
  let last: { readonly step: number | null; readonly year: number } | null = null;
  return {
    seen(state) {
      const now = { step: state.planStep, year: state.time.date.year };
      const moved = last?.step === now.step && last.year !== now.year;
      last = now;
      if (!moved || now.step === null || stepDue(now.year) === now.step) return;
      // Once every listener has this view: a change made inside it would reach later ones first.
      later(() => {
        context.change((current) =>
          current.planStep === null
            ? current
            : { ...current, planStep: stepDue(current.time.date.year) },
        );
      });
    },
  };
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
        const first = atStep(state, firstToCome(state.time.date.year));
        return { ...first, yearsWindow: PLAN_YEARS };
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
      context.change((state) => ({ ...away(state, null), climateTopic: 'stories' }));
    },
  };
}
