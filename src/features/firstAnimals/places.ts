/**
 * What the first animals' finds (#1757) share: a place from the Paleobiology Database, and the
 * Ediacara Member's age, an estimate, not a radiometric date. Pure.
 */

import type { Claim } from './finds';

/** A place from the Paleobiology Database: which of its points, and how it was set. */
export function pbdb(what: string): Claim {
  return { text: `Its point is the Paleobiology Database’s ${what}.`, sources: ['pbdb'] };
}

/**
 * The Ediacara Member's age, for the South Australian finds: an estimate from the rocks' place in
 * the sequence, since the member is undated.
 */
export const EDIACARA_MEMBER: Claim = {
  text: 'The Ediacara Member, South Australia, given as “~ 559–550 Ma” ([Evans et al. 2026](evans2026), p. 9): an estimate, not a radiometric date, as the member is “as yet undated” ([Matthews et al. 2021](matthews2021), MS p. 22). 554.5 Ma here, the middle of the estimate.',
  sources: ['evans2026', 'matthews2021'],
};

/** Chengjiang's age, from its own dating, for the finds of Cambrian Stage 3 in Yunnan. */
export const CHENGJIANG_AGE: Claim = {
  text: '“the youngest CA-ID-TIMS U-Pb date, 518.03 ± 0.69/0.71 Ma … provides the first robust maximum age of the Chengjiang biota” ([Yang et al. 2018](yang2018), MS ll. 36–38).',
  sources: ['yang2018'],
};

/** The Emu Bay Shale's age: its papers give a stage, the database a range. */
export const EMU_BAY_AGE: Claim = {
  text: '“the Emu Bay Shale (Cambrian Series 2, Stage 4) of South Australia” ([Paterson et al. 2020](patersonEdgecombe2020), p. 1): the paper gives no number. 514.1 Ma here, the middle of the Paleobiology Database’s 516–512.1 Ma for its collection 187498, the database’s age, not a paper’s.',
  sources: ['patersonEdgecombe2020', 'pbdb'],
};

/** Marble Canyon's age: no paper read gives a number or a stage for it. */
export const MARBLE_CANYON_AGE: Claim = {
  text: '“the youngest assemblage yet identified from the Burgess Shale” ([Caron et al. 2014](caron2014), p. 2), “a slightly younger one at Marble Canyon” ([Briggs 2015](briggs2015), p. 7). Cambrian Stage 5, inferred from the Burgess Shale’s, which “dates to Cambrian Stage 5” ([Edgecombe et al. 2015](edgecombe2015), p. 3). 501.8 Ma here, the middle of the Paleobiology Database’s 506.5–497 Ma for its collection 171308, the database’s age, not a paper’s.',
  sources: ['caron2014', 'briggs2015', 'edgecombe2015', 'pbdb'],
};
