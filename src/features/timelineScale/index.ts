/**
 * The time panel follows the view's scale (#1916): Earth's spans and chapters rest out in the
 * Solar System, and among the galaxies the panel folds to a chip with the moment, whose button
 * brings it back. Only the panel's look changes: the time, its link and any playback go on.
 */

import { BODY_RADIUS } from '../../globe/bodyRadius';
import { scaleOf } from '../../state/viewScale';
import { awayFromEarth, type ViewState } from '../../state/viewState';
import { timelineShape, type TimelineShape } from '../../state/timelineShape';
import type { Scale } from '../../astro/distanceScale';
import { formatDate } from '../../time/format';
import { element } from '../../ui/dom';
import './timelineScale.css';

export interface TimelineScale {
  /** Mark the panel for `state`: the body in focus, away from Earth or not, and its shape. */
  render(state: ViewState): void;
}

/** Shape `panel` by the scale of each state rendered; the chip joins it, shown when folded. */
export function mountTimelineScale(panel: HTMLElement): TimelineScale {
  const moment = element('span', { class: 'timeline-chip-date' });
  const open = element(
    'button',
    { type: 'button', class: 'timeline-chip-open', 'aria-label': 'Show the time bar' },
    'Time bar',
  );
  const chip = element(
    'div',
    { class: 'timeline-chip', role: 'group', 'aria-label': 'Time' },
    moment,
    open,
  );
  let scale: Scale | null = null;
  // Unfolded by the reader among the galaxies: kept until the view comes back in.
  let unfolded = false;
  const shape = (): TimelineShape => {
    const next = timelineShape(scale ?? 'surface', unfolded);
    panel.dataset['shape'] = next;
    return next;
  };
  open.addEventListener('click', () => {
    unfolded = true;
    shape();
    panel.querySelector<HTMLElement>('.time-scale-chip, input, button:not([hidden])')?.focus();
  });
  panel.append(chip);
  return {
    render(state) {
      // Away from Earth (or at Earthrise, #1465), Earth's own bits rest; the Moon keeps the
      // year's eclipses, Earth's other timelines resting there too (#329).
      panel.dataset['away'] = String(awayFromEarth(state) || state.view === 'earthrise');
      panel.dataset['body'] = state.focus;
      scale = scaleOf(state, BODY_RADIUS[state.focus], scale);
      if (scale !== 'galaxy') unfolded = false;
      moment.textContent = formatDate(state.time);
      shape();
    },
  };
}
