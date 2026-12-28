/**
 * AR6 annual changes on today's Earth (#523). The globe and its close-up tiles share this map.
 *
 * Where two paths are compared, there are two (#2405): the second is painted for the other side
 * of the globe's curtain.
 */

import type { countryRings } from '../../data/namedPeriods';
import { warmingAgreementAt, warmingValueAt, type WarmingMap } from '../../data/warmingLevels';
import { traceRings } from '../../globe/empireCanvas';
import { HISTORY_PAINT_ORDER, type LayerFactory } from '../../globe/layerHost';
import { elementAt } from '../../util/arrays';

export interface ClimateProjection {
  /** The map on the globe; null where only the other side of a curtain has one. */
  readonly map: WarmingMap | null;
  readonly countries: ReturnType<typeof countryRings> | null;
  readonly agreement: boolean;
  /** The map beyond a curtain (#2405): null for none there; left out where there is no curtain. */
  readonly other?: WarmingMap | null;
}

/**
 * What the globe is given to draw: `map` on this side and `other` beyond a curtain, with what
 * both are drawn with; null when there is nothing to draw on either side.
 */
export function projected(
  map: WarmingMap | undefined,
  other: WarmingMap | null | undefined,
  drawn: Pick<ClimateProjection, 'agreement' | 'countries'>,
): ClimateProjection | null {
  if (map === undefined && (other ?? null) === null) return null;
  return { map: map ?? null, ...drawn, ...(other === undefined ? {} : { other }) };
}

// Same fixed stops for every level, as in the panel. Temperature follows the positive half
// of the historical change scale, with a pale endpoint for little change. Rainfall is centred
// on zero so drier and wetter always read as brown and teal, even as the extremes change.
type Stop = readonly [number, number, number, number];
const TEMPERATURE: readonly Stop[] = [
  [0, 255, 247, 222],
  [1, 254, 224, 144],
  [2, 253, 174, 97],
  [4, 215, 48, 39],
  [10, 165, 0, 38],
];
/** The measured record's (#2181): the same above zero, and blue where it was colder. */
export const MEASURED: readonly Stop[] = [[-4, 116, 173, 209], [-1, 171, 217, 233], ...TEMPERATURE];
const RAINFALL: readonly Stop[] = [
  [-40, 140, 81, 10],
  [-20, 216, 163, 81],
  [0, 245, 244, 233],
  [20, 85, 187, 181],
  [40, 1, 102, 94],
];

/**
 * Colour the same nodes as the point readout, once before scaling to the overlay. `value` gives
 * a node's change by its RGBA byte offset; null leaves the node clear.
 */
