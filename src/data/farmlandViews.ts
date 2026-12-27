/**
 * The three ways the Farmland layer is shown (#503): cropland and grazing land together, or one
 * of them alone.
 *
 * Apart from `farmland.ts`, as the state and the links know them without the files.
 */

export const FARMLAND_VIEWS = ['both', 'cropland', 'grazing'] as const;
export type FarmlandView = (typeof FARMLAND_VIEWS)[number];
