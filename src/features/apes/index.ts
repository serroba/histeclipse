/**
 * Our ape ancestors before Homo, as a feature (#1786), its front (#220): what it watches and when
 * it is wanted, loaded with the site. Its body (`body.ts`), the finds' marks and cards and "How
 * they walked", loads the first time the layer is on in deep time.
 */

import { lazyFeature } from '../lazyFeature';
import type { FinderStory } from '../feature';
import { NEEDS } from './needs';

export const apesFeature = lazyFeature({
  id: 'apes',
  needs: NEEDS,
  picks: 'ape',
  watches: (state) => [state.layers, state.mode, state.ma, state.deepScale],
  // On in deep time: it draws on the whole span only, but play eases near each find on any.
  wanted: (state) => state.layers.has('apes') && state.ma !== null,
  body: () => import('./body').then(({ mountApes }) => mountApes),
});

/**
 * The story as the animals' finder offers it (#1786): the layer on, played on the whole span from
 * just before Danuvius, slowly, since it crosses only 12 million years and its finds crowd the
 * last five.
 */
export const APES_STORY: FinderStory = {
  id: 'apes',
  layer: 'apes',
  title: 'Our ape ancestors before Homo',
  summary: 'How they walked, 7 to 2.5 million years ago: upright, climbing, or argued',
  words: [
    'ape',
    'apes',
    'hominin',
    'hominins',
    'australopithecus',
    'australopith',
    'lucy',
    'laetoli',
    'little foot',
    'sahelanthropus',
    'toumai',
    'orrorin',
    'ardipithecus',
    'ardi',
    'bipedalism',
    'bipedal',
    'walking upright',
    'human origins',
  ],
  fromMa: 12.5,
  maPerSecond: 0.25,
};
