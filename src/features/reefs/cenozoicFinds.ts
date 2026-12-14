/**
 * The reef builders' last finds (#1770), from the Late Cretaceous to today; the Cretaceous rudist
 * finds are here too, beside the corals that followed them: the rudist layers of Saiwan in Oman;
 * the coral–rudist reefs of the Cardenas Formation in Mexico; the Maiella's rudist blocks, then
 * its Danian coral blocks, across the gap at the end of the Cretaceous; a Paleocene patch reef in
 * the Galala Mountains, before the reefs' decline in the warming; the Messinian fringing reef of
 * the Djebel Murdjadjo; the Last Interglacial reefs of Aldabra and the Huon Peninsula; the Great
 * Barrier Reef's reefs of the last 30,000 years; the Acropora palmata cores off Barbados; and the
 * fourth global bleaching, a note on reefs today. The last part of `REEF_FINDS`: see `finds.ts`.
 * Pure.
 */

import type { ReefFind } from './finds';
import { mapped, stageAge } from './places';

export const CENOZOIC_FINDS = [
  {
    id: 'saiwan-rudist-biostromes',
    name: 'Saiwan’s rudist layers, Oman',
    builders: 'others',
    built: {
      text: 'Rudist bivalves: a “Rudist lithosome dominated by the large hippuritid Vaccinites vesiculosus, in the Campanian Samhan Formation of Saiwan” ([Skelton & Gili 2025](skeltonGili2025), Fig. 2 caption, p. 2), “Vaccinites-dominated rudist biostromes in which rudist bivalves are preserved in their life position” ([de Winter et al. 2025](deWinter2025), p. 2363), with the rudist Torreites sanchezi and the oyster Oscillopha figari among them (p. 2361).',
      sources: ['skeltonGili2025', 'deWinter2025'],
    },
    when: {
      text: '“The biostromes in this locality were dated as late Campanian (∼ 75 Ma) based on ammonite biostratigraphy by Kennedy et al. (2000)” ([de Winter et al. 2025](deWinter2025), p. 2363). 75 Ma here, the paper’s. Then the site lay near the equator: “The paleolatitude of the site at 75 Ma was 3° S” (p. 2363).',
      sources: ['deWinter2025'],
    },
    what: {
      text: 'Two layers of rudists in life position: “Outcrop showing the two Vaccinites-dominated biostromes” ([de Winter et al. 2025](deWinter2025), Fig. 1C caption, p. 2364). As [Skelton & Gili](skeltonGili2025) report Van Steenwinkel (2018), “two, consistent, in situ Vaccinites layers 0.5–2m thick could be traced over the entire outcropping area of 5 by 20km” ([Skelton & Gili 2025](skeltonGili2025), p. 12). The sea was very hot and seasonal: from one Torreites sanchezi shell alone, “19.2 ± 3.8 to 44.2 ± 4.0 °C”, and across the shells, on average, “18.7 ± 3.8 to 42.6 ± 4.0 °C seasonal range” ([de Winter et al. 2025](deWinter2025), p. 2361), where “life seems to have thrived there in reef-like ecosystems built by rudists” (p. 2361).',
      sources: ['deWinter2025', 'skeltonGili2025'],
    },
    argued: {
      text: 'Did the rudists rise above the sea floor, as a reef would? [Skelton & Gili](skeltonGili2025) report that “Schumann (2000) argued in favour of a superstratal interpretation, because of the supposedly ‘very resistant’ mutual attachment of shells in the dense clusters”, and in their own paraphrase of him, a 40–50 cm Vaccinites shell grew over 20–30 years; they answer that the clustering “was, in any case, an inevitable geometrical consequence of the expansive growth of these large shells from shared attachment sites. It need not by itself imply significant (i.e. metre-scale) superstratal growth” ([Skelton & Gili 2025](skeltonGili2025), p. 10), and quote Schumann’s own words, “in spite of superstratal growth the Saiwan associations did not develop a significant relief” (p. 12). Schumann 2000 was not read; his side is told through theirs. Whether rudists built reefs at all is argued in the figure’s notes.',
      sources: ['skeltonGili2025'],
    },
    notices: {
      text: 'The paper’s preprint printed the site’s latitude as 30°39′ N, a point in Iran; the final paper gives 20°39′ N ([de Winter et al. 2025](deWinter2025), p. 2363), used here.',
      sources: ['deWinter2025'],
    },
    where: {
      text: 'Its point is the paper’s: “Samhan Formation in the Saiwan area of Oman in the Huqf desert (20°39′ N, 57°31′ E; see Fig. 1A)” ([de Winter et al. 2025](deWinter2025), p. 2363).',
      sources: ['deWinter2025'],
    },
  },
  {
    id: 'cardenas-coral-rudist-reefs',
    name: 'Cardenas Formation coral–rudist reefs, Mexico',
    builders: 'others',
    built: {
      text: 'Rudists and corals together: “In late Cretaceous times rudist bivalves became the most important benthic carbonate producers in both the Tethyan and Caribbean realms”, and they “were also able to co-exist successfully with corals yielding complex and diverse coral–rudist reefs”; here “Radiolitid assemblages, coral–rudist reefs, coral-dominated reefs, and hippuritid-dominated reefs are present” ([Schafhauser et al. 2003](schafhauser2003), p. 187). Only in the top unit are corals the main builders: “Although the diversity of corals is very low, they are the main reef builders” (p. 192). The paper calls them reefs in a general sense, “calcareous deposits created by essentially in place sessile organisms” (p. 187).',
      sources: ['schafhauser2003'],
    },
    when: {
      text: `“The age of the section is considered to be Maastrichtian, based on the ammonite Sphenodiscus pleurisepta” ([Schafhauser et al. 2003](schafhauser2003), p. 188), among “the youngest known late Cretaceous assemblages worldwide” (p. 187). ${stageAge(69.1, 'Maastrichtian', '72.2–66.0 Ma')}`,
      sources: ['schafhauser2003'],
    },
    what: {
      text: '“One layer comprising individuals or clusters of radiolitids (r1) and 23 coral–rudist reefs (r2–r24)”, each “0.5 to 2 m” thick ([Schafhauser et al. 2003](schafhauser2003), p. 190); two are “lens-shaped biostromes” about 14 m across, and the fauna “appears in growth position”, its largest rudists about 40 cm high (p. 191). The first settlers “settled in scour marks that are incised into the underlying sandstones” (pp. 191–192), and the reefs “developed in areas of low water energy and on soft substrates” (p. 193).',
      sources: ['schafhauser2003'],
    },
    argued: {
      text: 'When the rudists ended is not settled here: “Like many other taxa, rudists became extinct at or close to the Cretaceous/Tertiary (K/T) boundary. As a result of the scarcity of outcrops and the poor stratigraphic constraints of rudist associations, the timing and pattern of rudist demise is still controversial” ([Schafhauser et al. 2003](schafhauser2003), p. 187). The study it cites, [Steuber et al. 2002](doi:10.1130/0091-7613(2002)030<0999:ceocrb>2.0.co;2), could not be read, so its answer is not used.',
      sources: ['schafhauser2003'],
    },
    where: {
      text: 'Its point is the Paleobiology Database’s collection 38870, “Aroyo de la Atarjea, rudist-coral reef, Mexico”, set from a nearby landmark; the paper gives no coordinates, only that the Arroyo de la Atarjea lies “approximately 3 km north of the city of Cardenas” ([Schafhauser et al. 2003](schafhauser2003), p. 187).',
      sources: ['pbdb', 'schafhauser2003'],
    },
  },
  {
    id: 'maiella-rudists-to-corals',
    name: 'The Maiella: rudists, then corals',
    builders: 'scleractinians',
    built: {
      text: 'Before the gap, rudists; after it, corals: “The Upper Cretaceous material is dominated by rudists and larger benthic foraminifera with a significant contribution from colonial corals. In the Lower Paleocene, the first two groups are absent and colonial corals dominate the skeletal assemblage” ([Coletti et al. 2025](coletti2025), p. 177). The Danian framework “is overwhelmingly dominated by colonial corals and red calcareous algae (which represent 65-66% and 22-24% of the entire skeletal assemblage, respectively)” (p. 193). It is coloured for its corals; the rudist blocks below it are the others’.',
      sources: ['coletti2025'],
    },
    when: {
      text: `Below, the Orfento Formation’s top is “in the upper Maastrichtian” ([Coletti et al. 2025](coletti2025), p. 186); above, “the boundstone of VTG3 and VTG4, most likely, developed during the early Danian” (p. 187), an age resting on taxa only tentatively identified; between them, “the K/Pg boundary is represented by a stratigraphic hiatus and the successions are not continuous” (p. 193). ${stageAge(63.83, 'Danian', '66.0–61.66 Ma')}`,
      sources: ['coletti2025'],
    },
    what: {
      text: 'Blocks, not a reef in place: “boulders and blocks of coral-boundstone, lying right above Upper Cretaceous, rudist-rich, bioclastic carbonates” ([Coletti et al. 2025](coletti2025), p. 178), in the basal layer of the Santo Spirito Formation (p. 186). Below lie “large blocks (up to 1 m in diameter) of rudist-dominated floatstone to rudstone” (p. 182); the largest coral block, VTG4, is “a roughly 10 m high cliff of coral-boundstone”, with “a wide variety of coral growth forms, including encrusting colonies and several types of domal and branching forms” (p. 184). Their mud speaks of quiet water: “micrite makes up the vast majority of the internal sediment, suggesting a development into a low-energy environment” (p. 177).',
      sources: ['coletti2025'],
    },
    argued: {
      text: 'How fast did corals come back after the Cretaceous ended? Here, quickly: “This suggests a faster recovery of corals from the Cretaceous–Paleogene extinction compared to other groups of neritic carbonate producers such as larger benthic foraminifera” ([Coletti et al. 2025](coletti2025), p. 195). Later, they faded again: “coral carbonate production did not recover until the Late Eocene. This overall pattern appears to be linked to average global temperatures” (p. 196), though “other factors most likely played a role” (p. 177). Whether the rudists lasted to the boundary these blocks do not show; [Steuber et al. 2002](doi:10.1130/0091-7613(2002)030<0999:ceocrb>2.0.co;2), on that question, could not be read.',
      sources: ['coletti2025'],
    },
    where: {
      text: 'Its point is the paper’s, the VTG4 outcrop, “42.1542°N, 14.1862°E”, in the Vallone delle Tre Grotte west of Pennapiedimonte ([Coletti et al. 2025](coletti2025), pp. 181, 184).',
      sources: ['coletti2025'],
    },
  },
  {
    id: 'galala-patch-reef',
    name: 'A Paleocene patch reef, Galala Mountains, Egypt',
    builders: 'scleractinians',
    built: {
      text: 'Corals with red algae: the first platform stage “is characterized by coralgal reef associations of various coral types and red algae at low to middle palaeolatitudes” ([Scheibner & Speijer 2008](scheibnerSpeijer2008), p. 21); late Paleocene reefs vary “between a coral dominated end member … and an end member dominated by calcareous algae” (p. 20).',
      sources: ['scheibnerSpeijer2008'],
    },
    when: {
      text: '“The first platform stage (shallow benthic zone 3, SBZ3; 58.9 Ma–56.2 Ma; Figs. 2 and 3)” ([Scheibner & Speijer 2008](scheibnerSpeijer2008), p. 21), where the paper’s Fig. 1 places this reef. 57.55 Ma here, the middle of that range, as the paper gives it.',
      sources: ['scheibnerSpeijer2008'],
    },
    what: {
      text: '“One of the patch reefs in the Galala Mountains (Egypt) has a height of about 12 m and a width of about 50 m (Fig. 1)”, small beside today’s: “Modern coral reefs can have lateral extensions of up to 2000 km (e.g. Great Barrier Reef). In the Paleogene reef dimensions were much smaller” ([Scheibner & Speijer 2008](scheibnerSpeijer2008), p. 20). It is “An isolated patch reef sitting on top of reef-debris”, with Maastrichtian to Paleocene marls below and the upper slope’s bedded limestones over it (Fig. 1 caption, p. 21).',
      sources: ['scheibnerSpeijer2008'],
    },
    argued: {
      text: 'Across the Tethys, on 17 platforms, the coral reefs then gave way: “Between 59 and 55 Ma, three discrete stages in platform development can be identified Tethys-wide: during the first stage carbonate platforms mainly consisted of coralgal reefs; during the second – transitional – stage coralgal reefs thrived only at middle latitudes and gave way to larger foraminifera as dominant carbonate producer in low latitudes; finally, during the third stage, newly developing larger foraminifera lineages completely took over the role as main carbonate-producing organisms in low to middle latitudes. We postulate that rising temperatures led to a stepwise demise of Paleocene coral reefs” ([Scheibner & Speijer 2008](scheibnerSpeijer2008), p. 19). The authors name the weak point: “Much more difficult to explain is the transition from platform stage I to platform stage II, as no extreme warming event correlates with this transition” (p. 23), and “Obviously, this topic is highly complex and other factors besides temperature contributed to the decline of coral reefs, such as CO2, precipitation, run-off, variation of Mg/Ca ratios, evolutionary trends within larger foraminifera and varying trophic resource regimes” (p. 19).',
      sources: ['scheibnerSpeijer2008'],
    },
    where: {
      text: 'Approximate. The paper gives no coordinates, only “South Galala Mountains/Egypt/section K3” ([Scheibner & Speijer 2008](scheibnerSpeijer2008), Fig. 1 caption, p. 21), “200 km southeast of Cairo” (p. 20); its point is the Paleobiology Database’s collection 215920, “South Galala”, a different section nearby.',
      sources: ['scheibnerSpeijer2008', 'pbdb'],
    },
  },
  {
    id: 'murdjadjo-fringing-reef',
    name: 'Djebel Murdjadjo’s fringing reef, Oran, Algeria',
    builders: 'scleractinians',
    built: {
      text: 'A few kinds of coral, Porites above all: “un récif frangeant construit par un nombre réduit de coraux (Porites, Tarbellastraea, Siderastraea)” (a fringing reef built by a small number of corals) ([Bessedik et al. 2023](bessedik2023), p. 50); finger-like sheaves of Porites lobatosepta and platy colonies of Porites calabricae are the “éléments dominants de la faune corallienne” (the dominant elements of the coral fauna), Siderastrea and Tarbellastraea less frequent (p. 54). Microbial crusts grew on and around the dead parts of the colonies, “caractéristiques des récifs messiniens à Porites” (characteristic of the Messinian Porites reefs) (p. 53). The translations are ours.',
      sources: ['bessedik2023'],
    },
    when: {
      text: '“During the Messinian (-7.2 to -5.3 Ma)” ([Bessedik et al. 2023](bessedik2023), English abstract, p. 49), before the Mediterranean’s “«salinity crisis»” (p. 50); above the reef come gypsum and stromatolite limestones (Fig. 2 legend, p. 52). 6.25 Ma here, the middle of that range, as the paper gives it.',
      sources: ['bessedik2023'],
    },
    what: {
      text: 'The reef complex runs along the massif’s south flank, “depuis la ville d’Oran jusqu’à Boutlélis, soit une longueur de 25 km sur 2 à 3 km de large” (from the city of Oran to Boutlélis, 25 km long and 2 to 3 km wide); “chaque corps récifal repose sur un talus bioclastique antérieur” (each reef body rests on an earlier bioclastic slope), built out seaward, a keep-up reef ([Bessedik et al. 2023](bessedik2023), p. 53); to the south its reef bodies are thicker, with marked vertical growth of finger-like colonies (p. 53). It grew on flat mats of coralline algae and bryozoans “d’une trentaine de mètres d’épaisseur” (about thirty metres thick), which later took “les premières colonies coralliennes” (the first coral colonies) (p. 55). The translations are ours.',
      sources: ['bessedik2023'],
    },
    where: {
      text: 'Its point is the Paleobiology Database’s collection 70786, “Djebel Murdjadjo reefs, Oran”, set from a nearby landmark; the paper gives no coordinates.',
      sources: ['pbdb'],
    },
  },
  {
    id: 'aldabra-limestone',
    name: 'The Aldabra Limestone, Seychelles',
    builders: 'scleractinians',
    built: {
      text: 'Corals: “Diverse corals and over 300 species of molluscs (Taylor, 1978) dominate a rich and varied fauna”, in seven facies, among them “Acropora humilis dominated”, “faviid coral dominated” and “Porites-coral knoll” ([Braithwaite 2020](braithwaite2020), p. 3241). “In some areas, corals form the main structural elements. Among these, Acropora hyacinthus is conspicuous, with relatively thin, concave-up, sheets up to ca 2 m in diameter, some of which are in situ” (Fig. 5E caption, p. 3244).',
      sources: ['braithwaite2020'],
    },
    when: {
      text: 'The Last Interglacial: “Thompson & Walton (1972), using ²³⁰Th/²³⁴U ratios, obtained ages from this unit ranging from 136 to 118 ± 9 ka”, though “Regrettably, pervasive diagenetic alteration has hampered attempts to date these rocks” ([Braithwaite 2020](braithwaite2020), p. 3237). 0.127 Ma here, the middle of that range.',
      sources: ['braithwaite2020'],
    },
    what: {
      text: '“The Aldabra Limestone is locally >8 m thick, essentially rimming the entire atoll”, its corals, once aragonite, “commonly neomorphosed” ([Braithwaite 2020](braithwaite2020), p. 3241). It “rests on the ramp-like marine erosion surface of Takamaka Limestone, here forming cliffs 4 to 5 m high” (Fig. 5D caption, p. 3244), and the islands “currently rise ca 8 m above present sea level” (p. 3237).',
      sources: ['braithwaite2020'],
    },
    argued: {
      text: 'The Last Interglacial’s sea level, “formerly regarded as reflecting rapid sea-level rise, during global warming, followed by a more gradual fall towards the low sea level of the Last Glacial Maximum, in fact shows much greater variation” ([Braithwaite 2020](braithwaite2020), p. 3236); and even “the term ‘atoll’ is misleading because … depositional units older than MIS 5 apparently did not form in reef environments” (p. 3237).',
      sources: ['braithwaite2020'],
    },
    where: {
      text: 'Its point is the paper’s site 15J, “Palm Beach, Polymnie (9°22′28″S, 46°16′04″E)”, where the card’s picture was taken ([Braithwaite 2020](braithwaite2020), Fig. 5E caption, p. 3244).',
      sources: ['braithwaite2020'],
    },
  },
  {
    id: 'huon-reef-terraces',
    name: 'The Huon Peninsula’s raised reef terraces, Papua New Guinea',
    builders: 'scleractinians',
    built: {
      text: 'Corals: “raised coral reef terraces”, with giant clams “preserved in the coral terraces” ([Chappell et al. 1996](chappell1996), p. 227), dated on “Precisely located coral samples, in growth position” (p. 229). The paper names no coral species.',
      sources: ['chappell1996'],
    },
    when: {
      text: 'The terraces run “from the Holocene (reef tract I) to the Last Interglacial (reef tract VII)” ([Chappell et al. 1996](chappell1996), pp. 228–229); “The age of the crest is taken as 122 ± 4 ka” (p. 231), the age used here, 0.122 Ma. “Our new results from Huon Peninsula reefs which formed 30-70 ka (reef complexes II-IV) are better constrained stratigraphically” (p. 234).',
      sources: ['chappell1996'],
    },
    what: {
      text: 'Reefs that grew at the sea’s edge and were lifted, by “3.3 m ka⁻¹ at BOBO, 2.5 m ka⁻¹ at KANZ and 1.9 m ka⁻¹ at Kwambu” ([Chappell et al. 1996](chappell1996), Fig. 2 caption, p. 229): the Last Interglacial crest now stands at “H* = 320 m at KANZ and 403 m at BOBO” (p. 231). The paper dates them by “seventeen new ²³⁰Th/²³⁴U ages” (p. 234), on corals that “had to be 98-100% aragonite before cleaning” (p. 229).',
      sources: ['chappell1996'],
    },
    argued: {
      text: 'The terraces and the deep-sea record had disagreed: “between 70 and 30 ka the isotopic sea levels are 20-40 m lower than the Huon Peninsula sea levels derived in earlier studies” ([Chappell et al. 1996](chappell1996), p. 227). The new ages close the gap, “principally because the measured ages of reefs II-IIIa are greater than previously reported” (p. 232), and the two “now appear to be in agreement” (p. 235); one sample, KANZ-33, “conflicts with other samples from the same reef and may be inaccurate” (Fig. 4 caption, p. 232).',
      sources: ['chappell1996'],
    },
    where: {
      text: 'Approximate. The paper gives no coordinates, only its transects near Kanzarua village and the Bobongara headland ([Chappell et al. 1996](chappell1996), p. 228); its point is the Paleobiology Database’s collection 34474, “Huon Peninsula, Platform”, which joins several sections.',
      sources: ['chappell1996', 'pbdb'],
    },
  },
  {
    id: 'gbr-fossil-reefs',
    name: 'The Great Barrier Reef’s drowned reefs, the last 30,000 years',
    builders: 'scleractinians',
    built: {
      text: 'Corals with coralline algae, in the cores’ assemblages “A (Isopora & Acropora) Shallow < 10 m; B (Seriatopora & Acropora) Deeper > 10 m” ([Webster et al. 2018](webster2018), Fig. 1 legend); the fastest growth came from “a mix of coral assemblages (dominated by Isopora, Acropora or Seriatopora)” (MS p. 7), and the proto-reef was “Isopora-dominated” (MS p. 8).',
      sources: ['webster2018'],
    },
    when: {
      text: 'Its history “over the past 30 ka”, by “U/Th and ¹⁴C AMS dating of >580 corals and coralline algae” ([Webster et al. 2018](webster2018), MS pp. 2–3). Its mark stands at the ice age’s lowest sea: “relative sea level (RSL) was lowest (~118 m) by ~20.7-20.5 ka” (MS p. 4), 0.0206 Ma here, when “reefs established on the GBR shelf edge during the LGM sea level” (MS p. 6).',
      sources: ['webster2018'],
    },
    what: {
      text: 'Not one reef but five: “five distinct reef sequences (Reefs 1–5)”, cored off Mackay and Cairns (MS p. 3), which at times kept up with the rising sea, “accreting vertically at up to 20 m kyr⁻¹ and migrating laterally at 1.5 m yr⁻¹” (MS p. 10). Reef 4, “the true ‘proto-GBR’”, is traced “almost continuously over 2,000 km” (MS p. 9); the modern reef turned on about 9,000 years ago, over “the Last Interglacial (125 ka) reef substrate” (MS p. 10).',
      sources: ['webster2018'],
    },
    argued: {
      text: 'What drowned them? “Unlike previous studies, our findings highlight the importance of high sediment flux and poor water quality, rather than abrupt sea-level rise alone (i.e., MWPs), in ultimately determining reef demise” ([Webster et al. 2018](webster2018), MS p. 10); there is “no distinct drowning event directly correlated with MWP-1A” (MS p. 8), as there is said to be off Barbados. The reef was resilient then, but “given the current rate of SST increase (0.7 °C/100 yrs), sharp declines in coral coverage, and the potential for year-on-year mass coral bleaching, our new findings provide little evidence for resilience of the GBR over the next few decades” (MS p. 11).',
      sources: ['webster2018'],
    },
    notices: {
      text: 'Read as the accepted manuscript (CC BY 4.0), cited by its own pages (MS p.); the published version’s pages differ.',
      sources: ['webster2018'],
    },
    where: {
      text: 'Approximate. The paper gives only the Hydrographer’s Passage transect’s latitude, “19.7°S” ([Webster et al. 2018](webster2018), MS p. 3); its point is the Paleobiology Database’s collection 222382, for the core HYD-01C.',
      sources: ['webster2018', 'pbdb'],
    },
  },
  {
    id: 'barbados-acropora-cores',
    name: 'Acropora palmata reef-crest sequences cored off Barbados',
    builders: 'scleractinians',
    built: {
      text: 'The reef-crest coral Acropora palmata: “thick, back-stepping sequences of the reef-crest coral Acropora palmata have been recovered in cores from the insular shelf and slope off the Island’s south coast” ([Blanchon, Medina-Valmaseda & Hibbert 2021](blanchon2021), p. 1), in “several metre-thick units composed of monospecific Ap” (p. 4).',
      sources: ['blanchon2021'],
    },
    when: {
      text: 'The cores reach “back to 30 ka”, and the study reads them “between 14.6 and 9.0 ka, covering the postglacial to early Holocene interval when meltwater pulses and reef drowning have been previously reported” ([Blanchon, Medina-Valmaseda & Hibbert 2021](blanchon2021), p. 3). 0.0118 Ma here, the middle of that range.',
      sources: ['blanchon2021'],
    },
    what: {
      text: '“At Oistins Bay, two drilling expeditions recovered 14 cores with thick Ap sequences between the 10 and 80 m isobaths”, dated by “106 Thorium-230 ages over a combined core interval of 79 m from 90 Ap corals” ([Blanchon, Medina-Valmaseda & Hibbert 2021](blanchon2021), p. 3). Not all of it a drowned reef crest in place: the units’ thickness, “7 to 20 m”, exceeds the coral’s depth habitat, so they “are inconsistent with in-situ reef-crests, but instead formed alongside deeper coral assemblages” (p. 5), and reef-crest deposits “are mixtures of in-situ and ex-situ corals” (p. 8).',
      sources: ['blanchon2021'],
    },
    argued: {
      text: 'Blanchon’s own revision of the record these cores made: as usually read, the second meltwater pulse “was a 14 m jump from –56 m in 300 years starting at 11.4 ka (Bard et al. 1990; Peltier and Fairbanks 2006)” ([Blanchon, Medina-Valmaseda & Hibbert 2021](blanchon2021), p. 2); with corals moved by hurricanes taken out, “MWP-1b was an 8–11 m rise from –53 m in ~250 years starting at 11.3 ka, which is 5 m smaller, and 150 years younger than previous estimates. It also shows that the onset of MWP-1a cannot be determined at Barbados” (p. 1). The other side, [Abdul et al. 2016](doi:10.1002/2015pa002847), the comment of [Bard et al. 2016](doi:10.1002/2016pa002979) and [Mortlock et al. 2016](doi:10.1002/2016pa003047), could not be read; only as Blanchon reports, [Mortlock et al.](doi:10.1002/2016pa003047) “rejected the idea that Ap lived deeper” (p. 8).',
      sources: ['blanchon2021'],
    },
    where: mapped(
      'Oistins Bay on Barbados’s south coast, approximate: the paper gives no coordinates for its cores, which lie offshore of it',
    ),
  },
  {
    id: 'fourth-global-bleaching',
    name: 'The fourth global coral bleaching, today',
    builders: 'scleractinians',
    built: {
      text: 'Today’s reef corals, and the algae in them: “Coral bleaching occurs when elevated surface ocean temperatures disrupt the endosymbiosis between the coral host and its endosymbiotic dinoflagellate algae (Symbiodiniaceae)” ([Spady et al. 2026](spady2026), p. 2915).',
      sources: ['spady2026'],
    },
    when: {
      text: '“GCBE4 (2023–present)”, in a record of heat stress “from 2018 to 2025” ([Spady et al. 2026](spady2026), p. 2915). 0 Ma here: today. Mass bleaching “has only been documented since the 1980s” (p. 2916).',
      sources: ['spady2026'],
    },
    what: {
      text: 'A note on reefs today: “an uninterrupted and ongoing period of global coral heat stress from 2018 to 2025, affecting an unprecedented 87% of reef areas globally”; “bleaching may have impacted 98 of the 102 countries with coral reefs”. “This has largely been driven by general ocean warming … The development of a strong El Niño event in 2023, superimposed upon the already anomalously warm ocean, culminated in the 4th GCBE” ([Spady et al. 2026](spady2026), p. 2915).',
      sources: ['spady2026'],
    },
    where: {
      text: 'A global event has no one place ([Spady et al. 2026](spady2026), p. 2915): its mark stands on the Great Barrier Reef, where the card’s satellite picture was taken, at a point chosen for this site. The picture contains modified Copernicus Sentinel data 2024, a Sentinel-2 view of 6 February 2024, shown here resized; it implies no endorsement by the European Union.',
      sources: ['spady2026'],
    },
  },
] as const satisfies readonly ReefFind[];
