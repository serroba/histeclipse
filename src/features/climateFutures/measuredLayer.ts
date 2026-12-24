/**
 * The measured warming painted on the globe over the years (#2181), in the projections' own
 * colours above zero, so the change at today is not one of colour alone, and in blue where it
 * was colder. Only coasts are drawn over it: today's borders are not those of 1900.
 */

import { warmingValueAt } from '../../data/warmingLevels';
import { traceRings } from '../../globe/empireCanvas';
import { HISTORY_PAINT_ORDER, type LayerFactory } from '../../globe/layerHost';
import { valueAt } from '../../util/arrays';
import { insideRings, type Ring } from '../../util/polygons';
import { MEASURED, raster } from './climateLayer';
import type { MeasuredMap } from './record';

export interface MeasuredPaint {
  readonly map: MeasuredMap;
  readonly coasts: readonly Ring[];
}

/** How far to each side of an edge to look for a country, degrees: past a sliver of a gap. */
const BESIDE = 0.4;

/**
 * The outlines' stretches with sea on one side. Neighbours' outlines were simplified apart, so
 * a border's two sides seldom match point for point: an edge is a border where there is a
 * country just to each side of it, and a coast otherwise.
 */
export function coastsOf(countries: readonly (readonly Ring[])[]): readonly Ring[] {
  const rings = countries.flat().map((ring) => {
    const [lons, lats] = [ring.map(([lon]) => lon), ring.map(([, lat]) => lat)];
    const box = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)];
    return { ring, box: box as [number, number, number, number] };
  });
  const land = (x: number, lat: number): boolean => {
    // An outline cut at the date line goes on across it.
    const lon = x > 180 ? x - 360 : x < -180 ? x + 360 : x;
    return rings.some(
      ({ ring, box: [west, east, south, north] }) =>
        lon >= west && lon <= east && lat >= south && lat <= north && insideRings([ring], lon, lat),
    );
  };
  const border = ([x, y]: Ring[number], [u, v]: Ring[number]): boolean => {
    const length = Math.hypot(u - x, v - y);
    if (length === 0) return false;
    const [middleX, middleY] = [(x + u) / 2, (y + v) / 2];
    const [dx, dy] = [(-(v - y) / length) * BESIDE, ((u - x) / length) * BESIDE];
    return land(middleX + dx, middleY + dy) && land(middleX - dx, middleY - dy);
  };
  return rings.flatMap(({ ring }) => {
    const runs: Ring[number][][] = [];
    let run: Ring[number][] | null = null;
    ring.forEach((point, i) => {
      const next = ring[i + 1];
      if (next === undefined || border(point, next)) {
        run = null;
        return;
      }
      if (run === null) {
        run = [point];
        runs.push(run);
      }
      run.push(next);
    });
    return runs;
  });
}

function painter({ map, coasts }: MeasuredPaint) {
  // Where records are too few the globe keeps its own colours.
  const image = raster(map, MEASURED, (at) =>
    valueAt(map.pixels, at + 3) < 128 ? null : warmingValueAt(map, at),
  );
  if (image === null) return null;
  return (canvas: HTMLCanvasElement) => {
    const context = canvas.getContext('2d');
    if (context === null) return;
    context.save();
    // Node centres at ±180°, ±90° coincide with the map edges, as the projections' do.
    context.scale(canvas.width / (map.columns - 1), canvas.height / (map.rows - 1));
    context.drawImage(image, -0.5, -0.5);
    context.restore();
    context.save();
    context.lineJoin = 'round';
    context.strokeStyle = 'rgba(24, 27, 47, 0.72)';
    context.lineWidth = canvas.width / 1360;
    traceRings(context, coasts, false, () => {
      context.stroke();
    });
    context.restore();
  };
}

export const measuredLayer: LayerFactory<MeasuredPaint | null> = (host) => {
  const slot = host.historyPaint(HISTORY_PAINT_ORDER.climateProjection);
  let shown: MeasuredPaint | null = null;
  return {
    update(next) {
      if (shown?.map === next?.map && shown?.coasts === next?.coasts) return;
      shown = next;
      slot.show(next === null ? null : painter(next));
      host.container.dataset['measuredWarming'] =
        next === null ? 'off' : `${String(next.map.from)}-${String(next.map.to)}`;
    },
  };
};
