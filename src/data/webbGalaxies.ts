/** Redshifts and emission ages from landmarks 1.5.0. Images from ESA/Webb's
 * screen JPEGs, unchanged. See docs/cosmic-web.md for provenance. */
export const WEBB_GALAXIES = [
  {
    id: 'mom-z14',
    name: 'MoM-z14',
    redshift: 14.44,
    ageGyr: 0.283,
    image: 'weic2603a',
    credit: 'NASA, ESA, CSA, STScI, R. Naidu (MIT), Image Processing: J. DePasquale (STScI)',
    alt: 'The COSMOS field with MoM-z14 enlarged in the lower right. The small yellow source has a red tip.',
    story:
      'Look in the lower right inset. Webb’s NIRCam picked out this tiny source. Splitting its light into a spectrum with NIRSpec confirmed how far back we see it.',
    study: '[Naidu et al.](naidu2026MomZ14)',
  },
  {
    id: 'jades-gs-z14-0',
    name: 'JADES-GS-z14-0',
    redshift: 14.1793,
    ageGyr: 0.29,
    image: 'jades4',
    credit:
      'NASA, ESA, CSA, STScI, B. Robertson (UC Santa Cruz), B. Johnson (CfA), S. Tacchella (Cambridge), P. Cargile (CfA)',
    alt: 'Webb’s JADES field. An arrow in the upper right inset points to the redder of two neighbouring sources.',
    story:
      'The red source in the upper right inset is the galaxy. After Webb measured its spectrum, ALMA detected an oxygen line that refined the redshift quoted in the original image release.',
    study: '[Schouws et al.](schouws2025Jades)',
  },
  {
    id: 'jades-gs-z13-1-la',
    name: 'JADES-GS-z13-1-LA',
    redshift: 13.01,
    ageGyr: 0.327,
    image: 'weic2505c',
    credit:
      'ESA/Webb, NASA, CSA, STScI, J. Olmsted (STScI), S. Carniani (Scuola Normale Superiore), P. Jakobsen',
    alt: 'Webb NIRSpec spectrum with a narrow peak of hydrogen emission near 1.7 micrometres.',
    story:
      'The peak under the red arrow is Lyman-α light from hydrogen. Neutral gas scatters this light. An ionised region around the galaxy may have helped it escape.',
    study: '[Witstok et al.](witstok2025Lya)',
  },
] as const;

export type WebbGalaxy = (typeof WEBB_GALAXIES)[number];

export function webbTarget(key: string | null): WebbGalaxy | undefined {
  return WEBB_GALAXIES.find((item) => key === 'webb-' + item.id);
}
