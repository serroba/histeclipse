/**
 * First animals' finds at the Ediacaran–Cambrian boundary (#1757): the first shells and reefs of
 * the Nama, the Shibantan's fronds and trackways, the oldest guts, the burrows that mark the base
 * of the Cambrian and its re-dating, Saccorhytus and the first shelled molluscs. The second part
 * of `ANIMAL_FINDS`, kept in a file of its own for length: see `finds.ts`. Pure.
 */

import type { AnimalFind } from './finds';
import { pbdb } from './places';

/** The question both Cloudina cards meet: predators, or not, behind the first shells. */
const PREDATORS_OR_MICROBES =
  'Against predators as the spur: in the first shelled molluscs, “the impact of animal predation on the evolution of shell-bearing mollusks may have been minimal during the initial diversification” ([Li et al. 2024](li2024), p. 6).';

export const BOUNDARY_FINDS = [
  {
    id: 'cloudina-reefs-nama',
    name: 'Cloudina’s reefs, Nama Group',
    animal: 'Cloudina, a tube of stacked funnels, the first skeletal animal to build reefs',
    stage: 'skeletons',
    row: 'outside',
    body: {
      text: 'A skeleton: “we found evidence of reef-building by the earliest known skeletal metazoan, the globally distributed Cloudina, ~548 million years ago”, “a genus characterized by stacked funnel-shaped elements that form a distinctive cone-in-cone exoskeleton” ([Penny et al. 2014](penny2014), p. 1504).',
      sources: ['penny2014'],
    },
    when: {
      text: '“An ash bed that immediately overlies the Omkyk Member has been dated recently as 547.32 ± 0.31 Ma” ([Penny et al. 2014](penny2014), p. 1504). 548 Ma here, the paper’s “~548 million years ago”.',
      sources: ['penny2014'],
    },
    what: {
      text: '“These Cloudina reefs formed open frameworks without a microbial component but with mutual attachment and cementation between individuals”; “Colonizing individuals settle on the outer walls of older individuals” (p. 1504).',
      sources: ['penny2014'],
    },
    size: {
      text: '“single bioherms up to 1 to 1.5 m in diameter … topographic relief of these bioherms to be up to 0.2 m”; “The dominant reef-building Cloudina species is the larger C. hartmannae” (p. 1504).',
      sources: ['penny2014'],
    },
    argued: {
      text: `What made animals build skeletons: here, “skeletonization and reef-building in metazoans was promoted by the rise of substrate competitors and bilaterian predators” ([Penny et al. 2014](penny2014), p. 1506). ${PREDATORS_OR_MICROBES} Its branch is unsettled: “interpreted previously as a sessile and gregarious filter feeder of possible Cnidarian affinity” (p. 1504), “plausibly interpreted as a total-group cnidarian” ([Wood et al. 2019](wood2019), MS p. 6), so its row is outside the tree.`,
      sources: ['penny2014', 'li2024', 'wood2019'],
    },
    where: {
      text: 'Its point is its paper’s, “near Rietoog (23°S, 51.50′; 16°E, 39.38′)” ([Penny et al. 2014](penny2014), p. 1504), at Driedoornvlagte.',
      sources: ['penny2014'],
    },
  },
  {
    id: 'namacalathus-nama',
    name: 'Namacalathus, a goblet with soft parts',
    animal: 'Namacalathus, a stalked, cup-shaped skeleton',
    stage: 'skeletons',
    row: 'spiralians',
    body: {
      text: 'A skeleton: “Namacalathus has a stalked cup with radially symmetrical cross section, multiple lateral lumens and a central opening” ([Zhuravlev et al. 2015](zhuravlev2015), p. 1), “a stalked, cup-shaped, calcitic skeleton” ([Shore et al. 2021](shore2021), p. 1).',
      sources: ['zhuravlev2015', 'shore2021'],
    },
    when: {
      text: '“just below an ash bed dated at 547.32 ± 0.65 Ma old” ([Shore et al. 2021](shore2021), p. 1); “terminal Ediacaran (approx. 548–541 Ma)” ([Zhuravlev et al. 2015](zhuravlev2015), p. 1). 547.3 Ma here, the ash bed’s, which it lies just below.',
      sources: ['shore2021', 'zhuravlev2015'],
    },
    what: {
      text: '“We describe the first three-dimensional, pyritized soft tissue in Namacalathus … with six radially arranged lobes projecting into an apical opening and lateral lumens. A thick body wall and probable J-shaped gut are present within the cup” ([Shore et al. 2021](shore2021), p. 1). It budded: “two new stems of the same diameter and length are attached to opposite outer surfaces of the upper part of a parental cup” ([Zhuravlev et al. 2015](zhuravlev2015), p. 3).',
      sources: ['shore2021', 'zhuravlev2015'],
    },
    size: {
      text: '“a stalked cup- or goblet-shaped form up to 35 mm in width and height” ([Zhuravlev et al. 2015](zhuravlev2015), p. 2); of the “Seventy-three individuals” on one bedding plane, “Namacalathus individuals range from 4 to 12 mm in diameter” ([Shore et al. 2021](shore2021), p. 1).',
      sources: ['zhuravlev2015', 'shore2021'],
    },
    argued: {
      text: 'What it was: “proposed to be a cnidarian because of its hexaradial symmetry”, a protist or “a total group lophophorate”, and “Recently, a stem group ctenophore affinity has been proposed”, as [Shore et al. (2021)](shore2021) list them (p. 1). Its two papers place it among the lophotrochozoans, “an Ediacaran total group lophophorate” ([Zhuravlev et al. 2015](zhuravlev2015), p. 1), “a total group lophotrochozoan affinity” ([Shore et al. 2021](shore2021), p. 1), whose features “exclude[s] assignment of Namacalathus to protists, coralline algae, poriferans, cnidarians, and ctenophores” (p. 5).',
      sources: ['shore2021', 'zhuravlev2015'],
    },
    where: {
      text: 'Its point is the Paleobiology Database’s collection 216946, “Zwartmodder Farm”, where “One float sample … was collected” ([Shore et al. 2021](shore2021), p. 6).',
      sources: ['pbdb', 'shore2021'],
    },
  },
  {
    id: 'shibantan-biota',
    name: 'The Shibantan’s fronds in limestone',
    animal: 'Ediacara fronds and Wutubus, a tube, preserved in marine limestone',
    stage: 'fixed',
    row: 'outside',
    body: {
      text: 'Fronds, and a tube: “We report several iconic Ediacara genera (Hiemalora, Pteridinium, Rangea, and Charniodiscus) and a new taxon (Wutubus annularis new genus and species)” ([Chen et al. 2014](chenZhou2014), p. 1), Pteridinium “a leaf-shaped petalodium” (p. 2). Wutubus is unplaced: “currently available evidence does not constrain its phylogenetic affinity” (p. 5).',
      sources: ['chenZhou2014'],
    },
    when: {
      text: '“marine limestone of the 551–541 Ma Dengying Formation” ([Chen et al. 2014](chenZhou2014), p. 1), above “the uppermost Doushantuo Formation”, “dated at 551.09 ± 1.02 Ma” (p. 9). 546 Ma here, the middle.',
      sources: ['chenZhou2014'],
    },
    what: {
      text: 'Of Wutubus, “More than one hundred specimens” (p. 3); burrows beside them, “the percentage of bedding plane area covered by trace fossils can be as much as 20–40%” (p. 7). “The overall taxonomic makeup of the Shibantan assemblage, however, is similar to the Nama assemblage” (p. 7).',
      sources: ['chenZhou2014'],
    },
    size: {
      text: 'A Pteridinium “110 mm in maximum width, 171 mm in preserved length” (p. 2); Wutubus “20–180 mm in total length (apex and tube) and 3–32 mm in maximum width” (pp. 3, 9).',
      sources: ['chenZhou2014'],
    },
    argued: {
      text: 'Sea or land: “their occurrence in marine limestone of the Shibantan Member implies that they were marine organisms rather than terrestrial lichens or microbial colonies” ([Chen et al. 2014](chenZhou2014), p. 5). Which assemblage: the member “likely spans the transition between the White Sea and Nama assemblages” ([Darroch et al. 2023](darroch2023), p. 8).',
      sources: ['chenZhou2014', 'darroch2023'],
    },
    where: {
      text: 'Its point is Wuhe’s, where the fossils were found “at two freshly excavated quarries near the Wuhe village in the Yangtze Gorges area” ([Chen et al. 2014](chenZhou2014), p. 9), as a later paper gives it: “Wuhe (Global Positioning System: 30°47′23.1″N, 111°3′22.9″E)” ([Chen et al. 2018](chen2018), p. 7).',
      sources: ['chenZhou2014', 'chen2018'],
    },
  },
  {
    id: 'shibantan-trackways',
    name: 'The oldest trackways, Shibantan',
    animal: 'Trackways of an unknown bilaterian with paired appendages',
    stage: 'moved',
    row: 'bilaterians',
    body: {
      text: 'A bilaterian that walked: “These trackways may have been produced by bilaterian animals with paired appendages, although the phylum-level phylogenetic affinity of the trace makers remains unknown” ([Chen et al. 2018](chen2018), p. 1).',
      sources: ['chen2018'],
    },
    when: {
      text: '“the terminal Ediacaran Shibantan Member (ca. 551 to ca. 541 million years ago)” ([Chen et al. 2018](chen2018), p. 1). 546 Ma here, the middle.',
      sources: ['chen2018'],
    },
    what: {
      text: 'Tracks in two rows, “collected in situ from a stratigraphic horizon about 70 m above the base of the Shibantan Member at Wuhe” (p. 7): “the trace maker may have had at least four and perhaps as many as five pairs of appendages” (p. 6), and “It is possible that the trackways and associated burrows were produced by the same trace maker” (p. 1).',
      sources: ['chen2018'],
    },
    size: {
      text: '“TW1 has a preserved length of about 70 mm, an external width of about 13.8 mm … The tracks … are ~1 to 2 mm in size” (p. 2); “the trace maker was probably more than 13.8 mm in width” (p. 6).',
      sources: ['chen2018'],
    },
    argued: {
      text: 'Whose tracks: “we emphasize that there is no compelling evidence to phylogenetically place the Shibantan trace maker within the total-group Panarthropoda (or total-group Annelida…)”; “All that can be said about the Shibantan trackways maker is that it is probably a bilaterian with paired appendages” (p. 6).',
      sources: ['chen2018'],
    },
    unread: {
      text: 'Yilingia, a segmented body fossil from the same member by the same authors, could not be read, and is left out.',
      sources: ['chen2018'],
    },
    where: {
      text: 'Its point is its paper’s, “Wuhe (Global Positioning System: 30°47′23.1″N, 111°3′22.9″E)” ([Chen et al. 2018](chen2018), p. 7).',
      sources: ['chen2018'],
    },
  },
  {
    id: 'cloudinomorph-guts-wood-canyon',
    name: 'The oldest guts, in cloudinomorph tubes',
    animal: 'Cloudinomorphs, tube-dwellers, with a through-gut inside their tubes',
    stage: 'skeletons',
    flag: 'argued',
    row: 'spiralians',
    body: {
      text: 'Shells and skeletons, argued: the tubes “are inferred to have been organic in original composition” ([Schiffbauer et al. 2020](schiffbauer2020), p. 3), not mineral, and what they hold is a bilaterian’s gut.',
      sources: ['schiffbauer2020'],
    },
    when: {
      text: '“No radiometric ages for these strata currently exist, but … together comprising a typical late Ediacaran Nama-type (~550–539 Ma) assemblage”, below a bed that “immediately underlies the beds bearing the Cambrian GSSP … ichnofossil Treptichnus pedum” ([Schiffbauer et al. 2020](schiffbauer2020), p. 10). 544.5 Ma here, the middle.',
      sources: ['schiffbauer2020'],
    },
    what: {
      text: '“we report evidence of recognizable soft tissues within their external tubes … these internal cylindrical structures may be most appropriately interpreted as digestive tracts, which would be, to date, the earliest-known occurrence of such features in the fossil record” (p. 1), seen in “a small subset of the analyzed specimens (~11%; 4 of 35 analyzed specimens)” (p. 4).',
      sources: ['schiffbauer2020'],
    },
    size: {
      text: '“exterior tube diameters (~2–4 mm)”, with “a sub-millimetric to millimetric diameter, centrally positioned cylinder” inside (p. 4).',
      sources: ['schiffbauer2020'],
    },
    argued: {
      text: 'Its authors hedge, “Although alternative interpretations are plausible” (p. 1). Cnidarian or annelid: “most researchers currently fall into either anthozoan cnidarian … or polychaete annelid … camps” (p. 2); the guts “are difficult to reconcile in favor of such an affinity” as a cnidarian’s (p. 8), and “the sum of their parts … may best denote placement amongst the Annelida as the most plausible” (p. 9).',
      sources: ['schiffbauer2020'],
    },
    where: pbdb(
      'collection 7180, “LACMIP 17130, Montgomery Mountains”, in the same rocks: the paper’s map gives only an approximate place',
    ),
  },
  {
    id: 'cloudina-boreholes-tamengo',
    name: 'Bored Cloudina shells, Corumbá',
    animal: 'Cloudina, its tubes bored through, perhaps by predators',
    stage: 'skeletons',
    row: 'outside',
    body: {
      text: 'A shell: “At the Ediacaran/Cambrian boundary, ecosystems witnessed an unparalleled biological innovation: the appearance of shelled animals” ([Becker-Kerber et al. 2017](beckerKerber2017), p. 1), its wall “a shell that is primarily composed of two micrometric laminae” (p. 3).',
      sources: ['beckerKerber2017'],
    },
    when: {
      text: 'The Tamengo Formation, “a late Ediacaran unit (543 ± 3 Ma)” ([Becker-Kerber et al. 2017](beckerKerber2017), p. 9). 543 Ma here.',
      sources: ['beckerKerber2017'],
    },
    what: {
      text: '“Some walls presented boreholes that are here described as predation marks” (p. 1); “One specimen has two smaller tubes extending from the oral end of a bigger individual” (p. 3), and “most of the specimens (82%, n = 88) are preserved in the horizontal to oblique position” (p. 3).',
      sources: ['beckerKerber2017'],
    },
    size: {
      text: '“Three specimens of Cloudina were noted to bear circular to ellipsoid holes in positions perpendicular to the tube (Fig. 4). The dimensions of these holes vary between 187 and 237 μm” (p. 3).',
      sources: ['beckerKerber2017'],
    },
    argued: {
      text: `Predators behind the first shells: “The observation of holes in Cloudina … strengthens the relation between the first shells and macrophagous feeding styles among metazoans” ([Becker-Kerber et al. 2017](beckerKerber2017), p. 9). ${PREDATORS_OR_MICROBES} Its branch is not placed: “gregarious filter-feeding metazoan” (p. 9).`,
      sources: ['beckerKerber2017', 'li2024'],
    },
    unread: {
      text: 'The first bored Cloudina, from China, were described in a paper that could not be read; [Becker-Kerber et al. (2017)](beckerKerber2017) stand in.',
      sources: ['beckerKerber2017'],
    },
    where: {
      text: 'Its point is the Paleobiology Database’s collection 237530, “Corcal Mining Quarry”, one of the places its paper names: “Corcal and Laginha quarries and Sobramil harbor in Corumbá city and one outcrop in Ladário city” ([Becker-Kerber et al. 2017](beckerKerber2017), p. 9).',
      sources: ['pbdb', 'beckerKerber2017'],
    },
  },
  {
    id: 'himatiichnus-arimas',
    name: 'Himatiichnus, burrows before the boundary',
    animal: 'Himatiichnus mangano, burrows of a priapulid-like worm',
    stage: 'moved',
    row: 'ecdysozoans',
    body: {
      text: 'A bilaterian that moved through the sediment: its burrows support “the interpretation of a total-group scalidophoran tracemaker”, “providing direct evidence for the first appearance date of Scalidophora in the late Ediacaran ca 539 Ma” ([Turk et al. 2024](turk2024), p. 1).',
      sources: ['turk2024'],
    },
    when: {
      text: 'Its rocks’ place “can be precisely constrained to 539.78 +0.63/−0.22 Ma” ([Turk et al. 2024](turk2024), p. 4), so “H. mangano precedes the ECB by approximately one million years” (p. 6). 539.78 Ma here.',
      sources: ['turk2024'],
    },
    what: {
      text: '“Intertwining 1–3 cm long tubes (approx. 2–3 mm in width) preserved in convex semi-relief and exhibiting consistently spaced longitudinal striations approximately 0.4 mm apart”; “Some distal portions preserve a series of nub-like protrusions” (p. 4), on “One slab (GSN F1643) with four prominent specimens” (p. 4).',
      sources: ['turk2024'],
    },
    size: {
      text: 'The tubes are about 2–3 mm wide, as the paper’s scale bars show, and 1–3 cm long (p. 4).',
      sources: ['turk2024'],
    },
    argued: {
      text: 'A long fuse or a burst: it “supports inference of a lengthy Precambrian fuse for the Cambrian explosion” ([Turk et al. 2024](turk2024), p. 1); a re-dating of the boundary “lengthens the fuse and demonstrates that the early Cambrian radiation of modern animal phyla was even more explosive than formerly realized” ([Nelson et al. 2023](nelson2023), pp. 6–7).',
      sources: ['turk2024', 'nelson2023'],
    },
    where: {
      text: 'Its point is its paper’s, “Farm Arimas (27°41′36.1″ S, 17°1′50.5″ E)” ([Turk et al. 2024](turk2024), p. 4).',
      sources: ['turk2024'],
    },
  },
  {
    id: 'fortune-head-gssp',
    name: 'The base of the Cambrian, Fortune Head',
    animal: 'Treptichnus (once Phycodes) pedum, a branched burrow, the Cambrian’s marker',
    stage: 'moved',
    row: 'bilaterians',
    body: {
      text: 'A bilaterian’s burrow: “The marker fossil is preserved as a series of branched, hypichnial ridges on the lower surface of a sandstone” ([Brasier et al. 1994](brasier1994), p. 6), “Treptichnus pedum, a distinctive branched, bilaterian trace fossil (6), interpreted as potentially formed by priapulids (7)” ([Nelson et al. 2023](nelson2023), p. 1).',
      sources: ['brasier1994', 'nelson2023'],
    },
    when: {
      text: 'The base of the Cambrian. 538.8 Ma here, the ICS chart’s, the site’s clock ([ICS](ics)); in 1994, “A provisional estimate for the age of the Precambrian–Cambrian boundary is, therefore, ca. 544 Ma.” ([Brasier et al. 1994](brasier1994), p. 7). Its age is argued: see below.',
      sources: ['ics', 'brasier1994'],
    },
    what: {
      text: '“This GSSP is a point in rock that defines a moment in time and was selected with guidance from the level marked by the lowest occurrence of Phycodes pedum (a trace fossil)” (p. 6); “The Precambrian–Cambrian boundary point (Figure 3) lies 2.4 m above the base of Member 2 in the Chapel Island Formation” (p. 5). Shells come later: “The first occurrence of calcareous shelled skeletal fossils (‘Ladatheca’ cylindrica) here lies some 400 m above the Precambrian–Cambrian boundary”, and “Trilobites appear some 1400 m above the boundary point” (p. 6). A vote chose it, “a 61 per cent majority for the section at Fortune Head”, ratified “at the IGC in Kyoto, August 1992” (p. 5).',
      sources: ['brasier1994'],
    },
    argued: {
      text: 'Its age, both ways: “the Ediacaran–Cambrian boundary, as it is currently defined by the first appearance of T. pedum, should now be recognized as ≤532.83 ± 0.98 Ma” ([Nelson et al. 2023](nelson2023), p. 5), against “the current geologic time scale places the ECB at 538.8 Ma” ([Turk et al. 2024](turk2024), p. 6). The marker itself: “its global correlation was going to be open to wide dispute” ([Brasier et al. 1994](brasier1994), p. 4), and placing the boundary at the trace’s first appearance “led to debates in the research community” ([Gougeon et al. 2025](gougeon2025), p. 3). The dated rocks behind 538.8 Ma could not be read in their own paper; see the boundary’s re-dating, a find of its own.',
      sources: ['nelson2023', 'turk2024', 'brasier1994', 'gougeon2025'],
    },
    where: {
      text: 'Its point is “Fortune Head: 47°04′32″N 55°51′19″W”, as [Gougeon et al. (2025)](gougeon2025) give it (p. 2), “in a coastal section near the town of Fortune in southeastern Newfoundland, Canada” ([Brasier et al. 1994](brasier1994), p. 3).',
      sources: ['gougeon2025', 'brasier1994'],
    },
  },
  {
    id: 'saccorhytus-kuanchuanpu',
    name: 'Saccorhytus, a sac with a mouth',
    animal: 'Saccorhytus coronarius, a millimetre-sized early ecdysozoan',
    stage: 'moved',
    flag: 'possibly',
    row: 'ecdysozoans',
    body: {
      text: 'A bilaterian that moved, possibly: “The bilateral symmetry with anterior–posterior, dorsoventral and left–right axes suggests that Saccorhytus is phylogenetically affiliated with the Bilateria” ([Liu et al. 2022](liu2022), p. 4). It “lacked setae or paired appendages, and was thus unable to creep or crawl”, but “Locomotion by hydrostatic skeleton is possible if its integument was flexible” (pp. 4–5).',
      sources: ['liu2022'],
    },
    when: {
      text: 'Its beds “have a time span of 531.8–536.4 Ma, belonging to the Cambrian Fortunian stage” ([Liu et al. 2022](liu2022), p. 7). 534.1 Ma here, the middle.',
      sources: ['liu2022'],
    },
    what: {
      text: '“a millimetric and ellipsoidal meiobenthic animal with spinose armour and a terminal mouth but no anus”; “Only the exterior body wall is preserved; no internal organs are observed” (p. 1); “There are up to eight pairs of body cones around the body” (p. 2).',
      sources: ['liu2022'],
    },
    argued: {
      text: 'The earliest deuterostome, or not: first “interpreted as an early deuterostome on the basis of purported pharyngeal openings”, which “are shown to be taphonomic artefacts” ([Liu et al. 2022](liu2022), p. 1): “Phylogenetic analyses indicate that S. coronarius belongs to total-group Ecdysozoa” (p. 1), and it “could be a basal ecdysozoan, a basal panarthropodan or a basal cycloneuralian” (p. 4).',
      sources: ['liu2022'],
    },
    unread: {
      text: 'Its first description, of 2017, which read it as a deuterostome, could not be read; it is given only as [Liu et al. (2022)](liu2022) quote it.',
      sources: ['liu2022'],
    },
    where: pbdb(
      'collection 86620, “Zhangjiagou/Hexi”: the paper’s map could not be read, and the database’s three points for these sections lie up to about 50 km apart',
    ),
  },
  {
    id: 'nomgoliella-bayan-gorge',
    name: 'The first shelled molluscs, Bayan Gorge',
    animal: 'Nomgoliella, a tiny coiled shell among the small shelly fossils',
    stage: 'skeletons',
    row: 'spiralians',
    body: {
      text: 'Shells: “First mineralized mollusks appeared in the early Cambrian microbial ecosystem” ([Li et al. 2024](li2024), PDF p. 1), “Micromollusks … with coiled, conical, and cyrtoconic shells, representing stem members of conchiferan mollusks” (p. 2).',
      sources: ['li2024'],
    },
    when: {
      text: 'Its beds “span two shelly biozones … indicating a Cambrian Fortunian age (ca. 539-529 million years)” ([Li et al. 2024](li2024), p. 2). 534 Ma here, the middle.',
      sources: ['li2024'],
    },
    what: {
      text: '“Shells of N. sinistrivolubilis are small, sinistral, and tightly coiled with 1.5 whorls” (p. 2), riddled with tubules, “comprising approximately 35% of shell volume” (p. 1).',
      sources: ['li2024'],
    },
    size: {
      text: 'Of the tubules, “the average diameter of individual tubules is 6 μm, up to 50 μm in length (= shell thickness), and tubule density ranges from ca. 10,000 to 14,000 per mm²” (p. 4).',
      sources: ['li2024'],
    },
    argued: {
      text: 'What drove the first shells: here, “enhanced microboring pressures played a significant role” (p. 1), and predators little, “the impact of animal predation on the evolution of shell-bearing mollusks may have been minimal during the initial diversification” (p. 6); yet “the oldest instances of predatory boreholes were found in Cloudina tubes from the terminal Ediacaran period” (p. 6), which others read as predators driving skeletons ([Penny et al. 2014](penny2014), p. 1506).',
      sources: ['li2024', 'penny2014'],
    },
    where: {
      text: 'Its point is its paper’s, the BAY2 section of the Bayangol Formation, “N46°42′11.0″/E96°18′44.5″” ([Li et al. 2024](li2024), p. 2).',
      sources: ['li2024'],
    },
  },
  {
    id: 'boundary-dating-spring-mountains',
    name: 'The boundary re-dated, Spring Mountains',
    animal: 'Treptichnus pedum, the Cambrian’s marker burrow, dated in Nevada',
    stage: 'moved',
    row: 'bilaterians',
    body: {
      text: 'A bilaterian’s burrow: T. pedum, “identified based on the preservation of systematic oblique, inclined branches” ([Nelson et al. 2023](nelson2023), p. 3); “the lowest identified occurrences of T. pedum in the Spring Mountains are ~25 m above sample L2005-27.1” (p. 4).',
      sources: ['nelson2023'],
    },
    when: {
      text: '“the Ediacaran–Cambrian boundary, as it is currently defined by the first appearance of T. pedum, should now be recognized as ≤532.83 ± 0.98 Ma” ([Nelson et al. 2023](nelson2023), p. 5). 532.8 Ma here.',
      sources: ['nelson2023'],
    },
    what: {
      text: 'Zircon dates from a sample below the first burrows: “The five youngest ID-TIMS dates define a mode with a 206Pb/238U age of 532.83 ± 0.98/1.00/1.14 Ma” (p. 2), in a section “measured north of Santa Cruz Spring in the Spring Mountains, Nevada” (p. 7). It re-times the small shells too: “most SSF occurrences previously suggested to be c. 540 to 533 Ma are <533 Ma” (p. 6).',
      sources: ['nelson2023'],
    },
    argued: {
      text: 'The boundary’s age, both ways: “Over the last four decades, calibration of the base of the Cambrian Period has shifted progressively younger, from c. 570 Ma … to c. 544 Ma … to c. 541 Ma … to c. 539 Ma … and now to c. 533 Ma” (p. 6), and the dates behind 539 Ma are “problematic”, since the trace there lies “above a major erosional sequence boundary that overlies all of the dated ash beds” (pp. 4–5); but “this proposed age could require revision if this index fossil assemblage is demonstrated to occur at an older stratigraphic horizon globally” (p. 5). The chart, and the site’s clock, keep 538.8 Ma ([ICS](ics)).',
      sources: ['nelson2023', 'ics'],
    },
    where: pbdb(
      'collection 7177, “LACMIP loc. 17131, Spring Mountains”, in the same lower Wood Canyon Formation: the paper gives no coordinates, so the point is the range’s, not the section’s',
    ),
  },
] as const satisfies readonly AnimalFind[];
