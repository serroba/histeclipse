import type { GeoPoint } from '../state/viewState';

/** A place in words: 36.4°N 43.2°E. */
export function placeText(place: GeoPoint): string {
  const lat = `${Math.abs(place.latitude).toFixed(1)}°${place.latitude < 0 ? 'S' : 'N'}`;
  const lon = `${Math.abs(place.longitude).toFixed(1)}°${place.longitude < 0 ? 'W' : 'E'}`;
  return `${lat} ${lon}`;
}
