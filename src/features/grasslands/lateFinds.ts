/**
 * The grasslands' last finds (#1781), from the early Pliocene to today: open, wooded grassland at
 * the hominins' sites in Ethiopia and Kenya; C4 rising late and unevenly in southwest Kansas; a
 * second C4 step on the Indian peninsula; C4 coming late to northwest Australia, and kangaroos in
 * Queensland still eating mostly C3; C4 coming last to subtropical East Asia; and C4 grasses still
 * spreading on the Great Plains after the last glaciation. The last part of `GRASS_FINDS`: see
 * `finds.ts`. Pure.
 */

import type { GrassFind } from './finds';
import { drilled, pbdb } from './places';

export const LATE_FINDS = [
  {
    id: 'awash-turkana-woody-cover',
    name: 'Awash and Turkana: hominins in wooded grassland',
    evidence: 'isotopes',
    measured: 'carbon in soil carbonates, calibrated to tree cover',
    region: 'africa',
    vegetation: {
      text: 'Mostly wooded grassland: “woody cover was predominantly less than 40% at most sites. These data point to the prevalence of open environments at the majority of hominin fossil sites in eastern Africa over the past 6 million years” ([Cerling et al. 2011](cerling2011), p. 51); “More than 70% of these palaeosols reflect woody cover <40%. Less than 1% of the palaeosols are associated with woody cover >70%” (p. 53); “within the range of savannah environments, the open grassland savannah is much less abundantly represented than the wooded grassland savannah” (p. 55).',
      sources: ['cerling2011'],
    },
    when: {
      text: '“Strata from the Awash Valley and Omo-Turkana Basin span the period from 7.4 Myr ago to the present”, with “strong evidence for open habitats in the Late Miocene to early Pliocene in the Middle Awash region (approximately 5.7–4.4 Myr ago), as well as at Lothagam (7.4–5.7 Myr ago)” ([Cerling et al. 2011](cerling2011), p. 53). 5.05 Ma here, the middle of the Middle Awash’s span.',
      sources: ['cerling2011'],
    },
    what: {
      text: '“13C/12C ratio data from 1,300 palaeosols at or adjacent to hominin sites” ([Cerling et al. 2011](cerling2011), p. 51), read against today’s tropical soils at 76 places in Africa, Asia, Australia and South America (p. 51).',
      sources: ['cerling2011'],
    },
    argued: {
      text: 'The savannah hypothesis, with its condition: “If either species of Ardipithecus (Ar. ramidus or Ar. kadabba) is validated as the ‘long-sought potential root species for the Hominidae’ then the soil carbonate data now make it clear that both species were surrounded by more open environments than Australopithecus” ([Cerling et al. 2011](cerling2011), p. 55), leaving “the savannah hypothesis as a viable scenario for explaining the context of earliest bipedalism” (p. 55). Others had moved to “more recent total rejection of the savannahs as a causal mechanism” (p. 55), and the Tugen Hills’ soils show a mosaic (see them).',
      sources: ['cerling2011'],
    },
    where: pbdb(
      'collection 230941, “Aramis, Central Awash Complex”, where Ardipithecus ramidus was found; the paper maps its sites',
    ),
  },
  {
    id: 'meade-basin-c4-soils-and-waxes',
    name: 'Meade Basin: from a tenth C4 to four-fifths',
    evidence: 'isotopes',
    measured: 'carbon in soil carbonates and plant waxes',
    region: 'north-america',
    vegetation: {
      text: 'C4 rising late and unevenly. The carbonates show C4 plants at “0–10% during the late Miocene, ~40±20% throughout the Pliocene, and increased steadily during the early to Middle Pleistocene from ~50% to the characteristic modern abundance of ~80%”, the figures of Fox et al. 2012a as restated by [Fox et al. 2015](fox2015) (author copy p. 3). The waxes show patches, “~15% to 86% C4 vegetation” between sites (p. 17), and “there was no observable temporal trend in the n-alkanoic acids that indicated an expansion of C4 vegetation as recorded in the paleosol carbonates” (p. 17).',
      sources: ['fox2015'],
    },
    when: {
      text: 'The wax samples run from Keefe Quarry, 4.32 Ma, to Borchers, 2.2–2.0 Ma ([Fox et al. 2015](fox2015), Table 1, author copy p. 13); the carbonates from the late Miocene. 4.32 Ma here, the oldest wax sample.',
      sources: ['fox2015'],
    },
    what: {
      text: '“Carbon isotope data from n-alkanoic acids in 11 Meade Basin samples” ([Fox et al. 2015](fox2015), author copy p. 13), beside “the corresponding soil carbonate dataset (N = >100)” (p. 14). Dated anew, the carbonates give C4 rising “from approximately 28% at 4.5 Ma to 60% at 1.8 Ma”; “The modern percent C4 estimate for the Meade Basin is 78% ± 11%”, Fox et al. 2012a’s figure (p. 10). The pages are the author copy’s, 1 to 22; the journal’s are 196 more, derived, not seen.',
      sources: ['fox2015'],
    },
    argued: {
      text: 'The two records disagree: the waxes’ “15% to 86% range of C4 vegetation … is greater than the 20% to 58% range calculated from soil carbonate δ13C data spanning the same interval” ([Fox et al. 2015](fox2015), author copy p. 13); “the first and most likely explanation is that although sampled from the same stratigraphic interval, plant wax and carbonate samples do not actually represent the same point in time” (p. 14).',
      sources: ['fox2015'],
    },
    unread: {
      text: 'The basin’s carbonate record itself (Fox et al. 2012a), given only as this paper restates it.',
      sources: ['fox2015'],
    },
    where: pbdb(
      'collection 19932, “Keefe Canyon”; its Meade Basin collections share one rounded point, and the paper maps its sections without coordinates',
    ),
  },
  {
    id: 'bay-of-bengal-u1445-indian-peninsula',
    name: 'Bay of Bengal: a second C4 step in India',
    evidence: 'isotopes',
    measured: 'carbon and hydrogen in plant waxes carried down the Mahanadi River',
    region: 'south-asia',
    vegetation: {
      text: 'Mostly C4 already, then more, in India’s Core Monsoon Zone: “From ∼6 Ma until ∼3.5 Ma, approximately 51 % to 81 % (mean 69 % ±9 % SD) of the vegetation in the CMZ utilized a C4 photosynthetic pathway … Later in the mid-Pliocene, the reconstruction shows another distinct expansion reaching 64 % to 92 % (mean 81 % ±7 % SD) of C4 vegetation in the early Pleistocene” ([Dunlea, Giosan & Huang 2020](dunlea2020), pp. 2536–2537); “From ∼1.5 Ma to the present, the average proportion of C4 vegetation decreased” (p. 2537).',
      sources: ['dunlea2020'],
    },
    when: {
      text: '“a ∼6-million-year paleorecord” ([Dunlea, Giosan & Huang 2020](dunlea2020), p. 2533), its ages good to “less than ±0.2 Myr” (p. 2534); the second step “∼3.5 to 1.5 million years ago” (p. 2533). 3.5 Ma here, the step’s start.',
      sources: ['dunlea2020'],
    },
    what: {
      text: 'Waxes and bulk organic matter “from 57 samples” ([Dunlea, Giosan & Huang 2020](dunlea2020), p. 2534), recording “the Mahanadi drainage basin” (p. 2536). “The δDFA results suggest an overall drying of the CMZ on the Indian Peninsula over the past 6 Myr” (p. 2537).',
      sources: ['dunlea2020'],
    },
    argued: {
      text: 'Not one late-Miocene event: “The change in vegetation from ∼3.5 to ∼1.5 Ma suggests multiple steps of C4 expansion in the CMZ, rather than a singular late-Miocene expansion” ([Dunlea, Giosan & Huang 2020](dunlea2020), p. 2537); “pCO2 cannot be the exclusive driver of the expansion of the C4 vegetation in the Pliocene and changes in regional hydrodynamics likely contributed” (p. 2539). “The latter expansion is not observed in many records from the orographically wet Himalayas” (p. 2539).',
      sources: ['dunlea2020'],
    },
    where: {
      text: 'Its point is Site U1445, “17°44.72′N, 84°47.25′E” ([Dunlea, Giosan & Huang 2020](dunlea2020), p. 2533). The plate model does not carry the sea floor there, so the point is carried back with the coast at the Mahanadi’s mouth.',
      sources: ['dunlea2020'],
    },
  },
  {
    id: 'odp-763-northwest-australia',
    name: 'Off northwest Australia: C4 comes late',
    evidence: 'isotopes',
    measured: 'carbon in plant waxes, as two later papers report it',
    region: 'australia',
    vegetation: {
      text: 'C4 late, in the Pliocene: “A C4 expansion in the Pliocene is also observed in northwest Australia (Site 763A; Fig. 3g; Andrae et al., 2018). There is little evidence of significant C4 vegetation prior to the Pliocene, suggesting a relatively late onset of C4 vegetation expansion in northwest Australia” ([Dunlea, Giosan & Huang 2020](dunlea2020), p. 2538).',
      sources: ['dunlea2020'],
    },
    when: {
      text: '“The ‘step’ at ~3.5 Ma is associated with a marked increase in C4 plants”, at ODP Site 763 ([Gallagher et al. 2024](gallagher2024), p. 25). 3.5 Ma here.',
      sources: ['gallagher2024'],
    },
    what: {
      text: 'Second-hand: the describing paper could not be read, and two later papers read in full stand in for it; neither gives its samples or values. Its method: “Andrae et al. (2018) used bulk carbonate sediment organic geochemical analyses to measure δ13C values of n-alkanes” ([Gallagher et al. 2024](gallagher2024), p. 11), with a caution: “A weakness is that reworking can impact the δ13C values of leaf wax n-alkanes in sedimentary records” (p. 11). [Dunlea, Giosan & Huang](dunlea2020) replot its data (Fig. 3g).',
      sources: ['gallagher2024', 'dunlea2020'],
    },
    argued: {
      text: 'Why, as [Gallagher et al.](gallagher2024) report its authors: the step was “caused by the onset of the Australian summer monsoon when global cooling due to Northern Hemisphere ice sheet expansion ‘forced’ the southward migration of the ITCZ across northwestern Australia” ([Gallagher et al. 2024](gallagher2024), p. 25); that this was “for the first time in the Cenozoic” is another study’s point, credited to Karatsolis and colleagues (2020) (p. 25). Fire too: “possible higher fire incidence” (p. 25).',
      sources: ['gallagher2024'],
    },
    unread: {
      text: 'The describing paper ([Andrae et al. 2018](doi:10.1029/2018GL077833)) and a later fire study of the same core ([Karp et al. 2021](doi:10.1029/2020GL090964)); [Gallagher et al.](gallagher2024) and [Dunlea, Giosan & Huang](dunlea2020) stand in.',
      sources: ['gallagher2024', 'dunlea2020'],
    },
    where: drilled('ODP Site 763A', '20.587° S, 112.2083° E', 'North West Cape, by Exmouth'),
  },
  {
    id: 'chinchilla-marsupial-enamel',
    name: 'Chinchilla: kangaroos still eating C3',
    evidence: 'isotopes',
    measured: 'carbon in marsupials’ tooth enamel',
    region: 'australia',
    vegetation: {
      text: 'C4 grass in the diet, C3 plants the most of it: “Overall, there is evidence of a C4 grass signature in the diets of these animals, but C3 plants comprise the majority” ([Montanari, Louys & Price 2013](montanari2013), p. 5); “Despite the fact the Pliocene marks the spread of grasses around Australia, the depositional area of the Chinchilla Sand was not dominated by C4 grasslands. Instead, the environment was more mixed, with a clear indication of abundant C3 plants, potentially a wet tropical sclerophyll forest” (p. 7).',
      sources: ['montanari2013'],
    },
    when: {
      text: 'Matched with dated faunas of central Australia, the fauna “suggests an age of approximately 3.4 Ma … Thus, the Chinchilla Local Fauna mostly likely dates to the early Piacenzian” ([Montanari, Louys & Price 2013](montanari2013), p. 2), its direct dating then in preparation. 3.4 Ma here.',
      sources: ['montanari2013'],
    },
    what: {
      text: 'Fifty teeth of four marsupials ([Montanari, Louys & Price 2013](montanari2013), Table 1, p. 4), “only the third or fourth molars (the last erupting teeth) … wherever possible” (p. 3). Corrected for the burning of fossil fuels (the Suess effect), Protemnodon’s “mean δ13C = −14.5±2.0‰” and Macropus’s “−10.3±2.3‰” (p. 1).',
      sources: ['montanari2013'],
    },
    argued: {
      text: 'Mixed, or all C3? The abstract says Protemnodon “consumed both C3 and C4 photosynthesis plant types” ([Montanari, Louys & Price 2013](montanari2013), p. 1), while Table 5 puts its diet at 100% C3 (p. 6). From their big grazing marsupials, earlier readings had “widespread, open grasslands” (p. 1). Kangaroos’ high crowns are argued too: a preprint, not peer-reviewed, finds them “as likely caused by the continental expansion of C4 grasses as it is by increasing windborne dust levels or paleotemperature fluctuations” ([Brennan 2019](brennan2019), lines 45–47).',
      sources: ['montanari2013', 'brennan2019'],
    },
    where: pbdb('collection 13318, “Chinchilla Riffle Range” [sic], the Chinchilla Rifle Range'),
  },
  {
    id: 'south-china-sea-1146-c4-late',
    name: 'South China Sea: East Asia’s C4 comes last',
    evidence: 'isotopes',
    measured: 'carbon in plant waxes and in the black carbon of fires',
    region: 'east-asia',
    vegetation: {
      text: 'C4 present, but a small part, for most of nineteen million years: “Conservative estimates of the relative contribution of C4 taxa to combusted biomass and vegetation ranged from, respectively, 0–34.7% (average 12.9%) and 0–41.6% (average 9.9%)” ([Zhou et al. 2017](zhou2017), p. 3); “Lower εAlk-CO2 values indicate a predominance of C3 grasses from around the beginning of the Pliocene through to ~1 Ma” (p. 3).',
      sources: ['zhou2017'],
    },
    when: {
      text: '“A major expansion of C4 biomass in warmer subtropical parts of eastern Asia from ~1 Ma and particularly from ~0.4 Ma is later than other parts of the world” ([Zhou et al. 2017](zhou2017), p. 1). 1 Ma here; the core “covers the last ~19 Ma” (pp. 2–3).',
      sources: ['zhou2017'],
    },
    what: {
      text: '“a total of 149 2-cm-thick sample slices were collected at 4 m intervals between 641 mcd and the surface” ([Zhou et al. 2017](zhou2017), pp. 2–3), about “~100 ka” apart (p. 3).',
      sources: ['zhou2017'],
    },
    argued: {
      text: 'The two records part after the mid-Quaternary; the authors put it down to their sources, fire carbon blown from the cooler north, waxes washed from the subtropical south ([Zhou et al. 2017](zhou2017), pp. 1, 4). The causes, as they sum up others: “Variations in abundances of C4 taxa have been attributed to the changes in pCO2 and to evolution of East Asian monsoon, seasonality, aridity and/or fires” (p. 5).',
      sources: ['zhou2017'],
    },
    where: {
      text: 'Its point is ODP Site 1146, “19°27.4′N, 116°16.4′E” ([Zhou et al. 2017](zhou2017), p. 2). The plate model does not carry the sea floor there, so the point is carried back with the South China coast.',
      sources: ['zhou2017'],
    },
  },
  {
    id: 'bison-mammoth-c4-since-lgm',
    name: 'Great Plains: C4 still spreading after the Ice Age',
    evidence: 'isotopes',
    measured: 'carbon in the teeth, bones and hair of bison and mammoths',
    region: 'north-america',
    vegetation: {
      text: '“From the LGM to the present, C4 grass abundances substantially increased in the Great Plains despite concurrent increases in atmospheric CO2” ([Cotton et al. 2016](cotton2016), p. 1): “an absolute increase of 30 to 50% from the LGM to the present in C4 abundance in the central Great Plains” (p. 5). Today the switch between C4 and C3 grassland “occurs across South Dakota (~44°N)” (p. 5).',
      sources: ['cotton2016'],
    },
    when: {
      text: '“from the Last Glacial Maximum (LGM) to the present” ([Cotton et al. 2016](cotton2016), p. 1). 0.01 Ma here, ten thousand years ago, a point between the two.',
      sources: ['cotton2016'],
    },
    what: {
      text: '“632 bison and mammoth individuals from 115 locations across North America” ([Cotton et al. 2016](cotton2016), p. 2): “281 of these samples are identified as modern (dated to within the last 300 years), 256 specimens are identified as Holocene, and 95 specimens are dated to the LGM” (Fig. 1, p. 2), from “hair, tooth enamel, and bone collagen” (p. 1).',
      sources: ['cotton2016'],
    },
    argued: {
      text: 'Rain, not CO2: “These results suggest that changes in growing season precipitation rather than atmospheric CO2 were critically important in the Neogene expansion of C4 grasses” ([Cotton et al. 2016](cotton2016), p. 1), though the models “may be underestimating the importance at glacial concentrations of CO2 because of the smaller number of LGM specimens in the overall data set (~15%)” (p. 4).',
      sources: ['cotton2016'],
    },
    where: {
      text: 'Its point is Kansas, as Wikidata gives it, for the central Great Plains: the paper’s 115 places are in a table not read here.',
      sources: ['kansasWikidata'],
    },
  },
] as const satisfies readonly GrassFind[];
