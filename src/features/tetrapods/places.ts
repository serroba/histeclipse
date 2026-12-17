/**
 * What the four-limbed animals' finds (#1728) share: where a place comes from when its paper does
 * not give it, and the age the Tweed basin's finds take. Pure.
 */

import type { Claim } from './finds';

export const PBDB: Claim = {
  text: 'Its place is as the Paleobiology Database gives it.',
  sources: ['pbdb'],
};

/** A place from OpenStreetMap, where the database's point lies away from the place named. */
export function mapped(place: string): Claim {
  return {
    text: `Its place is ${place}, as OpenStreetMap gives it.`,
    sources: ['openStreetMap'],
  };
}

/**
 * The Tweed basin's finds, dated by their papers only to a stage, take the CM palynozone's age,
 * which Smithson et al. 2012 give for most of the Scottish sites.
 */
export const CM_ZONE =
  'For a number, 347.8 Ma here: most of the Scottish sites “belong to the claviger-macra (CM) palynozone, dated as 348 to 347.6 Ma” ([Smithson et al. 2012](smithson2012), Results).';

/** Burnmouth's place, from the grid reference its paper gives for Ossirarus. */
export const BURNMOUTH: Claim = {
  text: 'Its place is Burnmouth’s Ross cliffs, grid reference NT964606, as [Smithson et al. (2024)](smithson2024) give it for Ossirarus (p. 335).',
  sources: ['smithson2024'],
};
