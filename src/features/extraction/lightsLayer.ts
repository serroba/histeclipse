/**
 * The lights (#2076): each country glows on the ground where its name goes, as bright and as wide
 * as its fossil CO₂ that year, tinted by the fuel it burned most (`FUEL_TINT`). The mines
 * Jasansky et al. (2023) give production for glint white from the first year each reported.
 *
 * What they show is worked out in `model.ts` and `lightsMarks.ts`, and drawn by `groundLights.ts`.
 */

import type { LayerFactory } from '../../globe/layerHost';
import { groundLights } from './groundLights';
import { countryGlow, mineGlint } from './lightsMarks';
import type { Extraction } from './model';

export interface LightsInput {
  readonly extraction: Extraction;
  readonly year: number;
}

export const lightsLayer: LayerFactory<LightsInput | null> = (host) => {
  const ground = groundLights(host);
  return {
    update(input) {
      ground.update(
        input === null
          ? null
          : {
              glows: countryGlow(input.extraction, input.year),
              glints: mineGlint(input.extraction, input.year),
            },
      );
    },
    dispose() {
      ground.dispose?.();
    },
  };
};
