/** Jump to night or day at the observer, keeping the date on the UT clock. */
import { subsolarPoint } from '../../astro/sun';
import { altitude } from '../../eclipses/visibility';
import { momentJulianDay, type ViewState } from '../../state/viewState';
import { formatTimeOfDay } from '../../time/format';
import { element } from '../../ui/dom';
import { uiIcon } from '../../ui/icons';
import { observerOf } from '../moment';
import type { PartContext } from '../part';

export interface SkyTimeContext extends Pick<PartContext, 'store' | 'deltaT'> {
  stop(): void;
  step(): void;
}

const DAY = 1440;
const HALF_DAY = DAY / 2;

/** A historical investigation runs its own observation clock. */
export function offersSkyTimes(state: ViewState): boolean {
  return state.mode === 'sky' && state.ma === null && state.investigation === null;
}

function choice(icon: 'sky' | 'daylight', go: (minute: number) => void) {
  const label = element('span');
  const clock = element('small');
  const button = element(
    'button',
    { type: 'button', class: 'time-entry-go' },
    uiIcon(icon, 24),
    element('span', {}, label, ' ', clock),
  );
  let minute = 0;
  button.addEventListener('click', () => {
    go(minute);
  });
  return {
    button,
    show(state: ViewState, name: string, minuteOfDay: number) {
      minute = minuteOfDay;
      label.textContent = name;
      clock.textContent = formatTimeOfDay({ date: state.time.date, minuteOfDay });
    },
  };
}

export function skyTimes(
  context: SkyTimeContext,
  close: () => void,
): {
  root: HTMLElement;
  render(): HTMLButtonElement | null;
} {
  const { store } = context;
  function go(minuteOfDay: number) {
    close();
    context.stop();
    context.step();
    store.set((state) => ({
      ...state,
      time: { ...state.time, minuteOfDay },
      selection: null,
    }));
  }
  const night = choice('sky', go);
  const day = choice('daylight', go);
  const root = element('div', { class: 'sky-times', hidden: '' }, night.button, day.button);
  return {
    root,
    render() {
      const state = store.get();
      root.hidden = !offersSkyTimes(state);
      if (root.hidden) return null;
      const place = observerOf(state);
      // From the Sun's longitude at 12 UT, allow four minutes per degree to
      // local solar noon. Wrap both choices within the displayed calendar day.
      const sunAt = (minuteOfDay: number) => {
        const ut = momentJulianDay({ date: state.time.date, minuteOfDay });
        return subsolarPoint(ut, context.deltaT().terrestrialTime(ut));
      };
      const minutes = Math.round((sunAt(HALF_DAY).longitude - place.longitude) * 4);
      const noon = (HALF_DAY + minutes + DAY) % DAY;
      const midnight = (noon + HALF_DAY) % DAY;
      // At high latitudes the Sun can stay above or below the horizon all day.
      const low = altitude(sunAt(midnight), place);
      const high = altitude(sunAt(noon), place);
      night.show(state, low >= 0 ? 'Midnight sun' : low > -18 ? 'Twilight' : 'Night sky', midnight);
      day.show(state, high <= 0 ? 'Polar night' : 'Daylight', noon);
      return night.button;
    },
  };
}
