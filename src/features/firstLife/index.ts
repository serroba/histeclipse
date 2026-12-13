/**
 * First life as a feature (#1765), its front (#220): what it watches and when it is wanted,
 * loaded with the site. Its body (`body.ts`), the finds' marks and cards and "Traces of first
 * life", loads the first time the layer is on in deep time.
 */

import { lazyFeature } from '../lazyFeature';
import type { FinderStory } from '../feature';
import { NEEDS } from './needs';

export const firstLifeFeature = lazyFeature({
  id: 'firstLife',
  needs: NEEDS,
  picks: 'firstlife',
  watches: (state) => [state.layers, state.mode, state.ma, state.deepScale],
  // On in deep time: it draws on the eons' span, and play eases near each find.
  wanted: (state) => state.layers.has('firstLife') && state.ma !== null,
  body: () => import('./body').then(({ mountFirstLife }) => mountFirstLife),
});

/**
 * The story as the animals' finder offers it (#1765): the layer on, played on all of Earth's
 * history from just before the Jack Hills graphite, faster than the other stories, since it
 * crosses two billion years.
 */
export const FIRST_LIFE_STORY: FinderStory = {
  id: 'firstLife',
  layer: 'firstLife',
  title: 'First life',
  summary: 'The earliest traces of life, and how each is argued, from 4.1 to 2.5 billion years ago',
  words: [
    'first life',
    'earliest life',
    'origin of life',
    'oldest life',
    'oldest fossils',
    'luca',
    'stromatolite',
    'microbial mat',
    'microfossil',
    'biomarker',
    'great oxidation',
    'archean',
    'hadean',
    'isua',
    'pilbara',
    'jack hills',
    'apex chert',
    'strelley pool',
  ],
  fromMa: 4150,
  scale: 'eons',
  maPerSecond: 20,
};
