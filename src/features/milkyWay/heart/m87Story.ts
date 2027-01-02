/**
 * What the zoom into M87 tells, stretch by stretch: where the view has come to, in everyday
 * words, whose picture it is, and how wide the view is against something known. The words go
 * with the pictures (`m87Pictures.ts`).
 *
 * Pure: no DOM.
 */

import { SOURCES } from '../../../sources/registry';
import type { StretchIn } from './wayIn';

/** A stretch of the way in, as many arcseconds across as it says. */
export interface Stretch extends StretchIn {
  readonly id: 'jet' | 'between' | 'base' | 'hole';
  /** Whose pictures are in view: the credit ESO's page asks for, unaltered. */
  readonly credit?: string;
  /** How it is known. */
  readonly seen?: string;
}

/** ESO's pages of the pictures. */
const ESO = SOURCES.esoPictures.url;

export const M87_WAY_IN: readonly Stretch[] = [
  {
    id: 'jet',
    from: 62,
    stop: 27,
    name: 'Jet',
    title: 'A jet from the heart of the galaxy',
    text: 'Something at the centre fires out this stream of particles, some 5,000 light-years long. Closer in, the view turns from light to radio waves: the stars vanish and the jet stays. Its fine lines follow how the waves are polarised, a sign of the magnetic field there ([Goddi et al. 2021](goddi2021M87)).',
    seen: 'Seen in visible light, then in radio waves, shown in orange.',
    credit: 'ALMA (ESO/NAOJ/NRAO), Goddi et al.',
  },
  {
    id: 'between',
    from: 0.7,
    stop: 0.2,
    name: 'In between',
    title: 'Further in',
    text: 'We have no picture to show of this stretch. The dot marks the centre, where the next one begins. Keep zooming.',
  },
  {
    id: 'base',
    from: 70e-3,
    stop: 1.6e-3,
    name: 'Start of the jet',
    title: 'Where the jet begins',
    text: 'Radio telescopes far apart, working as one, see the jet leave a small bright core, wide and brightest along its edges. The black hole is inside that core ([Kravchenko et al. 2020](kravchenko2020M87); [Lu et al. 2023](lu2023M87)).',
    seen: 'Seen in radio waves. The colours stand for brightness.',
    credit:
      'VLBA (NRAO), Kravchenko et al.; then R.-S. Lu (SHAO), E. Ros (MPIfR), S. Dagnello (NRAO/AUI/NSF)',
  },
  {
    id: 'hole',
    from: 330e-6,
    stop: 110e-6,
    name: 'Black hole',
    title: 'The first black hole ever pictured',
    text: 'Light from hot gas bends round it in a ring. The dark middle is its shadow ([EHT 2019](ehtM87PaperI)).',
    seen: 'Seen in radio waves, by telescopes across the Earth. The colours stand for brightness.',
    credit: 'EHT Collaboration',
  },
];

/** Where each picture's own page is, for its credit to link to. */
export const M87_PAGES: Readonly<Record<Stretch['id'], readonly string[]>> = {
  jet: [`${ESO}eso2105d/`],
  between: [],
  base: [`${ESO}eso2105c/`, `${ESO}eso2305a/`],
  hole: [`${ESO}eso1907a/`],
};

/** The stretch a view `across` arcseconds wide is in: none while the whole galaxy is in it. */
export function stretchAt(across: number): Stretch | undefined {
  return M87_WAY_IN.findLast(({ from }) => across <= from);
}

/** Light-years to the star nearest the Sun, Proxima Centauri. */
const NEAREST_STAR_LY = 4.2;
/** About how wide the Milky Way's disc of stars is, light-years. */
const MILKY_WAY_LY = 100_000;
const AU_PER_LY = 63_241;
/** Neptune's orbit across, in AU. */
const NEPTUNE_ACROSS_AU = 60;

const rounded = (value: number): string =>
  value.toLocaleString('en-US', { maximumSignificantDigits: 2 });

/** How wide a view is: in light-years, and against something known. */
export function widthInWords(lightYears: number): readonly [width: string, against: string] {
  const said = rounded(lightYears);
  const width = `${said} light-year${said === '1' ? '' : 's'} wide`;
  if (lightYears >= MILKY_WAY_LY / 10)
    return [width, `${rounded(lightYears / MILKY_WAY_LY)} × the width of the Milky Way`];
  if (lightYears >= NEAREST_STAR_LY * 2)
    return [width, `${rounded(lightYears / NEAREST_STAR_LY)} × the way to the nearest star`];
  return [width, `${rounded((lightYears * AU_PER_LY) / NEPTUNE_ACROSS_AU)} × Neptune’s orbit`];
}
