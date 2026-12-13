/**
 * What the road to mammals shows both ways (#1759): when warm blood began, by four kinds of
 * evidence; hair and whiskers; whether the free middle ear evolved many times or twice;
 * Juramaia's age; why Lystrosaurus came through the end-Permian; where the boundary lies in the
 * Karoo; whether gorgonopsians crossed between Russia and Africa; Tetraceratops as a therapsid;
 * Cotylorhynchus in water or on land; Brasilodon and Brasilitherium, one species or two;
 * Euchambersia's venom; and Hadrocodium's ear, read again by its own authors. Preprints are quoted
 * as preprints; papers that could not be read are named, never quoted. Each claim's words checked
 * against its papers a second time.
 *
 * Pure.
 */

import type { Claim } from './finds';

export interface Dispute {
  readonly id:
    | 'warm-blood'
    | 'hair'
    | 'free-ear'
    | 'juramaia'
    | 'lystrosaurus'
    | 'karoo-boundary'
    | 'gorgonopsians'
    | 'tetraceratops'
    | 'cotylorhynchus'
    | 'brasilodon'
    | 'euchambersia'
    | 'hadrocodium';
  readonly title: string;
  readonly claims: readonly Claim[];
}

export const DISPUTES: readonly Dispute[] = [
  {
    id: 'warm-blood',
    title: 'When warm blood began, by four kinds of evidence',
    claims: [
      {
        text: 'Bone’s oxygen isotopes, the late Permian, twice: “It is proposed that cynodonts and dicynodonts independently acquired constant elevated thermometabolism, respectively within the Eucynodontia and Lystrosauridae + Kannemeyeriiformes clades. We conclude that mammalian endothermy originated in the Epicynodontia during the middle-late Permian” ([Rey et al. 2017](rey2017), p. 1), with a hedge: “Assuming that analysed samples have preserved their original isotope composition of phosphate, all the Permian therapsids analysed appear to have ectotherm-like thermoregulation” (p. 10).',
        sources: ['rey2017'],
      },
      {
        text: 'The inner ear’s canals, the Late Triassic: “This inner ear morphotype evolved abruptly ~233 million years ago, during the Late Triassic, in Mammaliamorpha. Our conclusion differs from previous suggestions … and we interpret most stem-mammals as ectotherms”, and “Our analysis confidently rejects the acquisition of endothermy among these more basal synapsids” ([Araújo et al. 2021, a preprint](araujo2021), Page 3/24, Page 6/24). Quoted from the preprint: it was published as [Araújo et al. 2022](araujo2022), with an author correction, and that version was not read.',
        sources: ['araujo2021', 'araujo2022'],
      },
      {
        text: 'Teeth’s lifespans and blood flow, not even the first mammaliaforms: Morganucodon and Kuehneotherium “likely had reptilian-level basal metabolic rates … Stem mammals lacked the elevated endothermic metabolism of living mammals, highlighting the mosaic nature of mammalian physiological evolution”, and “maximum metabolic rates increased evolutionarily before basal metabolic rates” ([Newham et al. 2020](newham2020), p. 1).',
        sources: ['newham2020'],
      },
      {
        text: 'Fast-growing bone, already in pelycosaurs: Ophiacodon’s puts “the evolutionary origins of modern mammalian enodthermy [sic] and high skeletal growth rates back approximately 20 M.Y.” ([Shelton 2015](shelton2015), p. 148); but such bone “also occurs in a few ectotherms … showing that FLB is mostly correlated with high growth rates, which does not always correlate to high metabolic rates” ([Rey et al. 2017](rey2017), p. 3). And a gene: one mutation “might have been the root source of some of the most prominent characters defining mammals, such as hair coverage, lactation, lateral cerebellar expansion and endothermy” ([Benoit et al. 2016](benoit2016), p. 7). Antarctic tusks read for torpor point the same way: “dicynodonts like Lystrosaurus were likely endothermic” ([Whitney & Sidor 2020](whitneySidor2020), p. 3).',
        sources: ['shelton2015', 'rey2017', 'benoit2016', 'whitneySidor2020'],
      },
      {
        text: 'How all can be right: each measures a different part of warm blood, so the answers run from the Permian to the Jurassic; in one word, “mosaic” ([Newham et al. 2020](newham2020), p. 1).',
        sources: ['newham2020'],
      },
    ],
  },
  {
    id: 'hair',
    title: 'When hair began: whiskers, fur and scales',
    claims: [
      {
        text: 'Whiskers by about 240 million years ago, from a nerve canal: “the presence of a short, unbranched infraorbital canal, similar in every way to the one providing passage to the ION for the vibrissae in therian mammals, strongly supports the existence of a flexible and sensitive face bearing tactile hairs in NMPZ …, some 240 mya” ([Benoit et al. 2016](benoit2016), p. 5).',
        sources: ['benoit2016'],
      },
      {
        text: 'Not from the pits in older snouts: “because similar foramina are present in a number of lizards, snakes, and archosaurs …, the only argument that remains in favour of the presence of maxillary vibrissae in NMT is their apparent close relationship to mammaliaforms” ([Benoit et al. 2016](benoit2016), p. 5).',
        sources: ['benoit2016'],
      },
      {
        text: 'Fur perhaps older still, from droppings: “Hair-like structures discovered inside coprolites dating from the Late Permian suggest that fur coverage might have existed as early as 252 to 254 mya, provided that these structures are not artifacts, remains of plants, worms or fungal material” ([Benoit et al. 2016](benoit2016), p. 1); the coprolite paper itself could not be read. Yet “the oldest known fossilized hairs date to the Late Jurassic” (p. 1).',
        sources: ['benoit2016'],
      },
      {
        text: 'Scales first, if varanopids are synapsids: “Varanopids also provide abundant evidence that scales were the ancestral integument of synapsids before hair evolved” ([Benoit et al. 2021](benoit2021Varanopid), p. 389).',
        sources: ['benoit2021Varanopid'],
      },
    ],
  },
  {
    id: 'free-ear',
    title: 'Did the free middle ear evolve many times, or twice?',
    claims: [
      {
        text: 'Many times, with reversals: “it is abundantly clear that there have been multiple acquisitions of DMME, coupled with at least two reversals from DMME” ([Luo 2011](luo2011), p. 369); “the detachment of the middle ear from the mandible occurs repeatedly and should be interpreted as a frequent homoplasy within crown mammals” (p. 373).',
        sources: ['luo2011'],
      },
      {
        text: 'Twice, without reversals: “Our results support a simple, biologically plausible scenario without reversals. The middle ear bones detach from the postdentary trough only twice among mammals, once each in the ancestors of therians and monotremes. Disappearance of Meckel’s cartilage occurred independently in numerous lineages from the Late Jurassic to the Late Cretaceous” ([Ramírez-Chaves et al. 2016](ramirezChaves2016), p. 1), against parsimony counts that “imply up to seven independent postdentary trough losses or even reversals, which is unexpected given the complexity of these transformations” (p. 1).',
        sources: ['ramirezChaves2016'],
      },
      {
        text: 'More than once, by the fossils and by embryos: “The detached middle ear evolved separately in monotremes, multituberculates, and crown therians” ([Luo et al. 2022](luo2022), p. 111); and between marsupials and placentals, “the apoptosis that we observe during opossum MC breakdown does not seemingly occur in mouse, consistent with homoplastic DMME evolution in the marsupial and placental lineages” ([Urban et al. 2017](urban2017), p. 1). Even the ear’s joints: “The saddle-shaped and abutting malleus-incus complexes in therians and monotremes, respectively, could have evolved from the braced hinge joint independently” ([Mao et al. 2021](mao2021), p. 1).',
        sources: ['luo2022', 'urban2017', 'mao2021'],
      },
      {
        text: 'A reading now superseded: one hypothesis in [Luo (2011)](luo2011), that “full separation was already accomplished in the common ancestors of Hadrocodium and extant Mammalia” (p. 369), rested on Hadrocodium’s free ear, which its authors withdrew in 2022 ([Luo et al. 2022](luo2022), p. 95).',
        sources: ['luo2011', 'luo2022'],
      },
    ],
  },
  {
    id: 'juramaia',
    title: 'Juramaia’s age: the oldest placental-line mammal, or younger?',
    claims: [
      {
        text: 'Jurassic: “the eutherian Juramaia sinensis from the Middle–Late Jurassic (164–159 Ma) Linglongta Biota”, though it “closely resembles eutherians from the much younger (ca 126 Ma) Jehol Biota” ([King & Beck 2020](kingBeck2020), p. 2).',
        sources: ['kingBeck2020'],
      },
      {
        text: 'Its form says Early Cretaceous: “The mean estimated age for Juramaia was 123.5 Ma … The 95% highest posterior density (HPD) interval was 106.3–137.6 Ma, entirely within the Early Cretaceous” ([King & Beck 2020](kingBeck2020), p. 4).',
        sources: ['kingBeck2020'],
      },
      {
        text: 'They do not redate the fossil: “this method failed to accurately identify Juramaia as Middle–Late Jurassic in age, confirming that this taxon is characterised by a morphology that is unusually derived given its age”, and “Juramaia has also been considered to be a stem therian by some authors, a phylogenetic position that would be more consistent with its age” ([King & Beck 2020](kingBeck2020), p. 6). Its description, [Luo et al. 2011](doi:10.1038/nature10291), could not be read, so Juramaia is not a find here.',
        sources: ['kingBeck2020'],
      },
    ],
  },
  {
    id: 'lystrosaurus',
    title: 'Why Lystrosaurus came through the end-Permian',
    claims: [
      {
        text: 'Breeding young: “an earlier onset of reproduction leading to shortened generation times could explain the persistence of therapsids in the unpredictable, resource-limited Early Triassic environments, and help explain observed body size distributions of some disaster taxa (e.g., Lystrosaurus)” ([Botha-Brink et al. 2016](bothaBrink2016), p. 1).',
        sources: ['bothaBrink2016'],
      },
      {
        text: 'Dying young, not shrinking: “the previously described Lilliput effect … may be a product of high juvenile excess mortality in the Triassic rather than a strict ‘dwarfing’ of Lystrosaurus species” ([Botha 2020](botha2020), p. 1); and smaller eutheriodont bodies “underscored largely by Brownian processes and constructive selectivity” ([Huttenlocker 2014](huttenlocker2014), p. 1).',
        sources: ['botha2020', 'huttenlocker2014'],
      },
      {
        text: 'Torpor: Antarctic tusks “demonstrate unexpected physiological flexibility in Lystrosaurus that may have contributed its survivorship through the Permo-Triassic mass extinction” ([Whitney & Sidor 2020](whitneySidor2020), p. 1).',
        sources: ['whitneySidor2020'],
      },
      {
        text: 'In water or on land: “an alternative hypothesis for its survivorship suggesting that Triassic Lystrosaurus was semi-aquatic. This has been a persistent hypothesis since Broom first proposed it in 1902” ([Botha 2020](botha2020), p. 5), against “the similar morphology and bone microanatomy to several other large terrestrial Permo-Triassic dicynodonts supports a fully terrestrial mode of life” (p. 1).',
        sources: ['botha2020'],
      },
      {
        text: 'Already booming: “Lystrosaurus comprised 54% of all specimens by the onset of mass extinction and 70% in the extinction aftermath” ([Viglietti et al. 2021](viglietti2021), Abstract). And big eggs, perhaps: “Larger eggs and precociality would have been advantageous in the post-EPME environment” ([Benoit et al. 2026](benoit2026), p. 9).',
        sources: ['viglietti2021', 'benoit2026'],
      },
      {
        text: 'Not alone, and not only synapsids: “Other large non-therapsid taxa are known from the same geologic horizons, including the predatory archosauromorph Proterosuchus” ([Botha-Brink et al. 2016](bothaBrink2016), p. 4); “Some groups (temnospondyl amphibians; therocephalian synapsids; procolophonid parareptiles) passed through the PTME at low diversity and expanded in the Triassic” ([Ruta et al. 2013](ruta2013), p. 1). The reptiles’ side could not be read, so the story does not say who won.',
        sources: ['bothaBrink2016', 'ruta2013'],
      },
    ],
  },
  {
    id: 'karoo-boundary',
    title: 'Where the end-Permian lies in the Karoo',
    claims: [
      {
        text: 'Before the sea’s extinction: “the lower exposures of the Lystrosaurus AZ are of latest Permian age and that the purported turnover in the basin preceded the end-Permian marine event by over 300 ka, thus refuting the previously used stratigraphic marker for terrestrial end-Permian extinction” ([Gastaldo et al. 2020](gastaldo2020), Abstract).',
        sources: ['gastaldo2020'],
      },
      {
        text: 'Not so, or not yet: “it may be as young as 251.7 ± 0.3 Ma based on the identification of even younger detrital zircon populations below this interval”, and the boundary is placed by “the ‘traditional’ placement” ([Botha 2020](botha2020), p. 3); and a long extinction on land, “a protracted (∼1 Ma) extinction … closer in time, but not coeval with, the more rapid marine event” ([Viglietti et al. 2021](viglietti2021), Significance).',
        sources: ['botha2020', 'viglietti2021'],
      },
    ],
  },
  {
    id: 'gorgonopsians',
    title: 'Did gorgonopsians cross between Russia and Africa?',
    claims: [
      {
        text: 'Kept apart: “Endemism in gorgonopsians was previously unsuspected, and is surprising considering the many Russo-African sister-taxon relationships in other therapsid groups”; “no described gorgonopsian specimens exhibiting the features of the ‘African clade’ have been found in Russia, and vice versa” ([Kammerer & Masyutin 2018](kammererMasyutin2018), p. 25).',
        sources: ['kammererMasyutin2018'],
      },
      {
        text: 'Crossed, at the end: a skull from Mozambique “is phylogenetically recovered close to Inostrancevia africana within the ‘Russian clade gorgonopsians’” ([Macungo et al. 2025](macungo2025), p. 1), which sums up a paper that could not be read here as having “proposed a replacement of large-bodied rubidgeines by immigrant inostranceviines at the onset of the end-Permian mass extinction” (p. 17).',
        sources: ['macungo2025'],
      },
    ],
  },
  {
    id: 'tetraceratops',
    title: 'Was Tetraceratops a therapsid?',
    claims: [
      {
        text: 'Yes, the first: “Our study examines the arguments proposed to refute therapsid affinities, and concludes that Tetraceratops indeed is the sister-group of all other known therapsids”; “The recent suggestion of a Laurasian origin of therapsids appears poorly supported” ([Amson & Laurin 2011](amsonLaurin2011), p. 301).',
        sources: ['amsonLaurin2011'],
      },
      {
        text: 'No: “A thorough re-evaluation of the holotypic skull reveals that previously-proposed therapsid traits cannot be supported, including a rejection of the presence of a supposed adductor shelf in the temporal fenestra … Tetraceratops represents a haptodontine-grade or (less likely) sphenacodontid ‘pelycosaur’” ([Spindler 2020](spindler2020), p. 1), the earlier analysis, it notes, having left out such animals: it “did not include additional ‘haptodontine’ taxa” (p. 8). Both read the same crushed skull.',
        sources: ['spindler2020'],
      },
    ],
  },
  {
    id: 'cotylorhynchus',
    title: 'Cotylorhynchus: in water or on land?',
    claims: [
      {
        text: 'In water, by a manuscript read in a thesis: “While caseids generally are regarded to have been terrestrial grazers, we present evidence that clearly favours a predominantly aquatic biology”; “only 32% of the entire cross-sectional area of the adult humerus actually is made up of bony tissue”; and “Cotylorhynchus would not have been able to reach the ground with its mouth” ([Shelton 2015](shelton2015), pp. 153, 156, 154). A younger French caseid: “The new osteohistological data support the previous hypothesis of a semi-aquatic lifestyle in at least a variety of large caseids” ([Werneburg et al. 2022](werneburg2022), p. 25).',
        sources: ['shelton2015', 'werneburg2022'],
      },
      {
        text: 'On land: “The recent hypothesis that Cotylorhynchus romeri was primarily aquatic was proposed on a paleobiological basis that ignored paleontological and taphonomic evidence from the Hennessey Formation” ([Reisz et al. 2022](reisz2022), p. 1); “we find it remarkable that the gross anatomy of the entire skeleton of Cotylorhynchus romeri exhibits not a single unequivocal adaptation to an aquatic lifestyle” (p. 18), its skeletons found “dorsal up with their limbs spread outwards as though the animals ‘were bogged down and entombed in swamps’” (p. 18). The French caseid’s paper notes it too: “Recent morphometric analyses support a terrestrial lifestyle for Cotylorhynchus” ([Werneburg et al. 2022](werneburg2022), p. 25).',
        sources: ['reisz2022', 'werneburg2022'],
      },
    ],
  },
  {
    id: 'brasilodon',
    title: 'Brasilodon and Brasilitherium: one species or two?',
    claims: [
      {
        text: 'Two: “The newly available materials confirms the validity of both taxa, showing significant differences in the lower dentition, in the degree of fusion of the skull roof bones, and in some basicranial features” ([Bonaparte et al. 2005](bonaparte2005), p. 26); a later paper follows those who “consider Brasilodon and Brasilitherium different from each other and, therefore, as valid taxa” ([Soares et al. 2011](soares2011), p. 330).',
        sources: ['bonaparte2005', 'soares2011'],
      },
      {
        text: 'One: “We concur with … and consider this species a synonym of Brasilitherium riograndensis” ([Cabreira et al. 2022](cabreira2022), Introduction), though the same paper names the animal Brasilodon throughout, so which name it keeps is unclear in its words. This story keeps Brasilodon, the name its card’s paper uses.',
        sources: ['cabreira2022'],
      },
    ],
  },
  {
    id: 'euchambersia',
    title: 'Was Euchambersia venomous?',
    claims: [
      {
        text: 'Yes, probably: “Euchambersia manifests evidence of all characteristics of venomous animals: a venom gland (in the maxillary fossa), a mechanism to deliver the venom … and an apparatus with which to inflict a wound” ([Benoit et al. 2017](benoit2017), p. 1); it “supports the venomous Euchambersia hypothesis, though it does not definitively prove it” (p. 16).',
        sources: ['benoit2017'],
      },
      {
        text: 'Perhaps not: “a ganglion could possibly have been present in the maxillary fossa instead of a venom gland” ([Benoit et al. 2017](benoit2017), p. 1); the ridged teeth “only supports, but does not indicate without doubt that Euchambersia was venomous” (p. 16); and an older drawing’s groove in the canine is gone, an earlier author having “erroneously figured a deep groove … no such groove is present on the canine” (p. 13).',
        sources: ['benoit2017'],
      },
    ],
  },
  {
    id: 'hadrocodium',
    title: 'Hadrocodium’s ear, read again by its own authors',
    claims: [
      {
        text: 'The old reading, now superseded: “The Early Jurassic mammaliaform Hadrocodium is the earliest form in which both the postdentary trough and Meckel’s groove for holding the middle ear are completely lost. Likely, its middle ear bones were already separated from the mandible” ([Luo 2011](luo2011), p. 363), after its 2001 description.',
        sources: ['luo2011'],
      },
      {
        text: 'The new: “Thus, Hadrocodium is similar to other mammaliaforms in retaining a mandibular middle ear, contrary to our earlier interpretation” ([Luo et al. 2022](luo2022), p. 95), “This helps to correct some inaccurate interpretations of ours on the mandibular structure and the middle ear” (p. 96). So the story puts it at the mammal joint, its ear still on the jaw.',
        sources: ['luo2022'],
      },
    ],
  },
];
