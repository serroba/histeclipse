/**
 * Trees as a feature (#1602), its front (#220): what it watches and when it is wanted, loaded
 * with the site. Its body (`body.ts`), the finds' marks and cards and "The branches of the tree
 * family", loads the first time the layer is on in deep time.
 */

import { lazyFeature } from '../lazyFeature';
import type { FinderStory } from '../feature';
import { NEEDS } from './needs';

export const treesFeature = lazyFeature({
  id: 'trees',
  needs: NEEDS,
  picks: 'tree',
  watches: (state) => [state.layers, state.mode, state.ma, state.deepScale],
  // On in deep time: it draws on the whole span only, but play eases near each find on any.
  wanted: (state) => state.layers.has('trees') && state.ma !== null,
  body: () => import('./body').then(({ mountTrees }) => mountTrees),
});

/**
 * The story as the animals' finder offers it (#1602): the layer on, played on the whole span from
 * before the first forests towards today, at the other stories' pace.
 */
export const TREES_STORY: FinderStory = {
  id: 'trees',
  layer: 'trees',
  title: 'Trees',
  summary: 'The branches of the tree family, from the first forests to living trees',
  words: [
    'tree',
    'trees',
    'forest',
    'forests',
    'fossil forest',
    'wood',
    'petrified forest',
    'ginkgo',
  ],
  fromMa: 400,
  maPerSecond: 2,
};
