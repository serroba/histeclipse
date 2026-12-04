/**
 * What the end-Permian and the K-Pg took on land (#1483), beside the sea's counts on their
 * gauges: each row a group one study counted, the share lost as it says it, and where. Every
 * figure was read in its paper's own words; where a study gives no share, its row has none.
 *
 * The land's record is thin beside the sea's: the K-Pg's counts come mostly from a few basins of
 * western North America, the end-Permian's are argued, and the studies count different ranks
 * (species, genera, families) in different ways, so the rows neither add up nor stand for the
 * whole world unless their study does. The words under each list say what is argued.
 *
 * Pure.
 */

import type { LossLand } from '../ownTime';

const TITLE = 'On land, as each study counted it';

export const LAND_LOSSES: Readonly<Record<string, LossLand>> = {
  'end-permian-extinction': {
    title: TITLE,
    rows: [
      {
        what: 'Families, sea and land together',
        // "50% of families or more": a lower bound, so no bar, lest it read as exactly half.
        said: 'half or more, some 80–96% of species',
        where: 'worldwide',
        whose: 'Benton et al. 2004',
      },
      {
        what: 'Plant fossils',
        lost: [0.19, 0.19],
        said: '19% of genera',
        where: 'worldwide',
        whose: 'Nowak et al. 2019',
      },
      {
        what: 'Spores and pollen',
        lost: [0.17, 0.17],
        said: '17% of genera',
        where: 'worldwide',
        whose: 'Nowak et al. 2019',
      },
      {
        what: 'Plants',
        said: 'devastated, a mass extinction',
        where: 'worldwide',
        whose: 'Cascales-Miñana et al. 2016',
      },
      {
        what: 'Four-limbed animal genera',
        // "84 out of 94 genera present in the Changhsingian stage (89% loss)" (p. 22), from their
        // database of early tetrapods; they warn the curve partly follows sampling.
        lost: [84 / 94, 84 / 94],
        said: '84 of the 94 genera of the last Permian stage',
        where: 'worldwide',
        whose: 'Benton et al. 2013',
      },
      {
        what: 'Four-limbed animals',
        said: 'losses as high as in the sea',
        where: 'worldwide',
        whose: 'Benton & Newell 2014',
      },
      {
        what: 'Four-limbed animals',
        said: 'high losses spread over about a million years',
        where: 'Karoo Basin, South Africa',
        whose: 'Viglietti et al. 2021',
      },
      {
        what: 'Insects',
        said: 'their greatest extinction, splitting their history in two',
        where: 'worldwide',
        whose: 'Labandeira 2005',
      },
      {
        what: 'Insect orders',
        // 8 of the 27 orders with Paleozoic records did not survive the Permian (p. 311, from
        // their Fig. 2). Three more died out later in the Triassic, so they are not counted here.
        lost: [8 / 27, 8 / 27],
        said: '8 of the 27 orders known from the Paleozoic',
        where: 'worldwide',
        whose: 'Labandeira & Sepkoski 1993',
      },
    ],
    says: 'No study gives one share for all the land’s life. The “75% of the land’s species” often quoted (Burgess & Bowring) is species in their abstract and genera in their text, from a book they cite rather than a count. Argued: whether plants had a mass extinction at all, 19% of genera lost being too few to call one (Nowak et al.) against a devastation worldwide (Cascales-Miñana et al.); whether insects lost as much as their numbers suggest, high in families but lower as a share (Nicholson et al.); whether four-limbed animals lost as much as counted, 89% of genera (Benton et al. 2013, who say their curve partly follows sampling) against a latest-Permian drop among families “compromised by spurious data” (Maxwell); and when the land’s crisis came: the Karoo’s turnover more than 300,000 years before the sea’s (Gastaldo et al.) and the Sydney Basin’s Glossopteris forests about 370,000 years before (Fielding et al.), against land and sea at the same time in South China (Shen et al. 2011) and volcanic mercury reaching both together within about 100,000 years (Shen J. et al. 2023).',
  },
  'k-pg-extinction': {
    title: TITLE,
    rows: [
      {
        what: 'Non-avian dinosaurs',
        lost: [1, 1],
        said: 'all',
        where: 'worldwide',
        whose: 'Brusatte et al. 2015',
      },
      {
        what: 'Mammals',
        lost: [0.93, 0.93],
        said: '93% of 59 species, 86% of genera',
        where: 'western North America',
        whose: 'Longrich et al. 2016',
      },
      {
        what: 'Vertebrates living on land',
        lost: [0.88, 0.88],
        said: '88% of species',
        where: 'eastern Montana',
        whose: 'Sheehan & Fastovsky 1992',
      },
      {
        what: 'Lizards and snakes',
        lost: [0.83, 0.83],
        said: '83% of species',
        where: 'North America',
        whose: 'Longrich et al. 2012',
      },
      {
        what: 'Mammals',
        lost: [0.75, 0.75],
        said: '75% of species',
        where: 'northeastern Montana',
        whose: 'Wilson 2013',
      },
      {
        what: 'Plants',
        lost: [0.3, 0.57],
        said: '30% (pollen) to 57% (leaves) of species',
        where: 'North Dakota',
        whose: 'Wilf & Johnson 2004',
      },
      {
        what: 'Vertebrates living in fresh water',
        lost: [0.1, 0.1],
        said: '10% of species',
        where: 'eastern Montana',
        whose: 'Sheehan & Fastovsky 1992',
      },
      {
        what: 'Birds',
        said: 'those that came through mostly not tree-dwellers, as forests collapsed',
        where: 'worldwide',
        whose: 'Field et al. 2018',
      },
      {
        what: 'Insects feeding on plants',
        said: 'the most specialised feeding almost disappeared',
        where: 'North Dakota',
        whose: 'Labandeira et al. 2002',
      },
    ],
    says: 'Most of these counts come from a few basins of western North America, Hell Creek above all; no study gives one share for all the world’s land. Counted different ways, the same rocks give different shares: of eastern Montana’s vertebrates, 33% survived by simple count, but 55% once rare kinds are set aside and mammals counted by lineage, 72% leaving the dinosaurs out (Archibald & Bryant 1988). Fresh water sheltered its life far better than the land did. Wilf & Johnson’s 57% is a maximum, lower than earlier counts of leaves.',
  },
};
