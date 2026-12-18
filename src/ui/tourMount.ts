/**
 * Where and when the first visit's tour starts (#1556): on a bare visit, once the page has
 * loaded and drawn, unless the visitor has already set off on their own (#1593).
 */

import { CONTROLS, createTour, type Tour } from './tour';
import { TOUR_STOPS } from './tourStops';

/**
 * Put the tour on the page under `root`, its replay button in `line`, and start it on a first,
 * bare visit once the page has loaded and drawn: the rail and the bottom bar come in after the
 * page is laid out, and a stop measured before then would ring the wrong place, or be passed over.
 * A visitor who pressed something before then (Animals, a story) is left to it: the tour would
 * open over what they opened. It is not marked seen, so it waits for their next visit.
 */
export function mountTour(
  root: HTMLElement,
  line: HTMLElement,
  firstVisit: boolean,
  welcome: HTMLElement | null = null,
): Tour {
  const tour = createTour(root, undefined, TOUR_STOPS, welcome);
  // First on the page, so the first Tab reaches the bubble, not the rail (#1593).
  root.prepend(...tour.elements);
  line.append(tour.replay);
  const invitation = welcome?.querySelector('.welcome-tour');
  if (invitation) {
    invitation.addEventListener('click', () => {
      tour.start(true);
    });
    return tour;
  }
  let acted = false;
  const onPress = (event: Event): void => {
    if (event.target instanceof Element && event.target.closest(CONTROLS) !== null) acted = true;
  };
  document.addEventListener('click', onPress, true);
  const begin = (): void => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.removeEventListener('click', onPress, true);
        tour.startIfFirstVisit(firstVisit && !acted);
      });
    });
  };
  if (document.readyState === 'complete') begin();
  else window.addEventListener('load', begin, { once: true });
  return tour;
}
