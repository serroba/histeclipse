/**
 * How fast the magma ocean froze after the giant impact (#1731), argued over: with little air
 * over it, in thousands of years; under a steam atmosphere that holds its heat in, in one to a few
 * million. The papers do not all mean the same by "frozen" (the surface, or nearly all the
 * mantle), so each choice gives when its paper has the surface freeze and the ocean rain out.
 * The formation clock and the deep sketch follow the choice.
 *
 * Pure.
 */

import type { Choice } from './sketch';

export const COOLING_MODELS = ['thin', 'steam', 'thick'] as const;
export type CoolingModel = (typeof COOLING_MODELS)[number];
export const DEFAULT_COOLING_MODEL: CoolingModel = 'steam';

export const COOLING_CHOICES: Readonly<
  Record<CoolingModel, Choice<CoolingModel> & { readonly note: string; readonly years: number }>
> = {
  thin: {
    id: 'thin',
    label: 'Fast: about ten thousand years',
    years: 1e4,
    note: 'Followed layer by layer under its atmosphere, the freezing front reaches the surface after about 10,000 years ([Lichtenberg et al. 2021](lichtenberg2021)); with no atmosphere at all, the mantle stiffens within about 20,000 years ([Monteux et al. 2016](monteux2016)).',
    source: '[Lichtenberg et al. 2021](lichtenberg2021), JGR Planets 126',
    url: 'https://doi.org/10.1029/2020JE006711',
  },
  steam: {
    id: 'steam',
    label: 'Under steam: about 1.5 million years',
    years: 1.5e6,
    note: 'A steam and carbon dioxide atmosphere holds the heat in: the water condenses into an ocean after about 1.5 million years ([Lebrun et al. 2013](lebrun2013)); about two million in [Zahnle et al. 2007](zahnle2007).',
    source: '[Lebrun et al. 2013](lebrun2013), JGR Planets 118',
    url: 'https://doi.org/10.1002/jgre.20068',
  },
  thick: {
    id: 'thick',
    label: 'Under thick steam: about 4 million years',
    years: 4e6,
    note: 'With several oceans’ worth of water in the air, about 4 million years ([Hamano et al. 2013](hamano2013)); 98% solid in under 5 million ([Elkins-Tanton 2008](elkinsTanton2008)).',
    source: '[Hamano et al. 2013](hamano2013), Nature 497',
    url: 'https://doi.org/10.1038/nature12163',
  },
};

/** Millions of years after the impact the surface freezes and the ocean rains out, in `model`. */
export function freezeMyr(model: CoolingModel): number {
  return COOLING_CHOICES[model].years / 1e6;
}
