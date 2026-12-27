/**
 * The three ways the Forest loss layer is shown (#503): how much has been lost since 2000, what
 * cleared it, or the loss of the year shown.
 *
 * Apart from `forestLoss.ts`, as the state and the links know them without the files.
 */

export const FOREST_VIEWS = ['lost', 'cause', 'years'] as const;
export type ForestView = (typeof FOREST_VIEWS)[number];
