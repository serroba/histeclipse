import type { GeoPoint } from '../../core/geo';
import { coordinates } from './coordinates';
import { seaReading } from './readings';
import type { CoastField, CoastPath, SeaLevels } from './seaLevel';

/** Only the current scenario and year can complete a pending comparison. */
export function nearCoast(
  output: HTMLElement,
  render: () => void,
): (data: SeaLevels, path: CoastPath, year: number, point: GeoPoint) => CoastField | null {
  let active:
    { data: SeaLevels; path: CoastPath; year: number; field?: CoastField | null } | undefined;
  return (data, path, year, point) => {
    if (active?.data !== data || active.year !== year || active.path !== path) {
      const request = { data, path, year };
      active = request;
      if (data.coastField) {
        void data.coastField(path, year).then((field) => {
          if (active !== request) return;
          active.field = field;
          render();
        });
      } else active.field = null;
    }
    const field = active.field;
    if (!field) {
      output.textContent =
        field === null ? 'Regional map unavailable for this selection.' : 'Loading regional map…';
      return null;
    }
    const { regional, reason } = field(point);
    if (!regional) {
      output.textContent =
        reason === 'inland'
          ? 'No sea-level grid point within 125 km.'
          : 'Regional estimate unavailable here.';
      return field;
    }
    const { value, note } = seaReading(regional);
    const reading =
      path === 'stress'
        ? 'Regional stress test ' + String(Math.round(100 * regional.high)) + ' cm'
        : 'Regional median ' + value + ' · likely ' + note + ' cm';
    output.textContent =
      reading +
      ' · ' +
      coordinates(regional.cell.latitude, regional.cell.longitude) +
      ' · ' +
      String(Math.round(regional.distanceKm)) +
      ' km away';
    return field;
  };
}
