import { longTermEarthFixedToJ2000 } from '../../astro/longTermPrecession';
import { apply, directionFromRaDec, type Matrix3, type Vector3 } from '../../astro/matrix';
import { moonToJ2000 } from '../../astro/moonOrientation';
import type { GeoPoint } from '../../core/geo';
import { momentAt } from '../../eclipses/describe';
import { MOON_RADIUS_KM, observerPosition, topocentric } from '../../sky/bodies';
import { horizonMatrix, horizontalOf } from '../../sky/horizon';
import { formatDate, formatTimeOfDay } from '../../time/format';
import { julianDayNumber } from '../../time/julianDay';
import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { elementAt } from '../../util/arrays';
import './lunarRanging.css';

const LIGHT_KM_S = 299_792.458;
const RAD = Math.PI / 180;

// ILRS station map and Apollo and Luna Reflectors. Degrees east for both worlds.
const stations = [
  { name: 'Apache Point', latitude: 32.78, longitude: -105.82 },
  { name: 'Haleakalā', latitude: 20.71, longitude: -156.26 },
  { name: 'Kunming', latitude: 25.03, longitude: 102.8 },
  { name: 'Matera', latitude: 40.65, longitude: 16.7 },
];

const targets = [
  { id: 'D00274', name: 'Apollo 11', latitude: 0.67, longitude: 23.47 },
  { id: 'D00348', name: 'Apollo 14', latitude: -3.64, longitude: -17.48 },
  { id: 'D00385', name: 'Apollo 15', latitude: 26.13, longitude: 3.63 },
  { id: 'D00342', name: 'Lunokhod 1', latitude: 38.32, longitude: -35.01 },
  { id: 'D00482', name: 'Lunokhod 2', latitude: 25.83, longitude: 30.92 },
];

interface Sky {
  readonly jdTT: number;
  /** Geocentric J2000 position in km, as used by the Moon in view. */
  readonly moon: Vector3;
}

function reflector(moon: Vector3, turn: Matrix3, site: GeoPoint): Vector3 {
  const direction = directionFromRaDec(site.longitude * RAD, site.latitude * RAD);
  const [x, y, z] = apply(turn, direction);
  return [moon[0] + x * MOON_RADIUS_KM, moon[1] + y * MOON_RADIUS_KM, moon[2] + z * MOON_RADIUS_KM];
}

function choice(label: string, places: readonly { name: string }[]) {
  return element(
    'select',
    { 'aria-label': label },
    ...places.map(({ name }) => element('option', {}, name)),
  );
}

function explanation() {
  return element(
    'details',
    { class: 'told-more' },
    element('summary', {}, 'How do we know?'),
    citedParagraph(
      'In October 2005, [Apache Point](apolloFirstRange) measured a round trip of about 2.52 seconds to Apollo 15. Light from repeated pulses clustered at the predicted return time, unlike random background light. That locates a [reflector](ilrsReflectors). Robots can deliver them too, as both Soviet Lunokhod rovers did.',
    ),
    citedParagraph(
      'Distance = [light speed](bipmMetre) × round-trip time ÷ 2. We use 299,792.458 km/s and round the result to 10 km.',
    ),
    citedParagraph(
      'We assume today’s [sites](ilrsStationMap) and reflectors are in place on any date. The model holds both worlds still during the pulse, uses sea level and a spherical Moon, and ignores atmospheric delay, terrain and signal loss.',
    ),
  );
}

/** A reader advances one leg at a time, independent of playback speed. */
export function lunarRanging(id: string, jdUT: number, { jdTT, moon }: Sky): HTMLElement {
  const ut = julianDayNumber(jdUT);
  const tt = julianDayNumber(jdTT);
  const turn = moonToJ2000(tt);
  if (!turn) return element('p', {}, 'Choose a date near the Moon landings to try laser ranging.');
  const earth = longTermEarthFixedToJ2000(ut, tt);
  const from = choice('Observing site on Earth', stations);
  const to = choice('Reflector on the Moon', targets);
  to.selectedIndex = Math.max(
    0,
    targets.findIndex((target) => target.id === id),
  );
  const date = momentAt(ut);
  const result = element('output', { 'aria-live': 'polite' });
  const send = element('button', { type: 'button' });
  const path = element('span', { 'aria-hidden': 'true' });
  const guide = element(
    'div',
    { class: 'lunar-ranging' },
    element(
      'p',
      {},
      `Simulation with modern sites · ${formatDate(date)} · ${formatTimeOfDay(date)}`,
    ),
    element('div', {}, from, path, to),
    result,
    send,
    explanation(),
  );

  const observe = (start: boolean) => {
    const destination = reflector(moon, turn, elementAt(targets, to.selectedIndex));
    const paths = stations.map((station) => {
      const ray = topocentric(destination, observerPosition(station, earth));
      const { altitude } = horizontalOf(horizonMatrix(station, ut, tt), ray);
      return { station, altitude, km: Math.hypot(...ray) };
    });
    const highest = paths.reduce((a, b) => (a.altitude > b.altitude ? a : b));
    if (start) from.selectedIndex = paths.indexOf(highest);
    const { altitude, km } = elementAt(paths, from.selectedIndex);
    const roundTrip = (2 * km) / LIGHT_KM_S;
    send.disabled = altitude <= 0;
    send.textContent = 'Send pulse';
    path.textContent = '→';
    if (send.disabled) {
      result.textContent =
        'Below the horizon. ' +
        (highest.altitude > 0 ? `Try ${highest.station.name}.` : 'Try a different time.');
      return;
    }
    const distance = (Math.round(km / 10) * 10).toLocaleString('en-US');
    const steps = [
      ['→', `Reflector ${altitude.toFixed(1)}° above the horizon`, 'Send pulse'],
      ['←', `Pulse at the Moon after ${(roundTrip / 2).toFixed(4)} s`, 'Follow the return'],
      ['↔', `${roundTrip.toFixed(4)} s round trip · ${distance} km one way`, 'Reset pulse'],
    ] as const;
    let leg = 0;
    const advance = () => {
      const [arrow, status, action] = elementAt(steps, leg);
      path.textContent = arrow;
      result.textContent = status;
      send.textContent = action;
      leg = (leg + 1) % steps.length;
    };
    send.onclick = advance;
    advance();
  };
  for (const select of [from, to])
    select.addEventListener('change', () => {
      observe(false);
    });
  observe(true);
  return guide;
}
