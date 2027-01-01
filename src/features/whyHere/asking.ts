/**
 * Asking "Why here?" (#474): while on, a tap on the globe opens what each layer has there. The
 * asking is kept here, not in the view, so a link never opens with it on.
 */

import type { Store } from '../../state/store';
import { atPlanetScale, layerTurned, type ViewState } from '../../state/viewState';
import type { RelatedStep } from '../../ui/markerCard';
import { energyAtPlace, energyQuestion } from '../energyPlace';
import { placeQuestions, type NextView } from './questions';
import type { ZoomRail } from '../../ui/zoomRail';

/** Where "Why here?" is offered: on Earth's globe, in the years. */
export function hereOffered(state: ViewState): boolean {
  return (
    state.mode === 'globe' && state.focus === 'earth' && state.ma === null && !atPlanetScale(state)
  );
}

/** The sheet open once the asking is turned on or off: "Here" with it, and shut without it. */
export function whyAsked(asking: boolean, why: ViewState['why']): ViewState['why'] {
  if (asking) return 'here';
  return why === 'here' ? null : why;
}

/** Avoid leaving a specialist view or detaching a camera without the reader asking. */
export function canExploreHere(state: ViewState): boolean {
  return (
    hereOffered(state) &&
    state.location !== null &&
    state.view === 'free' &&
    !state.investigation &&
    !state.on &&
    !state.interior &&
    state.planStep === null
  );
}

export interface AskingContext {
  stop(): void;
  readonly sync: { step(): void };
  scenes(): { choose(view: 'sky'): void; enter(ma: number, scale: 'ice'): void };
  readonly store: Pick<Store<ViewState>, 'get' | 'set'>;
  readonly zoomRail: Pick<ZoomRail, 'setWhyHere'>;
  /** The page, marked while asking so the globe's cursor says so. */
  readonly root: { readonly classList: Pick<DOMTokenList, 'toggle'> };
}

export interface Asking {
  /** Whether a tap on the globe asks. */
  readonly on: () => boolean;
  /** The zoom rail's button: ask, or stop asking. */
  readonly toggle: () => void;
  readonly related: () => RelatedStep[];
  /** The sheet changed by hand: closing it stops the asking too. */
  readonly request: (why: ViewState['why']) => void;
  readonly render: (state: ViewState) => void;
}

export function createAsking(context: AskingContext): Asking {
  const { store } = context;
  let asking = false;
  function request(why: ViewState['why']): void {
    asking &&= why !== null;
    store.set((state) => ({ ...state, why }));
  }
  function go(to: NextView): void {
    const state = store.get();
    if (!canExploreHere(state) || state.why !== 'here') return;
    context.stop();
    if (to === 'sky' || to === 'ice') {
      // Close on the new history entry so Back reopens the evidence at the pin.
      context.sync.step();
      request(null);
      if (to === 'sky') context.scenes().choose('sky');
      else context.scenes().enter(0.021, 'ice');
    } else store.set((current) => layerTurned(current, to, true));
  }
  return {
    on: () => asking && hereOffered(store.get()),
    toggle: () => {
      asking = !asking;
      store.set((state) => ({ ...state, why: whyAsked(asking, state.why) }));
    },
    request,
    related() {
      const state = store.get();
      if (!canExploreHere(state)) return [];
      const questions = placeQuestions(state, go);
      const energy = energyQuestion(state);
      if (energy)
        questions.push({
          label: energy.label,
          explain: energy.explain,
          run() {
            const current = store.get();
            if (!canExploreHere(current) || current.why !== 'here') return;
            context.stop();
            context.sync.step();
            asking = false;
            store.set(energyAtPlace(current, energy.year));
          },
        });
      return questions;
    },
    render: (state) => {
      const offered = hereOffered(state);
      context.zoomRail.setWhyHere(offered, asking && offered);
      context.root.classList.toggle('is-asking-here', asking && offered);
    },
  };
}
