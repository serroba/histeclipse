/**
 * First life's finds from the Mesoarchean to the Great Oxidation (#1765): Pongola's stromatolites,
 * oncoids and molybdenum, the Tumbiana's stromatolites, light carbon and heavy nitrogen, the
 * withdrawn Roy Hill biomarkers, the Campbellrand–Malmani platform and the Mount McRae "whiff".
 * The last part of `LIFE_FINDS`, kept in a file of its own for length: see `finds.ts`. Pure.
 */

import type { LifeFind } from './finds';
import { today } from './places';

/** The White Mfolozi inlier's point: the middle of the thesis map's frame. */
const WHITE_MFOLOZI_FRAME =
  'at the middle of its map’s frame in [Siahi 2017](siahi2017), 28°11′–28°21′ S, 31°04′–31°12′ E (Fig. 1, PDF p. 62)';

/** The Tumbiana's place, for its three finds. */
const MEENTHEENA = today(
  'The Meentheena Member, whose outcrops lie “in the Meentheena Centrocline and at a locality near Redmont Mine Camp informally known as ‘Knossos’” ([Flannery et al. 2016](flannery2016), MS p. 6), at OpenStreetMap’s point for Meentheena, a region’s point: the paper gives no coordinates, nor has the Paleobiology Database a collection.',
  ['flannery2016', 'openStreetMap'],
);

