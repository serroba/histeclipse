/**
 * The time follows the view's scale (#1916): the date and Earth's timeline beside a body, the
 * date alone out in the Solar System while something there moves with it, and among the
 * galaxies the universe's age, in the header and on its own clock (#1950) in place of Earth's.
 * Rules in `state/timelineShape.ts`; this marks the panel and the header, and stops a playing
 * time that goes out of sight, as nothing on screen could pause it then.
 */

import { BODY_RADIUS } from '../../globe/bodyRadius';
import { isGalaxyView } from '../../state/slices/display';
import type { Store } from '../../state/store';
import { scaleOf } from '../../state/viewScale';
import { awayFromEarth, type ViewState, type GlobeCamera } from '../../state/viewState';
import { timelineShape } from '../../state/timelineShape';
import type { Scale } from '../../astro/distanceScale';
import { citedParagraph } from '../../ui/citedText';
import { atMilkyWayOrBeyond } from '../../ui/railScale';
import { element } from '../../ui/dom';
import { AGE_TAIL, keepAgeFitted } from './ageFit';
import { clockWords, mountCosmicClock } from './cosmicClock';
import './timelineScale.css';

export interface TimelineScale {
  /** Mark the panel for `state`: the body in focus, away from Earth or not, and its shape. */
  render(state: ViewState): void;
}

/** The universe's age, as the header gives it among the galaxies, and its line to write it. */
function cosmicAge(): { root: HTMLElement; age: HTMLElement } {
  const age = element('strong');
  const note = citedParagraph(
    'The age of the universe, as measured by the [Planck](planck2018Cosmology) satellite.',
  );
  note.className = 'hud-cosmic-note';
  const line = element('p', { class: 'hud-cosmic-age' }, age, AGE_TAIL);
  keepAgeFitted(line);
  return { root: element('div', { class: 'hud-cosmic' }, line, note), age };
}

/**
 * Shape `panel` and the header `hud` by the scale of each state rendered; `stop` stops the
 * years playing; the universe's clock keeps its age in `store`.
 */
export function mountTimelineScale(
  panel: HTMLElement,
  hud: HTMLElement,
  stop: () => void,
  store: Pick<Store<ViewState>, 'get' | 'set'>,
  globe?: { setCamera(camera: GlobeCamera, mode: 'instant'): void },
): TimelineScale {
  const header = cosmicAge();
  hud.querySelector('.hud-when')?.after(header.root);
  const clock = mountCosmicClock(store, (camera) => {
    globe?.setCamera(camera, 'instant');
  });
  panel.append(clock.root);
  let scale: Scale | null = null;
  return {
    render(state) {
      // Away from Earth (or at Earthrise, #1465), Earth's own bits rest; the Moon keeps the
      // year's eclipses, Earth's other timelines resting there too (#329).
      panel.dataset['away'] = String(awayFromEarth(state) || state.view === 'earthrise');
      panel.dataset['body'] = state.focus;
      // Fold the controls as soon as a link picks the event, before its catalogue arrives.
      panel.toggleAttribute(
        'data-eclipse',
        state.mode === 'globe' && state.ma === null && state.selection !== null,
      );
      scale = scaleOf(state, BODY_RADIUS[state.focus], scale);
      const shape = timelineShape(scale, state.layers, state.selection !== null);
      if (shape === 'none' || shape === 'cosmic') stop();
      // The galaxy scale starts inside the Milky Way.
      const inside = shape === 'cosmic' && !atMilkyWayOrBeyond(state.focus, state.camera.distance);
      const visibleShape = inside ? 'none' : shape;
      hud.dataset['shape'] = visibleShape;
      panel.dataset['shape'] = visibleShape;
      if (visibleShape === 'cosmic') {
        header.age.textContent = clockWords(state);
        clock.render(state);
        return;
      }
      clock.stop();
      if (inside) return;
      // Back in among the stars the universe is today's again, unless Cosmic expansion, which
      // keeps an age of its own, is open on one of its landmarks.
      const ownAge = state.cosmos !== null && !isGalaxyView(state.cosmos);
      if ((state.ageGyr !== null || state.epoch !== null) && !ownAge)
        queueMicrotask(() => {
          store.set((now) => ({ ...now, ageGyr: null, epoch: null }));
        });
    },
  };
}
