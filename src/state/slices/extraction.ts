/**
 * What Extraction and Metals show (#2072): part of how things are shown (`display.ts`).
 *
 * In a link:
 * - `halo` is the curve Extraction's halo carries round the Earth (#2184), such as `population`.
 *   Absent is `co2`, the world's fossil CO₂.
 * - `fuel=dug` has Extraction's lights show the coal, oil and gas each country digs up (#2077).
 *   `fuel=wells` has them show where oil and gas wells have been drilled, by the decade.
 *   `fuel=fields` has them show today's oil and gas fields and coal mines, each from the year
 *   it opened.
 *   `fuel=places` has them show the fires at oil and gas fields. Absent is `burned`, the CO₂ of
 *   what each country burns.
 * - `metal` is the one the Metals layer shows (#2075), such as `gold`. Absent is `copper`.
 *   `metalLights=land` has its lights show the land cleared for mines of every kind (#2078).
 *   Absent is `countries`, where the metal comes from.
 *   `metalsAs=cubes` shows each metal as one cube at true size. Absent is on the globe.
 */

import { HALO_CURVES, type HaloCurveId } from '../../data/haloCurves';
import { METALS, type MetalId } from '../../data/metals';
import { choice, type Params } from '../slice';

/** What Extraction's lights show: each country's fuel burned, or dug up, or where from (#2077). */
export const FUEL_SIDES = ['burned', 'dug', 'wells', 'fields', 'places'] as const;
export type FuelSide = (typeof FUEL_SIDES)[number];

/** What the Metals layer's lights show: who produced the metal, or the land mines took (#2078). */
export const METAL_LIGHTS = ['countries', 'land'] as const;
export type MetalLights = (typeof METAL_LIGHTS)[number];

/** How the Metals layer shows its metals (#2075). */
export const METALS_AS = ['globe', 'cubes'] as const;
type MetalsAs = (typeof METALS_AS)[number];

export interface ExtractionState {
  /** The curve Extraction's halo carries round the Earth (#2184). */
  readonly halo: HaloCurveId;
  /** What Extraction's lights show of each country's fuel (#2077). */
  readonly fuel: FuelSide;
  /** The metal the Metals layer shows (#2075). */
  readonly metal: MetalId;
  /** What its lights show (#2078). */
  readonly metalLights: MetalLights;
  /** How that layer shows them: on the globe, or each as one cube of all of it. */
  readonly metalsAs: MetalsAs;
}

export const EXTRACTION_DEFAULTS: ExtractionState = {
  halo: 'co2',
  fuel: 'burned',
  metal: 'copper',
  metalLights: 'countries',
  metalsAs: 'globe',
};

export const EXTRACTION_PARAMS: Params<ExtractionState> = {
  halo: choice('halo', HALO_CURVES, EXTRACTION_DEFAULTS.halo),
  fuel: choice('fuel', FUEL_SIDES, EXTRACTION_DEFAULTS.fuel),
  metal: choice('metal', METALS, EXTRACTION_DEFAULTS.metal),
  metalLights: choice('metalLights', METAL_LIGHTS, EXTRACTION_DEFAULTS.metalLights),
  metalsAs: choice('metalsAs', METALS_AS, EXTRACTION_DEFAULTS.metalsAs),
};
