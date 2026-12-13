/**
 * First animals as a feature (#1757), its front (#220): what it watches and when it is wanted,
 * loaded with the site. Its body (`body.ts`), the finds' marks and cards and "The early animal
 * tree", loads the first time the layer is on in deep time.
 */

import { lazyFeature } from '../lazyFeature';
import type { FinderStory } from '../feature';
import { NEEDS } from './needs';

export const firstAnimalsFeature = lazyFeature({
  id: 'firstAnimals',
  needs: NEEDS,
  picks: 'firstanimal',
  watches: (state) => [state.layers, state.mode, state.ma, state.deepScale],
  // On in deep time: it draws on the whole span and the eons', and play eases near each find.
  wanted: (state) => state.layers.has('firstAnimals') && state.ma !== null,
  body: () => import('./body').then(({ mountFirstAnimals }) => mountFirstAnimals),
});

/**
 * The story as the animals' finder offers it (#1757): the layer on, played on all of Earth's
 * history, since its oldest finds are older than the 540 Myr span, from just before the Weng'an
 * embryo-like fossils, at the other stories' pace.
 */
export const FIRST_ANIMALS_STORY: FinderStory = {
  id: 'firstAnimals',
  layer: 'firstAnimals',
  title: 'First animals',
  summary:
    'From the Ediacaran’s fronds to the Cambrian explosion’s first animals of today’s groups',
  words: [
    'first animals',
    'early animals',
    'origin of animals',
    'cambrian explosion',
    'cambrian',
    'ediacaran',
    'ediacara',
    'dickinsonia',
    'charnia',
    'kimberella',
    'cloudina',
    'burgess shale',
    'chengjiang',
    'anomalocaris',
    'opabinia',
    'sponge',
  ],
  fromMa: 612,
  scale: 'eons',
  maPerSecond: 2,
};
