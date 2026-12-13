/**
 * The dinosaurs' Late Cretaceous finds and the end (#1767): the titanosaurs Patagotitan and
 * Dreadnoughtus and the nesting ground of Auca Mahuevo; Spinosaurus and the argument over the
 * water; Maiasaura's nestlings; Triceratops through the Hell Creek; young Tyrannosaurus; Carnotaurus;
 * the Edmontosaurus "mummy"; the horn 13 cm below the boundary; and Tanis, where fish died in
 * spring, in the hour after the impact, as argued. The third part of `DINOSAUR_FINDS`: see
 * `finds.ts`. Pure.
 */

import type { DinosaurFind } from './finds';
import { pbdb, pbdbAge, stageAge } from './places';

/** The boundary's age, for the finds that lay just below it. */
const AT_THE_BOUNDARY =
  '66 Ma here: the Cretaceous–Paleogene boundary’s age on the ICS chart, 66.0 Ma, which it lay just below; the paper gives no age in years.';

/** The 2021 Tanis paper, named only with its notice; none of its data used. */
const EDITORS_NOTE =
  'since 9 December 2022 its publisher’s page carries an Editor’s Note, “the reliability of data presented in this manuscript is currently in question”; Crossref carries no record of the note, and shows no correction or retraction of either Tanis paper. None of its data is used here.';

