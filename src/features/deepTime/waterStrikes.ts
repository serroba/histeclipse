/**
 * The delivered water, drawn (#1142): while deep time plays through Earth's first 160 million
 * years with "Delivered by icy asteroids and comets" picked, each invented icy impactor strikes
 * as the time passes it, on the side of the globe in view, a few at most in a frame, and never
 * for a reader who asks for less motion.
 */

import { waterStrikesPassed } from '../../deepTime/sketch';
import { inView, strikeSpec } from '../../deepTime/waterStrike';
import type { ImpactSpec } from '../../globe/impactAnimation';
import type { ViewState } from '../../state/viewState';

/** At most this many in a frame: a fast pace passes many at once. */
const PER_FRAME = 3;
export interface WaterStrikes {
  /** The moment shown, `ma` (null outside deep time), and whether time is playing. */
  show(state: ViewState, ma: number | null, playing: boolean): void;
}

export function createWaterStrikes(
  play: (spec: ImpactSpec) => void,
  lessMotion: boolean,
): WaterStrikes {
  // The moment of the frame before, while playing: the strikes between it and now are passed.
  let from: number | null = null;
  return {
    show(state, ma, playing) {
      const before = from;
      from = playing ? ma : null;
      if (before === null || ma === null || !playing || lessMotion) return;
      if (state.water !== 'delivered' || state.focus !== 'earth') return;
      const passed = waterStrikesPassed(before, ma).filter((strike) =>
        inView(strike, state.camera.target),
      );
      for (const strike of passed.slice(-PER_FRAME)) play(strikeSpec(strike));
    },
  };
}
