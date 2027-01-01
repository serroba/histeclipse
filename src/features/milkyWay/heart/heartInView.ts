/**
 * What stands in space for the selection, as `pictureInView.ts` has it, but for M87: there the
 * camera can go all the way in, and its nested pictures and their story take over
 * (`heartView.ts`).
 */

import { TODAY } from '../../../astro/expansion';
import type { LayerHost } from '../../../globe/layerHost';
import type { SpaceContext } from '../outerLayer';
import { type PictureInView, pictureInView } from '../pictureInView';
import type { Projection } from '../../../globe/galaxyProjection';
import { heartView } from './heartView';

export interface HeartInView extends PictureInView {
  /** The way on in from a galaxy's card, for the one whose black hole has been pictured. */
  readonly entrance: (galaxy: string) => HTMLElement | null;
  /** What goes over the pictures, on the view's own canvas. */
  readonly paint: (ctx: CanvasRenderingContext2D, view: Projection) => void;
}

/** `notes`: the corner the story is told in, first of what is there. */
export function heartInView(
  host: LayerHost,
  context: Pick<SpaceContext, 'camera' | 'fetchJson'>,
  notes: HTMLElement,
  invalidate: () => void,
): HeartInView {
  const picture = pictureInView(host, invalidate, context.fetchJson);
  const heart = heartView(host, context.camera, invalidate);
  notes.prepend(heart.story);
  let shows = 0;
  return {
    ...picture,
    entrance: (galaxy) => (galaxy === 'm87' ? heart.entrance : null),
    draw(view, key, ageGyr) {
      // Taken in today's universe, not one the clock has turned back.
      const inward = key === 'galaxy-m87' && ageGyr === TODAY;
      const other = picture.draw(view, inward ? null : key, ageGyr);
      const weight = heart.draw(view, inward);
      if (Math.abs(weight - shows) > 0.01) invalidate();
      shows = weight;
      return Math.max(other, weight);
    },
    paint: heart.paint,
    releaseStellar() {
      picture.releaseStellar();
      heart.leave();
    },
    dispose() {
      picture.dispose();
      heart.dispose();
    },
  };
}
