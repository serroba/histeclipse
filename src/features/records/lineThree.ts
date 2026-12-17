import {
  altitudeOf,
  type Body,
  offsetBetween,
  sunriseOn,
  sunsetOn,
  type TabletSky,
} from '../../tablets/tabletSky';
import { julianDayNumber, type JulianDay } from '../../time/julianDay';
import { element } from '../../ui/dom';

export interface TimeSample {
  readonly moment: JulianDay;
  readonly description: string;
}

function elapsed(minutes: number): string {
  if (minutes === 0) return 'Sunset';
  const n = Math.abs(minutes);
  return `${String(Math.floor(n / 60))} h ${String(n % 60)} min ${minutes < 0 ? 'before' : 'after'} sunset`;
}

function axis(value: number, positive: string, negative: string): string {
  return `${Math.abs(value).toFixed(2)}° ${value < 0 ? negative : positive}`;
}

// Note 21 specifies a longitude difference as well as a latitude difference.
// Find the longitude alone, independently of the app's cubit and fit threshold.
export const NOTE_21_WEST = -(2 + 4 / 60);
const START_MINUTES = -480;

export function longitudeMinute(
  sky: TabletSky,
  star: Body,
  sunset: JulianDay,
  endMinutes: number,
): number | null {
  const longitude = (minute: number) =>
    offsetBetween(sky, 'moon', star, julianDayNumber(sunset + minute / 1440)).along;
  // The Moon moves east past the star. A wrap from +180 to −180 is not a crossing.
  let low = START_MINUTES;
  let high = endMinutes;
  if (longitude(low) > NOTE_21_WEST || longitude(high) < NOTE_21_WEST) return null;
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2);
    if (longitude(mid) < NOTE_21_WEST) low = mid;
    else high = mid;
  }
  return Math.abs(longitude(low) - NOTE_21_WEST) < Math.abs(longitude(high) - NOTE_21_WEST)
    ? low
    : high;
}

function sampleAt(sky: TabletSky, star: Body, minutes: number, start: JulianDay): TimeSample {
  const moment = julianDayNumber(start + minutes / 1440);
  const { along, across } = offsetBetween(sky, 'moon', star, moment);
  const alt = (body: Body) => altitudeOf(sky, body, moment).toFixed(1) + '°';
  const description = `${elapsed(minutes)} · Moon ${axis(along, 'east', 'west')}, ${axis(across, 'north', 'south')} of β Virginis. Altitudes · Moon ${alt('moon')}, β Virginis ${alt(star)}, Sun ${alt('sun')}.`;
  return { moment, description };
}
function crossingText(
  minute: number | null,
  jump: (label: string, minutes: number) => HTMLButtonElement,
): HTMLElement {
  const finding = element('p');
  if (minute === null) {
    finding.textContent = 'The Moon does not reach 2°04′ west in this interval.';
  } else {
    finding.append(
      jump('Find 2°04′ west', minute),
      ' ',
      elapsed(minute),
      ' (nearest minute). Check the latitude and horizon too.',
    );
  }
  return finding;
}

/** Explore other times without replacing the baseline verdict or counting an extra observation. */
export function lineThree(
  sky: TabletSky,
  date: number,
  star: Body,
  visit: (sample: TimeSample) => void,
): HTMLElement {
  const sunset = sunsetOn(sky, date);
  const sunrise = sunriseOn(sky, date + 1);
  const panel = element(
    'details',
    { class: 'tablet-notes tablet-time' },
    element('summary', {}, 'When was the Moon west of β Virginis?'),
  );
  if (sunset === null || sunrise === null)
    return element('p', {}, 'Sunset or sunrise unavailable.');
  const slider = element('input', {
    type: 'range',
    min: String(START_MINUTES),
    max: String(Math.floor((sunrise - sunset) * 1440)),
    value: '90',
    'aria-label': 'Minutes from sunset',
  });
  const result = element('output', { 'aria-live': 'polite' });
  const visitButton = element(
    'button',
    { type: 'button', class: 'tablet-preset' },
    'View this sky',
  );
  const selected = () => sampleAt(sky, star, slider.valueAsNumber, sunset);
  function update(): void {
    slider.setAttribute('aria-valuetext', elapsed(slider.valueAsNumber));
    result.textContent = selected().description;
  }
  slider.addEventListener('input', update);
  visitButton.addEventListener('click', () => {
    visit(selected());
  });
  const jump = (label: string, minutes: number) => {
    const button = element('button', { type: 'button', class: 'tablet-preset' }, label);
    button.addEventListener('click', () => {
      slider.value = String(minutes);
      update();
    });
    return button;
  };
  panel.append(
    element(
      'p',
      {},
      'Note 21 reports 2°04′ west and 0° north or south for night 9 in 588 BCE. Compare both ecliptic coordinates from Babylon. Negative altitudes are below the geometric horizon.',
    ),
    element(
      'p',
      {},
      'Explore from eight hours before sunset through sunrise. Daylight is included for comparison. The score keeps the original 90-minute setting.',
    ),
    slider,
    result,
    element(
      'div',
      { class: 'tablet-presets' },
      jump('Sunset', 0),
      jump('+90 min', 90),
      visitButton,
    ),
  );
  panel.addEventListener(
    'toggle',
    () => {
      if (!panel.open) return;
      const minute = longitudeMinute(sky, star, sunset, Number(slider.max));
      panel.insertBefore(crossingText(minute, jump), slider);
      update();
    },
    { once: true },
  );
  return panel;
}
