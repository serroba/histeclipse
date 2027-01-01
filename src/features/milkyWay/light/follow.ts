/** The flight out to follow a light on its way to us (`followLight.ts`, which the far view loads). */

import type { Matrix3 } from '../../../astro/matrix';
import { GALAXY_VIEW } from '../../../state/slices/display';
import type { FeatureContext } from '../../feature';
import { lightCamera } from './lightCamera';

type Context = FeatureContext<'camera' | 'cards'>;

/** The age it opens at, the light of the farthest well on its way. */
const OPENS_AT = 7;

/** Out to the whole of what we can see, beside the path of the light from `source`, which left
 * when the universe was `ageGyr` old. */
export function lightFollower(
  context: Context,
  turned: () => Matrix3 | null,
): (source: { readonly id: string; readonly ageGyr: number }) => void {
  return ({ id, ageGyr }) => {
    const now = turned();
    if (now === null) return;
    const camera = lightCamera(id, now);
    context.change(
      (state) => ({
        ...state,
        ...GALAXY_VIEW,
        flare: null,
        close: null,
        epoch: null,
        galaxies: 'observed',
        cosmos: id,
        ageGyr: Math.max(OPENS_AT, ageGyr),
        cosmicScale: 'physical',
        camera,
      }),
      'step',
    );
    context.camera.setCamera(camera);
  };
}

/** To the light of the farthest galaxy measured, which lost ground to space at first. */
export function followLight(context: Context, turned: () => Matrix3 | null): () => void {
  const follow = lightFollower(context, turned);
  return () => {
    follow({ id: 'mom-z14', ageGyr: 0.283 });
  };
}
