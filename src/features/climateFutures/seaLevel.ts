/** AR6 medium-confidence sea level relative to 1995–2014, in metres. */
import oceanNodes from './oceanNodes.json';
import type * as v from 'valibot';
import type { GeoPoint } from '../../core/geo';
import { SeaLevelProjectionsSchema } from '../../data/contracts/climateMaps';
import { SCENARIOS, type ScenarioId } from '../../data/warmingTypes';
import { angularDistance } from '../../eclipses/visibility';
import { elementAt, valueAt } from '../../util/arrays';
import { getJson, type Fetch } from '../../util/fetchJson';
import { loadImage } from '../../util/loadImage';

type Index = v.InferOutput<typeof SeaLevelProjectionsSchema>;
interface Range {
  readonly median: number;
  readonly low: number;
  readonly high: number;
}
interface Snapshot {
  readonly scenario: string;
  readonly year: number;
  readonly pixels: Uint8ClampedArray | null;
}

export type CoastPath = ScenarioId | 'stress';
export type CoastField = (point: GeoPoint) => Local;
export interface SeaLevels {
  readonly coastField?: (path: CoastPath, year: number) => Promise<CoastField | null>;
  readonly index: Index;
  readonly maps: readonly Snapshot[];
  readonly load2150?: () => Promise<readonly Snapshot[]>;
}

type Local =
  | { regional: Range & { cell: GeoPoint; distanceKm: number }; reason: null }
  | { regional: null; reason: 'scenario' | 'year' | 'unavailable' | 'inland' | 'clipped' };

const REGIONAL = new Set<ScenarioId>(['SSP1-2.6', 'SSP2-4.5', 'SSP5-8.5']);
const KM_PER_DEGREE = (6371 * Math.PI) / 180;
const MAX_KM = 125;

// scripts/ocean_nodes.py samples the existing 0.1° ETOPO1 shelf at 1° nodes.
// Most significant bit first, including the duplicate date line, like the AR6 maps.
const ocean = atob(oceanNodes);
function isOceanNode(index: number): boolean {
  return (ocean.charCodeAt(Math.floor(index / 8)) & (128 >> (index % 8))) !== 0;
}

/** A separate canvas per map keeps transparent inland nodes clear even if another map has data. */
async function pixels(url: string, { columns, rows }: Index): Promise<Uint8ClampedArray | null> {
  try {
    const image = await loadImage(url);
    if (image.naturalWidth !== columns || image.naturalHeight !== rows) return null;
    const canvas = document.createElement('canvas');
    canvas.width = columns;
    canvas.height = rows;
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, columns, rows);
    if (data.length !== columns * rows * 4) return null;
    // A blank canvas or an image without the coastal mask cannot locate a valid cell.
    let count = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] === 255) count++;
      else if (data[i] !== 0) return null;
    }
    return count > 0 && count < columns * rows ? data : null;
  } catch {
    // The other snapshots and the independently assessed global curve are still usable.
    return null;
  }
}

function validate(index: Index): void {
  if (index.baseline !== '1995–2014' || index.quantiles.join() !== '0.05,0.17,0.5,0.83,0.95') {
    throw new Error('Unexpected sea-level baseline or quantiles');
  }
  for (const id of SCENARIOS) {
    const curves = index.curves.filter((row) => row.confidence === 'medium' && row.scenario === id);
    const [curve] = curves;
    if (
      !curve ||
      curves.length !== 1 ||
      curve.values.length !== index.quantiles.length ||
      curve.years.length < 9 ||
      curve.years.some((year, i) => year !== 2020 + 10 * i)
    ) {
      throw new Error(`Missing or invalid decadal sea-level curve for ${id}`);
    }
  }
}

/** Called only when the timeline is opened. Incompatible map metadata leaves globals available. */
export async function loadSeaLevels(base: string, fetchJson: Fetch): Promise<SeaLevels> {
  const folder = `${base}data/sealevel-projections/`;
  const index = await getJson(fetchJson, folder + 'index.json', SeaLevelProjectionsSchema);
  validate(index);
  if (
    index.columns !== 361 ||
    index.rows !== 181 ||
    index.mapQuantiles.join() !== '0.5,0.17,0.83' ||
    index.lowest !== -3 ||
    index.highest !== 7
  )
    return { index, maps: [] };
  const cache = new Map<string, Promise<Snapshot>>();
  function snapshot(path: CoastPath, year: number) {
    const scenario = path === 'stress' ? 'SSP5-8.5' : path;
    const confidence = path === 'stress' ? 'low' : 'medium';
    const key = path + '-' + String(year);
    const known = cache.get(key);
    if (known) return known;
    const matches = index.maps.filter(
      (row) => row.scenario === scenario && row.confidence === confidence && row.year === year,
    );
    const [entry] = matches;
    const image =
      entry && matches.length === 1 ? pixels(folder + entry.file, index) : Promise.resolve(null);
    const pending = image.then((buffer) => ({ scenario, year, pixels: buffer }));
    cache.set(key, pending);
    return pending;
  }
  const snapshots = (years: readonly number[]) =>
    Promise.all([...REGIONAL].flatMap((scenario) => years.map((year) => snapshot(scenario, year))));
  return {
    index,
    maps: await snapshots([2050, 2100]),
    load2150: () => snapshots([2150]),
    async coastField(path, year) {
      const map = await snapshot(path, year);
      if (!map.pixels) return null;
      return (point) => sample(index, map, point);
    },
  };
}

