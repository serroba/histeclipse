/**
 * The best-known clusters of galaxies near us: Virgo, Fornax, Perseus and Coma. Every figure from
 * the paper that measured it, as in `famousObjects`.
 *
 * Near clusters move through space at speeds that skew their redshifts, so those with a distance
 * of their own are placed at it, given here as the redshift the site's expansion model puts there.
 * M87 and NGC 4889 (neighbours.ts) then lie inside the clusters they belong to.
 */

import type { FamousObject } from './famousObjects';

export const NEAR_CLUSTERS: readonly FamousObject[] = [
  {
    id: 'virgo-cluster',
    name: 'Virgo Cluster',
    kind: 'cluster',
    ra: 187.69717,
    dec: 12.33897,
    redshift: 0.00373,
    measured:
      'Position from [NED](nasaIpacNed). Distance, 16.5 ± 0.1 ± 1.1 megaparsecs, 54 million light-years, from [Mei et al. (2007)](mei2007Virgo), here as a redshift of 0.00373.',
    question: 'What is the nearest great city of galaxies?',
    story:
      'Virgo is the nearest rich cluster to the Milky Way, with more than a thousand galaxies counted as its members. Hubble measured the distances of 84 of them one by one: 79 lie in a swarm about 8 million light-years deep, and five in a cloud behind it. The swarm has more than one heart. The galaxies M87 and M49 each hold a crowd of their own ([Mei et al. 2007](mei2007Virgo)).',
    tryIt:
      'Pick Virgo A (M87) among the nearby galaxies: the first black hole ever pictured sits in the middle of this cluster.',
  },
  {
    id: 'fornax-cluster',
    name: 'Fornax Cluster',
    kind: 'cluster',
    ra: 54.62083,
    dec: -35.45028,
    redshift: 0.00452,
    measured:
      'Position, that of its middle round the galaxy NGC 1399, from [NED](nasaIpacNed). Distance, 20.0 ± 0.3 ± 1.4 megaparsecs, 65 million light-years, from [Blakeslee et al. (2009)](blakeslee2009Fornax), here as a redshift of 0.00452.',
    question: 'Do clusters of galaxies still grow?',
    story:
      'Fornax is the south’s answer to Virgo: smaller, more compact and 1.2 times as far away ([Blakeslee et al. 2009](blakeslee2009Fornax)). It is still being built. A smaller group round the galaxy NGC 1316, 3° to the south-west and busy making stars, is bound to it and probably falling in for the first time. Its dwarf galaxies move faster than its giants, as newcomers would ([Drinkwater et al. 2001](drinkwater2001Fornax)).',
    tryIt:
      'Zoom to it: its bright, round galaxies crowd about NGC 1399, and the fine barred spiral away from them is NGC 1365.',
  },
  {
    id: 'perseus-cluster',
    name: 'Perseus Cluster',
    kind: 'cluster',
    ra: 49.95319,
    dec: 41.51154,
    redshift: 0.0172,
    measured: 'Position and redshift from [NED](nasaIpacNed).',
    question: 'What fills the space between galaxies?',
    story:
      'Gas at 50 million degrees fills the Perseus Cluster and outweighs all its stars. The Hitomi satellite found it calm: near the middle it stirs at only about 164 km/s, though the black hole in Perseus A keeps blowing bubbles into it ([Hitomi Collaboration 2016](hitomi2016Perseus)). The cluster has not always been calm. A lump of dark matter of some 170 trillion Suns, 1.4 million light-years west of the middle, is what is left of another cluster that ran into it ([HyeongHan et al. 2025](hyeonghan2025Perseus)).',
    tryIt:
      'Zoom to it: Euclid’s picture holds about a thousand of its galaxies, and over 100,000 more behind them ([ESA 2023](esaEuclidPerseus)).',
  },
  {
    id: 'coma-cluster',
    name: 'Coma Cluster',
    kind: 'cluster',
    ra: 194.953,
    dec: 27.981,
    redshift: 0.0223,
    measured:
      'Position from [NED](nasaIpacNed), whose redshift for it is 0.0240. Distance, 98.5 ± 2.2 megaparsecs, 321 million light-years, from [Scolnic et al. (2025)](scolnic2025Coma), here as a redshift of 0.0223.',
    question: 'Where did dark matter first show itself?',
    story:
      'In 1933 Fritz Zwicky set out to weigh the Coma Cluster, and was led to infer that dark matter exists. A modern estimate from the motions of its galaxies gives about 1,900 trillion Suns, uncertain by roughly a third ([Ho et al. 2022](ho2022Coma)). Its distance is now part of another puzzle: how fast space expands.',
    estimates: [
      {
        quantity: 'How far away it is',
        values: [
          {
            value: 'about 321 million light-years',
            method: 'from the brightness of 12 Type Ia supernovae in it',
            source: '[Scolnic et al. 2025](scolnic2025Coma)',
          },
          {
            value: 'about 365 million light-years',
            method:
              'what the expansion rate from the cosmic microwave background asks for, worked out in the same paper',
            source: '[Scolnic et al. 2025](scolnic2025Coma)',
          },
        ],
      },
    ],
    tryIt: 'Zoom to it: two giant galaxies share the middle, NGC 4889 and NGC 4874.',
  },
];
