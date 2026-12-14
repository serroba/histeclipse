/**
 * Horses, not a straight line, as a feature (#1772), its front (#220): what it watches and when it
 * is wanted, loaded with the site. Its body (`body.ts`), the finds' marks and cards and "The horse
 * bush", loads the first time the layer is on in deep time.
 */

import { lazyFeature } from '../lazyFeature';
import type { FinderStory } from '../feature';
import { NEEDS } from './needs';

export const horsesFeature = lazyFeature({
  id: 'horses',
  needs: NEEDS,
  picks: 'horse',
  watches: (state) => [state.layers, state.mode, state.ma, state.deepScale],
  // On in deep time: it draws on the whole span only, but play eases near each find on any.
  wanted: (state) => state.layers.has('horses') && state.ma !== null,
  body: () => import('./body').then(({ mountHorses }) => mountHorses),
});

/**
 * The story as the animals' finder offers it (#1772): the layer on, played on the whole span from
 * just before the PETM, slower than the others, since it crosses only 57 million years.
 */
export const HORSES_STORY: FinderStory = {
  id: 'horses',
  layer: 'horses',
  title: 'Horses, not a straight line',
  summary: 'From the PETM to today, toes and tooth crowns, a ladder or a bush',
  words: [
    'horse',
    'horses',
    'horse evolution',
    'equus',
    'eohippus',
    'hyracotherium',
    'dawn horse',
    'mesohippus',
    'miohippus',
    'merychippus',
    'hipparion',
    'pliohippus',
    'dinohippus',
    'hagerman horse',
    'stilt-legged horse',
    'przewalski',
    'botai',
    'domestic horse',
    'horse domestication',
  ],
  fromMa: 57,
  maPerSecond: 1,
};
