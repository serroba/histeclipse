import { overseas } from './territoryRates';
import { hasIEA, isGroup } from './historicRates';
import { places } from './historicGaps.json';
import type { GeoPoint } from '../../core/geo';
import { countryAt, type CountryShape } from '../../data/nationalCarbon';
import locations from './energyLocations.json';

export const reportingPoints: Readonly<Record<string, GeoPoint>> = locations;

// A small hit area around each point, independent of sovereignty. Use the
// nearest marker when islands share a coastline. Do not create new borders.
export function reportingAt(
  shapes: readonly CountryShape[],
  tap: GeoPoint,
  year?: number,
): string | null {
  let nearest: string | undefined;
  let best = 0.25 ** 2;
  const parallel = Math.cos((tap.latitude * Math.PI) / 180);
  for (const [code, point] of Object.entries(locations)) {
    const dx = Math.abs(point.longitude - tap.longitude);
    const d = (Math.min(dx, 360 - dx) * parallel) ** 2 + (point.latitude - tap.latitude) ** 2;
    if (d < best) {
      best = d;
      nearest = code;
    }
  }
  if (year !== undefined) {
    for (const [code, point] of Object.entries(places)) {
      if (overseas(code) ? year > 2010 : isGroup(code) && !hasIEA(code, year)) continue;
      const dx = (point.longitude - tap.longitude) * parallel;
      const d = dx ** 2 + (point.latitude - tap.latitude) ** 2;
      if (d < best && d < 0.05 ** 2) {
        best = d;
        nearest = code;
      }
    }
  }
  const land = countryAt(shapes, tap);
  return land === null || best < 0.06 ** 2 ? (nearest ?? land) : land;
}
