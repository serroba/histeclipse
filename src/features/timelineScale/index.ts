/**
 * The time follows the view's scale (#1916): the date and Earth's timeline beside a body, the
 * date alone out in the Solar System while something there moves with it, and among the
 * galaxies the universe's age in the header in place of the date. Rules in
 * `state/timelineShape.ts`; this marks the panel and the header, and stops a playing time that
 * goes out of sight, as nothing on screen could pause it then.
 */

import { BODY_RADIUS } from '../../globe/bodyRadius';
import { TODAY } from '../../astro/expansion';
import { scaleOf } from '../../state/viewScale';
import { awayFromEarth, type ViewState } from '../../state/viewState';
import { timelineShape } from '../../state/timelineShape';
import type { Scale } from '../../astro/distanceScale';
import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import './timelineScale.css';

export interface TimelineScale {
  /** Mark the panel for `state`: the body in focus, away from Earth or not, and its shape. */
  render(state: ViewState): void;
}

/** The universe's age, as the header gives it among the galaxies. */
function cosmicAge(): HTMLElement {
  const age = `${TODAY.toFixed(1)} billion years`;
  const note = citedParagraph(
    'The age of the universe, as measured by the [Planck](planck2018Cosmology) satellite.',
  );
  note.className = 'hud-cosmic-note';
  return element(
    'div',
    { class: 'hud-cosmic' },
    element('p', { class: 'hud-cosmic-age' }, element('strong', {}, age), ' since the Big Bang'),
    note,
  );
}

/**
 * Shape `panel` and the header `hud` by the scale of each state rendered; `stop` stops the
 * years playing.
 */
export function mountTimelineScale(
  panel: HTMLElement,
  hud: HTMLElement,
  stop: () => void,
): TimelineScale {
  hud.querySelector('.hud-when')?.after(cosmicAge());
  let scale: Scale | null = null;
  return {
    render(state) {
      // Away from Earth (or at Earthrise, #1465), Earth's own bits rest; the Moon keeps the
      // year's eclipses, Earth's other timelines resting there too (#329).
      panel.dataset['away'] = String(awayFromEarth(state) || state.view === 'earthrise');
      panel.dataset['body'] = state.focus;
      scale = scaleOf(state, BODY_RADIUS[state.focus], scale);
      const shape = timelineShape(scale, state.layers, state.selection !== null);
      if (shape === 'none' || shape === 'cosmic') stop();
      panel.dataset['shape'] = shape;
      hud.dataset['shape'] = shape;
    },
  };
}