export function raster(
  map: Pick<WarmingMap, 'columns' | 'rows'>,
  scale: readonly Stop[],
  valueOf: (at: number) => number | null,
): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  canvas.width = map.columns;
  canvas.height = map.rows;
  const context = canvas.getContext('2d');
  if (context === null) return null;
  const image = context.createImageData(map.columns, map.rows);
  for (let at = 0; at < image.data.length; at += 4) {
    const value = valueOf(at);
    if (value === null) continue;
    let end = 1;
    while (end < scale.length - 1 && value > elementAt(scale, end)[0]) end++;
    const [a, r, g, b] = elementAt(scale, end - 1);
    const [z, red, green, blue] = elementAt(scale, end);
    const mix = Math.max(0, Math.min(1, (value - a) / (z - a)));
    image.data[at] = r + mix * (red - r);
    image.data[at + 1] = g + mix * (green - g);
    image.data[at + 2] = b + mix * (blue - b);
    image.data[at + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

/**
 * Clip the strokes to whole nodes. Blending the mask would make weak signals along every
 * boundary between conflicting and robust ones. The first diagonals cover both categories,
 * the reverse diagonals only the conflicting cells. Each run in a row needs one rectangle.
 */
function hatch(context: CanvasRenderingContext2D, map: WarmingMap, reverse: boolean): void {
  context.save();
  context.beginPath();
  const { rows, columns } = map;
  for (let row = 0; row < rows; row++) {
    let start = -1;
    for (let column = 0; column <= columns; column++) {
      const mask =
        column === columns ? 'robust' : warmingAgreementAt(map, 4 * (row * columns + column));
      const draw = reverse ? mask === 'conflicting' : mask !== 'robust';
      if (draw && start === -1) start = column;
      if (!draw && start !== -1) {
        context.rect(start - 0.5, row - 0.5, column - start, 1);
        start = -1;
      }
    }
  }
  context.clip();
  context.beginPath();
  // Two nodes apart and half a node out of phase, so a stroke crosses even an isolated
  // one-degree cell. The same pattern repeats across both sides of the date line.
  const height = rows - 1;
  for (let x = -height + 0.5; x < columns; x += 2) {
    context.moveTo(x, reverse ? 0 : height);
    context.lineTo(x + height, reverse ? height : 0);
  }
  context.strokeStyle = 'rgba(23, 29, 50, 0.48)';
  context.lineWidth = 0.2;
  context.stroke();
  context.restore();
}

/** The countries' outlines over a map, thin enough to leave its colours alone. */
export function outline(
  canvas: HTMLCanvasElement,
  countries: ReturnType<typeof countryRings>,
): void {
  const context = canvas.getContext('2d');
  if (context === null) return;
  context.save();
  context.lineJoin = 'round';
  context.strokeStyle = 'rgba(24, 27, 47, 0.72)';
  context.lineWidth = canvas.width / 1360;
  traceRings(context, countries.flat(), false, () => {
    context.stroke();
  });
  context.restore();
}

type Drawn = Pick<ClimateProjection, 'agreement' | 'countries'>;

function painter(map: WarmingMap | null, { agreement, countries }: Drawn) {
  if (map === null) return null;
  const scale = map.variable === 'temperature' ? TEMPERATURE : RAINFALL;
  const image = raster(map, scale, (at) => warmingValueAt(map, at));
  if (image === null) return null;
  return (canvas: HTMLCanvasElement) => {
    const context = canvas.getContext('2d');
    if (context === null) return;
    context.save();
    // Node centres at ±180°, ±90° coincide with the map edges. The outer half pixels clip.
    context.scale(canvas.width / (map.columns - 1), canvas.height / (map.rows - 1));
    context.drawImage(image, -0.5, -0.5);
    if (agreement) {
      hatch(context, map, false);
      hatch(context, map, true);
    }
    context.restore();
    if (countries !== null) outline(canvas, countries);
  };
}

/**
 * A side's painter, the same one while it paints the same: the globe repaints a side of the
 * curtain only when its painter changes, so one path's map changing leaves the other's alone.
 */
function remembering(): (map: WarmingMap | null, drawn: Drawn) => ReturnType<typeof painter> {
  let last: { map: WarmingMap | null; drawn: Drawn; made: ReturnType<typeof painter> } | null =
    null;
  return (map, drawn) => {
    const kept =
      last?.map === map &&
      last.drawn.agreement === drawn.agreement &&
      last.drawn.countries === drawn.countries;
    if (!kept || last === null) last = { map, drawn, made: painter(map, drawn) };
    return last.made;
  };
}

/** Whether two projections draw the same: the maps, their pattern and the outlines over them. */
function same(a: ClimateProjection | null, b: ClimateProjection | null): boolean {
  return (
    a?.map === b?.map &&
    a?.other === b?.other &&
    a?.agreement === b?.agreement &&
    a?.countries === b?.countries
  );
}

/** A map by its field, level and pattern, for the tests; `none` where there is no map. */
function named(map: WarmingMap | null | undefined, agreement: boolean, none: string): string {
  if (map === null || map === undefined) return none;
  return `${map.variable}:${String(map.level)}:${agreement ? 'agreement' : 'plain'}`;
}

export const climateLayer: LayerFactory<ClimateProjection | null> = (host) => {
  const slot = host.historyPaint(HISTORY_PAINT_ORDER.climateProjection);
  let shown: ClimateProjection | null = null;
  const near = remembering();
  const beyond = remembering();
  return {
    update(next) {
      // Moving the point or comparing another level in the panel leaves this same map up.
      if (same(shown, next)) return;
      shown = next;
      if (next === null) slot.show(null);
      // The same map on both sides is painted once: the curtain hangs over one picture.
      else if (next.other === undefined || next.other === next.map) slot.show(near(next.map, next));
      else slot.show(near(next.map, next), beyond(next.other, next));
      const agreement = next?.agreement === true;
      const { dataset } = host.container;
      dataset['climateProjection'] = named(next?.map, agreement, 'off');
      // Beyond the curtain: 'none' where that path has no map yet, 'off' with no curtain.
      dataset['climateBeyond'] = named(
        next?.other,
        agreement,
        next?.other === null ? 'none' : 'off',
      );
    },
  };
};
