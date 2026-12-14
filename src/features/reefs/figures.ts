/**
 * The picture each card of the reef builders shows (#1770), chosen by hand, by the find's id: a
 * panel of the reef's own paper cropped where the paper is open (CC BY, CC BY-SA, kept with its
 * licence and credit); else a Wikimedia Commons photograph of the reef's own place, said as such;
 * else a link to the figure in its closed paper, its number checked against the caption; else
 * none, with why. Polished building stone, the National Park Service's colouring-book drawing of
 * the Chazy reef, and the Rötelwand paper's photographs credited to others are not used. Each
 * era's choices are kept beside its finds.
 */

import type { StoryFigures } from '../findFigures';
import { CENOZOIC_FIGURES } from './figuresCenozoic';
import { LATE_PALAEOZOIC_FIGURES } from './figuresLatePalaeozoic';
import { MESOZOIC_FIGURES } from './figuresMesozoic';
import { PALAEOZOIC_FIGURES } from './figuresPalaeozoic';
import type { ReefId } from './finds';

export const REEF_FIGURES: StoryFigures<ReefId> = {
  ...PALAEOZOIC_FIGURES,
  ...LATE_PALAEOZOIC_FIGURES,
  ...MESOZOIC_FIGURES,
  ...CENOZOIC_FIGURES,
};