/** The 1° grid repeats the date line at both ends. Use the longitude bounds of a spherical cap.
 * A cap reaching either pole must include the full parallel. */
function nearest(data: Uint8ClampedArray, point: GeoPoint) {
  let best: { distanceKm: number; cell: GeoPoint; offset: number } | null = null;
  const reach = MAX_KM / KM_PER_DEGREE;
  const first = Math.max(-90, Math.ceil(point.latitude - reach));
  const last = Math.min(90, Math.floor(point.latitude + reach));
  const rad = Math.PI / 180;
  const span =
    Math.abs(point.latitude) + reach >= 90
      ? 180
      : Math.asin(Math.sin(reach * rad) / Math.cos(point.latitude * rad)) / rad;
  const left = Math.ceil(point.longitude - span);
  const right = Math.min(left + 359, Math.floor(point.longitude + span));
  for (let latitude = first; latitude <= last; latitude++) {
    for (let col = left; col <= right; col++) {
      const longitude = ((col + 539) % 360) - 179;
      const offset = ((90 - latitude) * 361 + longitude + 180) * 4;
      // Alpha zero includes the inland padding where the pipeline spread nearby colours.
      // Opaque AR6 estimates can still fall on land, e.g. in central Spain.
      if (data[offset + 3] !== 255 || !isOceanNode(offset / 4)) continue;
      const cell = { latitude, longitude };
      const distanceKm = angularDistance(point, cell) * KM_PER_DEGREE;
      if (distanceKm <= MAX_KM && (!best || distanceKm < best.distanceKm)) {
        best = { distanceKm, cell, offset };
      }
    }
  }
  return best;
}

function local(data: SeaLevels, id: ScenarioId, year: number, point: GeoPoint): Local {
  if (!REGIONAL.has(id)) return { regional: null, reason: 'scenario' };
  if (year !== 2050 && year !== 2100 && year !== 2150) return { regional: null, reason: 'year' };
  const map = data.maps.find((row) => row.scenario === id && row.year === year);
  if (!map) return { regional: null, reason: 'unavailable' };
  return sample(data.index, map, point);
}
function sample(index: Index, map: Snapshot, point: GeoPoint): Local {
  if (!map.pixels) return { regional: null, reason: 'unavailable' };
  const node = nearest(map.pixels, point);
  if (!node) return { regional: null, reason: 'inland' };
  const { offset, cell, distanceKm } = node;
  const r = valueAt(map.pixels, offset);
  const g = valueAt(map.pixels, offset + 1);
  const b = valueAt(map.pixels, offset + 2);
  if (g > r || r > b) return { regional: null, reason: 'unavailable' };
  // The outer bytes can be clipped, e.g. where rising land outpaces the sea near ice sheets.
  if (g === 0 || b === 255) return { regional: null, reason: 'clipped' };
  const { lowest, highest } = index;
  const metres = (byte: number) => lowest + (byte * (highest - lowest)) / 255;
  return {
    regional: { cell, distanceKm, median: metres(r), low: metres(g), high: metres(b) },
    reason: null,
  };
}

/** Interpolate the global median and likely range only. Regional maps are snapshots. */
export function seaLevelAt(
  data: SeaLevels,
  id: ScenarioId,
  year: number,
  point: GeoPoint,
): { global: Range; estimated: boolean } & Local {
  const curve = data.index.curves.find((row) => row.scenario === id && row.confidence === 'medium');
  const decade = (year - 2020) / 10;
  if (!curve || decade < 0 || decade > curve.years.length - 1)
    throw new RangeError('Outside the sea-level series');
  const at = (row: number) => {
    const values = elementAt(curve.values, row);
    const start = valueAt(values, Math.floor(decade));
    const end = valueAt(values, Math.ceil(decade));
    return start + (end - start) * (decade % 1);
  };
  const global = { low: at(1), median: at(2), high: at(3) };
  return { global, estimated: !Number.isInteger(decade), ...local(data, id, year, point) };
}
