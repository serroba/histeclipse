/**
 * A lunar eclipse seen from the Moon (#1466): on a lunar eclipse's card, a way to the Earthrise
 * view at greatest eclipse, where Earth stands before the Sun ringed red by every sunrise and
 * sunset on it at once, and the ground is lit by that light alone.
 *
 * In a total eclipse the whole Moon is in Earth's umbra, so anywhere on it sees totality. The
 * view stands in Mare Smythii when Earth is up there; when the Moon's nodding has set it there,
 * the view is from lunar orbit, where Earth is always on the horizon. The eclipse stays open, so
 * its player runs the time through the partial phases.
 */

import type { MoonEphemeris } from '../../astro/moon';
import { earthHeight } from '../../astro/moonMonth';
import { MOON_RADIUS_KM, EYE_METRES, MOON_SITES } from '../../globe/moonSites';
import type { MoonStand } from '../../state/slices/display';
import type { Moment, ViewState } from '../../state/viewState';
import { element } from '../../ui/dom';

/** How high Earth's centre must stand over the level for the view to stand on the ground, degrees. */
const UP_ENOUGH = 1.5;

/** Where to see the eclipse from at `jdTT`: Mare Smythii if Earth is up there, else lunar orbit. */
export function eclipseStand(moon: MoonEphemeris | null, jdTT: number): MoonStand {
  if (moon === null) return 'orbit';
  const site = MOON_SITES.smythii;
  const radiusKm = MOON_RADIUS_KM + (site.groundMetres + EYE_METRES) / 1000;
  const height = earthHeight(moon, { ...site, radiusKm }, jdTT);
  return height !== null && height >= UP_ENOUGH ? 'smythii' : 'orbit';
}

/** The view of the eclipse from the Moon: Earthrise at `time`, from `stand`, the eclipse kept. */
export function seenFromTheMoon(state: ViewState, time: Moment, stand: MoonStand): ViewState {
  return { ...state, mode: 'globe', view: 'earthrise', focus: 'moon', time, stand, ma: null };
}

/** The card's button; `go` takes the view there. */
export function fromTheMoonButton(go: () => void): HTMLButtonElement {
  const button = element(
    'button',
    { type: 'button', class: 'eclipse-from-moon', 'data-testid': 'eclipse-from-moon' },
    'See it from the Moon',
  );
  button.addEventListener('click', go);
  return button;
}
