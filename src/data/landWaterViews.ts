/**
 * The two ways the Land water layer is shown (#506): how fast each place has lost or gained water
 * since 2003, or how much it held in the year shown, against the average.
 *
 * Apart from `landWater.ts`, as the state and the links know them without the files.
 */

export const LAND_WATER_VIEWS = ['trend', 'years'] as const;
export type LandWaterView = (typeof LAND_WATER_VIEWS)[number];
