/**
 * Extraction's lights on the ground, whichever side of the fuel they show: the CO₂ of what each
 * country burns, or, switched, the coal, oil and gas it digs up (#2077). One side is lit at a time.
 */

import type { FuelSide } from '../../state/slices/extraction';
import type { digging } from './digging';
import type { lightsLayer } from './lightsLayer';
import { heldYear, type Extraction } from './model';
import { lightsHeld } from './paths';

/** What is said of the lights, beside what is said of the halo. */
type Told = NonNullable<ReturnType<ReturnType<typeof digging>['told']>>;

const NOTHING: Told = { note: '', key: [], said: '', brief: null };

export function ground(
  burned: ReturnType<typeof lightsLayer>,
  dug: ReturnType<typeof digging>,
): {
  /** Light one side in a year, and say what the lights are; `ahead` where the year is past today. */
  light(side: FuelSide, extraction: Extraction, year: number, ahead: boolean): Told;
  clear(): void;
} {
  return {
    light(side, extraction, year, ahead) {
      if (side === 'dug') {
        burned.update(null);
        dug.update({ extraction, year });
        return dug.told(year) ?? NOTHING;
      }
      dug.update(null);
      burned.update({ extraction, year: heldYear(extraction, year) });
      return ahead ? { ...NOTHING, brief: lightsHeld(extraction.last) } : NOTHING;
    },
    clear() {
      burned.update(null);
      dug.update(null);
    },
  };
}

/** Sentences said together, those there are. */
export const together = (...parts: readonly string[]): string => parts.filter(Boolean).join(' ');
