/**
 * First life's oldest finds (#1765), the Hadean and Eoarchean claims: graphite in a Jack Hills
 * zircon, Saglek's and Akilia's graphite, Isua's turbidite graphite and "stromatolites", and the
 * Nuvvuagittuq tubes and filaments. The first part of `LIFE_FINDS`, kept in a file of its own for
 * length: see `finds.ts`. Pure.
 */

import type { LifeFind } from './finds';
import { pbdb, today } from './places';

/** The Nuvvuagittuq finds' place: the town of the belt's domain. */
const INUKJUAK = today(
  'The Nuvvuagittuq belt, Québec, at OpenStreetMap’s point for Inukjuak, the town in whose domain the belt lies, a region’s point: the paper gives its localities only in its supplement, and the Paleobiology Database has no collection.',
  ['openStreetMap', 'dodd2017'],
);

export const HADEAN_FINDS = [
  {
    id: 'jack-hills-zircon-graphite',
    name: 'Graphite in a 4.1-billion-year-old zircon, Jack Hills',
    evidence: 'carbon',
    claim: {
      text: 'Graphite light in carbon-13, sealed inside a zircon: “Their δ13C PDB of −24 ± 5‰ is consistent with a biogenic origin and may be evidence that a terrestrial biosphere had emerged by 4.1 Ga, or ∼300 My earlier than has been previously proposed” ([Bell et al. 2015](bell2015), Abstract); “the simplest interpretation of our data are that the carbonaceous inclusions represent graphitized organic carbon present during melting of a pelitic protolith at 4.10 Ga” (Discussion).',
      sources: ['bell2015'],
    },
    when: {
      text: '“a concordant, 4.10 ± 0.01-Ga zircon” ([Bell et al. 2015](bell2015), Abstract), dated by U-Pb: “A concordant U-Pb age of 4.10 ± 0.01 Ga was obtained on a polished internal surface of zircon RSES 61-18.8” (Fig. 1 legend). A grain worn from older rock and laid down again in “a ∼3-Ga metaconglomerate at Jack Hills” (Introduction). 4100 Ma here, the story’s oldest find.',
      sources: ['bell2015'],
    },
    what: {
      text: '“From a population of over 10,000 Jack Hills zircons, we identified one >3.8-Ga zircon that contains primary graphite inclusions”, primary “due to their enclosure in a crack-free host as shown by transmission X-ray microscopy and their crystal habit” (Abstract). The piece milled out was “A roughly 30 × 60 × 20-µm sliver containing two carbonaceous phases” (Results), from grains that are rare, “an abundance of carbon-bearing Jack Hills zircons of only about 1-in-10,000” (Discussion).',
      sources: ['bell2015'],
    },
    argued: {
      text: 'Argued, though no paper read here reads it as non-biological, so no dashed outline. The claim’s own caution: “Although we cannot rule out an abiogenic source, the eventual acquisition of a large database of Hadean carbon isotope measurements will permit the plausibility of hypothetical abiogenic origins to be more closely scrutinized”, and “There are considerable limitations of basing any inference regarding early Earth on a single zircon containing primary carbonaceous inclusions” ([Bell et al. 2015](bell2015), Discussion). Earlier Jack Hills reports were “subsequently shown to be diamond polishing debris and epoxy that had lodged in cracks during sample preparation” (Introduction). A sceptical review: the zircons formed hot, at “644–801 ˚C. At such high formation temperatures, the low δ13C value in the enclosed graphite could result from any of the five abiotic mechanisms listed above”, though “the simplest interpretation may be that the graphite represents organic carbon”; and “evidence is not strong for the existence of life before 3.7 Ga in Earth’s history” ([Pearce et al. 2018](pearce2018), PDF p. 24).',
      sources: ['bell2015', 'pearce2018'],
    },
    where: today(
      'Jack Hills, Western Australia, at OpenStreetMap’s point for the Jack Hills Mine: the paper gives no coordinates, and the Paleobiology Database has no Jack Hills collection.',
      ['openStreetMap'],
    ),
  },
  {
    id: 'saglek-graphite',
    name: 'Graphite in the Saglek Block, Labrador',
    evidence: 'carbon',
    disputed: ['age'],
    claim: {
      text: 'Graphite light in carbon-13 in old sediments, claimed older than 3.95 Ga: “[Tashiro et al. (2017)](doi:10.1038/nature24019) presented carbon isotopic evidence from small metapelitic enclaves … which they claimed to have ages in excess of 3.95 Ga, thus representing evidence for traces of Earth’s earliest life” ([Whitehouse et al. 2019](whitehouse2019), MS p. 4).',
      sources: ['whitehouse2019'],
    },
    when: {
      text: 'Claimed “>3.95 Ga”, a claim that “relies on studies by the same group” for its mapping and zircon dating ([Whitehouse et al. 2019](whitehouse2019), MS p. 4). Argued: “field relationships and geochronological evidence fail to demonstrate an age of >3.95 Ga for the potential traces of life” (MS p. 1); at the sampled site, detrital zircon “yielded ages between ca. 3.35 Ga and 2.83 Ga … giving a Mesoarchean maximum age of deposition” (MS p. 9). Another paper puts the Nulliak assemblage at “nearly 3.8 Ga” ([Guo et al. 2024](guo2024), p. 2). 3950 Ma here, the age claimed.',
      sources: ['whitehouse2019', 'guo2024'],
    },
    what: {
      text: 'Tashiro’s pelitic graphite runs in δ13C from “−28.2‰ to −11.0‰”, as cited by [Guo et al. 2024](guo2024) (p. 6). Guo’s own samples: “δ13Cgra … range from −27.0‰ to −22.7‰ (average = −25.5‰, n = 8)” (p. 6), graphite that “varies between ~1 and 12 µm, and mainly occurs as thin coatings on microscopic calcite grains” (p. 3).',
      sources: ['guo2024'],
    },
    argued: {
      text: 'Disputed for its age, not for its carbon: “In the Saglek claim neither the carbon isotopic data, nor the sedimentary character of the protolith to the host rocks, are in question” ([Whitehouse et al. 2019](whitehouse2019), MS p. 4). Some of the block’s graphite is shown abiotic, but not Tashiro’s: Guo’s graphite “lacks in other biologically important elements, such as nitrogen (N), phosphorus (P) and sulfur (S)” ([Guo et al. 2024](guo2024), p. 6), and “graphitic carbons in the Saglek-Hebron BIF originate from metamorphism of syngenetic organic matter and C-H-O fluid deposition during retrograde metamorphism, while graphitic carbons in the Saglek-Hebron marble are ascribed to the decomposition of Fe-carbonate” (p. 7).',
      sources: ['whitehouse2019', 'guo2024'],
    },
    unread: {
      text: 'Its first description, [Tashiro et al. 2017](doi:10.1038/nature24019), could not be read; [Whitehouse et al. 2019](whitehouse2019) and [Guo et al. 2024](guo2024) stand in for it.',
      sources: ['whitehouse2019', 'guo2024'],
    },
    where: today(
      'The Saglek Block, northern Labrador, at OpenStreetMap’s point for Saglek Bay, a region’s point: Tashiro’s samples came “from localities around St. John’s Harbour, Big Island and Shuldham Island” ([Whitehouse et al. 2019](whitehouse2019), MS p. 6), and no paper read prints their coordinates.',
      ['openStreetMap', 'whitehouse2019'],
    ),
  },
  {
    id: 'akilia-apatite-graphite',
    name: 'Graphite in apatite, Akilia and Isua',
    evidence: 'carbon',
    disputed: ['non-biological', 'age'],
    claim: {
      text: 'Light carbon inside grains of apatite: “The carbon in the carbonaceous inclusions is isotopically light, indicative of biological activity; no known abiotic process can explain the data” ([Mojzsis et al. 1996](mojzsis1996), pp. 55–56), and the hedge that follows it: “Unless some unknown abiotic process exists which is able both to create such isotopically light carbon and then selectively incorporate it into apatite grains, our results provide evidence for the emergence of life on Earth by at least 3,800 Myr before present” (p. 56).',
      sources: ['mojzsis1996'],
    },
    when: {
      text: 'Claimed “possibly older than 3,850 Myr” ([Mojzsis et al. 1996](mojzsis1996), p. 55): the rock is cut by a sheet “dated at 3,860 ± 10 Myr (ref. 3), providing a possible minimum age” (p. 57). Later dating is younger: “Direct dating has yielded a lower age limit of ∼3.7 billion years ago for the host mafic/ultramafic rocks” ([Fedo & Whitehouse 2002](fedoWhitehouse2002), p. 1449); a Sm-Nd isochron gives “3677 ± 36 Ma … which could represent either a protolith age or granulite-facies metamorphic disturbance”, and the apatite itself “records a late Paleoproterozoic age” ([Whitehouse et al. 2019](whitehouse2019), MS p. 4). 3850 Ma here, the age claimed.',
      sources: ['mojzsis1996', 'fedoWhitehouse2002', 'whitehouse2019'],
    },
    what: {
      text: 'Apatite grains “typically 10–15 µm in diameter and 30–40 µm in length … and frequently contain inclusions and envelopes of graphitized carbon”; at Akilia, “ion-microprobe measurements of occluded carbon in apatite micrograins from the Akilia island BIF yield a range of δ13C values from −21(±2)‰ to −49(±7)‰, with a weighted mean of −37(±3)‰” ([Mojzsis et al. 1996](mojzsis1996), p. 57). The same paper’s Isua grains, from “field sample no. 3381, Isukasia”, older than “>3,700 Myr” (Fig. 2 legend, p. 57): “Isotope results for carbonaceous inclusions in the Pilbara sediments and Isua BIF yield weighted means of −26(±3)‰ and −30(±3)‰, respectively” (p. 57).',
      sources: ['mojzsis1996'],
    },
    argued: {
      text: 'Disputed, read as non-biological: the host rock is not a sediment. “An ultramafic igneous origin invalidates claims that the carbon isotopic composition of graphite inclusions represents evidence for life at the time of crystallization” ([Fedo & Whitehouse 2002](fedoWhitehouse2002), p. 1448); “the quartz-pyroxene rocks on Akilia originated as ultramafic intrusions or volcanic rocks, and therefore the carbon isotope signature of contained graphites (1) is not indicative of past life” (p. 1450); later, “the Akilia locality is considered unsubstantiated” ([Whitehouse et al. 2019](whitehouse2019), MS p. 4). For the Isua grains the critic is known here only through a review: “[Fedo & Whitehouse (2002)](fedoWhitehouse2002) and [van Zuilen et al. (2002)](doi:10.1038/nature00934) challenged this interpretation … They deduced … that the purported BIF rocks were most likely once metasomatic and igneous, and thus could have been reduced in carbon by one of the abiotic mechanisms listed above” ([Pearce et al. 2018](pearce2018), PDF p. 24).',
      sources: ['fedoWhitehouse2002', 'whitehouse2019', 'pearce2018'],
    },
    notices: {
      text: 'A published correction: “The model calculation presented in this Letter is corrected by [Eiler et al.](doi:10.1038/386665a0) in Scientific Correspondence elsewhere in this issue” ([Mojzsis et al. 1997](mojzsis1997)). The model calculation is not used here.',
      sources: ['mojzsis1997'],
    },
    unread: {
      text: 'The correspondence that corrects the model, [Eiler, Mojzsis & Arrhenius 1997](doi:10.1038/386665a0), and the Isua grains’ critic, [van Zuilen, Lepland & Arrhenius 2002](doi:10.1038/nature00934), could not be read: named, not quoted.',
      sources: ['mojzsis1997', 'pearce2018'],
    },
    where: today(
      'Akilia island, Greenland, at the paper’s own point: “collected 150 km south of Isua, 63° 55′ 40″ N, 51° 41′ 30″ W” ([Mojzsis et al. 1996](mojzsis1996), Fig. 1 legend, p. 56). The Isua grains’ sample is not marked.',
      ['mojzsis1996'],
    ),
  },
  {
    id: 'isua-turbidite-graphite',
    name: 'Light graphite in Isua’s turbidites',
    evidence: 'carbon',
    claim: {
      text: 'Graphite in sea-floor sediments, light in carbon-13: “metasediment-associated graphite … (average –20.6 ± 1.8‰ …) … vein-associated graphite does (–20.4 ± 3.8‰) … respectively interpreted as detrital biogenic matter and abiotic fluid-precipitated graphite” ([Harding et al. 2025](harding2025), p. 1), a later paper on these rocks, with Rosing among its authors, standing in for the first description.',
      sources: ['harding2025'],
    },
    when: {
      text: '“The depositional age of the detrital metasediments is constrained by Sm-Nd isochron dating of the sediments and enclosing mafics, which defines an age of 3779 ± 81 Ma … consistent with a minimum age of 3813 +21/−14 Ma defined by cross-cutting intrusive felsic sheets” ([Harding et al. 2025](harding2025), p. 6). 3779 Ma here, the isochron’s.',
      sources: ['harding2025'],
    },
    what: {
      text: 'Organic carbon “within a range of 0.1–8.8 wt% with δ13C values of graphite varying between −13.2 and −25.6‰, with an average of −18.9 ± 1.6‰”, compiled from earlier work, in turbidites “unambiguously identified through primary sedimentary structures in the western arm of the belt, within the Garbenschiefer unit” ([Harding et al. 2025](harding2025), p. 6); inclusions in larger crystals reach “–26.4 ± 0.5‰” (p. 1).',
      sources: ['harding2025'],
    },
    argued: {
      text: 'The most accepted claim of its age: “While the biogenicity of the turbidite-hosted graphite has not been challenged…” ([Whitehouse et al. 2019](whitehouse2019), MS p. 2). For it: “The distribution of the graphite in the sedimentary strata is mainly controlled by and correlated with variations in primary sedimentary processes, which negates the possibility that they formed as precipitates from CO2 and CH4-rich fluids” ([Harding et al. 2025](harding2025), p. 6); a sceptical review grants that “the analysis by [Ohtomo et al. (2014)](doi:10.1038/ngeo2025) supports the claim by [Rosing (1999)](doi:10.1126/science.283.5402.674), that the ~3.7-Gyr-old graphite globules are of biological origin” ([Pearce et al. 2018](pearce2018), PDF p. 23). The caution: in Isua’s carbonate-rich rocks, “it may have been derived from thermal decomposition of siderite (FeCO3) into magnetite (Fe3O4) and graphite” ([Harding et al. 2025](harding2025), p. 1), which “could produce graphite with similar negative δ13Cgra signatures in carbonate-bearing rocks in Isua, West Greenland (e.g., −30‰)” ([Guo et al. 2024](guo2024), p. 6); and Harding’s own data read the graphite in veins as abiotic.',
      sources: ['whitehouse2019', 'harding2025', 'pearce2018', 'guo2024'],
    },
    unread: {
      text: 'The first description, [Rosing 1999](doi:10.1126/science.283.5402.674), and [Ohtomo et al. 2014](doi:10.1038/ngeo2025) could not be read; the second is known here only through [Pearce et al. 2018](pearce2018).',
      sources: ['pearce2018'],
    },
    where: pbdb(
      'collection 120886, “Isua supracrustal belt” (“estimated from map”), a point in the belt: [Harding et al. 2025](harding2025) give no point coordinates, so the pin marks the belt, not the western arm’s turbidites',
    ),
  },
  {
    id: 'nuvvuagittuq-haematite-tubes',
    name: 'Haematite tubes and filaments, Nuvvuagittuq',
    evidence: 'microfossils',
    disputed: ['non-biological', 'age'],
    claim: {
      text: 'Tubes and filaments of haematite in jasper from old sea-floor vents, read as microbes: with an abiotic origin as their null hypothesis, “our observations cannot be explained by a single or combined abiogenic pathway, thus we reject the null hypothesis” ([Dodd et al. 2017](dodd2017), MS p. 5); their carbon, “−25.7 to −19.7‰”, is “consistent with a biogenic origin, although not unambiguously” (MS p. 7).',
      sources: ['dodd2017'],
    },
    when: {
      text: '“at least 3770 and possibly 4290 million years old” in the accepted manuscript ([Dodd et al. 2017](dodd2017), MS p. 1), “at least 3,770 million and possibly 4,280 million years old” as published (Abstract): the minimum from “cross-cutting trondhjemitic intrusive rocks that yield U-Pb zircon ages of 3774 to 3751 Myr”, the older age from “146Sm-142Nd systematics” (MS p. 2), argued below, under “The age of the Nuvvuagittuq belt”. 3770 Ma here, the minimum.',
      sources: ['dodd2017'],
    },
    what: {
      text: '“Haematite filaments in the NSB jasper are between 2 and 14 µm in diameter and up to 500 µm in length”, from “local outcrops in the southwestern margins of the belt” ([Dodd et al. 2017](dodd2017), MS p. 3); “The tubes are straight, have diameters of 16-30 µm (Fig. E4), and vary in length from 80 to 400 µm”, and “About one in ten tubes in the NSB terminate with a haematite knob (80-120 µm in diameter)” (MS p. 4).',
      sources: ['dodd2017'],
    },
    argued: {
      text: 'Disputed, read as non-biological: “Here, I show experimentally that abiotic chemical gardening can mimic such purported fossils in both morphology and composition” ([McMahon 2019](mcmahon2019), p. 1); “these features were considered incompatible with an abiotic origin, but are replicated abiotically in the present study”, and the carbon and phosphate nearby “does not settle the biogenicity of the filaments themselves, which are morphologically simple and strictly non-carbonaceous” (p. 5). McMahon’s own limit: “I did not produce true septate filaments” (p. 5). Later: they “have been queried as possible chemical gardens ([McMahon 2019](mcmahon2019)), but further analyses are needed” ([McMahon & Cosmidis 2022](mcmahonCosmidis2022), p. 2); a review counts Nuvvuagittuq, with Isua, among “the most viable claims of early life” ([Whitehouse et al. 2019](whitehouse2019), MS p. 4). Its age is argued too.',
      sources: ['mcmahon2019', 'mcmahonCosmidis2022', 'whitehouse2019'],
    },
    where: INUKJUAK,
  },
  {
    id: 'nuvvuagittuq-pectinate-filaments',
    name: 'Branching filament bundles, Nuvvuagittuq',
    evidence: 'microfossils',
    disputed: ['non-biological', 'age'],
    claim: {
      text: '“centimeter-size, pectinate-branching bundles of parallel-aligned hematite filaments, each hundreds of micrometers in length” ([Papineau et al. 2022](papineau2022), p. 2), which “are most parsimoniously interpreted as biological in origin” (p. 7).',
      sources: ['papineau2022'],
    },
    when: {
      text: '“at least 3750 million years (Ma) and possibly as old as 4280 Ma” ([Papineau et al. 2022](papineau2022), p. 1), in “the locally pillowed, 3750-Ma to 4280-Ma Ujaraaluk amphibolite unit” (p. 1); the older age is argued, under “The age of the Nuvvuagittuq belt”. 3750 Ma here, its paper’s minimum.',
      sources: ['papineau2022'],
    },
    what: {
      text: 'The bundled filaments “have an average diameter of 16.5 ± 5 µm (1σ; n = 53)”, beside “irregular ellipsoids (n = 319)” that “have an average size of 20.5 ± 4.8 µm” ([Papineau et al. 2022](papineau2022), p. 2); the rock’s graphite, from earlier work, runs “−20.4 to −24.0‰” in δ13C (Table 1, p. 5).',
      sources: ['papineau2022'],
    },
    argued: {
      text: 'Disputed by extension, and by its own authors’ caution: “we cannot completely exclude the possibility that all of the NSB microstructures are pseudofossils, and hence that are all abiotic”, and “we conservatively interpret the irregular ellipsoids and clusters they form as dubiofossils” ([Papineau et al. 2022](papineau2022), p. 7). No paper read here rebuts this one: its dashed outline is for the critique of the same kind of structure in the same rock, chemical gardens grown to match “the assemblage of hematite tubes and non-septate filaments in hydrothermal chert beds of the 4.0 ± 0.3 giga-annum (Ga) Nuvvuagittuq Greenstone Belt” ([McMahon 2019](mcmahon2019), p. 5), which the paper itself names: “the biological interpretation of the NSB filaments (4) has received criticism because some abiotic precipitates can display similar morphologies in highly alkaline solutions” (p. 1). Its age is argued too.',
      sources: ['papineau2022', 'mcmahon2019'],
    },
    where: INUKJUAK,
  },
  {
    id: 'isua-stromatolites',
    name: 'The Isua “stromatolites”',
    evidence: 'mats',
    disputed: ['non-biological'],
    claim: {
      text: '“1-4 cm high stromatolites” ([Nutman et al. 2016](nutman2016), MS p. 4), “Stromatolitic metacarbonates” (MS p. 9), in which Ti and K “are lower by an order of magnitude in the stromatolites relative to the adjacent sediment” (MS p. 7): “On these grounds, we rule out an abiologic origin for Isua stromatolites” (MS p. 11).',
      sources: ['nutman2016'],
    },
    when: {
      text: '“c. 3,700 Ma”: “within the hinge of an anticline cored by 3,709 ± 9 Ma andesitic metavolcanic rocks”, the rocks above holding “volcano-sedimentary zircons with ages of 3,699 ± 12 and 3,691 ± 6 Ma”, dated by U-Pb on zircon ([Nutman et al. 2016](nutman2016), MS p. 6). 3700 Ma here.',
      sources: ['nutman2016'],
    },
    what: {
      text: 'Found where a snow patch had melted, “a newly-exposed outcrop … newly-exposed by melting of a perennial snow patch”, within a “c. 30 m by 70 m low strain lacuna” ([Nutman et al. 2016](nutman2016), MS p. 6); their carbonate gives “δ13CVPDB = +1.4 ± 0.1 and δ18OVSMOW = +18.4 ± 0.1” (MS p. 9).',
      sources: ['nutman2016'],
    },
    argued: {
      text: 'Disputed, read as non-biological: “Claimed ca. 3.7 Ga Isua stromatolites are instead granoblastic quartz + dolomite boudins”, “linear inverted ridges aligned with azimuths of local and regional fold axes … they are not deformed conical stromatolites”, in “a tectonic fabric that preserves no fine-scale primary sedimentary structures of what were probably never stromatolites” ([Zawaski et al. 2020](zawaski2020), MS p. 3); they “lack convex upward internal laminae … and thus fail to meet the criteria to be referred to as stromatolites” (MS p. 14). The reply: “This repudiates the claim of [Allwood et al. (2018)](doi:10.1038/s41586-018-0610-4) that the proposed stromatolites of [Nutman et al. (2016)](nutman2016) are simply corrugations formed in the core of a fold”, and “We reconfirm the original claim by [Nutman et al. (2016)](nutman2016) that the proposed Isua stromatolites are genuine biogenic structures” ([Nutman et al. 2019](nutman2019), MS pp. 27, 34). Reviews: “robustly countered by [Allwood et al. (2018)](doi:10.1038/s41586-018-0610-4), who provide evidence that the ‘stromatolites’ are merely structures produced during ductile deformation” ([Whitehouse et al. 2019](whitehouse2019), MS p. 3); “Nutman and co-workers stand by their original view” ([McMahon & Cosmidis 2022](mcmahonCosmidis2022), p. 2). The Paleobiology Database now enters the find as “Pseudofossil indet.”.',
      sources: ['zawaski2020', 'nutman2019', 'whitehouse2019', 'mcmahonCosmidis2022', 'pbdb'],
    },
    unread: {
      text: '[Allwood et al. 2018](doi:10.1038/s41586-018-0610-4) could not be read, only its Author Correction; its view is given here through [Zawaski et al. 2020](zawaski2020), which Allwood co-wrote, and [Nutman et al. 2019](nutman2019).',
      sources: ['zawaski2020', 'nutman2019', 'allwood2018Correction'],
    },
    where: today(
      'The Isua belt, Greenland, at the outcrop’s point as an Author Correction to a paper on it prints it, “The location is: 49° 48′ 15′′ W, 65° 10′ 45′′ N” ([Allwood et al. 2018, correction](allwood2018Correction)), the same as the Paleobiology Database’s for collection 120886.',
      ['allwood2018Correction', 'pbdb'],
    ),
  },
] as const satisfies readonly LifeFind[];
