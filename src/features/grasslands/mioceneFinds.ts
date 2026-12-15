/**
 * The grasslands' Miocene finds (#1781): open but C3 land in Central Asia; a C3–C4 mosaic in the
 * Tugen Hills for fifteen million years; C4 grass arriving in Africa's plant waxes at 10 Ma; a
 * forest opening to steppe in Gansu; fire before C4 grass in the Siwaliks; a C4 savanna argued at
 * Pikermi; C4 floodplains in Cappadocia; the Kansas grass florets of a savanna parkland; and the
 * Oklahoma horses that ate C4 grass. The second part of `GRASS_FINDS`: see `finds.ts`. Pure.
 */

import type { GrassFind } from './finds';
import { drilled, pbdb } from './places';

export const MIOCENE_FINDS = [
  {
    id: 'junggar-halamagai-open-c3',
    name: 'Junggar: open land, C3 food',
    evidence: 'isotopes',
    measured: 'carbon in tooth enamel, with the crown heights of the fauna',
    region: 'east-asia',
    vegetation: {
      text: 'Open, but C3: “the majority of the fossil mammals exhibited δ13C values consistent with C3 feeding, this suggests an open habitat primarily dominated by C3 plants” ([Li et al. 2025](li2025), pp. 5–6); “The fauna of the Junggar Basin points to an open savanna-like environment” (p. 8). The higher values “indicate either severe water-stressed conditions or the consumption of small amounts of C4 grasses by some animals” (p. 7).',
      sources: ['li2025'],
    },
    when: {
      text: '“Halamagai (mid-age, 16.2 Ma, MMCO)”, by “paleomagnetic dating” ([Li et al. 2025](li2025), p. 2): late early Miocene, the latest Burdigalian. 16.2 Ma here. The Paleobiology Database files the collection as Serravallian, younger; the paper’s age is used.',
      sources: ['li2025', 'pbdb'],
    },
    what: {
      text: '“We collected 187 enamel samples from fossil teeth of various herbivorous mammals in the Junggar Basin and Tongxin region” ([Li et al. 2025](li2025), p. 3). For Junggar the mean is “−9.1‰ ± 1.3‰, ranging from − 11.5‰ to −4.9‰ for 97 samples” (p. 5); later the paper gives the range as “−11.5‰ to −6.5‰” (p. 8), and the two do not agree. Few high crowns: “high proportions of brachydont and mesodont taxa, and few hypsodont taxa” (p. 8).',
      sources: ['li2025'],
    },
    argued: {
      text: '“Savanna-like” rests here on enamel, body sizes and crowns, not on plant fossils; pollen and soils at Halamagai, in an earlier study the paper cites, show “C4 components”, “although C4 plants were not a major part of their diet” ([Li et al. 2025](li2025), p. 7). Open land in Central Asia this early fits those who date the drying of the Asian interior early, against those who date it to about 7–8 Ma (see Tianshui).',
      sources: ['li2025'],
    },
    where: pbdb(
      'collection 42246, “Halamagai, Northern Dzungar Basin”; the paper puts the basin at about 46.5° N, 88.5° E',
    ),
  },
  {
    id: 'tugen-hills-mosaic',
    name: 'Tugen Hills: a C3–C4 mosaic for 15 million years',
    evidence: 'isotopes',
    measured: 'carbon in soil carbonates and soil organic matter',
    region: 'africa',
    vegetation: {
      text: 'A mosaic, never open grassland: “a heterogeneous environment with a mix of C3 and C4 plants has persisted for the last 15.5 million years. Open grasslands at no time dominated this portion of the rift valley” ([Kingston, Marino & Hill 1994](kingston1994), p. 955); “a persistent mosaic of both C3 and C4 plants (averaging ~70 to 80% C3) most closely resembling the estimated range of modern grassy woodlands” (p. 957). With its hedge: “These data, if representative of the original vegetation, suggest an increase in the proportion of C4 vegetation between 8.5 and 6.8 Ma” (p. 958).',
      sources: ['kingston1994'],
    },
    when: {
      text: 'The oldest samples are “from the Muruyur Formation (15.3 to 15.2 Ma)” ([Kingston, Marino & Hill 1994](kingston1994), Fig. 3, p. 958): “The presence of C4 vegetation at 15.3 Ma, representing the oldest evidence for C4 flora” (p. 958). 15.3 Ma here.',
      sources: ['kingston1994'],
    },
    what: {
      text: '“The δ13C values of pedogenic carbonate sampled from 95 paleosol sites (Fig. 2) indicate extensive variation at all stratigraphic levels” ([Kingston, Marino & Hill 1994](kingston1994), p. 957), against today’s soils at “14 sites along a roughly 20-km transect” (p. 957). Four Muruyur organic residues “yielded δ13C values greater than that of any modern whole plant tissue (<−10 per mil), suggesting diagenetic 13C enrichment” (p. 958).',
      sources: ['kingston1994'],
    },
    argued: {
      text: 'Against a sudden switch to grassland under the first hominins: “The observed δ13C values offer no evidence for a shift from more-closed C3 environments to C4 grassland habitats. If hominids evolved in East Africa during the Late Miocene, they did so in an ecologically diverse setting” ([Kingston, Marino & Hill 1994](kingston1994), p. 955). A later study trusts one of its five oldest carbonates: “Only one of the five samples (MU 453, δ13CPC = −7.4‰) has a corresponding organic matter value with an enrichment value within the theoretical range” ([Uno et al. 2016](uno2016), EE p. 4), and still sees “minor amounts of C4 vegetation present” (EE p. 4). The open sites of Awash and Turkana are read the other way (see them).',
      sources: ['kingston1994', 'uno2016'],
    },
    where: pbdb(
      'collection 22303, which it names “East Turkana - Muruyur beds”; the Muruyur beds are in the Tugen Hills, west of Lake Baringo, which the paper maps',
    ),
  },
  {
    id: 'somali-basin-plant-waxes',
    name: 'Somali Basin: C4 grass arrives at 10 Ma',
    evidence: 'isotopes',
    measured: 'carbon in plant waxes washed into the sea',
    region: 'africa',
    vegetation: {
      text: 'C3 for fourteen million years, then a steady rise of C4: “Carbon isotope ratios from terrestrial plant wax biomarkers deposited in marine sediments indicate constant C3 vegetation from ~24 Ma to 10 Ma, when C4 grasses first appeared” ([Uno et al. 2016](uno2016), EE p. 1); before, “a combination of nonrainforest trees, shrubs, herbs, and C3 grasses” (EE p. 3). Across the continent: “At 10 Ma, however, the δ13C values of C31 n-alkanes increased synchronously at all sites, indicating the rise of C4 vegetation cover across Northwest and East Africa” ([Polissar et al. 2019](polissar2019), p. 657), “a rise to 60% C4 vegetation cover” by today (p. 657).',
      sources: ['uno2016', 'polissar2019'],
    },
    when: {
      text: '“a sharp 3.1‰ increase in the δ13C value of the n-C35 alkane that occurs between samples dated at 10.08 Ma and 9.65 Ma” ([Uno et al. 2016](uno2016), EE p. 4). 10 Ma here.',
      sources: ['uno2016'],
    },
    what: {
      text: '“The four cores, from DSDP Sites 228, 232, 235, and 241, range in latitude from 19.1°N to 2.4°S” ([Uno et al. 2016](uno2016), EE p. 2): “marine core sediments (n = 46)” (EE p. 3), “nominally sampled at ~0.5- to 1.4-My resolution” (EE p. 2). After 10 Ma, “8.0% C4 vegetation per million years” (EE p. 5). Read as the Early Edition: “EE” pages are its own, 1 to 9.',
      sources: ['uno2016'],
    },
    argued: {
      text: 'Regional against local: Moroto’s soils hold C4 grass ten million years earlier (see Moroto); the waxes speak for a region, the soils for a spot, and both sides say so. The waxes’ blind spot: “C3 grasses are invisible when viewed solely through an isotopic lens” ([Uno et al. 2016](uno2016), EE p. 4). Not drought: “Dust fluxes increased markedly from 7 to 6 Ma, well after the onset and major expansion phase of C4 vegetation (10–7 Ma)” ([Polissar et al. 2019](polissar2019), p. 659).',
      sources: ['uno2016', 'polissar2019'],
    },
    where: drilled(
      'DSDP Site 235 in the Somali Basin',
      '3.2343° N, 52.6940° E',
      'the Somali coast its waxes wash from',
    ),
  },
  {
    id: 'tianshui-yaodian-pollen',
    name: 'Tianshui: forest opens to steppe after 7.4 Ma',
    evidence: 'pollen',
    measured: 'pollen through a dated section',
    region: 'east-asia',
    vegetation: {
      text: 'Open forest-steppe after ~7.4 Ma: “An open temperate forest–steppe environment developed in the study region, indicating significant aridification after ∼7.4 Ma. Grassland, composed principally of Poaceae, Artemisia and Chenopodioideae, developed in most of the basin, while shrinking areas of open forest … existed in the surrounding mountains” ([Liu et al. 2016](liu2016), p. 1479). Over three zones, grass pollen goes from 2 to 5 to 9%, and tree pollen from 75 to 54 to 39% (p. 1476). Pollen cannot tell C3 from C4.',
      sources: ['liu2016'],
    },
    when: {
      text: '“the Yaodian Fm ranges from 11.67 to 7.43 Ma in age, and that the Yangjizhai Fm dates from 7.43 to 6.40 Ma” ([Liu et al. 2016](liu2016), p. 1476), from magnetic stratigraphy. 7.4 Ma here, the step.',
      sources: ['liu2016'],
    },
    what: {
      text: '“A total of 200 samples were processed for palynological analysis … Only 126 of the 200 samples contained enough palynomorphs to provide reliable data” ([Liu et al. 2016](liu2016), p. 1476); “Approximately 80 different palynomorphs were identified” (p. 1476).',
      sources: ['liu2016'],
    },
    argued: {
      text: 'Two points are second-hand, from studies the paper cites: “Poaceae pollen abundance is sparse, usually only 3–6 %, even when it represents the dominant modern species” ([Liu et al. 2016](liu2016), p. 1477, after Tong and colleagues, 1995), so 9% may mean much grass, this site’s reading; and the ~8 Ma Hipparion fauna “probably represents a relatively temperate climate with more mixed vegetation, i.e., an open forest environment rather than a vast, open landscape” (p. 1479, after Zhang and colleagues, 2013). When the Asian interior dried is argued: here “at the end of the Miocene (∼7–8 Ma)” (p. 1479), where others argued it “may have begun in the early Miocene (22 Ma) or even earlier” (p. 1473).',
      sources: ['liu2016'],
    },
    where: {
      text: 'Its point is the Yaodian Section, “(105°55′E, 34°38′N)” ([Liu et al. 2016](liu2016), p. 1475).',
      sources: ['liu2016'],
    },
  },
  {
    id: 'potwar-siwalik-fire-and-waxes',
    name: 'Potwar: fire first, then C4 grass',
    evidence: 'isotopes',
    measured:
      'carbon in plant waxes from fossil soils, with fire’s molecules from the same samples',
    region: 'south-asia',
    vegetation: {
      text: 'Fire-prone vegetation, then C4 grassland: “Strong 13C enrichment (2 to 4‰) first emerged between 8 and 6.5 Ma, at the onset of the transition to a C4-grassland state” ([Karp, Behrensmeyer & Freeman 2018](karp2018), p. 12132). In three steps: “First, from 10 to 8 Ma, biomarkers indicate that fire increased as conifer inputs declined … Second, between 8 and 6.5 Ma, C4-grass dominance increased as conifers further declined … Third, after 6.5 Ma, an order of magnitude increase in fire signatures coincided with the rapid onset of a fully C4-grassland state” (p. 12133). Before the C4 grass, as they suggest: “We suggest that similar changes took place in Pakistan, as indicated by the observed decline in relative retene abundance 2 My before the C4 grassland transition … Mixed conifer communities were replaced by frequent fire-promoting vegetation, such as a C3 grassland or a dry angiosperm forest” (p. 12133).',
      sources: ['karp2018'],
    },
    when: {
      text: 'The record runs “from the Middle Miocene (14 Ma) to the Early Pleistocene (1.6 Ma)” ([Karp, Behrensmeyer & Freeman 2018](karp2018), p. 12132), dated by magnetic stratigraphy and rare ash beds (p. 12134). 7.25 Ma here, the middle of 8–6.5 Ma, when the change began.',
      sources: ['karp2018'],
    },
    what: {
      text: '“25 paleosol samples collected by A.K.B., Thure Cerling, and Jay Quade from the Chinji, Nagri, and Dhok Pathan formations of the Potwar Plateau in Pakistan” ([Karp, Behrensmeyer & Freeman 2018](karp2018), p. 12134); “Fire-derived PAH concentrations normalized to waxes increased by over an order of magnitude from 13.7 to 1.6 Ma” (p. 12131). No pollen: “Traditional pollen and charcoal methods … are not possible in this stratigraphic sequence” (p. 12131).',
      sources: ['karp2018'],
    },
    argued: {
      text: 'Fire as a driver: “a dynamic fire–grassland feedback system was both a necessary precondition and a driver” ([Karp, Behrensmeyer & Freeman 2018](karp2018), p. 12130); “We suggest that two distinctive fire-regime states accompanied the vegetation changes”, the second “a system crossing a critical ecologic threshold” (p. 12134). Others are not ruled out: “This does not preclude other factors that could have affected C4 expansion (e.g., a drop in CO2 levels or herbivory)” (p. 12133). Other papers read the Siwalik change as staggered by place (see the notes).',
      sources: ['karp2018'],
    },
    where: pbdb(
      'collection 13474, “Dhok Pathan Stratotype Fauna”, the formation’s type area, not a sample point; the paper gives no coordinates',
    ),
  },
  {
    id: 'pikermi-c4-phytoliths',
    name: 'Pikermi: a C4 savanna in Greece?',
    evidence: 'phytoliths',
    measured: 'phytoliths, with pollen, charcoal and soil carbonates',
    region: 'europe-west-asia',
    vegetation: {
      text: 'Grassland with trees, its grasses C4, as the authors read it: “The grass communities were continuously dominated by C4-grasses and the proportions of C3-grass decreased during the Messinian” ([Böhme et al. 2017](bohme2017), p. 23); “Phytolith indices … strongly suggest open, grass-dominated habitats with woody cover estimates of 40 ±12%” (p. 23); “These results imply a savannah biome for the Pikermi Formation that ranged around the wooded grassland to woodland transition” (p. 23).',
      sources: ['bohme2017'],
    },
    when: {
      text: '“we obtain an age of 7.37–7.11 Ma” ([Böhme et al. 2017](bohme2017), p. 1). 7.24 Ma here, the middle of that range.',
      sources: ['bohme2017'],
    },
    what: {
      text: '“We analyse 10 samples (smear slides) from the Pikermi Formation (including the Pyrgos fossiliferous level)” ([Böhme et al. 2017](bohme2017), p. 5): “a rich (n >1.600) and morphologically diverse (>150 morphotypes, ~50 per sample) phytolith record … belonging to both C3 and C4 Poaceae (grasses), herbs, woody eudicotylodons, and palms” (p. 19). Pollen is poor, “only 285 pollen grains, which dominantly belong to Pinus (50%)” (p. 19). Soil carbonates “range between -3.03 ‰ and -4.38 ‰” (p. 23), read as “52–43% C4-biomass” (p. 23).',
      sources: ['bohme2017'],
    },
    argued: {
      text: 'Savanna or forest. The paper says its result “contradicts earlier assumptions” (p. 24), among them a 1999 paper on “the savanna myth”. Other carbonates at Pikermi, from an older study not read here (Quade and colleagues, 1994), sit near −8‰, in the C3 range, as tabulated by [Meijers et al.](meijers2026), who give [Böhme et al.](bohme2017)’s values unchanged ([Meijers et al. 2026](meijers2026), Table S3); so the data conflict is between those two studies. Fossil leaves and pollen around the Aegean, in a study [Meijers et al.](meijers2026) report, sketch “evergreen needleleaf forests and mixed forests” and reject “a cohesive savannah biome” (p. 982); they favour “heterogeneous Late Miocene Anatolian landscapes with largely interconnected forested as well as savannah-like environments” (p. 982). The paper’s other claim, that the ape Graecopithecus was a hominin, is not this story’s.',
      sources: ['bohme2017', 'meijers2026'],
    },
    unread: {
      text: 'The C3 carbonates of Quade and colleagues (1994), the forest reading ([Denk et al. 2018](doi:10.1038/s41559-018-0695-z)) and Strömberg’s Turkish phytoliths of 2007, known here only through [Meijers et al.](meijers2026).',
      sources: ['meijers2026'],
    },
    where: pbdb(
      'collection 202631, “Pikermi Valley-3”, the classic Pikermi level; the paper’s dated sample is at 38°00′48″ N, 23°57′46″ E',
    ),
  },
  {
    id: 'central-anatolia-c4-floodplains',
    name: 'Cappadocia: C4 floodplains, then back to C3',
    evidence: 'isotopes',
    measured: 'carbon in soil carbonates, dated by the volcanic ash beds between them',
    region: 'europe-west-asia',
    vegetation: {
      text: 'C4 floodplains between 7.1 and 4.9 Ma, C3 at 9.9 Ma and again after 3.9 Ma: the values “indicate central Anatolian floodplain environments dominated by C4 vegetation” ([Meijers et al. 2026](meijers2026), p. 980), and “This indicates the presence of floodplains dominated by C3 vegetation after 3.9 Ma” (p. 980). “the dominance of C4 vegetation between 7.1 and 4.9 Ma in Anatolia … suggests that open-habitat grasslands characterized portions of the landscape” (p. 982).',
      sources: ['meijers2026'],
    },
    when: {
      text: 'Orta Tepe S is 7.05 ± 0.15 Ma in the paper’s Table 1 ([Meijers et al. 2026](meijers2026), p. 977), dated on the ignimbrites between its soils (p. 978). 7.05 Ma here.',
      sources: ['meijers2026'],
    },
    what: {
      text: '“Our results of 447 pedogenic carbonate samples from sixteen sites” ([Meijers et al. 2026](meijers2026), p. 976); at Orta Tepe S, 22 samples average −1.1‰ (Table 1, p. 977), and “The average δ13C value for the six sections (n = 154) from the CAVP is −1.2 ± 2.0 ‰, which is ca. 4 ‰ more positive than the 9.9 Ma dataset” (p. 980).',
      sources: ['meijers2026'],
    },
    argued: {
      text: 'Why: “C4 expansion in Anatolia occurred under relatively humid conditions … This suggests that a reduction in atmospheric pCO2 between ca. 7.5 and 5.5 Ma primarily drove C4 expansion in this region” ([Meijers et al. 2026](meijers2026), p. 984). The end is its own: “the rapid and persistent Pliocene switch to C3 vegetation is a feature that is so far unique to Anatolia” (p. 983). The soils “underrepresent vegetation dynamics of (potentially) forested and eroding topographic highs” (p. 982).',
      sources: ['meijers2026'],
    },
    where: {
      text: 'Its point is Orta Tepe S, 38.47325° N, 34.95856° E, as the paper’s Table 1 gives it ([Meijers et al. 2026](meijers2026), p. 977).',
      sources: ['meijers2026'],
    },
  },
  {
    id: 'ellis-county-berriochloa-anthoecia',
    name: 'Ellis County: grass florets of a savanna',
    evidence: 'macrofossils',
    measured:
      'silicified grass florets (anthoecia), with the seeds of sedges, borages and hackberries',
    region: 'north-america',
    vegetation: {
      text: 'Grassland with trees, not prairie: “While the fossil plants leave little doubt of the presence of grasslands environment (most probably, savanna parkland) with adjacent riparian communities, they do not suggest a specific climate” ([Thomasson 1979](thomasson1979), Paleoecology and Paleoclimatology); “there is no evidence to suggest the presence of widespread treeless grasslands during the late Miocene-Early Pliocene deposition of sediments in Ellis County” (Origin of Treeless Grasslands). The grasses are mostly stipoid, C3 pooid grasses, with one Panicum.',
      sources: ['thomasson1979'],
    },
    when: {
      text: '“In summary, sediments that are present in Ellis County appear to be of late Miocene-early Pliocene age”; a local fauna has “been provisionally assigned a Hemphillian land mammal age” ([Thomasson 1979](thomasson1979), Geology). 7.05 Ma here, the middle of the Paleobiology Database’s Hemphillian, 9.4–4.7 Ma, for its collection 79633: the database’s age, not the paper’s. A potassium–argon date in the bulletin, at odds with the fauna, is not used.',
      sources: ['thomasson1979', 'pbdb'],
    },
    what: {
      text: 'From “32 sites in Ellis County, Kansas” ([Thomasson 1979](thomasson1979), abstract), “three-dimensional silifications, often having the smallest epidermal features exquisitely preserved” (Introduction): Berriochloa, Nassella and Panicum elegans among them, the type of Berriochloa pumila (BP137) from site 9a. Some come in masses: “Mass accumulation of Berriochloa tuberculata Elias, probably a coprolite” (Fig. 5A). Kept at the Sternberg Memorial Museum, Hays. Read in the Kansas Geological Survey’s web edition, cited by its sections.',
      sources: ['thomasson1979'],
    },
    argued: {
      text: 'When the plains lost their trees: “Some authors consider the grasslands to have been in existence as early as Late Miocene …, while others believe the widespread treeless grasslands are a result of Pleistocene climates”; his own view, “treeless grasslands are only a development of the latest Tertiary and earliest Pleistocene” ([Thomasson 1979](thomasson1979), Origin of Treeless Grasslands), and tortoises “require at least some shade” (Paleoecology and Paleoclimatology). He doubts Nebraska’s sequence of rocks holds here: “There is considerable question, however, as to the applicability of the Valentine, Ash Hollow, Kimball sequence in a regional sense outside Nebraska” (Geology), though a later paper dates Ellis County soils by it, at 6 and 5–5.5 Ma ([Retallack 1997](retallack1997), Table 1, p. 383).',
      sources: ['thomasson1979', 'retallack1997'],
    },
    unread: {
      text: 'The Miocene C4 grass with Kranz anatomy from Kansas (Thomasson and colleagues, 1986), which would be the plains’ own C4 fossil.',
      sources: ['thomasson1979'],
    },
    where: pbdb(
      'collection 79633, “Joseph R Thomasson Site 9a”, the type locality of Berriochloa pumila; the bulletin withholds its sites’ exact places',
    ),
  },
  {
    id: 'optima-horses-eat-c4',
    name: 'Optima: horses eating C4 grass',
    evidence: 'isotopes',
    measured: 'carbon in tooth enamel; mesowear as a second line',
    region: 'north-america',
    vegetation: {
      text: 'Mixed C3–C4 grassland and forest, its horses partly on C4 grass: “For all four taxa, there appears to be a boundary between horses and all other herbivores at approximately -8‰; all but one of the 45 isotopically heaviest specimens were horses” ([Frederickson et al. 2022](frederickson2022), p. 231); “a diverse ecosystem that is composed of both open (mixed C3–C4) grasslands and closed forests” (p. 234).',
      sources: ['frederickson2022'],
    },
    when: {
      text: '“the Messinian, late Hemphillian North American Land Mammal Age” ([Frederickson et al. 2022](frederickson2022), p. 222); “the Optima LF (Oklahoma, 6.6 Ma)” (p. 228). 6.6 Ma here.',
      sources: ['frederickson2022'],
    },
    what: {
      text: 'Enamel of 17 kinds of animal: the four horses average −5.49 to −6.85‰, a partly C4 diet, the even-toed hoofed animals and the mastodon −8.84 to −9.95‰ ([Frederickson et al. 2022](frederickson2022), Table 3, p. 230). “The horses were recovered as strict grazers in the DFA at 100%” (p. 231). From “a single site collected by the Oklahoma Museum of Natural History” (p. 221).',
      sources: ['frederickson2022'],
    },
    argued: {
      text: 'How much C4, and how far north. The paper is “agnostic towards the greater questions regarding C4 expansion during this time” ([Frederickson et al. 2022](frederickson2022), p. 234). Against: “Fraser and Theodor (2013) called into question a significant C4 expansion in the Great Plains during the late Hemphillian” (p. 222), and soils at nearby Coffee Ranch suggest “an understory of ≤25% C4 biomass” (p. 222). Rhino mesowear: “The decrease in abrasives supports a limited northward expansion of grasslands by 7 Ma. However, the Optima LF is slightly younger than the Cambridge LF, so a time-related difference cannot be fully discounted” (p. 232); Nebraska’s horses “show generally lower δ13C values” (p. 234).',
      sources: ['frederickson2022'],
    },
    where: {
      text: 'Its point is the Paleobiology Database’s collection 18304, “Optima”; the paper puts the site “near present day Guymon, Oklahoma, USA, at 36.6° N latitude” ([Frederickson et al. 2022](frederickson2022), p. 225), its quarries “now filled in and unrecognizable” (p. 225).',
      sources: ['pbdb', 'frederickson2022'],
    },
  },
] as const satisfies readonly GrassFind[];
