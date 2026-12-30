/**
 * The ruler every view in space is zoomed by (`ui/viewRuler.ts`), beside a planetary system: its
 * star at the top, then its planets, out to where the view came from. Most planets have no
 * measured size: there it says so, never a distance.
 */

import { distanceMeaning, evenTrack } from '../../ui/railScale';
import { markTerm } from '../../ui/terms';
import { viewRuler } from '../../ui/viewRuler';
import type { Sight } from './sight';

export interface SystemRuler {
  readonly node: HTMLElement;
  /** Something else is looked at, or from a window of another shape. */
  measure(sight: Sight): void;
  /** Say how far away the camera is. */
  say(distance: number): void;
}

function part(node: HTMLElement, selector: string): HTMLElement {
  const found = node.querySelector<HTMLElement>(selector);
  if (found === null) throw new Error(`No ${selector} on the ruler`);
  return found;
}

export function systemRuler(
  field: HTMLElement,
  go: (distance: number, transition: 'glide' | 'instant') => void,
): SystemRuler {
  const nothing = { scale: evenTrack(1, 2, []), kilometres: () => 0, from: '' };
  const ruler = viewRuler(nothing, field, go);
  const reading = part(ruler.node, '.zoom-reading');
  const slider = part(ruler.node, '.zoom-slider');
  let sight: Sight | undefined;
  let said = NaN;
  return {
    node: ruler.node,
    measure(next) {
      sight = next;
      said = NaN;
      ruler.measure(next.view);
    },
    say(distance) {
      if (sight === undefined || distance === said) return;
      said = distance;
      ruler.say(distance);
      const wide = (sight.lightYears?.(distance) ?? 0) > 0;
      const unknown = wide ? undefined : sight.unknown;
      const note = wide
        ? 'Camera distance from the selected star. Stellar positions use Hipparcos at J2000. The star and its system are enlarged.'
        : sight.note;
      if (unknown !== undefined) {
        reading.textContent = unknown;
        slider.setAttribute('aria-valuetext', unknown);
      }
      const unit =
        unknown === undefined ? distanceMeaning(slider.getAttribute('aria-valuetext') ?? '') : null;
      markTerm(reading, unit === null ? note : `${note} ${unit}`);
    },
  };
}
