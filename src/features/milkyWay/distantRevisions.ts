/**
 * Redshifts a later paper reads differently from the same spectra (#1952). Heintz et al.
 * (2026, a preprint) search each NIRSpec spectrum for emission lines, mostly C III] λ1909, and
 * give the redshift they find in Table 1, column 4, good to about 0.02; it is not a fit of the
 * break, which dense gas around a galaxy can push too high (columns 5 and 6). Most read lower
 * than the redshift first published, two higher. Both are shown; the reader compares. Only those
 * that move by more than 0.02 are listed. JADES-GS-z13-1-LA is one: its Lyman-α emission and
 * break gave 13.05; its lines in this paper give 12.80.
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
