/**
 * The telescopes' pictures for their stories (#798): asked for with the first craft told of, not
 * before, and asked again by the next if they could not be loaded.
 */

import {
  loadTelescopePictures,
  picturesOf,
  type TelescopePictures,
} from '../../data/telescopePictures';
import type { CardPictures } from '../../ui/pictureStrip';
import { errorMessage } from '../../util/errors';
import type { FeatureContext } from '../feature';

interface CraftPictures {
  /** A craft's pictures, once they are known; none for most craft. */
  of(craft: string): CardPictures | undefined;
  /** Ask for them, once; `then` runs when they have come. */
  ask(then: () => void): void;
}

export function craftPictures(
  context: Pick<FeatureContext, 'base' | 'fetchJson' | 'notify'>,
): CraftPictures {
  let pictures: TelescopePictures | null = null;
  let asked = false;
  return {
    of: (craft) => picturesOf(pictures, craft, context.base),
    ask(then) {
      if (asked) return;
      asked = true;
      loadTelescopePictures(`${context.base}data/telescope-pictures.json`, context.fetchJson).then(
        (all) => {
          pictures = all;
          then();
        },
        (error: unknown) => {
          asked = false;
          context.notify(`Could not load the telescopes’ pictures: ${errorMessage(error)}`);
        },
      );
    },
  };
}
