/**
 * The drawings to move on a clock's card (#1484): uranium–lead's concordia (#1489), and the
 * magnetic barcode with a section of rock to match against it (#1490), and tree rings' crossdating
 * (#1491), and luminescence's store, emptied and filling (#1492).
 */

import { THORIUM } from './thorium';
import type { MethodId } from '../sources/datingMethods';
import { BLEACH_DAYLIGHT, BLEACH_FIRE } from './bleachRefill';
import { OBSIDIAN_RIM } from './obsidianRim';
import { CONCORDIA } from './concordia';
import { CROSSDATING } from './crossdating';
import type { CardModel, MarkerCardContent } from './markerCard';
import { MATCHED_SECTION } from './matchedSection';
import { SHELL_CLOCK } from './shellClock';

const MODELS: Partial<Record<MethodId, CardModel>> = {
  obsidian: OBSIDIAN_RIM,
  'u-pb': CONCORDIA,
  'u-th': THORIUM,
  magnetostratigraphy: MATCHED_SECTION,
  dendro: CROSSDATING,
  osl: BLEACH_DAYLIGHT,
  tl: BLEACH_FIRE,
  aar: SHELL_CLOCK,
};

/** A method's card with its drawing to move, where it has one. */
export function withMethodModel(method: MethodId, card: MarkerCardContent): MarkerCardContent {
  const model = MODELS[method];
  return model === undefined ? card : { ...card, model };
}
