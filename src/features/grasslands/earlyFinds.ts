/**
 * The grasslands' first finds (#1781), from the Early Cretaceous to the early Miocene: grass on a
 * dinosaur's teeth in China and in titanosaur dung in India; Patagonia's soils, read as grassy
 * savanna and as forest; Gran Barranca's and Tinguiririca's high-crowned teeth without grass;
 * Oregon's grassland soils, read earlier than the phytoliths; Nebraska's bamboos and cool-season
 * grasses; Patagonia's pollen; and Moroto's patches of C4 grass. The first part of `GRASS_FINDS`:
 * see `finds.ts`. Pure.
 */

import type { GrassFind } from './finds';
import { pbdb } from './places';

export const EARLY_FINDS = [
  {
    id: 'mazongshan-equijubus-grass',
    name: 'Grass on a dinosaur’s teeth, Mazongshan',
    evidence: 'phytoliths',
    measured: 'grass skin and silica bodies taken from a crust on two teeth',
    region: 'east-asia',
    disputed: true,
    vegetation: {
      text: 'Grass present, as food, in a place that was not grassy: “The existence of grass epidermis and phytoliths in the special structure along the dentition of Equijubus strongly indicates basal grasses were in its diet” ([Wu, You & Li 2018](wu2018), p. 725), while “Palynological analysis at the same geological level close to the Equijubus quarry indicates angiosperms composed 4% of the palynoflora” (pp. 725–726).',
      sources: ['wu2018'],
    },
    when: {
      text: '“late Early Cretaceous (Albian, 113–101 Ma)” ([Wu, You & Li 2018](wu2018), p. 721); the Paleobiology Database narrows the type locality to the Early Albian, 113.2–110.1 Ma. 107 Ma here, the middle of the paper’s range.',
      sources: ['wu2018', 'pbdb'],
    },
    what: {
      text: 'From Equijubus normani, an early relative of the duck-billed dinosaurs. “Two pieces of silicified epidermis were extracted from the special structure. One piece preserves four rows of epidermal cells”; “Three isolated slightly bilobate phytoliths … Another 10 variously shaped isolated phytoliths were also extracted” ([Wu, You & Li 2018](wu2018), p. 722), from “two maxillary teeth” (p. 726). Why grass: “The long–short dimorphic epidermal patterning is a unique feature shared by Poaceae and its close relative Joinvilleaceae … their formation is considered as a synapomorphy of Poaceae” (p. 724). The authors claim “the earliest known grass fossils” (p. 721).',
      sources: ['wu2018'],
    },
    argued: {
      text: 'What the crust is, no one knows: “no dental calculus has been reported in dinosaurs or even fossil reptiles to our knowledge, and the exact nature of the special structure needs to be investigated further. Nevertheless, microfossils extracted from this special structure were probably obtained during the life of the animal” ([Wu, You & Li 2018](wu2018), pp. 723–724). Pittman and colleagues call it cementum: on another hadrosauroid it “is labeled as a cementum ‘jacket’ that wraps the base of the tooth crown” (p. 723), and their photograph of Equijubus on Wikimedia Commons is described as showing “A cementum ‘jacket’ tooth morphology” on it too; [Wu, You & Li](wu2018) answer that “in hadrosauroids, cementum never covers the enamel” (p. 722). Later dating papers use the find: old grass fossils “suggest a crown age of at least 100 Ma” ([Schubert et al. 2018](schubert2018), a preprint, MS p. 4), and [Gallaher et al.](gallaher2022) take grass as “already established in South Asia in the Early Cretaceous” (p. 530), though they call the dinosaur a titanosaur and their own model cannot place grass there so early. One animal, two teeth; no rebuttal was found. Dashed.',
      sources: ['wu2018', 'wikimediaCommons', 'schubert2018', 'gallaher2022'],
    },
    where: pbdb(
      'collection 45413, “Equijubus type, Mazongshan”, which holds Equijubus normani; the paper prints no coordinates',
    ),
  },
  {
    id: 'lameta-coprolite-grass',
    name: 'Grass in titanosaur dung, Lameta Formation',
    evidence: 'phytoliths',
    measured:
      'grass leaf cuticle with silica bodies, from inside dinosaur dung; grass pollen in the same sections',
    region: 'south-asia',
    vegetation: {
      text: 'Grass present, already split into today’s lineages; nothing shows open grassland, and C3 or C4 cannot be told. “Previously described cuticles with silica bodies (phytoliths) from the Late Cretaceous period (67–65 Ma) of India indicate that, by the latest Cretaceous, the grass family (Poaceae) consisted of members of the modern subclades PACMAD … and BEP” ([Prasad et al. 2011](prasad2011), p. 1); the new fossils “can be assigned to the rice tribe, Oryzeae” (p. 1).',
      sources: ['prasad2011'],
    },
    when: {
      text: 'Dung “recovered from the Maastrichtian (67–65 Ma) Lameta Formation, which consists of alluvial to limnic sediments associated with the Deccan Volcanics” ([Prasad et al. 2011](prasad2011), p. 2). 66 Ma here, the middle of that range.',
      sources: ['prasad2011'],
    },
    what: {
      text: '“Coprolites from Red clays, Lameta Formation; Pisdura East and Pisdura South”, “titanosaurid sauropod coprolites” ([Prasad et al. 2011](prasad2011), p. 2): “~2 g of material was taken from the inside of the coprolites” (p. 7). The rice-tribe grass Changii indicum is named on “One piece of cuticle, BSIP 13160 (Q-14-3)”, with four other pieces, and a second kind, Tateokai deccana, beside it (p. 2). The same sections “yielded grass pollen and additional leaf cuticle with embedded grass silica short cell (GSSC) phytoliths” (p. 2). The team’s first description of these grasses could not be read; this later paper stands in for it.',
      sources: ['prasad2011'],
    },
    argued: {
      text: 'Grass, yes; rice relatives, argued. With the fossils in the rice tribe, grasses would be “107 Ma (new fossils excluded) to 129 Ma (preferred placement of fossils), compared with published ages of ~70–95 Ma” ([Prasad et al. 2011](prasad2011), pp. 6–7), though “the reconstruction yields relatively low support” (p. 6). Against: “The 67 Ma phytolith fossils have multiple traits that are found in Oryzeae or Ehrhartoideae …, but these also occur in some Bambusoideae and PACMAD species … Whether these traits evolved only once is unknown”, so “their placement should be considered as hypothetical” ([Christin et al. 2014](christin2014), p. 162). A later study reads the 2005 fossils as showing “diagnostic features of subfamily Oryzoideae” ([Schubert et al. 2018](schubert2018), a preprint, MS p. 4).',
      sources: ['prasad2011', 'christin2014', 'schubert2018'],
    },
    unread: {
      text: 'The first description ([Prasad et al. 2005](doi:10.1126/science.1118806)), so its claim that titanosaurs grazed is not quoted from it; [Prasad et al. 2011](prasad2011) stands in.',
      sources: ['prasad2011'],
    },
    where: pbdb(
      'collection 26370, “Pisdura Hill (claystone)”, in the Lameta Formation; the paper maps its sites but prints no coordinates',
    ),
  },
  {
    id: 'canadon-vaca-eocene-savanna',
    name: 'Cañadón Vaca: grassy savanna 45 million years ago?',
    evidence: 'soils',
    measured:
      'fossil soils and dung beetles’ brood balls; grass phytoliths in them reported from other studies',
    region: 'south-america',
    disputed: true,
    vegetation: {
      text: 'Grassy savanna, as its authors read it: “the lower Sarmiento Formation records the initial expansion of open herbaceous communities and the appearance of grassy habitats during the greenhouse to icehouse transition in the Middle Eocene” ([Bellosi & Krause 2014](bellosiKrause2014), p. 29); the phytoliths “represent subtropical savannas with grasses and variable number of palms and other trees” (p. 29), and “A megathermic regime is suggested by high proportion of panicoids (C4) grasses” (p. 41).',
      sources: ['bellosiKrause2014'],
    },
    when: {
      text: '“Paleosols of the Cañadón Vaca (~45-42 Ma) and Gran Barranca (42-38.5 Ma) members (Sarmiento Formation)” ([Bellosi & Krause 2014](bellosiKrause2014), p. 29). 43.5 Ma here, the middle of the Cañadón Vaca member’s range.',
      sources: ['bellosiKrause2014'],
    },
    what: {
      text: 'Fossil soils, logged and studied in thin section: “five ‘type profiles’ of palaeosols were defined” ([Bellosi & Krause 2014](bellosiKrause2014), p. 31). The phytolith counts are other studies’, as this paper reports them: “Most of phytoliths came from grasses (pooid, panicoid, danthonioid and chloridoid graminae) and palms … grass phytoliths are dominant in the middle and upper parts” (p. 41), from a 2010 study by Zucol and colleagues, and another “reported 52-31% of grass phytoliths in the same paleosols” (p. 41).',
      sources: ['bellosiKrause2014'],
    },
    argued: {
      text: 'The same rocks, read otherwise. [Strömberg et al.](stromberg2013), with their own samples here: “Grass short-cell phytoliths occur only sparsely in middle Eocene samples from near the base of the Sarmiento Formation (~42 Myr ago) and in nearby Vacan-aged deposits (~43 Myr ago; Fig. 1), indicating that grasses formed a minor part of vegetation at this time” ([Strömberg et al. 2013](stromberg2013), p. 2), and the brood balls do not prove grass: “Several phytolith assemblages described herein come from horizons with dense concentrations of brood balls yet contain very little grass” (p. 5). [Bellosi & Krause](bellosiKrause2014) point to the “abundance and diversity of dung beetle brood balls” and the “high content of grass phytoliths added as dung fibers in beetle balls” (p. 43), and answer the scarce pollen: “Grass pollen scarcity would be related to its rapid degradation and reduced preservation capability in dry or well-drained soils” (p. 43). Neither is settled; their 2021 rebuttal, with colleagues, could not be read. Dashed.',
      sources: ['stromberg2013', 'bellosiKrause2014'],
    },
    unread: {
      text: 'The phytolith counts themselves (Zucol and colleagues, 2010 and 2018), and the 2021 rebuttal of Strömberg’s reading by Bellosi and colleagues; they are given only as this paper reports them, or named.',
      sources: ['bellosiKrause2014'],
    },
    where: {
      text: 'Its point is about 45°18′ S, 68°07′ W, read for this site off the star on the paper’s map (Fig. 1, p. 30), so approximate; the Paleobiology Database’s collection 44956, “Cañadón Vaca”, lies within about 10 km.',
      sources: ['bellosiKrause2014', 'pbdb'],
    },
  },
  {
    id: 'gran-barranca-phytoliths',
    name: 'Gran Barranca: high crowns among the trees',
    evidence: 'phytoliths',
    measured:
      'phytolith assemblages through the Sarmiento Formation, beside the crown heights of its herbivores',
    region: 'south-america',
    vegetation: {
      text: 'Forest with little grass until after 18.5 million years ago: “although open-habitat grasses existed in southern South America since the middle Eocene (~40 Myr ago), they were minor floral components in overall forested habitats between 40 and 18 Myr ago” ([Strömberg et al. 2013](stromberg2013), p. 1); “grasses overall were rare, constituting on average only 6% of phytolith assemblages” (p. 3); “the earliest grass-dominated habitats developed sometime after 18.5 Myr ago” (p. 4). A later study of the canopy in the same rocks finds it more open than forest at times, with “sparse grasses (<1 to 15%)”: “a nonanalog palm shrubland with a discontinuous canopy” ([Dunn et al. 2015](dunn2015), p. 260).',
      sources: ['stromberg2013', 'dunn2015'],
    },
    when: {
      text: '“Spanning 42–18.5 Myr ago, the Sarmiento Formation at Gran Barranca arguably holds the most complete and important record of South American faunal change” ([Strömberg et al. 2013](stromberg2013), p. 2). 38 Ma here, the time of the “Precocious hypsodonty in middle Eocene (~38 million years (Myr) ago) faunas from Patagonia” that the record tests (p. 1).',
      sources: ['stromberg2013'],
    },
    what: {
      text: '“We analysed 53 representative phytolith assemblages distributed throughout the Sarmiento Formation; five additional assemblages were analysed along the 7-km outcrop of a single prominent ash bed” ([Strömberg et al. 2013](stromberg2013), p. 2); “over 200 diagnostic phytoliths … were typically counted” (p. 6). Against them, the teeth: “History of tooth crown height/width (HI) for notoungulates shows precocious hypsodonty (>30 Myr ago) in multiple families” (p. 2).',
      sources: ['stromberg2013'],
    },
    argued: {
      text: 'What wore the teeth: “we reject the hypotheses that Earth’s first grass-dominated ecosystems appeared in Patagonia and that the early evolution of hypsodonty in southern South America was driven by the spread of grasslands” ([Strömberg et al. 2013](stromberg2013), p. 4). Their alternative, abrasive volcanic ash, “remains untested” (p. 5). [Dunn et al.](dunn2015) add dust: “ingestion of dust adhering to plants growing on highly erodible surfaces (tephra-rich soils) plausibly drove this pattern of tooth evolution in South America” ([Dunn et al. 2015](dunn2015), p. 261). Others count more grass in the same formation: see Cañadón Vaca.',
      sources: ['stromberg2013', 'dunn2015'],
    },
    where: pbdb(
      'collection 141368, on the southern cliff of Lago Colhué Huapí; the papers give a map only',
    ),
  },
  {
    id: 'tinguiririca-mesowear',
    name: 'Tinguiririca: high crowns that browsed',
    evidence: 'teeth',
    measured:
      'mesowear and crown height of notoungulates’ teeth, with the habitat modelled from body sizes',
    region: 'south-america',
    vegetation: {
      text: 'Open, dry and shrubby, little grass eaten: “the Tinguiririca Fauna’s palaeoenvironment is interpreted as relatively warm (22˚C mean annual temperature), dry (1200 mm yr-1 mean annual precipitation) and open (23% tree cover). The Brazilian Caatinga is the closest modern South American analogue” ([Wilson et al. 2026](wilson2026), PDF p. 1); “If grasses were present, they were evidently not a major food resource of notoungulates during the early Oligocene” (PDF p. 20).',
      sources: ['wilson2026'],
    },
    when: {
      text: '“The Tinguiririca Fauna itself has been dated to ~32–31.5 Ma” ([Wilson et al. 2026](wilson2026), PDF p. 3), early Oligocene. 31.75 Ma here, the middle of that range.',
      sources: ['wilson2026'],
    },
    what: {
      text: '“the earliest mammal fauna dominated by high-crowned (hypsodont) herbivores known globally” ([Wilson et al. 2026](wilson2026), PDF p. 1), “roughly two-thirds of its notoungulates have high-crowned (hypsodont) cheek teeth” (PDF p. 3). Few teeth: “We acknowledge the small sample sizes (n = 1 for most taxa), but all 23 notoungulate specimens examined here (representing 14 taxa) appear to have had a browsing diet” (PDF p. 15). Online first, its pages the PDF’s.',
      sources: ['wilson2026'],
    },
    argued: {
      text: 'Teeth and grass parted: “The driver of increased hypsodonty in these taxa thus may be decoupled from a major expansion of grasslands” ([Wilson et al. 2026](wilson2026), PDF p. 17), “a finding contradicting previous work” (PDF p. 20). Not ash alone either, against [Strömberg et al.](stromberg2013): “volcanism alone cannot account for the prevalence of hypsodonty observed during the early Oligocene in South America” (PDF p. 18); rather dust and loose soil on low plants, “‘dirty browsing’”, or the animals’ ancestry (PDF pp. 18, 20).',
      sources: ['wilson2026', 'stromberg2013'],
    },
    where: pbdb(
      'collection 38072, “Tinguiririca Locality Sets 1 & 2”, near Termas del Flaco; the paper gives a map only',
    ),
  },
  {
    id: 'john-day-bunch-to-sod-grassland',
    name: 'John Day: grassland soils 30 million years ago?',
    evidence: 'soils',
    measured: 'fossil soils, their structure and fine root traces, with trace fossils and mammals',
    region: 'north-america',
    disputed: true,
    vegetation: {
      text: 'Grassland soils long before the phytoliths say: “Root traces in these paleosols include both stout, tapering tubes, like roots of trees, as well as sinuous filamentous tubes, similar to roots of grasses. Paleosol structure is fine subangular blocky, with patchy distribution of grass-like roots, as in wooded grassland and sagebrush steppe with bunch grasses” ([Retallack 2004](retallack2004), p. 203); later, “this early sod formed under short grassland as part of a vegetative mosaic including dry woodlands” (p. 226). C3: “C4 grasses never spread into Oregon” (p. 204).',
      sources: ['retallack2004'],
    },
    when: {
      text: 'Bunch grassland “as old as late Oligocene (earliest Arikareean, 30 Ma)”; sod: “The oldest known paleosols in Oregon with crumb structure and abundant fine fossil root traces characteristic of sod grasslands are dated by mammalian biostratigraphy as Hemingfordian (early Miocene, ca. 19 Ma)” ([Retallack 2004](retallack2004), p. 203). 30 Ma here, the older.',
      sources: ['retallack2004'],
    },
    what: {
      text: 'Measured sections and their rock samples, “curated at John Day Fossil beds national Monument” ([Retallack 2004](retallack2004), p. 207), among them a “crumb ped from type Patu clay loam (JODA8365)” and a “silica-replaced fine root trace” (Fig. 18, p. 224). In the Great Plains the same author reads “dry, bunch grasslands as old as 33 Ma (early Orellan, early Oligocene)” in South Dakota and “sod grasslands as old as 19 Ma” in Nebraska (p. 203), and tall grasslands spreading “at 6–7 Ma into wetter climatic regions” ([Retallack 1997](retallack1997), p. 384).',
      sources: ['retallack2004', 'retallack1997'],
    },
    argued: {
      text: 'Soils against phytoliths and teeth. The phytoliths put grass-dominated land in the Great Plains only “by ~22 Ma (Strömberg, 2004, 2005), and possibly as early as ~26 Ma” ([Jardine et al. 2012](jardine2012), p. 2, reporting studies not read here), with bamboos lingering “to the latest Oligocene in Nebraska” ([Hermans et al. 2026](hermans2026), p. 2679). [Retallack](retallack2004) explains his grasslands by “grass-grazer coevolution” (p. 231), finding “it seems unlikely that climatic drying or seasonality by itself introduced grasslands” (p. 231); [Jardine et al.](jardine2012) find the teeth out of step with the grass and point to “grit and soil that are ingested during feeding” (p. 6). Dashed.',
      sources: ['jardine2012', 'hermans2026', 'retallack2004'],
    },
    where: {
      text: 'Its point is the badlands “1 km west of Longview Ranch airport (N44.663814° E119.66659°)” ([Retallack 2004](retallack2004), Fig. 3, p. 207), the bunch-grassland beds; the first sod soils are at Johnson Creek, “1 km west of Kimberly” (Fig. 8, p. 212). The paper prints east longitudes; Oregon is west, so the point is taken at 119.66659° W. No erratum is known.',
      sources: ['retallack2004'],
    },
  },
  {
    id: 'nebraska-phytoliths-bamboo-to-pooid',
    name: 'Nebraska: bamboos, then cool-season grasses',
    evidence: 'phytoliths',
    measured: 'fossil phytoliths scanned in 3D and sorted by subfamily',
    region: 'north-america',
    vegetation: {
      text: 'Cool-season (C3) grasses with bamboos: “Our results confirm that Pooideae were present in both regions by the Eocene and formed an important component of early grass-dominated vegetation, alongside bamboos, which persisted from the Eocene into the Miocene. Phytoliths assigned to Pooideae tribes Poeae I and II indicate that cool-season grasses contributed to these early habitats” ([Hermans et al. 2026](hermans2026), p. 2684); “Site NE1, from the late Eocene of Nebraska, was dominated by bamboos” (p. 2679). In climates warmer and wetter than today’s, “c. 10–15°C and annual precipitation of c. 75–125 cm”, they ask “why C4 grasses were not (yet) more prominent in these regions” (p. 2684).',
      sources: ['hermans2026'],
    },
    when: {
      text: 'Six Nebraska samples, from the late Eocene, 35.1 Ma, to the early Miocene, 17 Ma, in the paper’s table of sites ([Hermans et al. 2026](hermans2026), Table S2). 23.5 Ma here: two samples at Monroe Creek Canyon, given 23 and 24 Ma, in the same section and zone, taken as one level of about 23–24 million years, not as a sequence.',
      sources: ['hermans2026'],
    },
    what: {
      text: '“A total of 412 fossil phytoliths were imaged from 13 fossil samples” ([Hermans et al. 2026](hermans2026), p. 2679), from Nebraska and Türkiye, the Nebraska samples restudied from earlier work. Most were pooid, “increasing from 73% to 94% of phytoliths” at stricter cut-offs (p. 2679). Fig. 4 also classes one phytolith from each Monroe Creek sample with the Anomochlooideae, one of them only below the level of subfamily. The slides are at the Burke Museum (p. 2672).',
      sources: ['hermans2026'],
    },
    argued: {
      text: 'When the plains grew grassy. The paper sums up earlier work: phytoliths and fossil florets “suggest that the subfamily rose to ecological dominance in the late Oligocene or early Miocene (28–16 Ma)” ([Hermans et al. 2026](hermans2026), p. 2672). It could not confirm that needlegrasses led: “we could not replicate the inference from published work that shows grasses from the tribe Stipeae as being abundant, if not dominant” (p. 2683), and its climates are “provisional estimates” (p. 2684). The fossil soils put grassland earlier (see John Day), the tallest teeth later.',
      sources: ['hermans2026'],
    },
    unread: {
      text: 'The first phytolith studies of these sites ([Strömberg 2005](doi:10.1073/pnas.0505700102), and her papers of 2002 and 2004); this paper restudies their samples.',
      sources: ['hermans2026'],
    },
    where: {
      text: 'Its point is Monroe Creek Canyon, 42.75° N, 103.93° W, the paper’s for its two samples there ([Hermans et al. 2026](hermans2026), Table S2).',
      sources: ['hermans2026'],
    },
  },
  {
    id: 'patagonia-coastal-pollen',
    name: 'Patagonia’s pollen: grass stays rare',
    evidence: 'pollen',
    measured: 'pollen counted in nine shallow-marine sections',
    region: 'south-america',
    vegetation: {
      text: 'Forest, then shrubs, hardly any grass: “humid-demanding forest species (podocarps and southern beeches) dominated the Patagonian landscapes until the mid-late Miocene, and an open-landscape dominated by arid-adapted shrubs (amaranths and Ephedra) became dominant by the late Miocene (10 Ma). We also demonstrate that grasses were uncommon during virtually all Cenozoic times in southern South America” ([Palazzesi & Barreda 2012](palazzesi2012), p. 2); “grasslands were absent in the Patagonia before the Quaternary” (p. 2).',
      sources: ['palazzesi2012'],
    },
    when: {
      text: '“nine well-constrained stratigraphic sections exposed at Chubut and Santa Cruz provinces that span the past 26 Ma”, in two clusters, “26–16 Ma (late Oligocene–mid Miocene)” and “10 Ma–18 Ka (late Miocene–Quaternary)” ([Palazzesi & Barreda 2012](palazzesi2012), p. 2). 21 Ma here, the middle of the older cluster.',
      sources: ['palazzesi2012'],
    },
    what: {
      text: '“We collected and processed 405 samples and performed quantitative and taxonomic palynological analyses on 165 samples from which we selected 70 to better represent the landscape-level vegetation … We counted from 250 to 300 individuals per slide” ([Palazzesi & Barreda 2012](palazzesi2012), p. 5).',
      sources: ['palazzesi2012'],
    },
    argued: {
      text: 'Is rare pollen rare grass? The authors: grass pollen is known “since, at least, the Palaeocene” and “can be unambiguously assigned at the family level”, so its scarcity means scarce grass ([Palazzesi & Barreda 2012](palazzesi2012), p. 3), and of the high-crowned herbivores, “whatever the results of the microwear analysis, these animals could not have been eating grass” (p. 4). [Bellosi & Krause](bellosiKrause2014) answer that “Grass pollen scarcity would be related to its rapid degradation and reduced preservation capability in dry or well-drained soils” (p. 43). And scale: pollen “reflect regional vegetation and are biased toward prolific pollen producers, whereas our phytolith samples represent in situ vegetation” ([Dunn et al. 2015](dunn2015), p. 260).',
      sources: ['palazzesi2012', 'bellosiKrause2014', 'dunn2015'],
    },
    where: pbdb(
      'collection 241015, Cerro Antena near Comodoro Rivadavia, named like one of the nine sections; that it is the section sampled is not confirmed, so the point stands near, for the region',
    ),
  },
  {
    id: 'moroto-early-miocene-c4',
    name: 'Moroto: patches of C4 grass 20 million years ago',
    evidence: 'isotopes',
    measured:
      'carbon in soil organic matter, plant waxes and soil carbonates; phytoliths beside them',
    region: 'africa',
    vegetation: {
      text: 'Patches of C4 grass, dominant in places: “between ~21–17 Ma, C4 grasses were locally abundant” ([Peppe et al. 2023](peppe2023), MS p. 3); “samples at Moroto with high δ13C values in both C35 and C31 n-alkanes unambiguously indicate considerable C4 biomass” (MS p. 5). Open habitats, “only lacking evidence of true grasslands or rainforests” (MS p. 9).',
      sources: ['peppe2023'],
    },
    when: {
      text: 'Nine site complexes in Kenya and Uganda, “~21–17 Ma” for the set ([Peppe et al. 2023](peppe2023), MS p. 3); Moroto’s own age is in a companion paper not read, whose title calls it “a 21 Ma site” (MS p. 12). 19 Ma here, the middle of the set’s range.',
      sources: ['peppe2023'],
    },
    what: {
      text: '“nine Early Miocene mammal site complexes across eastern Africa” ([Peppe et al. 2023](peppe2023), MS p. 3). “Every site that yielded phytoliths provided evidence of grasses … most are dominated by grass phytoliths (up to 91.9% of diagnostic phytolith counts …). As many as 90.8% of grass phytoliths … are diagnostic of PACMADs, and up to 29.0% of grass phytoliths are typical of the strictly-C4 Chloridoideae PACMAD subclade” (MS p. 7). Abundant means “a working definition of ⪆30% C4 biomass” (MS p. 3). Read as the accepted manuscript; its pages are the manuscript’s.',
      sources: ['peppe2023'],
    },
    argued: {
      text: 'Local or regional. “These data push back the oldest evidence of C4 grass-dominated habitats in Africa – and globally – by more than 10 Myr” ([Peppe et al. 2023](peppe2023), MS p. 3). Waxes in sea cores show no regional C4 before about 10 Ma, and the authors put the gap down to scale: their soils “represent local vegetation” (MS p. 5). [Uno et al.](uno2016) discount an earlier Rusinga soil carbonate for its large offset from the soil’s organic carbon ([Uno et al. 2016](uno2016), EE p. 4); the manuscript argues away its own, “Δ13CCO3-OM = 20.0‰ … greater than theoretical expectations (ca. 14-17‰)” (MS p. 6). Its cause: tectonics and volcanoes, not CO2, “as CO2 levels remained relatively high” (MS p. 9).',
      sources: ['peppe2023', 'uno2016'],
    },
    unread: {
      text: 'Moroto’s companion paper (MacLatchy and colleagues, 2023), so Moroto’s own dating is not quoted.',
      sources: ['peppe2023'],
    },
    where: pbdb('collection 21722, “Moroto II”, in Uganda; the paper maps its sites'),
  },
] as const satisfies readonly GrassFind[];
