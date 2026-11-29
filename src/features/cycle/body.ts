/** Which body's cycle the bar's time follows (#447), worked out from the view alone. */

import type { AnyPlanet } from '../../astro/planets';
import { isMoonBody, moonPlanet } from '../../globe/moonLook';
import { awayFromEarth, spacecraftPlays, type ViewState } from '../../state/viewState';

/**
 * The body whose cycle the bar shows: a planet or the Sun, in the years, no eclipse open, and
 * the spacecraft off (their launches run the time then, #702).
 */
export function cycleBody(state: ViewState): AnyPlanet | 'sun' | null {
  const { focus } = state;
  if (!awayFromEarth(state) || state.selection !== null || spacecraftPlays(state)) return null;
  // A planet's moon goes by its planet's cycle; Pluto and Charon have none worked out.
  if (isMoonBody(focus)) {
    const primary = moonPlanet(focus);
    return primary === 'sun' || isMoonBody(primary) ? null : primary;
  }
  return focus === 'earth' || focus === 'moon' ? null : focus;
}
