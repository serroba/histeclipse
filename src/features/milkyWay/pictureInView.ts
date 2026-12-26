/**
 * The selected object's picture in space, or its body once built, for the view beyond the Milky
 * Way (`outerSpace.ts`): what stands for each selection, and when it shows.
 */

import { TODAY } from '../../astro/expansion';
import type { Projection } from '../../globe/galaxyProjection';
import type { LayerHost } from '../../globe/layerHost';
import type { Fetch } from '../../util/fetchJson';
import { famousInSpace, neighbourInSpace } from './closeTargets';
import { famousByKey } from './famousObjects';
import { type ShownInView, shownInView } from './galaxyVolumeView';
import { NEIGHBOURS } from './neighbours';
import type { Shown } from './picturePass';

/** What stands for the selected famous object or nearby galaxy in space, placed once for each
 * selection (#2037). */
function picturesOf() {
  let key: string | null = null;
  let shown: Shown | null = null;
  return (current: string | null): Shown | null => {
    if (current !== key) {
      key = current;
      const item = famousByKey(current);
      const galaxy = NEIGHBOURS.find((g) => 'galaxy-' + g.id === current);
      if (item !== undefined) shown = famousInSpace(item);
      else shown = galaxy === undefined ? null : neighbourInSpace(galaxy);
    }
    return shown;
  };
}

export interface PictureInView extends Pick<
  ShownInView,
  'releaseStellar' | 'whirlpoolFrame' | 'setIntruder' | 'dispose'
> {
  draw(view: Projection, key: string | null, ageGyr: number): number;
}

/**
 * The selected object's picture in space, drawn as it was taken: in today's universe, not one
 * the clock has turned back. Gives how much of it shows, for its marker to give way to it.
 */
export function pictureInView(
  host: LayerHost,
  invalidate: () => void,
  request: Fetch,
): PictureInView {
  const pass = shownInView(host, invalidate, request);
  const inSpace = picturesOf();
  let shows = 0;
  return {
    ...pass,
    draw(view, key, ageGyr) {
      const galaxy = NEIGHBOURS.find((g) => 'galaxy-' + g.id === key);
      const weight = pass.draw(view, ageGyr === TODAY ? inSpace(key) : null, galaxy);
      if (Math.abs(weight - shows) > 0.01) invalidate();
      shows = weight;
      return weight;
    },
  };
}
