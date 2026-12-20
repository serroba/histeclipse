/**
 * Redshifts a later paper reads differently from the same spectra (#1952). Heintz et al.
 * (2026, a preprint) fit each NIRSpec spectrum with damped Lyman-α absorption, and reads
 * redshifts from the Lyman break alone differently, most of them lower: Table 1, column 4. Both are shown;
 * the reader compares. Only those that move by more than 0.02 are listed.
 */
export const REVISED_REDSHIFTS: Readonly<Record<string, number>> = {
  'jades-gs-z14-1': 14.0848,
  'jades-gs-z13-0': 12.8479,
  'jades-gs-z13-1-la': 12.7959,
  'jades-gs-z11-0': 11.0979,
  'maisies-galaxy': 11.3408,
  'ceers2-588': 11.1962,
};

export const REVISION_SOURCE = 'https://arxiv.org/pdf/2606.30787#page=3';