export const CRETACEOUS_FINDS = [
  {
    id: 'patagotitan',
    name: 'Patagotitan, a giant among six',
    animal: 'Patagotitan mayorum, a titanosaur',
    lineage: 'sauropodomorphs',
    row: 'sauropodomorphs',
    when: {
      text: '“latest Albian (101.62 ± 0.18 Ma; see electronic supplementary material for a detailed description of U-Pb geochronology)” ([Carballido et al. 2017](carballido2017), §2(d)). 101.62 Ma here, that date.',
      sources: ['carballido2017'],
    },
    what: {
      text: 'The holotype MPEF-PV 3400, “A single individual preserving an anterior and two middle cervical vertebrae, three anterior, two middle and two posterior dorsal vertebrae, six anterior caudal vertebrae, three chevrons, dorsal ribs, both sternal plates, right scapulocoracoid, both pubes and both femora” ([Carballido et al. 2017](carballido2017), §2(b)); “A minimum of six individuals were found in the same quarry, distributed in three distinct but closely spaced horizons, which corresponds to three different burial events”, “young adult individuals (prime-age animals)” (§2(e)).',
      sources: ['carballido2017'],
    },
    size: {
      text: 'Two ways, both given: “Applying the scaling equation for Patagotitan yields an estimated body mass of 69 tonnes (±17 tonnes standard error)”, while volumetric models “resulted in estimates of 45, 51 and 77 tonnes (depending on the amount of soft-tissue reconstructed)” ([Carballido et al. 2017](carballido2017), §5). See the giants’ masses, in the notes.',
      sources: ['carballido2017'],
    },
    argued: {
      text: 'The herd is the authors’ reading: “we interpret this monospecific sauropod association as the first evidence of social behaviour among giant titanosaurs” ([Carballido et al. 2017](carballido2017), §1), with “site fidelity of individuals that died close to water bodies” (§2(e)). No paper answering it was read.',
      sources: ['carballido2017'],
    },
    where: pbdb(
      'collection 187736, “La Flecha ranch”, the type locality; the paper gives no coordinates',
    ),
  },
  {
    id: 'spinosaurus-kem-kem',
    name: 'Spinosaurus: in the water, or at its edge?',
    animal: 'Spinosaurus aegyptiacus, a spinosaurid theropod, its neotype FSAC-KK 11888',
    lineage: 'theropods',
    row: 'theropods',
    standing: 'claim',
    when: {
      text: '“from the middle of the Kem Kem sequence (Fig. 1B), which is likely Cenomanian in age (~97 Mya)” ([Ibrahim et al. 2014](ibrahim2014), MS p. 2). 97 Ma here, the paper’s. The Paleobiology Database gives its collection, 205828, Late Albian–Early Cenomanian, 106.3–93.9 Ma.',
      sources: ['ibrahim2014', 'pbdb'],
    },
    what: {
      text: '“The subadult skeleton, here designated the neotype of Spinosaurus aegyptiacus …, preserves portions of the skull, axial column, pelvic girdle, and limbs”, needed since the first bones, from Egypt, “were destroyed in WWII” ([Ibrahim et al. 2014](ibrahim2014), MS p. 2). Its tail came later, “a nearly complete, partially articulated tail of a subadult individual of Spinosaurus aegyptiacus (FSAC-KK 11888)”: “More than 30 near-sequential caudal vertebrae (located within caudal positions 1–41) of FSAC-KK 11888 are preserved, representing approximately 80% of original tail length” ([Ibrahim et al. 2020](ibrahim2020), MS p. 4).',
      sources: ['ibrahim2014', 'ibrahim2020'],
    },
    size: {
      text: 'Argued. The 2014 digital skeleton “measures over 15 m in length, longer than Tyrannosaurus specimens (~12.5 m)” ([Ibrahim et al. 2014](ibrahim2014), MS p. 3); a later model has it “under 14 m with the axial column in neutral pose” ([Sereno et al. 2022](sereno2022), p. 15).',
      sources: ['ibrahim2014', 'sereno2022'],
    },
    argued: {
      text: 'Was it aquatic? Its describers read “adaptations for a semiaquatic lifestyle” ([Ibrahim et al. 2014](ibrahim2014), MS p. 1) and then “an active, highly specialised aquatic predator” ([Ibrahim et al. 2020](ibrahim2020), MS p. 7); others find “a ‘wading’ model” uncontradicted ([Hone & Holtz 2021](honeHoltz2021), p. 1), or “a semiaquatic bipedal ambush piscivore” ([Sereno et al. 2022](sereno2022), p. 1). See Spinosaurus in the water, in the notes, for each side and who wrote what.',
      sources: ['ibrahim2014', 'ibrahim2020', 'honeHoltz2021', 'sereno2022'],
    },
    where: {
      text: 'Its point is the Paleobiology Database’s collection 205828, “Zrigat”, as a later paper names the neotype’s site ([Sereno et al. 2022](sereno2022), Fig. 7 legend, p. 11); the 2014 paper places it “18 km northeast of Erfoud” ([Ibrahim et al. 2014](ibrahim2014), MS p. 11), the database “18 km east”.',
      sources: ['pbdb', 'sereno2022', 'ibrahim2014'],
    },
  },
  {
    id: 'auca-mahuevo',
    name: 'Auca Mahuevo, a titanosaur nesting ground',
    animal: 'Titanosaur eggs, clutches, nests and embryos',
    lineage: 'sauropodomorphs',
    row: 'sauropodomorphs',
    when: {
      text: `“the paleoenvironment of the Anacleto Formation (early Campanian)” ([García et al. 2015](garcia2015), p. 36). ${pbdbAge(77.9, 'Early–Middle Campanian, 83.6–72.2 Ma,', 22637)}`,
      sources: ['garcia2015', 'pbdb'],
    },
    what: {
      text: 'Found “in 1997” ([García et al. 2015](garcia2015), p. 30), the site where “The hypothesis that sauropods were oviparous was first confirmed by the discovery of hundreds of eggs containing embryos in Auca Mahuevo” (p. 31). Its eggs are “spherical to subspherical … with diameters ranging from 12 to 14 cm” (p. 31), its clutches hold “between 15 and 34 megaloolithid eggs” (p. 35), and “the few undisputable nests are elongate and kidney-shaped, with diameters ranging from 1 to 1.4 m and depths varying from 10 to 18 cm” (p. 36). “there are four egg-bearing horizons … evidence from Auca Mahuevo suggests at least six (not necessarily consecutive) seasons of colonial aggregation for these titanosaur populations”, the embryos’ skulls “proportionally large and short (34.5–39 mm long, and 24–24.5 mm high)” (p. 39).',
      sources: ['garcia2015'],
    },
    argued: {
      text: 'Were the eggs buried? Some data “suggest that the megaloolithid eggs from Auca Mahuevo would have been hardly buried” ([García et al. 2015](garcia2015), p. 33), a view others contest; the review sides with burial: “Here we endorse a burial-strategy” (p. 35). Were the young independent at birth? Some “have hypothesized that titanosaurs were precocial, as are living crocodiles”, while another study “recently presented evidence supporting the opposite view that titanosaurs –at least those from Auca Mahuevo– were altricial” (p. 38).',
      sources: ['garcia2015'],
    },
    notices: {
      text: 'A titanosaur embryo described in 2020 is not part of this find: it is “of unknown provenance within Patagonia. The original egg was illegally exported from this country”, and “all samples from Auca Mahuevo contain higher amounts of several specific oxides than sample MCF-PVPH-874” ([Kundrát et al. 2020](kundrat2020), pp. 2, 4).',
      sources: ['kundrat2020'],
    },
    unread: {
      text: 'The site’s first description ([Chiappe et al. 1998](doi:10.1038/24370)) could not be read; the review, read in full, stands in for it.',
      sources: ['garcia2015'],
    },
    where: pbdb('collection 22637, “Auca Mahuevo, egg-bed 1”; the papers give no coordinates'),
  },
  {
    id: 'maiasaura-nestlings',
    name: 'Maiasaura’s nestlings',
    animal: 'Maiasaura peeblesorum, a hadrosaurid; its perinatal young, YPM-PU 22400',
    lineage: 'ornithischians',
    row: 'ornithischians',
    when: {
      text: `“Campanian (Upper Cretaceous) Two Medicine Formation” ([Prieto-Marquez & Guenther 2018](prietoMarquezGuenther2018), p. 1). ${pbdbAge(77.9, 'Middle Campanian, 83.6–72.2 Ma,', 26775)}`,
      sources: ['prietoMarquezGuenther2018', 'pbdb'],
    },
    what: {
      text: '“over a dozen skeletons referable to the saurolophine hadrosaurid Maiasaura peeblesorum” ([Prieto-Marquez & Guenther 2018](prietoMarquezGuenther2018), p. 1), “collected in 1978 by JR Horner, R Makela and field crew members from Princeton University in 1978 from strata of the Campanian Two Medicine Formation, Willow Creek Anticline, Teton County, Montana” (p. 3), “housed at the YPM under a single catalogue number, YPM-PU 22400, and include: six left and eight right maxillae …, 12 left and 12 right dentaries … 24 femora, 16 tibiae” (pp. 2–3), found close to the nest and to the adult type specimen, YPM-PU 22405 (p. 3).',
      sources: ['prietoMarquezGuenther2018'],
    },
    size: {
      text: 'Their femora 138 mm long on average, of 24, and their tibiae 124 mm, of 16, in the paper’s table ([Prieto-Marquez & Guenther 2018](prietoMarquezGuenther2018), p. 18).',
      sources: ['prietoMarquezGuenther2018'],
    },
    argued: {
      text: 'They were “instrumental in providing evidence of dinosaur reproductive behavior and parental care” ([Prieto-Marquez & Guenther 2018](prietoMarquezGuenther2018), p. 1), as the paper reports, not as it tests.',
      sources: ['prietoMarquezGuenther2018'],
    },
    notices: {
      text: 'The adult type specimen is YPM-PU 22405 in the paper’s text, on pp. 3, 4, 22, 23 and 27, and once “YPM-PU 44505” in its Fig. 1 caption (p. 4), a typo; 22405 is used here ([Prieto-Marquez & Guenther 2018](prietoMarquezGuenther2018)).',
      sources: ['prietoMarquezGuenther2018'],
    },
    unread: {
      text: 'The nest’s first description ([Horner & Makela 1979](doi:10.1038/282296a0)) could not be read; this redescription of the same 1978 specimens, read in full, stands in.',
      sources: ['prietoMarquezGuenther2018'],
    },
    where: pbdb('collection 26775, “Willow Creek Anticline (WCA)”, the strata the paper names'),
  },
  {
    id: 'dreadnoughtus',
    name: 'Dreadnoughtus, and how heavy it was',
    animal: 'Dreadnoughtus schrani, a titanosaur, MPM-PV 1156',
    lineage: 'sauropodomorphs',
    row: 'sauropodomorphs',
    when: {
      text: '“Age. Late Cretaceous, Campanian–Maastrichtian, ~84–66 Ma.” ([Lacovara et al. 2014](lacovara2014), p. 3). 75 Ma here, the middle of that range. The Paleobiology Database gives its collection, 161337, the Campanian, 83.6–72.2 Ma.',
      sources: ['lacovara2014', 'pbdb'],
    },
    what: {
      text: '“Represented by approximately 70% of the postcranial skeleton, plus craniodental remains” ([Lacovara et al. 2014](lacovara2014), p. 1): “approximately 45.3% of the bones expected in a complete titanosaurian skeleton, and … up to 70.4% of the postcranial elements” (p. 6). And “this massive Dreadnoughtus individual was still growing at the time of its death” (p. 6).',
      sources: ['lacovara2014'],
    },
    size: {
      text: 'Two ways, both given. From its limb bones, “The massive 1.60 m left humerus” among them (p. 6), “these values yield an estimated body mass of 59,291 kg”, and “an approximate total body length of 26 m” ([Lacovara et al. 2014](lacovara2014), p. 7). From volumetric models, “total body masses of 22 117, 27 741 and 38 225 kg for the three model iterations”, the first figure “highly implausible” ([Bates et al. 2015](bates2015), pp. 4, 1). See the giants’ masses, in the notes.',
      sources: ['lacovara2014', 'bates2015'],
    },
    argued: {
      text: 'Its place: the analysis “posits Dreadnoughtus as a non-lithostrotian titanosaur more derived than Andesaurus, Epachthosaurus, Argentinosaurus, and lognkosaurians (i.e., Futalognkosaurus, Mendozasaurus) but less derived than all other Campanian–Maastrichtian titanosaurs” ([Lacovara et al. 2014](lacovara2014), p. 7).',
      sources: ['lacovara2014'],
    },
    where: pbdb(
      'collection 161337, “Rio La Leona Valley, Cerro Fortaleza locality”; the paper keeps the coordinates “on file at MPM”',
    ),
  },
  {
    id: 'triceratops-hell-creek',
    name: 'Triceratops through the Hell Creek',
    animal: 'Triceratops, over 50 skulls: T. horridus and T. prorsus',
    lineage: 'ornithischians',
    row: 'ornithischians',
    when: {
      text: `“the Upper Cretaceous Hell Creek Formation (HCF) of Montana” ([Scannella et al. 2014](scannella2014), Abstract). ${pbdbAge(69.1, 'Late Maastrichtian, 72.2–66 Ma,', 173842)}`,
      sources: ['scannella2014', 'pbdb'],
    },
    what: {
      text: '“The placement of over 50 skulls of the well-known horned dinosaur Triceratops within a stratigraphic framework”, with “T. prorsus morphology recovered in the upper third of the formation and T. horridus found lower in the formation” ([Scannella et al. 2014](scannella2014), Abstract).',
      sources: ['scannella2014'],
    },
    argued: {
      text: 'One changing lineage, or more? “Transitional morphologies are found in the middle unit of the formation, a finding that is consistent with the evolution of Triceratops being characterized by anagenesis”, and “Hypotheses that these morphospecies represent sexual or ontogenetic variation within a single species are thus untenable”; but “Variation among specimens from this critical stratigraphic zone may indicate a branching event in the Triceratops lineage” ([Scannella et al. 2014](scannella2014), Abstract). Whether Torosaurus is its adult: see Torosaurus, in the notes.',
      sources: ['scannella2014'],
    },
    where: pbdb(
      'collection 173842, “SMVP quarry 24, Trumbo Ranch”, a Hell Creek collection of Triceratops, not one of the paper’s own specimens; the paper gives no coordinates',
    ),
  },
  {
    id: 'tyrannosaurus-hell-creek-juveniles',
    name: 'Growing up Tyrannosaurus',
    animal: 'Tyrannosaurus rex, two juveniles, BMRP 2002.4.1 and BMRP 2006.4.4',
    lineage: 'theropods',
    row: 'theropods',
    when: {
      text: `Tyrannosaurus lived “at the end of the Cretaceous” ([Woodward et al. 2020](woodward2020), p. 1). ${stageAge(69.1, 'Maastrichtian', '72.2–66.0 Ma')} The paper gives no age in years.`,
      sources: ['woodward2020', 'ics'],
    },
    what: {
      text: '“BMRP 2002.4.1 consists of a nearly complete skull with associated postcrania, including a partial femur [estimated length, 68.8 cm; (7)] and complete tibiae. BMRP 2006.4.4 is far less complete and lacks cranial material, but with a femur length of 77.4 cm, it is slightly larger” ([Woodward et al. 2020](woodward2020), p. 6). Their bones count their years: “On the basis of femur CGM count, BMRP 2002.4.1 was >13 years old at death … The slightly larger BMRP 2006.4.4 was >15 years old” (p. 4).',
      sources: ['woodward2020'],
    },
    size: {
      text: '“we estimate these specimens to be 54 and 59% the body length of FMNH (Field Museum of Natural History) PR 2081 (“Sue”) (6, 7), one of the largest known T. rex” ([Woodward et al. 2020](woodward2020), p. 1).',
      sources: ['woodward2020'],
    },
    argued: {
      text: 'Young Tyrannosaurus, or a small species of their own, “Nanotyrannus”? This paper: “our results support the synonomization of ‘Nanotyrannus’ into Tyrannosaurus and fail to support the hypothesized presence of a sympatric tyrannosaurid species of markedly smaller adult body size” ([Woodward et al. 2020](woodward2020), p. 1). The question has been reopened since, by papers that could not be read, so their arguments are not given here: see “Nanotyrannus”, in the notes.',
      sources: ['woodward2020'],
    },
    unread: {
      text: 'Two later papers on “Nanotyrannus” could not be read ([Zanno & Napoli 2025](doi:10.1038/s41586-025-09801-6), with its [2026 correction](doi:10.1038/s41586-026-10185-4); [Longrich & Saitta 2024](doi:10.3390/fossils2010001)), nor the study of tyrannosaur growth this paper builds on ([Erickson et al. 2004](doi:10.1038/nature02699)).',
      sources: ['woodward2020'],
    },
    where: {
      text: 'Its point is OpenStreetMap’s for Carter County, Montana: “BMRP 2002.4.1 and BMRP 2006.4.4 were collected from the HCF of Carter County, Montana” ([Woodward et al. 2020](woodward2020), p. 6); the paper gives no coordinates, and no Paleobiology Database collection for them was found.',
      sources: ['openStreetMap', 'woodward2020'],
    },
  },
  {
    id: 'carnotaurus-skin',
    name: 'Carnotaurus: horns, a stiff tail, and skin',
    animal: 'Carnotaurus sastrei, an abelisaurid theropod, its holotype MACN-CH 894',
    lineage: 'theropods',
    row: 'theropods',
    when: {
      text: `No paper read gives its age. ${pbdbAge(69.1, 'Late Maastrichtian, 72.2–66 Ma,', 25534)}`,
      sources: ['pbdb'],
    },
    what: {
      text: '“the holotype of Carnotaurus sastrei (MACN-CH 894) revealed many puzzling adaptations in both the appendicular and axial skeleton” ([Persons & Currie 2011](personsCurrie2011), p. 1); it keeps “only the first six caudal vertebrae” of its tail (p. 7). Its skin: “The only preserved soft tissues so far belongs to Carnotaurus and correspond to the anterior cervical region associated with cervical ribs, the shoulder region, thorax and tail. The skin impressions present conical protuberances and there is no evidence for filaments or feathers (Fig. 3E)” ([Delcourt 2018](delcourt2018), p. 7). Its group: “a new clade included in Brachyrostra that comprises the Santonian-Maastrichtian abelisaurids from South America: the Furileusaura” (p. 2).',
      sources: ['personsCurrie2011', 'delcourt2018'],
    },
    size: {
      text: 'A body mass of 1,500 kg, “Total body mass: 1500000 g”, which the paper takes from another study rather than measures ([Persons & Currie 2011](personsCurrie2011), Table 1).',
      sources: ['personsCurrie2011'],
    },
    argued: {
      text: '“Carnotaurus sastrei had the potential for great cursorial abilities, particularly short-burst sprinting. However, the tightly interlocking morphology of the anterior caudal vertebrae implies a reduced ability to make tight turns” ([Persons & Currie 2011](personsCurrie2011), Abstract), its models built “based on measurements made on LACM 127704 (a cast of MACN-CH 894)” (p. 7): a cast was measured.',
      sources: ['personsCurrie2011'],
    },
    notices: {
      text: 'The ceratosaur review has an Author Correction, which changes one sentence on Berberosaurus and the acknowledgements, not the skin ([Delcourt 2019, Author Correction](delcourt2018Correction)).',
      sources: ['delcourt2018Correction'],
    },
    unread: {
      text: 'The full study of its skin ([Hendrickx & Bell 2021](doi:10.1016/j.cretres.2021.104994)) could not be read, nor its first description, of 1990; the two later papers, read in full, stand in.',
      sources: ['personsCurrie2011', 'delcourt2018'],
    },
    where: pbdb(
      'collection 25534, “Estancia Pocho Sastre, 8th Paleontological Expedition”, near Bajada Moreno, Chubut; no paper read gives the place',
    ),
  },
  {
    id: 'edmontosaurus-dakota-mummy',
    name: 'The Edmontosaurus “mummy”, bitten',
    animal: 'Edmontosaurus sp., NDGS 2000, a hadrosaurid with its skin',
    lineage: 'ornithischians',
    row: 'ornithischians',
    when: {
      text: `“The stratigraphic position of NDGS 2000 was previously reported at approximately 60 to 70 meters below the Cretaceous-Paleogene (KPg) boundary … More recent work at the locality reveals the specimen was situated approximately 25 meters below the KPg boundary” ([Drumheller et al. 2022](drumheller2022), p. 3). ${AT_THE_BOUNDARY}`,
      sources: ['drumheller2022', 'ics'],
    },
    what: {
      text: '“large swaths of extremely well-preserved, if desiccated, skin and associated dermal structures (such as keratinous sheaths over the unguals) on the right forelimb, hind limbs, and tail” ([Drumheller et al. 2022](drumheller2022), p. 2), with “the first examples of unhealed carnivore damage in dinosaurian soft tissue” (p. 2): on the forearm, “a bisected pit and two serial hook scores” (p. 13). “Ownership of this specimen was transferred to the State of North Dakota in 2016” (p. 2).',
      sources: ['drumheller2022'],
    },
    argued: {
      text: 'How a mummy forms: not by burial alone, “exceedingly rapid burial and desiccation within a wet paleoenvironment”, as had been thought, but “Incomplete scavenging of the carcass provided a route for the gases, fluids, and microbes associated with decomposition to escape, allowing more durable soft tissues to persist through the weeks to months required for desiccation prior to entombment” ([Drumheller et al. 2022](drumheller2022), pp. 2, 1). Who bit it: “Any of the medium to large-sized carnivores, including crocodyliforms, larger deinonychosaurs (e.g., Dakotaraptor steini), and juvenile individuals of Tyrannosaurus rex, present in this ecosystem could be responsible” (p. 14), “at least two different individuals” (p. 15).',
      sources: ['drumheller2022'],
    },
    unread: {
      text: 'A later study of other Edmontosaurus mummies, read as clay templates ([Sereno et al. 2026](doi:10.1126/science.adw3536)), could not be read, so its side is not given.',
      sources: ['drumheller2022'],
    },
    where: pbdb(
      'collection 84455, “‘Dakota’ site, Sonsalia Ranch”, at the specimen’s locality, NDGS L3551, in Slope County',
    ),
  },
  {
    id: 'hell-creek-last-horn',
    name: 'A horn 13 cm below the boundary',
    animal: 'A ceratopsian brow horn, a dinosaur in place just below the impact layer',
    lineage: 'ornithischians',
    row: 'ornithischians',
    when: {
      text: `“no more than 13 cm below the palynologically defined boundary” ([Lyson et al. 2011](lyson2011), Abstract), the boundary placed by “(i) decrease in Cretaceous palynomorphs without subsequent recovery, (ii) the existence of a ‘fern spike’, and (iii) correlation to a nearby stratigraphic section where primary extraterrestrial impact markers are present (e.g. iridium anomaly, spherules, shocked quartz)” (Abstract). ${AT_THE_BOUNDARY}`,
      sources: ['lyson2011', 'ics'],
    },
    what: {
      text: '“A brow horn, approximately 45 cm long, from a horned dinosaur (Ceratopsidae), was found in the latest Cretaceous (Maastrichtian) Hell Creek Formation of southeastern Montana (figure 1a) along a hill informally called Camel Butte” ([Lyson et al. 2011](lyson2011), Methods), “in a poorly rooted mudstone overbank deposit, indicating that it was not reworked, but autochthonous” (Discussion).',
      sources: ['lyson2011'],
    },
    argued: {
      text: '“A zone devoid of dinosaur fossils reported from the last 3 m of the Upper Cretaceous, coined the ‘3 m gap’, has helped drive controversy” ([Lyson et al. 2011](lyson2011), Abstract); the horn is the answer. Its limits, as a review puts them: it “provides strong evidence that dinosaurs probably witnessed the impact … this does not shed light on changes in community composition, relative abundances, or other aspects of dinosaur biodiversity” ([Brusatte et al. 2015](brusatte2015), p. 637). See the decline, in the notes.',
      sources: ['lyson2011', 'brusatte2015'],
    },
    where: {
      text: 'Its point is OpenStreetMap’s for Carter County, Montana, standing for the paper’s “southeastern Montana”: the paper maps Camel Butte on a 10 km grid but gives no coordinates or county ([Lyson et al. 2011](lyson2011), Fig. 1 legend), and no Paleobiology Database collection was found for it, so the horn’s own site is not shown.',
      sources: ['openStreetMap', 'lyson2011'],
    },
  },
  {
    id: 'tanis-spring',
    name: 'Tanis: the impact came in spring',
    animal: 'Paddlefish and sturgeons killed at Tanis: fish, no dinosaur',
    lineage: 'end',
    row: 'the-end',
    when: {
      text: '“The Cretaceous–Palaeogene mass extinction around 66 million years ago” ([During et al. 2022](during2022), p. 91). 66 Ma here, the boundary’s age on the ICS chart, 66.0 Ma.',
      sources: ['during2022', 'ics'],
    },
    what: {
      text: '“three paddlefish dentaries and three sturgeon pectoral fin spines that were excavated at the Tanis site in 2017” ([During et al. 2022](during2022), p. 91), between “10 August and 20 August 2017” (Methods), and a scanned paddlefish whose “impact spherules … are present exclusively in its gill rakers” (p. 92). “the six fishes perished (that is, stopped growing) while forming a growth zone shortly after a LAG was deposited … which coincides with an early stage of the favourable growth season” (p. 92), and their carbon isotopes show “peak annual growth rate was not yet attained and the feeding season had thus not yet climaxed—corroborating a boreal spring death” (p. 93): “the impact that caused the Cretaceous–Palaeogene mass extinction took place during boreal spring” (p. 91).',
      sources: ['during2022'],
    },
    argued: {
      text:
        'An older claim of a June impact is set aside: “the palaeobotanical identities, taphonomic inferences and stratigraphic assumptions underlying that conclusion have since all been refuted” ([During et al. 2022](during2022), p. 93). And the season may matter: “We postulate that the timing of the Chicxulub impact in boreal spring and austral autumn was a major influence on selective biotic survival across the Cretaceous–Palaeogene boundary” (p. 91). Another paper proposes a season from the same site ([DePalma et al. 2021](depalma2021)); ' +
        EDITORS_NOTE,
      sources: ['during2022', 'depalma2021'],
    },
    where: {
      text: 'Its point is the Paleobiology Database’s collection 227364, “Tanis”, in Bowman County; the paper places Tanis “in south-western North Dakota” ([During et al. 2022](during2022), Methods) and gives no coordinates.',
      sources: ['pbdb', 'during2022'],
    },
  },
  {
    id: 'tanis-event-deposit',
    name: 'Tanis: a surge within the hour, argued',
    animal: 'An event deposit of fish, ammonites and plants; no dinosaur described',
    lineage: 'end',
    row: 'the-end',
    standing: 'claim',
    when: {
      text: '“40Ar/39Ar analysis of the Tanis glass yielded a weighted radiometric date of 65.76 Ma ± 0.15 My, following the calibration of Kuiper (31), identical in age with Chicxulub impact dates from elsewhere” ([DePalma et al. 2019](depalma2019), p. 8195). 65.76 Ma here, that date.',
      sources: ['depalma2019'],
    },
    what: {
      text: '“The Event Deposit is a ∼1.3-m-thick bed that shows an overall grading upward from coarse sand to fine silt/clay” ([DePalma et al. 2019](depalma2019), p. 8192); “Acipenseriform fish, densely packed in the deposit, contain ejecta spherules in their gills” (Abstract), in the “gill rakers of more than 50% of acipenseriform (sturgeon and paddlefish) fish carcasses within the deposit” (p. 8194), and “the Tanis marine mollusks consist almost exclusively of the ammonite Sphenodiscus lobatus” (p. 8193). It describes no dinosaur fossil: the word appears only in an e-mail address and a funder’s name.',
      sources: ['depalma2019'],
    },
    argued: {
      text: 'The authors’ reading: “the surges arrived sometime between ∼13 min and 2 h after impact” ([DePalma et al. 2019](depalma2019), p. 8196), and “the timing (<1 hour postimpact) is instead consistent with the arrival of strong seismic waves from the magnitude Mw ∼10 to 11 earthquake generated by the Chicxulub impact, identifying a seismically coupled seiche inundation as the likely cause” (Abstract), not a tsunami. Dinosaurs at Tanis are claimed, not described: a later paper by the same lead author says the surge entombed dinosaurs among other animals, but describes none ([DePalma et al. 2021](depalma2021)). See Tanis, in the notes.',
      sources: ['depalma2019', 'depalma2021'],
    },
    notices: {
      text: `Of the later paper, [DePalma et al. 2021](depalma2021): ${EDITORS_NOTE}`,
      sources: ['depalma2021'],
    },
    where: pbdb(
      'collection 227364, “Tanis”, Bowman County, North Dakota; the paper gives no coordinates, and its text places the site in North Dakota',
    ),
  },
] as const satisfies readonly DinosaurFind[];
