/**
 * First life's Paleoarchean finds (#1765), the Pilbara's and Barberton's: the Dresser
 * Formation's stromatolites, mats and hot springs, the Apex chert "microfossils", the Strelley
 * Pool reef and the cells in its beach sand, the titanite "borings" in Barberton's pillow lavas,
 * and the Moodies Group's mats on land and tidal flats. The second part of `LIFE_FINDS`, kept in
 * a file of its own for length: see `finds.ts`. Pure.
 */

import type { LifeFind } from './finds';
import { DRESSER, pbdb, STRELLEY_POOL, today } from './places';

export const PALEOARCHEAN_FINDS = [
  {
    id: 'dresser-stromatolites-drill-core',
    name: 'Pyrite stromatolites in Dresser drill core',
    evidence: 'mats',
    claim: {
      text: '“the stromatolites are dominated by petrographically earliest, nano-porous pyrite that contains thermally mature, N-bearing organic matter (OM)”: “Collectively, our findings provide exceptional evidence for the biogenicity of some of Earth’s oldest stromatolites through preservation of OM, including microbial remains, by sulfidization” ([Baumgartner et al. 2019](baumgartner2019), Abstract).',
      sources: ['baumgartner2019'],
    },
    when: {
      text: '“the ca. 3481 ± 2 Ma North Pole Chert Member of the Dresser Formation” ([Baumgartner et al. 2019](baumgartner2019), Introduction); dating method not given in the papers read. 3481 Ma here.',
      sources: ['baumgartner2019'],
    },
    what: {
      text: '“upward-broadening and/or upward-branching digitate forms, wavy to wrinkly laminae, and finely laminated columns that show a thickening of laminae over flexure crests” (Abstract), from drill core below the weathered rock; “complexly twisted, rope-like filaments that are usually <1 μm in diameter, as well as occasionally sinusoidal, axially arranged, partially calcified strands that reach lengths of up to ∼20 μm”, and “0.3% total organic carbon (TOC) with a δ13COM value of −29.6 ± 0.3‰” ([Baumgartner et al. 2019](baumgartner2019), Results).',
      sources: ['baumgartner2019'],
    },
    argued: {
      text: 'Argued, by its own caveats: the δ13C “is typical of biomass derived from microorganisms, although similar values have also been reported from abiotic OM synthesis”, “the stromatolites lack diagnostic evidence for trapped clastic grains”, and “a biogenic interpretation of the stromatolites has been controversial because of studies showing abiogenic formation of stromatolite-like textures” ([Baumgartner et al. 2019](baumgartner2019), Introduction and Discussion), which it answers with the filaments and their nitrogen. Against reading wrinkled carbon as life: “wispy laminae can arise without the intervention of vital processes, let alone photosynthesis” ([Brasier et al. 2006](brasier2006), on wisps).',
      sources: ['baumgartner2019', 'brasier2006'],
    },
    where: DRESSER(
      'Awramik’s locality A, not the drill site, PDP2b; the paper’s printed coordinates, “75°22′46′′N, 76°56′26′′E”, cannot be right, a point in the Kara Sea',
    ),
  },
  {
    id: 'dresser-microbial-mat-structures',
    name: 'Microbial mat structures in the Dresser Formation',
    evidence: 'mats',
    claim: {
      text: '“Macroscopic MISS include polygonal oscillation cracks and gas domes, erosional remnants and pockets, and mat chips. Microscopic MISS comprise tufts, sinoidal structures, and laminae fabrics; the microscopic laminae are composed of primary carbonaceous matter, pyrite, and hematite, plus trapped and bound grains”: “Complex mat-forming microbial communities likely existed almost 3.5 billion years ago” ([Noffke et al. 2013](noffke2013), Abstract).',
      sources: ['noffke2013'],
    },
    when: {
      text: '“The age of this rock succession is determined as 3.481±3.5 Ga” ([Noffke et al. 2013](noffke2013), Geological setting), after the Australian Stratigraphic Units Database, the “±3.5” in millions of years; dating method not given in the papers read. 3481 Ma here.',
      sources: ['noffke2013'],
    },
    what: {
      text: 'Mat chips, “fragments of sediment, 1–3.5 cm in diameter and up to 0.4 cm thick”, whose shape index “(1.81; n=41) closely compares to those of mat chips in the 2.9 Ga Pongola Supergroup (1.72; n=55) and modern mat chips from Portsmouth Island, USA (1.75; n=55), whereas simple mud clasts from Portsmouth Island have a much lower index of 1.41 (n=50)”; tufts with “a similar height/base ratio of 10/50 to 25/75 μm, arranged at regular distances of 100–125 μm from each other” ([Noffke et al. 2013](noffke2013), section 4).',
      sources: ['noffke2013'],
    },
    argued: {
      text: 'Argued: “particle-sticking, loading, fluid escape, impression, shear and shrinkage can generate complex, ‘MISS-like’ sedimentary surface textures in sufficiently cohesive and plastic sediments” ([McMahon & Cosmidis 2022](mcmahonCosmidis2022), p. 5). The same thin sections, read again with Noffke a co-author, hold cell-like objects that “are incompatible with a microfossil origin and instead are interpreted as pyritized and silicified fragments of vesicular volcanic glass” ([Wacey et al. 2018](wacey2018), p. 539), but keep the mats: “Microbial biofilms appear to have colonized the tephra sporadically” (p. 548). Its setting is argued too: a seashore, “an ancient coastal sabkha” ([Noffke et al. 2013](noffke2013), section 4), against hot springs on land (the Dresser hot springs’ card).',
      sources: ['mcmahonCosmidis2022', 'wacey2018', 'noffke2013'],
    },
    where: DRESSER(
      'the paper measured seven sections at the North Pole Dome and prints no coordinates',
    ),
  },
  {
    id: 'dresser-hot-spring-deposits',
    name: 'Hot-spring rocks of the Dresser Formation',
    evidence: 'mats',
    claim: {
      text: '“new discoveries of hot spring deposits including geyserite, sinter terracettes and mineralized remnants of hot spring pools/vents, all of which preserve a suite of microbial biosignatures indicative of the earliest life on land” ([Djokic et al. 2017](djokic2017), p. 1), “providing direct evidence that at least some of Earth’s earliest life thrived on land, in hot springs” (p. 7).',
      sources: ['djokic2017'],
    },
    when: {
      text: '“The ca. 3.48 Ga Dresser Formation” ([Djokic et al. 2017](djokic2017), p. 1); dating method not given in the papers read. 3480 Ma here.',
      sources: ['djokic2017'],
    },
    what: {
      text: 'Geyserite in “2 mm–3 cm thick, laterally restricted horizons … composed of very fine-grained (1–10 μm), siliceous, alternating light/dark microlaminae, 2–30 μm thick” ([Djokic et al. 2017](djokic2017), p. 2); bubbles “∼200 μm in diameter, filled by microquartz and barite, but lined with fine-grained anatase”, and “The only known medium in hot spring settings with such properties is exopolymeric substance (EPS) derived from microbial mats/biofilms” (p. 5); the water “relatively cool (∼120 °C)” (p. 4).',
      sources: ['djokic2017'],
    },
    argued: {
      text: 'Argued over its setting more than over life: “neither marine nor lacustrine settings can account for the preservation of geyserite, sinter terracettes or the mineralized remnants of hot spring pools” ([Djokic et al. 2017](djokic2017), p. 7), though the formation “previously had been interpreted as a marine environment” (p. 2). Others read the same formation as “an ancient coastal sabkha” ([Noffke et al. 2013](noffke2013), section 4), as tephra “deposited into a shallow caldera lake” ([Wacey et al. 2018](wacey2018), p. 548), or as “a shallow marine to subaerial depositional environment that was influenced by hydrothermal activity” ([Baumgartner et al. 2019](baumgartner2019), Introduction). And of hot-spring splash zones: they “commonly contain fossil bacteria, but this does not necessarily mean that bacteria were instrumental in producing the macroscopic stromatolite-like growth pattern” ([McMahon & Cosmidis 2022](mcmahonCosmidis2022), pp. 4–5). No paper read here disputes the geyserite itself.',
      sources: ['djokic2017', 'noffke2013', 'wacey2018', 'baumgartner2019', 'mcmahonCosmidis2022'],
    },
    notices: {
      text: 'A corrigendum adds a citation to a thesis giving “more detailed sedimentological and stratigraphic evidence that the deposits studied were indeed fluvial rather than marine” ([Djokic et al. 2017, corrigendum](djokic2017Corrigendum), PDF p. 9).',
      sources: ['djokic2017Corrigendum'],
    },
    where: DRESSER(
      'the paper’s three localities, “∼2 km apart”, were found by GPS, but it prints no coordinates',
    ),
  },
  {
    id: 'apex-chert-microfossils',
    name: 'The Apex chert “microfossils”',
    evidence: 'microfossils',
    disputed: ['non-biological'],
    claim: {
      text: '“In the 11 taxa of filamentous, dark brown to black carbonaceous microfossils formally described from the Apex chert [49], 1877 cells have been measured in 180 filaments ranging from 0.5 to 19.5 µm in width and 28 to 89 µm in length” ([Schopf 2024](schopf2024), p. 18); their carbon isotopes “vary systematically taxon to taxon from −31‰ to −39‰”, and “These morphospecies-correlated carbon isotope compositions confirm the biogenicity of the Apex fossils and validate their morphology-based taxonomic assignments” ([Schopf et al. 2018](schopf2018), Abstract).',
      sources: ['schopf2024', 'schopf2018'],
    },
    when: {
      text: '“the ∼3,465 Ma Apex chert” ([Schopf et al. 2018](schopf2018), Abstract); dating method not given in the papers read. The fossils may be older than their chert: “it seems more likely that the fossils are allocthonous to the deposit, older than or penecontemporaneous with the Apex chert, fossilized microbes emplaced in the unit in reworked detrital carbonaceous granules” (Specimens Analyzed). 3465 Ma here.',
      sources: ['schopf2018'],
    },
    what: {
      text: '“11 specimens of five taxa … embedded in Apex chert petrographic thin section 4 of 6/15/82-1H prepared from the same rock sample” as the type sections at “London’s Natural History Museum (NHM)”, their δ13C lower than those “of bulk samples of Apex kerogen (−27‰)” ([Schopf et al. 2018](schopf2018), Introduction and Abstract), single values ranging “from −29.8‰ to −44.1‰” (Results and Discussion). Its setting is argued: “Geologically initially mapped as a shallow marine facies (13, 14), the fossiliferous locality (3) of the ∼3,465 Ma Apex chert (15) has more recently been reinterpreted to be a brecciated and altered hydrothermal vein deposit (16)” (Geologic Setting).',
      sources: ['schopf2018'],
    },
    argued: {
      text: 'Disputed, read as non-biological: “Mapping plus focused ion beam milling combined with transmission electron microscopy data demonstrate that microfossil-like taxa, including species of Archaeoscillatoriopsis and Primaevifilum, are pseudofossils formed from vermiform phyllosilicate grains during hydrothermal alteration events” ([Brasier et al. 2015](brasier2015), Abstract); “Carbon distribution in ‘Apex microfossils’ is, therefore, not comparable with true cellular morphology” (The Apex Chert). The reply: “virtually none of these studies is reported to have been based on examination of the scores of demonstrably kerogenous … originally described Apex specimens archived at London’s Natural History Museum” ([Schopf et al. 2018](schopf2018), Introduction); “In short, the Apex fossils have ‘stood the test of time’” ([Schopf 2024](schopf2024), p. 18). A review between them: “this controversy continues” ([McMahon & Cosmidis 2022](mcmahonCosmidis2022), p. 2).',
      sources: ['brasier2015', 'schopf2018', 'schopf2024', 'mcmahonCosmidis2022'],
    },
    unread: {
      text: 'The first description, [Schopf 1993](doi:10.1126/science.260.5108.640), could not be read; [Schopf et al. 2018](schopf2018) and [Schopf 2024](schopf2024) stand in for it.',
      sources: ['schopf2018', 'schopf2024'],
    },
    where: pbdb(
      'collection 192064, “Chinaman Creek”, “~12 km west of the town of Marble Bar”, from Schopf’s first description',
    ),
  },
  {
    id: 'strelley-pool-stromatolites',
    name: 'The Strelley Pool stromatolite reef',
    evidence: 'mats',
    claim: {
      text: '“we identify seven stromatolite morphotypes—many previously undiscovered—in different parts of a peritidal carbonate platform” ([Allwood et al. 2006](allwood2006), p. 714). The cones’ laminae are not evenly thick: “our measurements show that the laminae are not isopachous. They thin on the cone slopes by the exact amount that ensures that the vertical ‘depth’ of the laminae is consistent throughout … Thus, the palaeovertical conical pseudocolumn is a structure requiring specific, vertically directed accretion: it has no known abiological analogue or model”; “This array of constraining factors strongly indicates that organisms flourished on a broad peritidal platform 3.43 Gyr ago in the Pilbara” (p. 717).',
      sources: ['allwood2006'],
    },
    when: {
      text: '“The 3,430-million-year-old Strelley Pool Chert (SPC)”, dated by the rocks around it: “The SPC is a sedimentary rock succession deposited unconformably over at least 3.43-Gyr-old volcanic/sedimentary rocks and overlain by 3.350–3.315-Gyr-old volcanic rocks” ([Allwood et al. 2006](allwood2006), p. 714); dating method not given in the papers read. 3430 Ma here.',
      sources: ['allwood2006'],
    },
    what: {
      text: 'A stromatolite member “about 10–20 m thick” ([Allwood et al. 2006](allwood2006), p. 714), its large cones forming “pseudocolumns up to 2 m high (i.e., 2-m stratigraphic thickness)” ([Allwood et al. 2009](allwood2009), Coniform Stromatolites); its black laminae “consist of disordered carbonaceous material” and “formed mat-like layers that contoured the stromatolites from cusp to cusp” (Encrusting/Domical Stromatolites). No cells survive: “microfossils are not preserved because of redistribution of the organic material by neomorphic crystal growth during recrystallization” (Genesis and Variability of Stromatolites).',
      sources: ['allwood2006', 'allwood2009'],
    },
    argued: {
      text: 'Argued both ways. Accepted: “these data allow us to confidently use the Strelley Pool Biota as the oldest, undisputable, record of life” ([Betts et al. 2018](betts2018), MS p. 2); “Perhaps in this instance, abiogenesis is the ‘extraordinary claim’ that requires extraordinary proof, whereas biogenesis offers an ordinary, plausible explanation” ([Allwood et al. 2006](allwood2006), p. 718). Questioned: [Brasier et al. 2006](brasier2006) figure these cones as “‘stromatoloids’” (Fig. 3 caption), mark Strelley chert forms as self-organising structures (Table 1), and hold that “most reports of early microfossils and stromatolites … are not readily distinguishable from self-organizing structures (SOS) and have yet to pass the null hypothesis” ([Brasier et al. 2006](brasier2006), Introduction). How much the microbes built is argued too: “the role of microbes in coniform stromatolite accretion was largely passive” ([Allwood et al. 2009](allwood2009), Coniform Stromatolites). Between them: “Abiotic processes are also unlikely to mimic the conical form and regular spacing of some ancient stromatolites” ([McMahon & Cosmidis 2022](mcmahonCosmidis2022), p. 4).',
      sources: ['betts2018', 'allwood2006', 'brasier2006', 'allwood2009', 'mcmahonCosmidis2022'],
    },
    where: STRELLEY_POOL,
  },
  {
    id: 'strelley-pool-sandstone-cells',
    name: 'Cell-like bodies in the Strelley Pool beach sandstone',
    evidence: 'microfossils',
    claim: {
      text: '“cellular clusters of unexpectedly large coccoids and tubular sheath-like envelopes were trapped between sand grains and entombed within coatings of dripstone beach-rock silica cement” ([Brasier et al. 2015](brasier2015), Abstract); “Together with the presence of 34S-depleted pyrite grains closely associated with the microfossils, this points to the possibility of anoxygenic photosynthetic pathways involving sulfur, similar to the activities of modern purple sulfur bacteria” (The Strelley Pool Arenite).',
      sources: ['brasier2015'],
    },
    when: {
      text: '“The ∼3.43-Ga Strelley Pool Formation” ([Brasier et al. 2015](brasier2015), The Strelley Pool Arenite), bracketed as the reef’s; dating method not given in the papers read. 3430 Ma here.',
      sources: ['brasier2015'],
    },
    what: {
      text: '“hollow, rounded to elliptical bag-shaped bodies, loosely arranged in chains or clusters … The carbonaceous walls of the latter contain nitrogen and predate the growth of microspherulitic silica cements”, found only near the base: “Along the 60-km outcrop of the Strelley Pool arenite, remarkable preservation is found only near the base in placer deposits that accumulated detrital pyrite under tidal conditions on a beach” ([Brasier et al. 2015](brasier2015), The Strelley Pool Arenite). The largest ellipsoids are “up to ∼80 μm in diameter” ([Wacey et al. 2018](wacey2018), pp. 551–552).',
      sources: ['brasier2015', 'wacey2018'],
    },
    argued: {
      text: 'Argued, not read as non-biological, so no dashed outline: one of their own authors later found volcanic glass bubbles that look like them, and asks for a test: “Large ellipsoids (up to ∼80 μm in diameter) also occur as a minor component of a suite of microfossils described from the basal sandstone member of the Strelley Pool Formation … a volcanogenic origin for these large ellipsoids as well as other morphotypes within this assemblage must now be tested” ([Wacey et al. 2018](wacey2018), pp. 551–552); “Glass vesicles themselves can also resemble microfossils, as noted with respect to some scoria fragments found in the 3.4-Gyr-old Strelley Pool Formation of Western Australia” ([McMahon & Cosmidis 2022](mcmahonCosmidis2022), p. 8).',
      sources: ['wacey2018', 'mcmahonCosmidis2022'],
    },
    unread: {
      text: 'The first description, [Wacey et al. 2011](doi:10.1038/ngeo1238), could not be read; [Brasier et al. 2015](brasier2015), which Wacey co-wrote, stands in for it.',
      sources: ['brasier2015'],
    },
    where: STRELLEY_POOL,
  },
  {
    id: 'hooggenoeg-pillow-lava-tubes',
    name: 'Titanite “borings” in Barberton’s pillow lavas',
    evidence: 'microfossils',
    disputed: ['younger', 'non-biological'],
    claim: {
      text: 'Claimed borings, the tunnels microbes are said to have left in volcanic glass, not cells: “a cautious and critical evaluation of evidence suggests that biogenicity remains the most likely interpretation for previously described titanite microtextures in Paleoarchean pillow lavas” ([Staudigel et al. 2015](staudigel2015), Abstract).',
      sources: ['staudigel2015'],
    },
    when: {
      text: 'Three ages. The lavas “erupted at >2 km ocean depth between 3.47 and 3.46 Ga” ([Staudigel et al. 2015](staudigel2015), Antiquity of Paleoarchean Trace Fossils). The tubes’ titanite, for the claim: “U/Pb titanite ages for biotexture replacements in samples in the BGB yielded an age of 3.342 ± 0.068 Ba (24)” (same section). And for its critics: “A filamentous microtexture representing a candidate biosignature yields a U–Pb titanite age of 2.819 ± 0.2 Ga” ([Grosch & McLoughlin 2014](groschMcLoughlin2014), Abstract). 3342 Ma here, the claim’s age for the tubes.',
      sources: ['staudigel2015', 'groschMcLoughlin2014'],
    },
    what: {
      text: 'Filaments “highly variable in length (e.g., Fig. 1F, from 14 to 460 µm) and width (from 2 to 39 µm)”, wider than modern sea-floor tubes ([Grosch & McLoughlin 2014](groschMcLoughlin2014), Results), a comparison the claim’s side disputes: “The average size of fresh seafloor tube diameters from ref. 22 is 1.93, whereas ref. 6 cites 1.3 µm” ([Staudigel et al. 2015](staudigel2015), Biogenicity of Putative Cenozoic and Archean Biotextures).',
      sources: ['groschMcLoughlin2014', 'staudigel2015'],
    },
    argued: {
      text: 'Disputed, read as a younger mineralisation and as non-biological: “These new findings indicate that the titanite formed during late Archean ca. 2.9 Ga thermal contact metamorphism and not in an early ca. 3.45 Ga subseafloor environment. We therefore question the syngenicity and biogenicity of these purported trace fossils” ([Grosch & McLoughlin 2014](groschMcLoughlin2014), Abstract); “previously reported carbon and nitrogen linings (1, 3) to the Barberton microtextures are absent (30)” (Discussion). The claim’s side answers that the young ages came from samples “18–19 m away from” a dike, the older “from a sample that was taken 55–60 m away from this dike”, while granting “that many of the textures in their study site are indeed abiotic or at least ambiguous” ([Staudigel et al. 2015](staudigel2015)). A review: such “microborings” “have also now been convincingly reinterpreted as abiotic mineral growths” ([McMahon & Cosmidis 2022](mcmahonCosmidis2022), p. 11).',
      sources: ['groschMcLoughlin2014', 'staudigel2015', 'mcmahonCosmidis2022'],
    },
    unread: {
      text: 'The first description, [Furnes et al. 2004](doi:10.1126/science.1095858), could not be read; [Staudigel et al. 2015](staudigel2015), which Furnes co-wrote, stands in for it.',
      sources: ['staudigel2015'],
    },
    where: today(
      'Barberton, at OpenStreetMap’s point for the town, a region’s point for the greenstone belt: the critics’ drill core, “KD2b of the BSDP that intercepted pillow lavas of the Hooggenoeg Formation, along the Komatii river” ([Grosch & McLoughlin 2014](groschMcLoughlin2014), Results), has no printed coordinates, nor any Paleobiology Database collection.',
      ['openStreetMap', 'groschMcLoughlin2014'],
    ),
  },
  {
    id: 'moodies-land-mats',
    name: 'Microbial mats on land and tidal flats, Moodies Group',
    evidence: 'mats',
    claim: {
      text: '“Here we report direct fossil evidence for life on land 3,220 million years ago (Ma)”: “terrestrial microbial mats draping fluvial conglomerates and gravelly sandstones of the Moodies Group” ([Homann et al. 2018](homann2018), Abstract); and nearby, “coeval marine microbial communities are preserved in sandstones in the nearby Saddleback Syncline that show clear bidirectional paleocurrent patterns characteristic of deposition under tidal influence” (MS ll. 129–132).',
      sources: ['homann2018'],
    },
    when: {
      text: '“U-Pb dating of single-zircons from these units indicate that deposition began about 3,223 ± 1 Myr and had ended by about 3,219 ± 9 Myr” ([Homann et al. 2018](homann2018), MS ll. 52–54). 3220 Ma here, its title’s age.',
      sources: ['homann2018'],
    },
    what: {
      text: 'Laminae “0.5 - 4 mm thick … composed of a dense meshwork of interwoven filament-like microstructures”, filaments “1 - 3 µm in diameter” that “may exceed 100 µm in length” ([Homann et al. 2018](homann2018), MS ll. 96–101). On land, “δ13Corg values range between -23.6‰ and -17.9‰, with a mean of -21.2‰ (n=36)”; in the tidal mats, “ranging between -33.9‰ and -21.3‰, with a mean of -27.4 (n=30)” (MS ll. 147–150), the lighter “best explained instead by biomass derived from other carbon fixation pathways, notably the reductive Acetyl Co-A (Wood–Ljungdahl) pathway” (MS ll. 170–172).',
      sources: ['homann2018'],
    },
    argued: {
      text: 'Argued mainly over whether this was land: “the absence of any sedimentary structure indicative of tidal or marine conditions, further suggests that the gravelly sandstones and conglomerates represent a terrestrial depositional environment, likely a fluvial coastal braidplain that was updip of an estuary” ([Homann et al. 2018](homann2018), MS ll. 81–84), which later drilling backs, “supporting previous claims of continental, not entirely marine sedimentation” ([Heubeck et al. 2024](heubeck2024), p. 144). Its own hedge: the filaments are “consistent with, but not exclusive to, modern filamentous microorganisms forming biofilms” (MS l. 102). Against mat fabrics in general, “‘MISS-like’ sedimentary surface textures” form without life ([McMahon & Cosmidis 2022](mcmahonCosmidis2022), p. 5). No paper read here argues the Moodies mats are not biological.',
      sources: ['homann2018', 'heubeck2024', 'mcmahonCosmidis2022'],
    },
    notices: {
      text: 'An Author Correction fixes an affiliation only: “author Magali Ader was wrongly linked to affiliation 3; it should have been affiliation 2” ([Homann et al. 2018, correction](homann2018Correction)).',
      sources: ['homann2018Correction'],
    },
    where: today(
      'The Dycedale Syncline, “approx. 2 km east of Barberton” ([Homann et al. 2018](homann2018), MS ll. 54–55), at the point of the drill hole that cored the same section, which “spudded just north of the R40 Geotrail ‘Tidal Sandstone’ parking lot at −25.793817° S, 31.083763° E” ([Heubeck et al. 2024](heubeck2024), p. 146).',
      ['homann2018', 'heubeck2024'],
    ),
  },
] as const satisfies readonly LifeFind[];
