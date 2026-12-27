/**
 * What is named over the plan's areas (#2060): the Thames Barrier, what the step followed says of
 * the walls it is about (#2396), and each area. In the order they get their room in: an area that
 * was picked, then the step's own, then the other areas' names.
 */

import type { ThamesArea, ThamesAreas } from '../../data/thamesAreas';
import type { SurfacePin } from '../../globe/layerHost';
import { element } from '../../ui/dom';
import { BARRIER, type Reach } from './thamesReach';

/**
 * Pixels from a name's left edge to the middle of its dot (`thamesWhere.css`): the dot stays in its
 * area, and a name there is no room for waits until the camera is nearer, not over a neighbour.
 */
const DOT = 4;

/**
 * The barrier: a bar across the river, and its name; in the plan's own colour at a step about it.
 * It is always named: where the place's pin or another name has its room, it moves a row up or
 * down, and a line leads back to the barrier.
 */
function barrierMark(lit: boolean): SurfacePin {
  const leader = element('span', { class: 'thames-lead' });
  const name = element('span', { class: 'empire-label thames-barrier' }, 'Thames Barrier', leader);
  name.classList.toggle('is-lit', lit);
  return { element: name, point: BARRIER, leader };
}

export function thamesMarks(
  { areas }: ThamesAreas,
  first: ThamesArea | null,
  { lit, walls, barrier }: Reach,
): readonly SurfacePin[] {
  // The area flown to before its neighbours, and those the step is about before the rest.
  const turn = (area: ThamesArea): number =>
    area === first ? 0 : lit === null || lit[areas.indexOf(area)] === true ? 1 : 2;
  const names = areas
    .toSorted((a, b) => turn(a) - turn(b))
    .map((area): SurfacePin => {
      const [latitude, longitude] = area.middle;
      const name = element('span', { class: 'empire-label thames-name' }, area.name);
      name.classList.toggle('is-dim', turn(area) === 2);
      return { element: name, point: { latitude, longitude }, anchor: DOT };
    });
  const said: readonly SurfacePin[] =
    walls === null
      ? []
      : [
          {
            element: element('span', { class: 'empire-label thames-says' }, walls.says),
            point: walls.point,
          },
        ];
  // An area picked is named before all else: the barrier is in Greenwich's, beside its name.
  const picked = first === null ? 0 : 1;
  return [...names.slice(0, picked), barrierMark(barrier), ...said, ...names.slice(picked)];
}
