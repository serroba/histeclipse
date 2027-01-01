/**
 * A telescope told of beside the view once the camera is there: why it is among the most
 * significant comes first. Its model stands in the scene, so its story has only a word on how
 * that was made.
 */

import { telescopeCard } from '../../data/telescopeCard';
import type { Telescope } from '../../data/telescopes';
import { telescopeModel } from '../../models/telescopeModels';
import type { MarkerCardContent } from '../../ui/markerCard';

export function telescopeStory(telescope: Telescope): MarkerCardContent {
  const { title, facts, links, note } = telescopeCard(telescope);
  const model = telescopeModel(telescope.id);
  return {
    title,
    facts: [
      ['What', note],
      ...facts,
      ...(model === undefined ? [] : [['The model', model.caption] as const]),
    ],
    links,
  };
}
