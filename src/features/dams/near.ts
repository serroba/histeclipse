/** The dams round the place picked (#2081), for "Why here?". Pure. */

import type { HereFact } from '../../sources/registry';
import type { GeoPoint } from '../../state/viewState';
import { angularDistance } from '../../eclipses/visibility';
import { damsYear, roomWords, saidYear, stands, type Standing } from './standing';

/** Dams further than this from the place, in kilometres, are not "here". */
const NEAR_KM = 50;
/** A degree along the ground, in kilometres. */
const DEGREE_KM = 111.2;
/** No dam further than this in latitude, in degrees, can be near: most are passed over by it. */
const NEAR_DEGREES = NEAR_KM / DEGREE_KM;

const away = (km: number): string => (km < 0.5 ? 'less than 1 km' : `${String(Math.round(km))} km`);

/** What is said of the dams near `place` with a known year in `year`; null with none. */
export function damsNear(all: Standing, place: GeoPoint, year: number): HereFact | null {
  const held = damsYear(all, year);
  const near = all.file.dated.flatMap(([latitude, longitude, built, water], index) => {
    if (Math.abs(latitude - place.latitude) > NEAR_DEGREES || !stands(all, index, held)) return [];
    const km = DEGREE_KM * angularDistance(place, { latitude, longitude });
    return km <= NEAR_KM ? [{ index, km, built, water: water ?? 0 }] : [];
  });
  // The list has the most room first.
  const [largest] = near;
  if (largest === undefined) return null;
  const name = all.file.named.find(({ dam }) => dam === largest.index)?.name;
  const room = near.reduce((sum, { water }) => sum + water, 0);
  const count = near.length === 1 ? 'One dam' : `${near.length.toLocaleString('en-GB')} dams`;
  const most = near.length === 1 ? 'It' : 'The largest';
  const which = name === undefined ? most : `${most}, ${name},`;
  const holds =
    room === 0 ? '' : `, with room for ${roomWords(Math.max(1, Math.round(room)))} of water`;
  return {
    title: 'Dams',
    text: `${count} within ${String(NEAR_KM)} km known to stand in ${saidYear(held)}${holds}. ${which} is ${away(largest.km)} away, built in ${saidYear(largest.built)}.`,
    why: 'dams',
  };
}
