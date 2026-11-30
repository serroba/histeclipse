/** Which body's cycle the bar's time follows (#447), worked out from the view alone. */

import { isDwarfPlanet } from '../../astro/dwarfPlanets';
import type { AnyPlanet } from '../../astro/planets';
import { isMoonBody, moonPlanet } from '../../globe/moonLook';
import { awayFromEarth, spacecraftPlays, type ViewState } from '../../state/viewState';

/**
 * The body whose cycle the bar shows: a planet or the Sun, in the years, no eclipse open, and
 * the spacecraft off (their launches run the time then, #702); at Earthrise, the Moon's month,
 * Earth rising and setting over it (#1465).
 */
export function cycleBody(state: ViewState): AnyPlanet | 'sun' | 'moon' | null {
  const { focus } = state;
  if (state.selection !== null || spacecraftPlays(state)) return null;
  // Earthrise is offered with Earth in focus too.
  if (state.view === 'earthrise' && state.mode === 'globe' && state.ma === null) return 'moon';
  if (!awayFromEarth(state)) return null;
  // A planet's moon goes by its planet's cycle; Pluto and Charon have none worked out (#1329).
  if (isDwarfPlanet(focus)) return null;
  if (isMoonBody(focus)) {
    const primary = moonPlanet(focus);
    return isDwarfPlanet(primary) ? null : primary;
  }
  return focus === 'earth' || focus === 'moon' ? null : focus;
}
