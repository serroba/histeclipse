/**
 * The dinosaurs as a feature (#1767), its front (#220): what it watches and when it is wanted,
 * loaded with the site. Its body (`body.ts`), the finds' marks and cards and "The dinosaur tree",
 * loads the first time the layer is on in deep time.
 */

import { lazyFeature } from '../lazyFeature';
import type { FinderStory } from '../feature';
import { NEEDS } from './needs';

export const dinosaursFeature = lazyFeature({
  id: 'dinosaurs',
  needs: NEEDS,
  picks: 'dinosaur',
  watches: (state) => [state.layers, state.mode, state.ma, state.deepScale],
  // On in deep time: it draws on the whole span only, but play eases near each find on any.
  wanted: (state) => state.layers.has('dinosaurs') && state.ma !== null,
  body: () => import('./body').then(({ mountDinosaurs }) => mountDinosaurs),
});

/**
 * The story as the animals' finder offers it (#1767): the layer on, played on the whole span from
 * just before the first kin's footprints, at the other stories' pace.
 */
export const DINOSAURS_STORY: FinderStory = {
  id: 'dinosaurs',
  layer: 'dinosaurs',
  title: 'The dinosaurs',
  summary: 'From their first kin to the impact, lineage by lineage, and what is argued',
  words: [
    'dinosaurs',
    'dinosaur tree',
    'first dinosaurs',
    'origin of dinosaurs',
    'ornithoscelida',
    'saurischia',
    'ornithischia',
    'sauropod',
    'titanosaur',
    'triceratops',
    'tyrannosaurus',
    't. rex',
    'spinosaurus',
    'herrerasaurus',
    'eoraptor',
    'ischigualasto',
    'tanis',
    'dinosaur extinction',
  ],
  fromMa: 255,
  maPerSecond: 2,
};
