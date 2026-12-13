/**
 * What each great extinction took on land (#1483, #1512), beside the sea's counts on their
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
  'end-ordovician-extinction': {
    title: TITLE,
    rows: [
      {
        what: 'Land plants, from their spores',
        // "no appreciable change from the Late Ordovician into the Early Silurian" (author manuscript, pp. 15–16).
        said: 'no change, still diversifying',
        where: 'worldwide',
        whose: '[Wellman et al. 2023](wellman2023)',
      },
    ],
    says: 'The land had little to lose: its life was microbes and the first, most basal plants, known mostly from their spores, and any animals on it were probably only visiting from the water ([Wellman et al.](wellman2023)). The same spores are found worldwide before, during and after the extinction; it “is simply not recorded” in the plants’ record ([Servais et al.](servais2019)).',
  },
  'late-devonian-extinction': {
    title: TITLE,
    rows: [
      {
        what: 'Jawed fishes and four-limbed animals, sea and fresh water together',
        // "a relatively small 19% loss in genus-level diversity" at the Kellwasser, from 1,019
        // genera; 32% at the end-Devonian's Hangenberg event, 13 million years later.
        lost: [0.19, 0.19],
        said: '19% of genera, and 32% at the end of the Devonian',
        where: 'worldwide',
        whose: '[Sallan & Coates 2010](sallanCoates2010)',
      },
      {
        what: 'Plant families',
        said: 'still diversifying, as forests spread',
        where: 'worldwide',
        whose: '[Cascales-Miñana et al. 2018](cascalesMinana2018)',
      },
      {
        what: 'Spores',
        said: 'no drop in diversity, unlike the sea',
        where: 'China',
        whose: '[Shen Z. et al. 2020](shenZ2020)',
      },
    ],
    says: 'Little was lost on land at this extinction, the Frasnian–Famennian; its four-limbed animals still lived mostly in water, and [Sallan & Coates](sallanCoates2010) find fresh water no shelter, its animals as likely to die out as the sea’s. The land’s crisis came 13 million years later, at the end of the Devonian. Argued: whether that was a mass extinction of plants. Archaeopteris, the dominant tree, disappeared worldwide ([McElwain et al. 2026](mcelwain2026), a preprint), and in East Greenland major spore groups died out and the large trees vanished for some 7 million years, put down to ultraviolet light as the ozone thinned ([Marshall et al. 2020](marshall2020)); against that, in Belgium the spores after it show no loss of diversity, only the loss of the emblematic Late Devonian forms ([Prestianni et al. 2016](prestianni2016)).',
  },
  'end-triassic-extinction': {
    title: TITLE,
    rows: [
      {
        what: 'Land animal genera',
        // "95.9% (± 3.93%) of terrestrial genera go extinct" (§4b), PBDB, subsampled; 70.6% in
        // the sea by the same count.
        lost: [0.959, 0.959],
        said: '96% of genera, against 71% in the sea',
        where: 'worldwide',
        whose: '[Cribb et al. 2023](cribb2023)',
      },
      {
        what: 'Four-limbed animal genera',
        // "9 out of 22 genera in the upper Rhaetian (41% loss)" (p. 22).
        lost: [9 / 22, 9 / 22],
        said: '9 of the 22 genera of the last Triassic stage',
        where: 'worldwide',
        whose: '[Benton et al. 2013](benton2013)',
      },
      {
        what: 'Four-limbed animal families',
        // "at least 32% of the families are extinct by the Hettangian" (p. 1027): a lower bound,
        // so no bar.
        said: 'at least 32% of those at the very end of the Triassic, 45% over its last stages',
        where: 'worldwide',
        whose: '[Olsen et al. 1987](olsen1987)',
      },
      {
        what: 'Spores and pollen',
        // "24 of the 40 species ... a 60% regional extinction" (p. 201).
        lost: [0.6, 0.6],
        said: '24 of 40 species',
        where: 'Newark Supergroup, eastern North America',
        whose: '[Fowell et al. 1994](fowell1994)',
      },
      {
        what: 'Footprint genera',
        lost: [0.5, 0.5],
        said: 'about half',
        where: 'Newark basin, eastern North America',
        whose: '[Fowell et al. 1994](fowell1994)',
      },
      {
        what: 'Plant genera',
        // "over one third to one half of all recorded fossil plant genera went regionally extinct".
        lost: [1 / 3, 0.5],
        said: 'a third to a half, gone from the region',
        where: 'Jameson Land, East Greenland',
        whose: '[McElwain et al. 2026](mcelwain2026)',
      },
    ],
    says: 'Counted by genus worldwide, the land lost more than the sea ([Cribb et al.](cribb2023)), who warn that the land’s record, rich in genera known from a single species, may inflate it. In the Newark basins the change came fast, in less than 850,000 years ([Olsen et al.](olsen1987)), the pollen’s within less than 21,000 ([Fowell et al.](fowell1994)). Only one order of plants died out worldwide, and earlier counts of over 85% of plant species lost are put down to how fossils were kept and counted; whether the plants had a mass extinction is left open ([McElwain et al. 2026](mcelwain2026), a preprint). Argued: whether the land had a mass extinction at all. [Lucas (2021)](lucas2021) finds none: no significant loss among plants or insects across the boundary, and the four-limbed animals’ turnover spread in steps through the Late Triassic, a disruption significant but brief.',
  },
  'end-permian-extinction': {
    title: TITLE,
    rows: [
      {
        what: 'Families, sea and land together',
        // "50% of families or more": a lower bound, so no bar, lest it read as exactly half.
        said: 'half or more, some 80–96% of species',
        where: 'worldwide',
        whose: '[Benton et al. 2004](benton2004)',
      },
      {
        what: 'Plant fossils',
        lost: [0.19, 0.19],
        said: '19% of genera',
        where: 'worldwide',
        whose: '[Nowak et al. 2019](nowak2019)',
      },
      {
        what: 'Spores and pollen',
        lost: [0.17, 0.17],
        said: '17% of genera',
        where: 'worldwide',
        whose: '[Nowak et al. 2019](nowak2019)',
      },
      {
        what: 'Plants',
        said: 'devastated, a mass extinction',
        where: 'worldwide',
        whose: '[Cascales-Miñana et al. 2016](cascalesMinana2016)',
      },
      {
        what: 'Four-limbed animal genera',
        // "84 out of 94 genera present in the Changhsingian stage (89% loss)" (p. 22), from their
        // database of early tetrapods; they warn the curve partly follows sampling.
        lost: [84 / 94, 84 / 94],
        said: '84 of the 94 genera of the last Permian stage',
        where: 'worldwide',
        whose: '[Benton et al. 2013](benton2013)',
      },
      {
        what: 'Four-limbed animals',
        said: 'losses as high as in the sea',
        where: 'worldwide',
        whose: '[Benton & Newell 2014](bentonNewell2014)',
      },
      {
        what: 'Four-limbed animals',
        said: 'high losses spread over about a million years',
        where: 'Karoo Basin, South Africa',
        whose: '[Viglietti et al. 2021](viglietti2021)',
      },
      {
        what: 'Insects',
        said: 'their greatest extinction, splitting their history in two',
        where: 'worldwide',
        whose: '[Labandeira 2005](labandeira2005)',
      },
      {
        what: 'Insect orders',
        // 8 of the 27 orders with Paleozoic records did not survive the Permian (p. 311, from
        // their Fig. 2). Three more died out later in the Triassic, so they are not counted here.
        lost: [8 / 27, 8 / 27],
        said: '8 of the 27 orders known from the Paleozoic',
        where: 'worldwide',
        whose: '[Labandeira & Sepkoski 1993](labandeiraSepkoski1993)',
      },
    ],
    says: 'No study gives one share for all the land’s life. The “75% of the land’s species” often quoted ([Burgess & Bowring](burgessBowring2015)) is species in their abstract and genera in their text, from a book they cite rather than a count. Argued: whether plants had a mass extinction at all, 19% of genera lost being too few to call one ([Nowak et al.](nowak2019)) against a devastation worldwide ([Cascales-Miñana et al.](cascalesMinana2016)); whether insects lost as much as their numbers suggest, high in families but lower as a share ([Nicholson et al.](nicholson2015)); whether four-limbed animals lost as much as counted, 89% of genera ([Benton et al. 2013](benton2013), who say their curve partly follows sampling) against a latest-Permian drop among families “compromised by spurious data” (Maxwell); and when the land’s crisis came: the Karoo’s turnover more than 300,000 years before the sea’s ([Gastaldo et al.](gastaldo2020)) and the Sydney Basin’s Glossopteris forests about 370,000 years before ([Fielding et al.](fielding2019)), against land and sea at the same time in South China ([Shen et al. 2011](shen2011)) and volcanic mercury reaching both together within about 100,000 years ([Shen J. et al. 2023](shenJ2023)).',
  },
  'k-pg-extinction': {
    title: TITLE,
    rows: [
      {
        what: 'Non-avian dinosaurs',
        lost: [1, 1],
        said: 'all',
        where: 'worldwide',
        whose: '[Brusatte et al. 2015](brusatte2015)',
      },
      {
        what: 'Mammals',
        lost: [0.93, 0.93],
        said: '93% of 59 species, 86% of genera',
        where: 'western North America',
        whose: '[Longrich et al. 2016](longrich2016)',
      },
      {
        what: 'Vertebrates living on land',
        lost: [0.88, 0.88],
        said: '88% of species',
        where: 'eastern Montana',
        whose: '[Sheehan & Fastovsky 1992](sheehanFastovsky1992)',
      },
      {
        what: 'Lizards and snakes',
        lost: [0.83, 0.83],
        said: '83% of species',
        where: 'North America',
        whose: '[Longrich et al. 2012](longrich2012)',
      },
      {
        what: 'Mammals',
        lost: [0.75, 0.75],
        said: '75% of species',
        where: 'northeastern Montana',
        whose: '[Wilson 2013](wilson2013)',
      },
      {
        what: 'Plants',
        lost: [0.3, 0.57],
        said: '30% (pollen) to 57% (leaves) of species',
        where: 'North Dakota',
        whose: '[Wilf & Johnson 2004](wilfJohnson2004)',
      },
      {
        what: 'Vertebrates living in fresh water',
        lost: [0.1, 0.1],
        said: '10% of species',
        where: 'eastern Montana',
        whose: '[Sheehan & Fastovsky 1992](sheehanFastovsky1992)',
      },
      {
        what: 'Birds',
        said: 'those that came through mostly not tree-dwellers, as forests collapsed',
        where: 'worldwide',
        whose: '[Field et al. 2018](field2018)',
      },
      {
        what: 'Insects feeding on plants',
        said: 'the most specialised feeding almost disappeared',
        where: 'North Dakota',
        whose: '[Labandeira et al. 2002](labandeira2002)',
      },
    ],
    says: 'Most of these counts come from a few basins of western North America, Hell Creek above all; no study gives one share for all the world’s land. Counted different ways, the same rocks give different shares: of eastern Montana’s vertebrates, 33% survived by simple count, but 55% once rare kinds are set aside and mammals counted by lineage, 72% leaving the dinosaurs out ([Archibald & Bryant 1988](archibaldBryant1988)). Fresh water sheltered its life far better than the land did. [Wilf & Johnson’s](wilfJohnson2004) 57% is a maximum, lower than earlier counts of leaves.',
  },
};