export const NEOARCHEAN_FINDS = [
  {
    id: 'pongola-chobeni-stromatolites',
    name: 'Stromatolites of the Chobeni Formation, Pongola',
    evidence: 'mats',
    claim: {
      text: '“microorganisms were responsible for microbialite formation by inducing carbonate precipitation via metabolic processes, in- situ carbonate precipitation and, to a lesser extent, by trapping and binding of sediments” ([Siahi 2017](siahi2017), PDF p. 3); “The conical shape and crestal thickening of conical stromatolites … can be explained with the presence of phototrophic microorganisms” (PDF p. 87).',
      sources: ['siahi2017'],
    },
    when: {
      text: '“The c. 3.0 Ga old Chobeni Formation (Nsuze Group, Pongola Supergroup)” ([Siahi 2017](siahi2017), PDF p. 60), dated by other rocks: “Following deposition between c. 3.0 and 2.9 Ga ago …, the Pongola Supergroup was intruded by … the c. 2.99-2.87 Ga Usushwana Complex, by granite plutons as young as 2.72 Ga” (PDF p. 63). 3000 Ma here.',
      sources: ['siahi2017'],
    },
    what: {
      text: '“Supratidal environments are characterized by stratiform stromatolites” (PDF p. 84); “Low-relief cones are 1-5 cm in width and 3-10 cm in height. Laterally-linked contiguously to closely-spaced conical stromatolites of 20-60 cm in width and up to 130 cm in height and positioned 4-25 cm apart are developed sporadically” (PDF p. 86), their laminae “0.2-0.8 mm in thickness” (PDF p. 87). “Carbonaceous matter is rare, but locally present in ooids, peloids, intraclasts, and some microbialite laminae” (PDF p. 74), and in ooids “NanoSIMS ion mapping and Raman spectroscopic imaging confirmed the biogenicity of carbonaceous matter” ([Siahi 2017](siahi2017), PDF p. 3).',
      sources: ['siahi2017'],
    },
    argued: {
      text: 'Argued over which microbes, not whether: the thesis reads a slight anomaly as one that “may indicate mildly oxygenated conditions in line with the likely presence of photosynthetic microorganisms” ([Siahi 2017](siahi2017), PDF p. 4); but “the role of phototrophic biology in the origin of stromatolites still endures as an unanswered question in geobiology …, making stromatolites equivocal records at best for Cyanobacteria” ([Fischer et al. 2016](fischer2016), p. 655), and a molecular clock “allows for interpretations of textures in approximately 3 Ga Archean stromatolites from the Chobeni Formation … as oxygen-related, although less confidently so” ([Fournier et al. 2021](fournier2021), p. 7).',
      sources: ['siahi2017', 'fischer2016', 'fournier2021'],
    },
    unread: {
      text: 'The thesis chapter stands in for its published paper, [Siahi et al. 2016](doi:10.1016/j.precamres.2016.03.004), not read; its pages here are the thesis PDF’s.',
      sources: ['siahi2017'],
    },
    where: today(
      `The White Mfolozi inlier, KwaZulu-Natal, ${WHITE_MFOLOZI_FRAME}, a region’s point: the thesis gives no point, nor has the Paleobiology Database a collection.`,
      ['siahi2017'],
    ),
  },
  {
    id: 'pongola-sinqeni-manganese',
    name: 'A molybdenum sign of oxygen, Sinqeni Formation, Pongola',
    evidence: 'oxygen',
    claim: {
      text: '“The Mo isotopic signature is consistent with interaction with Mn oxides. We therefore infer that oxygen produced through oxygenic photosynthesis began to accumulate in shallow marine settings at least half a billion years before the accumulation of significant levels of atmospheric oxygen”, since “Mn is rather unique in its environmental specificity for O2 as an electron acceptor” and “there is no evidence for environmentally significant microbial phototrophic Mn oxidation” ([Planavsky et al. 2014](planavsky2014), MS p. 2).',
      sources: ['planavsky2014'],
    },
    when: {
      text: '“These rocks formed no less than 2.95 Gyr ago” ([Planavsky et al. 2014](planavsky2014), MS p. 2), and “peak metamorphism before about 2.6 Ga … firmly places the observed Mn enrichment and thus the associated Mo isotope effect as Archaean in origin” (MS p. 4). 2950 Ma here.',
      sources: ['planavsky2014'],
    },
    what: {
      text: '“Mo isotope values and Fe/Mn ratios correlate over a 2.5‰ range in δ98Mo values … in the Mn-rich (0.1–6 wt%) iron formation”, in “a relatively thin (3-m-thick) horizon”; the manganese now “is present in reduced (Mn2+) forms … associated with carbonate minerals and to a lesser extent spessartine” ([Planavsky et al. 2014](planavsky2014), MS p. 3).',
      sources: ['planavsky2014'],
    },
    argued: {
      text: 'Argued: such trace-metal readings “remain controversial because the geochemical cycles of these elements are not well understood” and “appear in conflict with other redox proxies (like MIF, paleosols, and redox-sensitive detrital grains)” ([Fischer et al. 2016](fischer2016), pp. 657–658), and its figure reads the manganese the other way: “the Mn deposits do not appear until just before the rise of oxygen. This pattern supports the hypothesis that Mn(II) was a substrate for phototrophy prior to the evolution of oxygenic photosynthesis” (p. 654). The clocks set their minimum for LUCA on these very rocks: “low δ98Mo isotope values … in the Mozaan Group, Pongola Supergroup, South Africa …, dated minimally to 2,954 Ma ± 9 Myr” ([Moody et al. 2024](moody2024), p. 1655).',
      sources: ['fischer2016', 'moody2024'],
    },
    where: today(
      `The White Mfolozi inlier, whose “drillcore and outcrop sections” were sampled ([Planavsky et al. 2014](planavsky2014), MS p. 4), ${WHITE_MFOLOZI_FRAME}, a region’s point: the paper prints no coordinates.`,
      ['planavsky2014', 'siahi2017'],
    ),
  },
  {
    id: 'pongola-nconga-oncoids',
    name: 'Iron-coated microstromatolites, Nconga Formation, Pongola',
    evidence: 'mats',
    claim: {
      text: '“these granules are microstromatolites coated by magnetite and calcite, and can therefore be classified as oncoids” ([Smith et al. 2020](smith2020), p. 1), “most likely formed by iron-oxidizing bacteria populating the exterior surface of chert granules” (p. 4).',
      sources: ['smith2020'],
    },
    when: {
      text: '“The Nconga Formation of the Mesoarchean (~2.96–2.84 Ga) Mozaan Group” ([Smith et al. 2020](smith2020), p. 1), an age cited, not measured here. 2900 Ma here, the middle of the range.',
      sources: ['smith2020'],
    },
    what: {
      text: '“The granules in the GIF are 0.5 to 3 mm in diameter … and comprise microcrystalline quartz (chert) with minor calcite cores surrounded by magnetite and calcite rims” ([Smith et al. 2020](smith2020), p. 2), in the “world’s oldest known granular iron formation”, imaged by “micro-focus X-ray computed tomography” (p. 1); from earlier work, “Calcite shows depleted δ13CPDB values (−15.7 to −11.6 ‰), suggestive of diagenetic calcite formation from organic carbon oxidation” (p. 2).',
      sources: ['smith2020'],
    },
    argued: {
      text: 'Argued by its authors. Which bacteria is open: “anoxygenic photoferrotrophs …, as the granules were formed above wave base … However, chemolithoautotrophs, that function under low concentrations of free oxygen …, cannot be eliminated” ([Smith et al. 2020](smith2020), p. 4). They raise the non-biological reading themselves, “hydrothermal siliceous botryoidal sinters, also termed geyserites …, and therefore potentially do not mark biological structures” (p. 5), and reject it on shape, minerals and chemistry. The wider debate: “biological mediation of IF deposition is still debated due to a lack of direct (i.e. textural) evidence” (p. 1). No critic’s own paper was read.',
      sources: ['smith2020'],
    },
    where: today(
      'Its outcrop lies “in the Kubuta-Mooihoek area of Swaziland” ([Smith et al. 2020](smith2020), p. 4), marked at OpenStreetMap’s point for the Kubuta district, a region’s point: the samples are drill cores, and the paper gives no coordinates.',
      ['smith2020', 'openStreetMap'],
    ),
  },
  {
    id: 'tumbiana-stromatolites',
    name: 'Stromatolites of the Tumbiana Formation',
    evidence: 'mats',
    claim: {
      text: '“The diverse mophologies, mineral composition, microfacies and kerogen content of Meentheena Member stromatolites have led to general consensus in regards to their biogenicity” ([Flannery et al. 2016](flannery2016), MS p. 13).',
      sources: ['flannery2016'],
    },
    when: {
      text: 'U–Pb zircon ages on tuffs and lavas, among them “2719 ±6 Ma for a Tumbiana Formation tuffaceous siltstone” and “a minimum age limit of 2717 ±2 for a rhyolite in the overlying Maddina Formation” ([Flannery et al. 2016](flannery2016), MS p. 6); “2,724 Myr old” ([Gérard et al. 2009](gerard2009), p. 2). 2719 Ma here.',
      sources: ['flannery2016', 'gerard2009'],
    },
    what: {
      text: '“Stromatolites occur only in the ripple cross-laminated calcarenite and calcilutite/calcisiltite lithofacies. Morphologies include domical, columnar and coniform” ([Flannery et al. 2016](flannery2016), MS p. 10), in units “cliff-forming and up to several tens of metres thick” (MS p. 9); “Black-coloured kerogen is visible in thin sections in stromatolitic laminae” (MS p. 10).',
      sources: ['flannery2016'],
    },
    argued: {
      text: 'Argued over lake or sea: “we suggest the Meentheena Member represents a series of spatially and temporally discontinuous lacustrine deposits fed by an easterly-flowing, endorheic braided river system” ([Flannery et al. 2016](flannery2016), MS p. 12), and “No assuredly-marine sedimentary features are reported from the Meentheena Member” (MS p. 13); earlier work “considered the Tumbiana Formation marine based on sedimentological evidence and stable carbon isotope geochemistry” (MS p. 6). And a warning on chemistry measured in bulk: living bacteria inside the drill cores make “claims for morphological, chemical, isotopic, and biomarker traces syngenetic with the rock unreliable in the absence of detailed contextual analyses at microscale” ([Gérard et al. 2009](gerard2009), p. 1).',
      sources: ['flannery2016', 'gerard2009'],
    },
    where: MEENTHEENA,
  },
  {
    id: 'tumbiana-light-carbon',
    name: 'Very light carbon in the Tumbiana',
    evidence: 'carbon',
    claim: {
      text: 'Organic carbon among the lightest known, “values as low as -61 ‰ that are reported from rocks deposited at ~2.7 Ga” ([Flannery et al. 2016](flannery2016), MS p. 3), read classically as methane-eating microbes, “the concept of a Global Age of Methanotrophy (GAM) in the Neoarchean” (MS p. 4).',
      sources: ['flannery2016'],
    },
    when: {
      text: 'As the Tumbiana’s stromatolites: “2719 ±6 Ma for a Tumbiana Formation tuffaceous siltstone” ([Flannery et al. 2016](flannery2016), MS p. 6). 2719 Ma here.',
      sources: ['flannery2016'],
    },
    what: {
      text: 'Micron-scale measurements on one Tumbiana core sample, as Flannery reports them: “-52.3 to -34.4 ‰, hinting at multiple metabolic sources … (ie. photoautotrophy and methanotrophy)” ([Flannery et al. 2016](flannery2016), MS p. 15).',
      sources: ['flannery2016'],
    },
    argued: {
      text: 'Argued over why it is so light: “the exceptionally low δ13Corg values reported from formations deposited at ~2.7 Ga could represent the prevalence of closed basin depositional environments … rather than a peak in the global age of methanotrophy” ([Flannery et al. 2016](flannery2016), MS p. 3); and, a third view Flannery reports, some Tumbiana carbonates “record very low δ13Corg values without the complementary low and variable δ13Ccarb values that a benthic methanotrophic community might be expected to impart” (MS p. 4).',
      sources: ['flannery2016'],
    },
    where: MEENTHEENA,
  },
  {
    id: 'tumbiana-heavy-nitrogen',
    name: 'Very heavy nitrogen in the Tumbiana',
    evidence: 'oxygen',
    claim: {
      text: 'A sign of oxygen, by one reading known here only second-hand: the Neoarchean’s heavy nitrogen as “partial nitrification coupled to denitrification in a marine oxygen oasis”, [Martin et al.](martin2025)’s one-line summary of [Thomazo et al. 2011](doi:10.1111/j.1472-4669.2011.00271.x), which could not be read ([Martin et al. 2025](martin2025), p. 1).',
      sources: ['martin2025'],
    },
    when: {
      text: 'As the Tumbiana’s stromatolites: “2719 ±6 Ma for a Tumbiana Formation tuffaceous siltstone” ([Flannery et al. 2016](flannery2016), MS p. 6). 2719 Ma here.',
      sources: ['flannery2016'],
    },
    what: {
      text: 'The Tumbiana is one of the units of the Neoarchean’s heavy nitrogen, its samples with “very elevated C/N values up to 589 mol/mol” ([Martin et al. 2025](martin2025), p. 2), the era’s δ15N running “from −11‰ up to 50‰” (p. 1).',
      sources: ['martin2025'],
    },
    argued: {
      text: 'Argued three ways: oxygen in a sea, “or NH3 volatilisation under high-pH conditions in a lacustrine setting” ([Martin et al. 2025](martin2025), p. 1), the lake reading Flannery takes up, “[Stüeken et al. (2015)](doi:10.1016/j.epsl.2014.11.037) proposed a lacustrine interpretation for the Meentheena Member based on extremely high δ15N values thought to be the result of NH3 volitalization” ([Flannery et al. 2016](flannery2016), MS p. 6); or, from Martin’s own samples in Zimbabwe, “hydrothermal upwelling of 15N-rich ammonium into shallow, partially oxic waters” ([Martin et al. 2025](martin2025), p. 1).',
      sources: ['martin2025', 'flannery2016'],
    },
    unread: {
      text: '[Thomazo, Ader & Philippot 2011](doi:10.1111/j.1472-4669.2011.00271.x) and [Stüeken, Buick & Schauer 2015](doi:10.1016/j.epsl.2014.11.037) could not be read: given only as [Martin et al. 2025](martin2025) and [Flannery et al. 2016](flannery2016) quote them.',
      sources: ['martin2025', 'flannery2016'],
    },
    where: MEENTHEENA,
  },
  {
    id: 'roy-hill-biomarkers',
    name: 'The 2.7-billion-year biomarkers, Roy Hill Shale, withdrawn',
    evidence: 'biomarkers',
    withdrawn: true,
    claim: {
      text: '“Molecular fossils of biological lipids are preserved in 2700-million-year-old shales”: “The presence of abundant 2α-methylhopanes, which are characteristic of cyanobacteria, indicates that oxygenic photosynthesis evolved well before the atmosphere became oxidizing. The presence of steranes … provides persuasive evidence for the existence of eukaryotes 500 million to 1 billion years before the extant fossil record” ([Brocks et al. 1999](brocks1999), p. 1033).',
      sources: ['brocks1999'],
    },
    when: {
      text: 'Two ages for its shale: “the underlying Roy Hill and Warrie Members of the ∼2690-Ma Jeerinah Formation” ([Brocks et al. 1999](brocks1999), p. 1033), and “∼2.63-Gyr-old” ([Rasmussen et al. 2008](rasmussen2008), PDF p. 1). The molecules themselves “must have entered the rock after peak metamorphism 2.2 Gyr ago” (PDF p. 1). 2690 Ma here, the older age, the claim’s.',
      sources: ['brocks1999', 'rasmussen2008'],
    },
    what: {
      text: 'Samples from drill core WRL-1, “from depths of around 700 m” ([Brocks et al. 1999](brocks1999), p. 1033), shales that “yielded >25 µg of saturated hydrocarbons per gram of rock” (p. 1034). Their test that the molecules were as old as the rock: “The strongest argument for hydrocarbon syngeneity is the variation in biomarker distributions between closely spaced shale samples” (p. 1035).',
      sources: ['brocks1999'],
    },
    argued: {
      text: 'Withdrawn by its own authors’ later work (not formally retracted). With Brocks a co-author, kerogen and pyrobitumen in the same shales “are strongly depleted in 13C, indicating that indigenous petroleum is 10–20‰ lighter than the extracted hydrocarbons. These results are inconsistent with an indigenous origin for the biomarkers” ([Rasmussen et al. 2008](rasmussen2008), PDF p. 1). With Brocks, Buick and Summons co-authors, cores drilled clean held hopanes “<37.9 pg per gram of rock” and steranes “<32.9 pg per gram of rock”, “comparable to those measured in blanks”: “Therefore, existing lipid biomarker evidence cannot be invoked to support the emergence of oxygenic photosynthesis and eukaryotes by ∼2.7 billion years ago” ([French et al. 2015](french2015), Abstract), and “contamination is the only explanation for the reproducibility of the detectable surficial hopanes and steranes” (Results and Discussion). The cyanobacterial marker is not specific anyway: its precursors “are not specific to Cyanobacteria, but are produced by several other bacterial groups” ([Fischer et al. 2016](fischer2016), p. 655).',
      sources: ['rasmussen2008', 'french2015', 'fischer2016'],
    },
    where: today(
      'Drill core WRL-1, “collared near Wittenoom in the Pilbara Craton of northwestern Australia” ([Brocks et al. 1999](brocks1999), p. 1033), at “22° 11.7′ S, 118° 12.6′ E” ([Rasmussen et al. 2008](rasmussen2008), Methods, PDF p. 5).',
      ['brocks1999', 'rasmussen2008'],
    ),
  },
  {
    id: 'campbellrand-malmani-reefs',
    name: 'The giant stromatolite platform of the Campbellrand–Malmani',
    evidence: 'mats',
    claim: {
      text: '“The elongate mound stromatolites range from 2 to 10 m wide and from 5 to > 45 m long … Synoptic relief ranges from 30 to 200 cm” ([Sumner & Grotzinger 2004](sumnerGrotzinger2004), PDF p. 15), and lagoonal “fenestral, microbial laminae … are interpreted as having been produced by microbial mats based on the abundance of organic inclusions and the style of the fine laminae” (PDF p. 14).',
      sources: ['sumnerGrotzinger2004'],
    },
    when: {
      text: '“the 2560–2520 Ma Campbellrand-Malmani carbonate platform” ([Sumner & Grotzinger 2004](sumnerGrotzinger2004), PDF p. 2), with U–Pb zircon ages on its tuffs from “2588 ± 6” to “2521 ± 3” ([Sumner & Beukes 2006](sumnerBeukes2006), PDF p. 5). 2540 Ma here, the middle of the platform’s span.',
      sources: ['sumnerGrotzinger2004', 'sumnerBeukes2006'],
    },
    what: {
      text: '“Columnar stromatolites within the elongate stromatolites are 1–5 cm in diameter” ([Sumner & Grotzinger 2004](sumnerGrotzinger2004), PDF p. 15), on a platform of “14 third-order sequences that develop from a mixed siliciclastic-carbonate ramp to a steepened margin followed by a rimmed margin” ([Sumner & Beukes 2006](sumnerBeukes2006), PDF p. 2).',
      sources: ['sumnerGrotzinger2004', 'sumnerBeukes2006'],
    },
    argued: {
      text: 'Argued over how much of it life built: “Subtidal facies commonly contain 20–35% in situ precipitated carbonate” ([Sumner & Grotzinger 2004](sumnerGrotzinger2004), PDF p. 2), and “giant mound stromatolite growth was a function of both precipitation and clastic carbonate deposition” (PDF p. 17); “rimmed margins are localized primarily by physiochemical conditions rather than growth dynamics of specific organisms” ([Sumner & Beukes 2006](sumnerBeukes2006), PDF p. 2). Early stromatolites are “equivocal records at best for Cyanobacteria” ([Fischer et al. 2016](fischer2016), p. 655). No paper read here denies that microbial mats were there.',
      sources: ['sumnerGrotzinger2004', 'sumnerBeukes2006', 'fischer2016'],
    },
    where: today(
      'Boetsap, “the first location in which stromatolites were described from the Campbellrand Subgroup” ([Sumner & Grotzinger 2004](sumnerGrotzinger2004), PDF p. 15), at OpenStreetMap’s point for the village: neither paper prints coordinates.',
      ['sumnerGrotzinger2004', 'openStreetMap'],
    ),
  },
  {
    id: 'mount-mcrae-whiff',
    name: 'The “whiff” of oxygen, Mount McRae Shale',
    evidence: 'oxygen',
    disputed: ['younger'],
    claim: {
      text: '“According to the whiff hypothesis, enrichments of Mo and Re and shifts in δ98Mo reflect changes in the ocean budgets of Mo and Re, which, in turn, were affected by oxidative weathering and transport” ([Anbar et al. 2023](anbar2023), p. 1), restating the original, [Anbar et al. 2007](doi:10.1126/science.1140325), which found “a ∼28-m section of shale with high Mo content, correlating roughly with enrichments in total organic carbon (TOC) and Re” ([Slotznick et al. 2022](slotznick2022), p. 1).',
      sources: ['anbar2023', 'slotznick2022'],
    },
    when: {
      text: '“SIMS U-Pb zircon depositional ages of 2533 ± 6 million years (Ma ago) and 2483 ± 7 Ma” on tuffs near its top and base ([Slotznick et al. 2022](slotznick2022), p. 3); “A precise age of ~2.495 ± 0.014 Ga … from a well-defined Re-Os isochron” ([Anbar et al. 2023](anbar2023), p. 1), which its critics say “might reflect a mixing relationship rather than a true isochron” ([Slotznick et al. 2023](slotznick2023), p. 1). 2495 Ma here.',
      sources: ['slotznick2022', 'anbar2023', 'slotznick2023'],
    },
    what: {
      text: 'The whiff interval runs “from ∼153- to 125-m core depth” in drill core ABDP-9 ([Slotznick et al. 2022](slotznick2022), p. 2), laid down at “exceptionally low sedimentation rates of 1.03 to 1.76 m/Ma” (p. 3).',
      sources: ['slotznick2022'],
    },
    argued: {
      text: 'Disputed, read as a younger mineralisation, not a primary sign of oxygen: “Our collective observations suggest that the bulk chemical datasets pointing toward a ‘whiff’ of oxygen developed during postdepositional events” ([Slotznick et al. 2022](slotznick2022), p. 1); “Pyrite textures and fabrics identified as postdepositional contained, on average, five times more Mo than early textures”, and early pyrite’s sulfur isotopes “indicate less than 10−6 atm atmospheric oxygen levels” (p. 4). The reply: “We find these arguments logically flawed and factually incomplete”; “In the fine-grained matrix, Mo and Re concentrations are well correlated …, but neither correlate well with pyrite sulfur” ([Anbar et al. 2023](anbar2023), p. 1); and other proxies agree, “correlated shifts in nitrogen, selenium, thallium, and uranium isotope ratios, each independently best explained by trace levels of O2” (p. 2). The rejoinder: “Put simply, Mo is hosted by late mineralization and therefore cannot be used as a robust paleoenvironmental proxy” ([Slotznick et al. 2023](slotznick2023), p. 2).',
      sources: ['slotznick2022', 'anbar2023', 'slotznick2023'],
    },
    unread: {
      text: 'The first paper, [Anbar et al. 2007](doi:10.1126/science.1140325), could not be read; its claim is given as its authors and critics restate it.',
      sources: ['anbar2023', 'slotznick2022'],
    },
    where: today(
      '“The drill site was at 21°59′29.5″S, 117°25′13.6″E in Western Australia” ([Slotznick et al. 2022](slotznick2022), p. 7).',
      ['slotznick2022'],
    ),
  },
] as const satisfies readonly LifeFind[];
