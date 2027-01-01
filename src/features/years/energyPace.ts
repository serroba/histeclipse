import { evidenceYears } from '../../data/societyPlaces';
import type { ViewState } from '../../state/viewState';
import type { YearsWindow } from '../../state/yearsWindow';
import { SPEED_LEVELS, type PlaySpeed } from '../../time/playSpeeds';

// Only take over the cadence when there isn't another record (e.g. monthly ENSO)
// sharing the clock. Use the window, so speed stays steady across coverage breaks.
function cadence(rate: number, observations = false) {
  const speeds: PlaySpeed[] = SPEED_LEVELS.map((level) => {
    const speed = level === 'slow' ? rate / 2 : level === 'fast' ? rate * 2 : rate;
    return {
      level,
      yearsPerSecond: speed,
      label:
        observations && speed === 1
          ? '1 stop/s'
          : String(speed) + (observations ? ' stops/s' : ' yr/s'),
    };
  });
  return { speeds, observations };
}
const annual = cadence(1);
const supply = cadence(2);
const industrial = cadence(4);
const sparse = cadence(1, true);

export function energyPace(
  state: ViewState,
  window: YearsWindow,
): ReturnType<typeof cadence> | null {
  if (
    !state.layers.has('energy') ||
    [...state.layers].some((l) => l !== 'energy' && l !== 'empires')
  )
    return null;
  if (state.energyView === 'societies') {
    if (window.last <= 1800 && window.first < 1800) {
      return evidenceYears.some((y) => y >= window.first && y <= window.last) ? sparse : null;
    }
    if (window.first >= 1800 && window.last <= 1969) return industrial;
  }
  if (window.last - window.first > 250) return null;
  return state.energyView === 'planet' || state.energyView === 'world' ? supply : annual;
}
