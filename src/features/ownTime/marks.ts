/** The strike clock's marks under its slider (#1173), split from `strikeClock.ts`. */

import type { ClockScale } from '../../deepTime/clockScale';
import { element } from '../../ui/dom';

/** The marks under the slider, each where its moment is on it. */
export function marksView(scale: ClockScale): HTMLElement {
  return element(
    'ol',
    { class: 'strike-clock-marks', 'aria-hidden': 'true' },
    ...scale.marks.map(([seconds, label]) => {
      const mark = element('li', {}, label);
      mark.style.left = `${String((100 * scale.positionAt(seconds)) / scale.end)}%`;
      return mark;
    }),
  );
}
