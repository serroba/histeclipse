/**
 * Metals' lights as the land mines took (#2078), in place of the countries a metal comes from: the
 * file, fetched the first time the reader asks for it, the lights, and what is said of them. What
 * they show is worked out in `landCleared.ts`.
 */

import { loadMinedLand, type MinedLand } from '../../../data/minedLand';
import type { Brief } from '../../../state/activeLayers';
import { loadOnce, type LoadOnce } from '../../../state/loadOnce';
import type { FeatureContext } from '../../feature';
import { kept } from '../kept';
import { DATED, DATED_HEART, REGROWN, UNDATED } from '../places/dated';
import { placesLayer } from '../places/placesLayer';
import type { Producer } from '../producers';
import { closeness } from './closeUp';
import {
  landBrief,
  landKey,
  landLight,
  landNote,
  landSaid,
  mostCleared,
  mostLand,
  outlinesNote,
  stepsBy,
} from './landCleared';
import { mineOutlines } from './outlines';

const NONE: readonly Producer[] = [];

/** Close up the lights give way to the outlines, but stay: a small mine has no outline. */
const from = (distance: number): number => 1 - 0.65 * closeness(distance);

/** What is said of the land in a year: by the list, in words, and on the layer's chip. */
interface LandTold {
  readonly sample: string;
  readonly note: string;
  readonly key: ReturnType<typeof landKey>;
  readonly said: string;
  readonly brief: Brief | null;
}

interface MinedLandLights {
  /** Fetch the land, if it has not been. */
  want(): void;
  /** What is on its way: the land, and close up the mines' outlines. */
  loads(): readonly LoadOnce<unknown>[];
  clear(): void;
  /** Light the ground in a year, with the outlines in the squares the camera is close over. */
  light(year: number, squares: readonly string[]): readonly Producer[];
  told(year: number, close: boolean): LandTold;
}

export function minedLand(context: FeatureContext): MinedLandLights {
  const load = loadOnce<MinedLand>({
    fetch: () => loadMinedLand(context.fetchJson),
    what: 'the land cleared for mines',
    context,
  });
  const unknown = context.globe.addLayer(placesLayer);
  const cleared = context.globe.addLayer(placesLayer);
  const regrown = context.globe.addLayer(placesLayer);
  const outlines = mineOutlines(context);
  const scale = kept(mostLand);
  // The same until a step is over, so each is made once.
  const lit = kept(landLight);
  const named = kept(mostCleared);

  return {
    want() {
      load.want();
    },
    loads: () => [load, ...outlines.loads()],
    clear() {
      unknown.update(null);
      cleared.update(null);
      regrown.update(null);
      outlines.show([], 0);
    },
    /** Once the file has come; and give the countries to name. */
    light(year, squares) {
      const land = load.value();
      const over = land === null ? 0 : stepsBy(land, year);
      if (land === null || over === 0) {
        this.clear();
        return NONE;
      }
      const at = land.cells;
      const light = lit(land, over, scale(land));
      unknown.update(
        light.unknown === null
          ? null
          : { at, light: light.unknown, tint: UNDATED, heart: UNDATED, adds: false, from },
      );
      cleared.update({
        at,
        light: light.cleared,
        tint: DATED,
        heart: DATED_HEART,
        adds: false,
        from,
      });
      regrown.update({
        at,
        light: light.regrown,
        tint: REGROWN,
        heart: REGROWN,
        adds: false,
        from,
      });
      outlines.show(squares, over);
      return named(land, over);
    },
    told(year, close) {
      const land = load.value();
      if (land === null) {
        const sample = load.status() === 'loading' ? 'Loading land…' : 'Land unavailable';
        return { sample, note: '', key: [], said: sample, brief: null };
      }
      const end = land.ends[stepsBy(land, year) - 1];
      return {
        sample:
          end === undefined
            ? `Land lights from ${String(land.ends[0])}`
            : `All mined land ${String(end)}`,
        note: `${landNote(land, year)}${outlinesNote(land, year, close)}`,
        key: landKey(land, year),
        said: landSaid(land, year),
        brief: landBrief(land, year),
      };
    },
  };
}
