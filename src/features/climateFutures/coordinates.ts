/** Use the same coordinates everywhere, with finer precision for the actual pin. */
export function coordinates(lat: number, lon: number): string {
  const latitude = lat === 0 ? '0°' : `${String(Math.abs(lat))}°${lat < 0 ? 'S' : 'N'}`;
  const longitude = lon === 0 ? '0°' : `${String(Math.abs(lon))}°${lon < 0 ? 'W' : 'E'}`;
  return `${latitude} ${longitude}`;
}
