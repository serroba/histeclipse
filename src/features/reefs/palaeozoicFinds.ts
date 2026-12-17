/**
 * The reef builders' first finds (#1770), from the Cambrian to the Devonian: the archaeocyath
 * sponges' reefs of the Siberian Platform, their Oy-Muran massif the largest; the Chazy reefs of
 * Isle La Motte, bryozoans' first and then stromatoporoids'; the bryozoan and echinoderm reefs of
 * northern Estonia; the Högklint patch reefs of Gotland, as high and rigid as some coral patch
 * reefs of today; and the Canning Basin's reef belt, stromatoporoids' and corals' until the end of
 * the Frasnian, microbes' after it. The Late Devonian collapse is a crisis band (`crises.ts`), the
 * Ordovician burst a dispute (`disputes.ts`). The first part of `REEF_FINDS`: see `finds.ts`. Pure.
 */

import type { ReefFind } from './finds';
import { pbdb, stageAge } from './places';

export const PALAEOZOIC_FINDS = [
  {
    id: 'siberia-archaeocyath-reefs',
    name: 'The archaeocyath reefs of Siberia',
    builders: 'sponges',
    built: {
      text: 'Archaeocyath sponges, bound by calcimicrobes: the paper calls them “archaeocyath sponge reef communities” ([Zhuravlev et al. 2022](zhuravlev2022), p. 1). The first measured framework is “archaeocyath-calcimicrobial (clotted Renalcis)” (p. 5). In the Oy-Muran massif, “In addition to Renalcis, two larger calcimicrobe species (chambered Tarthinia and dendritic Tubomorphophyton) participated in framework building. Individual bioherms contained 16–21 archaeocyath species including modular individuals, two coralomorphs … and a single cribricyath” (p. 5).',
      sources: ['zhuravlev2022'],
    },
    when: {
      text: '“the first archaeocyath reefs occur at the base of the Pestrotsvet Formation (basal Tommotian Nochoroicyathus sunnaginicus archaeocyathan Zone)”, in “Cambrian stages 2–3 (mid-Tommotian to early Botoman on the Siberian stratigraphic scale; 525–514 Ma)” ([Zhuravlev et al. 2022](zhuravlev2022), pp. 4, 2); the Oy-Muran massif grew in the Atdabanian 1, “~521–519 Ma” (p. 6). 520 Ma here, the middle of the massif’s range.',
      sources: ['zhuravlev2022'],
    },
    what: {
      text: 'The first reefs were small: “The measured framework of the archaeocyath-calcimicrobial (clotted Renalcis) reef is 1.68 m wide and 1.12 m high with the archaeocyath assemblage consisting of 7 species”, in “ooid and skeletal grainstone, and packstone indicating shallow water conditions at or above fair-weather wave base” ([Zhuravlev et al. 2022](zhuravlev2022), pp. 4–5). Then “the largest archaeocyath reef belt known on the Siberian Platform, the Oy-Muran reef massif … reached over 2 km wide along the middle Lena River”, built of “large low biconvex to planoconvex mud-mounds (1.0–6.0 m in diameter)”, which “did not produce either prominent palaeorelief or any complex zonation typical of Cenozoic reef systems” (p. 5). They ended in an “inferred anoxic event”: the Sinsk Event, “~513 Ma, … led to a complete disappearance of reef communities”, with “a brief middle Toyonian reef-building episode before final extinction of archaeocyaths on the Siberian Platform” (p. 6).',
      sources: ['zhuravlev2022'],
    },
    argued: {
      text: 'The authors read oxygen as the control: reef size, habitat and diversity “increase with phases of oxygenation and decrease as anoxia increases, in pulses, not in a linear fashion” ([Zhuravlev et al. 2022](zhuravlev2022), p. 6), and “it was changes in redox, rather than nutrients, that acted as the primary control” (p. 8). It is their reading of chemical proxies; no paper read here disputes it.',
      sources: ['zhuravlev2022'],
    },
    unread: {
      text: 'Not read, so not used: [Zhuravlev & Wood 2026](doi:10.1098/rspb.2025.2760), on the origin of metazoan reefs, whose publisher’s site answered with a bot check.',
      sources: ['zhuravlev2022'],
    },
    where: pbdb(
      'collection 81194, in the Oy-Muran bioherm complex on the middle Lena River; the paper gives no coordinates, and its first reefs, on the Aldan River, are drawn here too',
    ),
  },
  {
    id: 'chazy-reefs',
    name: 'The Chazy reefs of Isle La Motte',
    builders: 'sponges',
    built: {
      text: 'First bryozoans, then stromatoporoid sponges. The older, lower Day Point reefs “are relatively small, vertically unzoned, and dominated by bryozoans” ([Kröger et al. 2017](kroger2017), MS lines 206–207): “The main encrusting SLMs are the trepostome bryozoan Batostoma and the cyclostome bryozoan Ceramoporella … Rare, encrusting tabulate corals of the genus Billingsaria are also present” (MS lines 214–219). “In the younger Chazy reefs, sheet-like stromatoporoids are the main reef builders … Other reef builders include sparse sheet-like tabulate corals and bryozoans as well as globular lithistid sponges and the calcareous algae Solenopora” (MS lines 224–228). Coloured here by the stromatoporoids.',
      sources: ['kroger2017'],
    },
    when: {
      text: '“The mid-late Darwillian [sic] and early Sandbian reefal limestones of the Chazy Group” ([Kröger et al. 2017](kroger2017), MS line 199), the lower Day Point reefs the older (MS lines 206–209). Another study dates the rise of diverse reef-building animals in the late Darriwilian to “~460 Ma” ([Jeon et al. 2025](jeon2025), p. 1). 460 Ma here.',
      sources: ['kroger2017', 'jeon2025'],
    },
    what: {
      text: 'Reefs “along a ~ 150 km long north-south outcrop belt from the Champlain Valley … extending north into Quebec, Canada” ([Kröger et al. 2017](kroger2017), MS lines 199–202). The lower Day Point reefs are “cauliflower-like layered masses that coalesce to form irregular shaped, meter-sized bioherms within a cross-bedded pelmatozoan grainstone” (MS lines 214–216); the younger “are larger and vertically zoned, have a more diverse biotic composition, and locally form composite complexes” (MS lines 208–209). They grew on soft ground: at Goodsell Quarry they “established on unconsolidated skeletal-rich sediment where hardgrounds or paleokarst surfaces are absent. All the younger Chazy reefs are matrix-rich; point counts indicate that the matrix forms more than 60% in volume at several localities” (MS lines 233–236).',
      sources: ['kroger2017'],
    },
    argued: {
      text: 'Often called the first coral reef; the papers read here say less. Its corals are “sparse” ([Kröger et al. 2017](kroger2017), MS lines 224–228), and one study calls the Chazy Group the host of “the earliest diverse stromatoporoid-coral-bryozoan reef assemblage in Laurentia” ([Jeon et al. 2025](jeon2025), p. 3). Older stromatoporoid reefs are known: “Stromatoporoids are documented from the late Tremadocian–early Floian of South China, where Lophiostroma formed the earliest known stromatoporoid reefs” (p. 2). Tabulate corals first appear at the same time in Laurentia and in Siberia, but “While Laurentian tabulate corals constructed reefs as early as the late Darriwilian …, Siberian tabulate coral reef development was delayed until the Late Ordovician” (p. 2).',
      sources: ['kroger2017', 'jeon2025'],
    },
    where: {
      text: 'Its point is Fisk Quarry, where the younger reefs’ stromatoporoid Pseudostylodictyon grows, at “44°50′46″N, 73°21′43″W” as [Kröger et al. 2017](kroger2017) give it (MS lines 78–79); the lower Day Point reefs are at the Boat House lake shore outcrop, “44°50′11″N, 73°21′33″W” (MS lines 77–78).',
      sources: ['kroger2017'],
    },
  },
  {
    id: 'vasalemma-reefs',
    name: 'The Vasalemma reefs of northern Estonia',
    builders: 'others',
    built: {
      text: 'Bryozoans and echinoderms: “The main reef builders are bryozoans and echinoderms with subordinate receptaculitids and tabulate corals” ([Kröger et al. 2017](kroger2017), MS lines 251–252), the reef cores “largely composed of sheet-like bryozoans … and root-like Hemicosmites holdfasts” (MS lines 255–257). “Meter-sized colonies of tabulates locally form ring-like structures around the top of individual reefs” (MS lines 263–264).',
      sources: ['kroger2017'],
    },
    when: {
      text: '“The lower Katian Vasalemma Formation” ([Kröger et al. 2017](kroger2017), MS line 247), with no age in years. 449 Ma here, the middle of the Katian, 452.8–445.2 Ma, on the ICS chart.',
      sources: ['kroger2017', 'ics'],
    },
    what: {
      text: '“a 15-m thick unit exposed along a 5 km wide and 30 km long … outcrop belt … mainly of crinoidal grainstone in which hundreds of meter- to decameter-sized, massive, matrix-rich reefs are present” ([Kröger et al. 2017](kroger2017), MS lines 247–250); the reef cores are “a few meters high and up to 50 m wide” (MS lines 255–257). They grew on loose sand: “Hemicosmites … initially colonized the originally unconsolidated pelmatozoan grainstone” (MS lines 264–265).',
      sources: ['kroger2017'],
    },
    where: {
      text: 'Its point is Rummu quarry, at “59°13′44″N, 24°14′09″E” as [Kröger et al. 2017](kroger2017) give it (MS line 84); its other site, Vasalemma quarry, is at “59°14′07″N, 24°19′42″E” (MS line 85).',
      sources: ['kroger2017'],
    },
  },
  {
    id: 'hogklint-patch-reefs',
    name: 'The Högklint patch reefs of Gotland',
    builders: 'sponges',
    built: {
      text: 'Stromatoporoid sponges and tabulate corals together: “The patch reefs are primarily composed of stromatoporoids and tabulates, with abundant calcareous red algae and cyanobacteria, especially in their upper parts” ([Watts & Riding 2000](wattsRiding2000), p. 984). They grew in four stages: “(1) Axelsro-type patch reefs …; (2) halysitid tabulates capped by laminar stromatoporoids; (3) domical and bulbous stromatoporoids and red algae; (4) cyanobacterial–algal reef crest” (p. 979). The halysitid tabulates were co-builders: their communities “dominate the Högklint bioherm phase, but also provided a substrate for laminar stromatoporoids” (p. 982). Coloured here by the stromatoporoids, named first.',
      sources: ['wattsRiding2000'],
    },
    when: {
      text: '“The Mid-Silurian (early Wenlock, Sheinwoodian) Högklint Limestone Formation”, its reefs “early Silurian (430 Ma) patch reefs” ([Watts & Riding 2000](wattsRiding2000), p. 980): the authors call the same reefs Mid- and early Silurian. 430 Ma here, as they give it.',
      sources: ['wattsRiding2000'],
    },
    what: {
      text: '“Patch reefs up to 35 m thick and generally 100–150 m wide, separated by bedded inter-reef sediment”, “commonly 150–350 m” apart ([Watts & Riding 2000](wattsRiding2000), p. 979); “More than 500 reefs may be exposed”, with “a thumb-tack appearance” (p. 984). They began “in relatively deep water” as “Axelsro bioherms on crinoid gravel lenses and sheets … at a depth of approximately 30 m+” (p. 985), on a ramp, not a shelf edge: “A ramp setting is indicated” (p. 981). They “were capable of developing relief and rigidity comparable with some modern scleractinian coral patch reefs”, their primary relief “locally at least 15 m” (p. 980), and blocks broken from them “are commonly 2–3 m in size but reach up to 15 m” (p. 985).',
      sources: ['wattsRiding2000'],
    },
    where: pbdb(
      'collection 169877, Irevik, one of the paper’s figured reefs; the paper gives no coordinates',
    ),
  },
  {
    id: 'canning-reef-complex',
    name: 'The Canning Basin’s Devonian reef belt',
    builders: 'sponges',
    built: {
      text: 'Stromatoporoid sponges with corals and cyanobacteria, then microbes alone. The accepted outcrop model, as [Kennard et al. 1992](kennard1992) report it, has “a Givetian-Frasnian Pillara cycle characterized by stromatoporoid-coral-cyanobacterial reefs, vertical platform growth, and widespread platform drowning and backstepping, and a Famennian Nullara cycle characterized by cyanobacterial reefs and strongly advancing platforms” (p. 1135). Coloured here by the Frasnian reefs’ stromatoporoids; after the Frasnian–Famennian boundary the same belt was built by microbes.',
      sources: ['kennard1992'],
    },
    when: {
      text: `The Pillara cycle, Givetian to Frasnian, then the Famennian Nullara cycle ([Kennard et al. 1992](kennard1992), p. 1135), with no age in years. ${stageAge(377.23, 'Frasnian', '382.31–372.15 Ma')}`,
      sources: ['kennard1992', 'ics'],
    },
    what: {
      text: '“The Devonian reef complex crops out as an exhumed linear belt ~350 km long at the northern margin of the Canning Basin, fringing the Proterozoic Kimberley block …, and forms one of the best-exposed Paleozoic reef belts in the world. The reef complex extends into the subsurface across parts of the Lennard Shelf and forms an outer “barrier” reef trend at the northern margin of the Fitzroy Trough” ([Kennard et al. 1992](kennard1992), p. 1135). The Frasnian platforms grew upward, with “maximum 0.5-km progradation”; the Famennian ones advanced, “typically 2–5 km” (pp. 1136–1137).',
      sources: ['kennard1992'],
    },
    argued: {
      text: 'What happened at the Frasnian–Famennian boundary. In the earlier outcrop model, as [Kennard et al. 1992](kennard1992) report it, “the Pillara-Nullara cycles are separated by a brief regression at the Frasnian-Famennian boundary” (p. 1135). Their own sequence model, “significantly different from the outcrop model” (p. 1136), reads a longer break: the cycles are “separated by a major relative sealevel fall”, and “The basinward shift of coastal onlap implies prolonged subaerial exposure of the Pillara cycle prior to marine flooding associated with Famennian sequence 1” (p. 1136). Why the reefs’ builders changed there is a crisis of its own, the Late Devonian’s, in the figure’s notes.',
      sources: ['kennard1992'],
    },
    unread: {
      text: 'The outcrop model itself, by Playford and colleagues, and Playford’s paper in the AAPG Bulletin naming the belt a Devonian “Great Barrier Reef”, were not read, so are not quoted.',
      sources: ['kennard1992'],
    },
    where: pbdb(
      'collection 83974, the back reef at Windjana Gorge, in the exposed belt; the paper gives no coordinates',
    ),
  },
] as const satisfies readonly ReefFind[];
