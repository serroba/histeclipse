/**
 * Flowers as a feature (#1599), its front (#220): what it watches and when it is wanted, loaded
 * with the site. Its body (`body.ts`), the finds' marks and cards and "How flowers arose", loads
 * the first time the layer is on in deep time.
 */

import { lazyFeature } from '../lazyFeature';
import type { FinderStory } from '../feature';
import { NEEDS } from './needs';

export const flowersFeature = lazyFeature({
  id: 'flowers',
  needs: NEEDS,
  picks: 'flower',
  watches: (state) => [state.layers, state.mode, state.ma, state.deepScale],
  // On in deep time: it draws on the whole span only, but play eases near each find on any.
  wanted: (state) => state.layers.has('flowers') && state.ma !== null,
  body: () => import('./body').then(({ mountFlowers }) => mountFlowers),
});

/**
 * The story as the animals' finder offers it (#1599): the layer on, played on the whole span from
 * before the Jurassic claims towards today, at the feathered animals' pace.
 */
export const FLOWERS_STORY: FinderStory = {
  id: 'flowers',
  layer: 'flowers',
  title: 'Flowers',
  summary: 'How flowering plants arose, from the first pollen to the first grasses',
  words: [
    'flower',
    'flowers',
    'flowering',
    'flowering plants',
    'angiosperm',
    'angiosperms',
    'pollen',
    'origin of flowers',
    'first flowers',
    'how flowers evolved',
    'abominable mystery',
  ],
  fromMa: 180,
  maPerSecond: 2,
};
