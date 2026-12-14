/**
 * The reef builders as a feature (#1770), its front (#220): what it watches and when it is wanted,
 * loaded with the site. Its body (`body.ts`), the finds' marks and cards and "Who built the
 * reefs", loads the first time the layer is on in deep time.
 */

import { lazyFeature } from '../lazyFeature';
import type { FinderStory } from '../feature';
import { NEEDS } from './needs';

export const reefsFeature = lazyFeature({
  id: 'reefs',
  needs: NEEDS,
  picks: 'reef',
  watches: (state) => [state.layers, state.mode, state.ma, state.deepScale],
  // On in deep time: it draws on the whole span only, but play eases near each find on any.
  wanted: (state) => state.layers.has('reefs') && state.ma !== null,
  body: () => import('./body').then(({ mountReefs }) => mountReefs),
});

/**
 * The story as the animals' finder offers it (#1770): the layer on, played on the whole span from
 * just before the Siberian archaeocyath reefs, faster than the other stories, since it crosses
 * more than 500 million years.
 */
export const REEFS_STORY: FinderStory = {
  id: 'reefs',
  layer: 'reefs',
  title: 'Reef builders',
  summary: 'Who built the reefs, from the Cambrian to today’s corals, and the crises between',
  words: [
    'reef',
    'reefs',
    'reef builders',
    'coral reef',
    'corals',
    'great barrier reef',
    'coral bleaching',
    'archaeocyath',
    'stromatoporoid',
    'rugose',
    'tabulate',
    'scleractinian',
    'rudist',
    'bryozoan',
    'microbialite',
    'capitan',
    'reef crisis',
    'reef gap',
  ],
  fromMa: 525,
  maPerSecond: 5,
};
