/**
 * Extraction's lights on the ground, whichever side of the fuel they show: the CO₂ of what each
 * country burns, or, switched, the coal, oil and gas it digs up, or the places it comes from
 * (#2077); or where what people have made stands (#2080). One side is lit at a time.
 */

import type { Brief } from '../../state/activeLayers';
import type { LoadOnce } from '../../state/loadOnce';
import type { FuelSide } from '../../state/slices/extraction';
import type { lightsLayer } from './lightsLayer';
import { heldYear, type Extraction } from './model';
import { lightsHeld } from './paths';

/** What is said of the lights, beside what is said of the halo. */
interface Told {
  readonly note: string;
  /** The evidence on the map, including when it covers a different year from the figure. */
  readonly evidence: string;
  /** The colours' key, where there are lights. */
  readonly key: readonly { readonly name: string; readonly colour: string }[];
  readonly said: string;
  readonly brief: Brief | null;
}

/** What the lights show: a side of the fuel, or where what people have made stands (#2080). */
export type LightsSide = FuelSide | 'built';

/** A side that is fetched the first time the reader asks for it. */
export interface Side {
  readonly load: Pick<LoadOnce<unknown>, 'want' | 'report'>;
  /** Light the ground in a year, once its files have come; null takes the lights away. */
  update(shown: { readonly extraction: Extraction; readonly year: number } | null): void;
  /** Said of the lights in a year: nothing until the files have come. */
  told(year: number): Told | null;
}

const EMPTY = { note: '', key: [], said: '', brief: null };

export function ground(
  burned: ReturnType<typeof lightsLayer>,
  sides: Readonly<Record<Exclude<LightsSide, 'burned'>, Side>>,
): {
  /** Fetch what a side needs, the first time it is asked for. */
  want(side: LightsSide): void;
  /** How a side's files stand; none where it needs no more than the record. */
  loads(side: LightsSide): readonly Side['load'][];
  /** Light one side in a year, and say what the lights are; `ahead` where the year is past today. */
  light(side: LightsSide, extraction: Extraction, year: number, ahead: boolean): Told;
  clear(): void;
} {
  const all = Object.values(sides);
  return {
    want(side) {
      if (side !== 'burned') sides[side].load.want();
    },
    loads: (side) => (side === 'burned' ? [] : [sides[side].load]),
    light(side, extraction, year, ahead) {
      const lit = side === 'burned' ? null : sides[side];
      for (const other of all) if (other !== lit) other.update(null);
      if (lit !== null) {
        burned.update(null);
        lit.update({ extraction, year });
        return (
          lit.told(year) ?? {
            ...EMPTY,
            evidence:
              lit.load.report(true)?.state === 'failed' ? 'lights unavailable' : 'loading lights…',
          }
        );
      }
      const held = heldYear(extraction, year);
      burned.update({ extraction, year: held });
      return {
        ...EMPTY,
        evidence: `fuel burned ${String(held)}`,
        brief: ahead ? lightsHeld(extraction.last) : null,
      };
    },
    clear() {
      burned.update(null);
      for (const side of all) side.update(null);
    },
  };
}

/** Sentences said together, those there are. */
export const together = (...parts: readonly string[]): string => parts.filter(Boolean).join(' ');
