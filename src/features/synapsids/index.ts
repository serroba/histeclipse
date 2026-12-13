/**
 * The road to mammals as a feature (#1759), its front (#220): what it watches and when it is
 * wanted, loaded with the site. Its body (`body.ts`), the finds' marks and cards and "From jaw to
 * ear", loads the first time the layer is on in deep time.
 */

import { lazyFeature } from '../lazyFeature';
import type { FinderStory } from '../feature';
import { NEEDS } from './needs';

export const synapsidsFeature = lazyFeature({
  id: 'synapsids',
  needs: NEEDS,
  picks: 'synapsid',
  watches: (state) => [state.layers, state.mode, state.ma, state.deepScale],
  // On in deep time: it draws on the whole span only, but play eases near each find on any.
  wanted: (state) => state.layers.has('synapsids') && state.ma !== null,
  body: () => import('./body').then(({ mountSynapsids }) => mountSynapsids),
});

/**
 * The story as the animals' finder offers it (#1759): the layer on, played on the whole span from
 * before the first synapsids, at the other stories' pace.
 */
export const SYNAPSIDS_STORY: FinderStory = {
  id: 'synapsids',
  layer: 'synapsids',
  title: 'The road to mammals',
  summary: 'The synapsids, find by find, as the jaw’s hinge bones became the bones of the ear',
  words: [
    'road to mammals',
    'synapsid',
    'synapsids',
    'mammal-like reptiles',
    'pelycosaur',
    'therapsid',
    'cynodont',
    'dimetrodon',
    'lystrosaurus',
    'thrinaxodon',
    'morganucodon',
    'middle ear',
    'ear bones',
    'jaw joint',
    'first mammals',
    'origin of mammals',
  ],
  fromMa: 315,
  maPerSecond: 2,
};
