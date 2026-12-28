/**
 * The plan's 23 areas as a small picture (#2394): each in the colour of what the plan means for
 * its risk from the tide, as on the globe. Drawn from the areas' own file, so it is the map.
 */

import type { ThamesAreas } from '../../data/thamesAreas';
import { svg } from '../../ui/seaLevelChart';
import { finerCorners } from '../../util/packedRings';
import { RISKS } from './thamesRisk';

const WIDTH = 240;
/** Room round the areas, so that an edge is not cut at the picture's own. */
const MARGIN = 2;
/** A corner closer than this to the last one drawn adds nothing at the picture's size. */
const FINEST = 0.4;

/** The estuary runs east to west: north at the top, a degree east narrowed as at its latitude. */
function frame(rings: readonly (readonly number[])[]) {
  const latitudes = rings.flatMap((ring) => ring.filter((_, at) => at % 2 === 0));
  const longitudes = rings.flatMap((ring) => ring.filter((_, at) => at % 2 === 1));
  const north = Math.max(...latitudes);
  const south = Math.min(...latitudes);
  const west = Math.min(...longitudes);
  const narrowed = Math.cos((((north + south) / 2) * Math.PI) / 180);
  const scale = (WIDTH - 2 * MARGIN) / ((Math.max(...longitudes) - west) * narrowed);
  return {
    height: (north - south) * scale + 2 * MARGIN,
    x: (longitude: number) => MARGIN + (longitude - west) * narrowed * scale,
    y: (latitude: number) => MARGIN + (north - latitude) * scale,
  };
}

/** A ring as a closed line, without the corners too close together to tell apart. */
function outline(ring: readonly number[], { x, y }: ReturnType<typeof frame>): string {
  const parts: string[] = [];
  let last: readonly [number, number] | null = null;
  for (let at = 0; at < ring.length; at += 2) {
    const corner = [x(Number(ring[at + 1])), y(Number(ring[at]))] as const;
    if (last !== null && Math.hypot(corner[0] - last[0], corner[1] - last[1]) < FINEST) continue;
    parts.push(`${last === null ? 'M' : 'L'}${corner[0].toFixed(1)} ${corner[1].toFixed(1)}`);
    last = corner;
  }
  return `${parts.join('')}Z`;
}

export function thamesPicture({ areas, perDegree }: ThamesAreas): SVGSVGElement {
  const lands = areas.map(({ tide, pieces }) => ({
    tide,
    rings: pieces.flat().map((ring) => finerCorners(ring, perDegree)),
  }));
  const within = frame(lands.flatMap(({ rings }) => rings));
  const root = svg('svg', {
    class: 'thames-picture',
    viewBox: `0 0 ${String(WIDTH)} ${within.height.toFixed(1)}`,
    'aria-hidden': 'true',
  });
  for (const { tide, rings } of lands) {
    // A ring within another is a hole in it.
    root.append(
      svg('path', {
        d: rings.map((ring) => outline(ring, within)).join(''),
        fill: RISKS[tide].colour,
        'fill-rule': 'evenodd',
        'data-risk': tide,
      }),
    );
  }
  return root;
}
