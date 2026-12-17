/**
 * Grasses and grasslands, as a feature (#1781), its front (#220): what it watches and when it is
 * wanted, loaded with the site. Its body (`body.ts`), the finds' marks and cards and "Where the
 * grass spread", loads the first time the layer is on in deep time.
 */

import { lazyFeature } from '../lazyFeature';
import type { FinderStory } from '../feature';
import { NEEDS } from './needs';

export const grasslandsFeature = lazyFeature({
  id: 'grasslands',
  needs: NEEDS,
  picks: 'grass',
  watches: (state) => [state.layers, state.mode, state.ma, state.deepScale],
  // On in deep time: it draws on the whole span only, but play eases near each find on any.
  wanted: (state) => state.layers.has('grasslands') && state.ma !== null,
  body: () => import('./body').then(({ mountGrasslands }) => mountGrasslands),
});

/**
 * The story as the animals' finder offers it (#1781): the layer on, played on the whole span from
 * just before the oldest grass on a dinosaur's teeth, a little faster than the horses, since it
 * crosses 115 million years.
 */
export const GRASSLANDS_STORY: FinderStory = {
  id: 'grasslands',
  layer: 'grasslands',
  title: 'Grasses and grasslands',
  summary: 'From grass on dinosaurs’ teeth to today: phytoliths, pollen, teeth, isotopes and soils',
  words: [
    'grass',
    'grasses',
    'grassland',
    'grasslands',
    'savanna',
    'savannah',
    'prairie',
    'steppe',
    'poaceae',
    'phytolith',
    'phytoliths',
    'c4',
    'c4 grass',
    'c4 grasses',
    'hypsodonty',
    'paleosol',
    'pikermi',
    'siwalik',
  ],
  fromMa: 115,
  maPerSecond: 2,
};
