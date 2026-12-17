/**
 * Feathered animals as a feature (#1575), its front (#220): what it watches and when it is
 * wanted, loaded with the site. Its body (`body.ts`), the finds' marks and cards, loads the first
 * time the layer is on in deep time.
 */

import { lazyFeature } from '../lazyFeature';
import type { FinderStory } from '../feature';
import { NEEDS } from './needs';

export const feathersFeature = lazyFeature({
  id: 'feathers',
  needs: NEEDS,
  picks: 'feather',
  watches: (state) => [state.layers, state.mode, state.ma, state.deepScale],
  // On in deep time: it draws on the whole span only, but play eases near each find on any.
  wanted: (state) => state.layers.has('feathers') && state.ma !== null,
  body: () => import('./body').then(({ mountFeathers }) => mountFeathers),
});

/**
 * The story as the animals' finder offers it (#1575): the layer on, played on the whole span
 * from before the first finds towards today. At 2 million years a second, as an animal's story
 * of about a hundred million years plays (`life/telling.ts`), the finds take about a minute.
 */
export const FEATHERS_STORY: FinderStory = {
  id: 'feathers',
  layer: 'feathers',
  title: 'Feathered animals',
  summary: 'How feathers evolved, from Jurassic fossils to Australian museum specimens',
  words: [
    'feather',
    'feathers',
    'feathered',
    'feathered animals',
    'feathered dinosaurs',
    'dinosaur feathers',
    'how feathers evolved',
    'bird origin',
    'origin of birds',
    'birds origin',
    'first birds',
    'early birds',
  ],
  fromMa: 170,
  maPerSecond: 2,
};
