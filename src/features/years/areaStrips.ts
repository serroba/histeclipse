/**
 * What we take from the land and the sea, drawn as one filled line each under the years' slider:
 * the room for water behind dams, the world's fertiliser, its catch from the sea (#2081) and the
 * land built over (#2349). Each record is loaded the first time its layer is on over the years.
 */

import { loadBuiltUpWorld } from '../../data/builtUpWorld';
import { loadDamsWorld } from '../../data/damsWorld';
import { loadFertiliserWorld } from '../../data/fertiliserWorld';
import { loadFishing } from '../../data/fishing';
import type { LoadOnce } from '../../state/loadOnce';
import type { Layer, ViewState } from '../../state/viewState';
import type { PartContext } from '../part';
import { createAreaStrip } from './areaStrip';
import { builtUpShown } from './builtUpStrip';
import { damsShown } from './damsStrip';
import { fertiliserShown } from './fertiliserStrip';
import { fishingShown } from './fishingStrip';

/** Their layers, in the order they are stacked. */
export const AREA_LAYERS = [
  'dams',
  'fertiliser',
  'fishing',
  'builtUp',
] as const satisfies readonly Layer[];

export interface AreaStrips {
  readonly roots: Readonly<Record<(typeof AREA_LAYERS)[number], HTMLElement>>;
  /** Draw them for the view and the years shown. */
  show(state: ViewState, shown: { readonly first: number; readonly last: number }): void;
}

export function areaStrips(
  { base, fetchJson, why }: Pick<PartContext, 'base' | 'fetchJson' | 'why'>,
  once: <T>(what: string, fetch: () => Promise<T>) => LoadOnce<T>,
  onYear: (year: number) => void,
): AreaStrips {
  const dams = createAreaStrip('dams', onYear, why('dams', 'Dams'));
  const fertiliser = createAreaStrip('fertiliser', onYear, why('fertiliser', 'Fertiliser'));
  const fishing = createAreaStrip('fishing', onYear, why('fishing', 'Fishing'));
  const builtUp = createAreaStrip('built-up', onYear, why('builtUp', 'Built-up land'));
  const room = once('the room behind dams', () => loadDamsWorld(base, fetchJson));
  const used = once('how much fertiliser the world uses', () =>
    loadFertiliserWorld(base, fetchJson),
  );
  const landed = once('the fish landed from the sea', () => loadFishing(base, fetchJson));
  const built = once('how much of the world is built up', () => loadBuiltUpWorld(base, fetchJson));
  return {
    roots: {
      dams: dams.root,
      fertiliser: fertiliser.root,
      fishing: fishing.root,
      builtUp: builtUp.root,
    },
    show(state, shown) {
      dams.render(damsShown(state, room, shown));
      fertiliser.render(fertiliserShown(state, used, shown));
      fishing.render(fishingShown(state, landed, shown));
      builtUp.render(builtUpShown(state, built, shown));
    },
  };
}
