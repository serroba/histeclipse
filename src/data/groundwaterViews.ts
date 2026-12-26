/**
 * The two ways the Groundwater layer is shown (#2081): each aquifer's trend since 2000, or how
 * deep the water was in the year shown, against 2000.
 *
 * Apart from `groundwater.ts`, as the state and the links know them without the file.
 */

export const GROUNDWATER_VIEWS = ['trend', 'years'] as const;
export type GroundwaterView = (typeof GROUNDWATER_VIEWS)[number];
