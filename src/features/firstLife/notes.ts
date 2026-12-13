/**
 * What First life says beside its finds (#1765): what the finds show, the story's plain points,
 * and what could not be read. The disputes, both ways, are `disputes.ts`'s.
 *
 * Pure.
 */

import type { Claim } from './finds';

/** What the finds show: the story's plain points, each with its backing. */
export const SHOWN: readonly Claim[] = [
  {
    text: 'A trace counts as life only if nothing else could have made it ([McMahon & Cosmidis 2022](mcmahonCosmidis2022), p. 2), and light carbon, layered mounds and cell-shaped specks all have non-living look-alikes (pp. 4, 15), so a shape older than about 3 billion years is first taken not to be alive ([Brasier et al. 2006](brasier2006), §1). Open a find to see how each side reads it.',
    sources: ['mcmahonCosmidis2022', 'brasier2006'],
  },
  {
    text: 'The family tree says life is older than the rocks can prove: the last common ancestor of living cells “lived ~4.2 Ga (4.09–4.33 Ga)” ([Moody et al. 2024](moody2024), p. 1654), or close to the Moon’s birth by an earlier clock ([Betts et al. 2018](betts2018), MS p. 4), and it was no first cell, but “part of an established ecological system” ([Moody et al. 2024](moody2024), p. 1654).',
    sources: ['moody2024', 'betts2018'],
  },
  {
    text: 'The oldest claims are the most argued: a review counts Isua and Nuvvuagittuq “the most viable claims of early life” ([Whitehouse et al. 2019](whitehouse2019), MS p. 4), Isua’s turbidite graphite unchallenged (MS p. 2), and Akilia “unsubstantiated” (MS p. 4).',
    sources: ['whitehouse2019'],
  },
  {
    text: 'Mats and mounds by 3.43 billion years ago, “the oldest, undisputable, record of life” to some ([Betts et al. 2018](betts2018), MS p. 2), and from then on, through Pongola and the Tumbiana, to the Campbellrand platform, whose giant mounds grew by “both precipitation and clastic carbonate deposition” ([Sumner & Grotzinger 2004](sumnerGrotzinger2004), PDF p. 17).',
    sources: ['betts2018', 'sumnerGrotzinger2004'],
  },
  {
    text: 'Molecules that came in later: of the 2.7-billion-year biomarkers, “contamination is the only explanation for the reproducibility of the detectable surficial hopanes and steranes” ([French et al. 2015](french2015), Results and Discussion), so the biomarkers’ row holds only a withdrawn claim.',
    sources: ['french2015'],
  },
  {
    text: 'Oxygen came to the air late, after argued signs of it in the sea, at 2.95 billion years ([Planavsky et al. 2014](planavsky2014), MS p. 2) and 2.5 ([Anbar et al. 2023](anbar2023), p. 1), before “permanent atmospheric oxygenation finally arriving with the Lomagundi carbon isotope excursion at ~2.22 Ga” ([Poulton et al. 2021](poulton2021), MS p. 3).',
    sources: ['planavsky2014', 'anbar2023', 'poulton2021'],
  },
];

/** What could not be read, so is not used: named with its DOI, never quoted. */
export const UNREAD: Claim = {
  text: 'Not read in full, so not used, or used only as other papers quote them: the first descriptions [Rosing 1999](doi:10.1126/science.283.5402.674), [Ohtomo et al. 2014](doi:10.1038/ngeo2025), [Tashiro et al. 2017](doi:10.1038/nature24019), [Schopf 1993](doi:10.1126/science.260.5108.640), [Wacey et al. 2011](doi:10.1038/ngeo1238), [Furnes et al. 2004](doi:10.1126/science.1095858) and [Anbar et al. 2007](doi:10.1126/science.1140325), each card naming its stand-in; [Allwood et al. 2018](doi:10.1038/s41586-018-0610-4), only its Author Correction read; [Eiler, Mojzsis & Arrhenius 1997](doi:10.1038/386665a0) and [van Zuilen, Lepland & Arrhenius 2002](doi:10.1038/nature00934), named on the Akilia card; [Thomazo, Ader & Philippot 2011](doi:10.1111/j.1472-4669.2011.00271.x) and [Stüeken, Buick & Schauer 2015](doi:10.1016/j.epsl.2014.11.037), on the Tumbiana’s nitrogen; [Gogarten & Deamer 2016](doi:10.1038/nmicrobiol.2016.229), a critique of [Weiss et al. 2016](weiss2016), which is quoted from its abstract only; the reviews [Javaux 2019](doi:10.1038/s41586-019-1436-4), [Lepot 2020](doi:10.1016/j.earscirev.2020.103296), [Brasier & Wacey 2012](doi:10.1017/s1473550412000298) and [Pearce et al. 2017](doi:10.1073/pnas.1710339114). Left out: the Josefsdal mat, [Westall et al. 2006](doi:10.1098/rstb.2006.1896), until its two errata are read; and, unread, the Buck Reef Chert’s mats, [Tice & Lowe 2004](doi:10.1038/nature02888), and the Dresser’s methane in fluid inclusions, [Ueno et al. 2006](doi:10.1038/nature04584).',
  sources: ['weiss2016'],
};
