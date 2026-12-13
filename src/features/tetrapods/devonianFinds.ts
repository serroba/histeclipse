/**
 * The four-limbed animals' Devonian finds (#1728): the tracks of Ujazd (a fish's) and Zachełmie,
 * and the limbed animals of Greenland, Russia, Latvia and Belgium. The second part of
 * `TETRAPOD_FINDS`, kept in a file of its own for length: see `finds.ts`. Pure.
 */

import type { TetrapodFind } from './finds';
import { mapped, PBDB } from './places';

/** Stensiö Bjerg's finds' place: the database's point for it lies ~80 km away. */
const STENSIO_BJERG = mapped(
  'Stensiö Bjerg on the Gauss Peninsula; the Paleobiology Database’s point for the site lies some 80 km away',
);

/** The late Famennian, which the papers name without an age in millions of years. */
const LATE_FAMENNIAN =
  'The paper gives no age in millions of years: 361.1 Ma here, the middle of the Famennian’s last third on the ICS chart.';

export const DEVONIAN_FINDS = [
  {
    id: 'ujazd-trackway',
    name: 'A lungfish trackway at Ujazd',
    animal: 'A dipnoan (lungfish), by its traces: a fish’s, not a four-limbed animal’s',
    stage: 'tracks',
    row: 'lungfishes',
    limbs: {
      text: 'Tracks only: “A new trackway produced by crawling fishes, which includes imprints of the trunk, snout, tail, body drag traces, and pectoral fins” (p. 1), made by dipnoans.',
      sources: ['szrek2025'],
    },
    when: {
      text: 'Early Devonian: “Lower Devonian (middle–upper Emsian) marginal marine deposits” (p. 1). The paper gives no age in millions of years: 399.2 Ma here, the middle of the Emsian’s last two thirds on the ICS chart.',
      sources: ['szrek2025', 'ics'],
    },
    what: {
      text: 'Traces with no bones, “exposed in small, abandoned sandstone quarries […] in the villages of Ujazd (50°42′34.1″N; 21°19′26.1″E […]) and Kopiec” (p. 1), in Poland’s Holy Cross Mountains.',
      sources: ['szrek2025'],
    },
    argued: {
      text: 'It bears on the Zachełmie tracks, nearby and younger: to its authors, the idea that those were made by fishes “appears less likely in light of the evidence presented in this paper, as the morphology and development of these traces differ from the Middle Devonian material” (p. 9).',
      sources: ['szrek2025'],
    },
  },
  {
    id: 'zachelmie',
    name: 'The Zachełmie tracks',
    animal: 'Four-limbed animals, by their footprints; none of their bones is known',
    stage: 'tracks',
    row: 'devonian-tetrapods',
    limbs: {
      text: 'Tracks only: “Some of the abundant footprints in the locality are preserved with digit impressions” ([Qvarnström et al. 2018](qvarnstrom2018), p. 1). They “show short, triangular toes with no claws, no webbing and no separate phalangeal pads” ([Ahlberg 2018](ahlberg2018), p. 124), and “were made by paired appendages with digits and discrete sole pads” ([Qvarnström et al. 2018](qvarnstrom2018), p. 8).',
      sources: ['qvarnstrom2018', 'ahlberg2018'],
    },
    when: {
      text: 'Middle Devonian, Eifelian: “approximately 390 million years old” ([Qvarnström et al. 2018](qvarnstrom2018), p. 1), “dated to approximately 390 Ma” ([Ahlberg 2018](ahlberg2018), p. 126), “ca 392 Ma” ([Guo et al. 2023](guo2023), p. 5), or “ca 395 Ma” ([Friedman & Brazeau 2011](friedmanBrazeau2011), Introduction). 390 Ma here.',
      sources: ['qvarnstrom2018', 'ahlberg2018', 'guo2023', 'friedmanBrazeau2011'],
    },
    what: {
      text: 'Footprints and trackways in three horizons of Zachełmie Quarry, Holy Cross Mountains, among them the trackway Muz. PGI 1728.II.7 and a “Large manus or pes imprint with digit impressions”, Muz. PGI 1728.II.1 (p. 2); “no early tetrapod body fossils have been retrieved from the area” (p. 5). “The earliest definite tetrapod body fossils come from Late Devonian sediments that are approximately 14 million years younger than the Zachełmie tracks” (p. 1).',
      sources: ['qvarnstrom2018'],
    },
    size: {
      text: 'From the largest tracks, the animal “could have been up to 2.5 meter in length” (p. 5).',
      sources: ['qvarnstrom2018'],
    },
    argued: {
      text: 'Who made them. A four-limbed animal: “The digit imprints, together with the absence of body drags in association with the unambiguously quadrupedal trackways, firmly imply an early tetrapod track maker” ([Qvarnström et al. 2018](qvarnstrom2018), p. 1), and a study of living lungfish agrees that “If the tracks are of sufficient detail as to preserve digit impressions, a fish trackmaker can easily be discounted” ([Falkingham & Horner 2016](falkingham2016), p. 6). Or fishes: they “lack digits and gait of genuine tracks, and are more like fish feeding traces” ([Guo et al. 2023](guo2023), p. 5, after a 2015 review by S. G. Lucas that could not be read here); as [Ahlberg (2018)](ahlberg2018) reports that review, they “could have been formed by a combination of different kinds of fish activity, including feeding traces and coprolite deposits” (p. 123). Where they were made was argued too: now “a succession of ephemeral lakes with a restricted and non-marine biota, rather than a marginal marine environment as originally thought” ([Qvarnström et al. 2018](qvarnstrom2018), p. 1).',
      sources: ['qvarnstrom2018', 'falkingham2016', 'guo2023', 'ahlberg2018'],
    },
    unread: {
      text: 'The tracks’ first description ([Niedźwiedzki et al. 2010](doi:10.1038/nature08623)) could not be read here, nor the site’s dating paper: this card rests on the later papers, one of them by the same team.',
      sources: ['qvarnstrom2018', 'ahlberg2018'],
    },
    where: mapped('the village of Zachełmie, beside the quarry: approximate'),
  },
  {
    id: 'parmastega',
    name: 'Parmastega',
    animal: 'Parmastega aelidae, a stem tetrapod',
    stage: 'not-preserved',
    row: 'devonian-tetrapods',
    limbs: {
      text: '“Limbs, pelvis, vertebrae and ribs are not preserved” (MS p. 6); but “the morphology of the pectoral girdle strongly suggests that Parmastega possessed limbs rather than paired fins” (MS p. 7).',
      sources: ['beznosov2019'],
    },
    when: {
      text: 'Late Devonian: “securely dated to the earliest Famennian” (MS p. 2). The paper gives no age in millions of years: 369.9 Ma here, the middle of the Famennian’s first third on the ICS chart.',
      sources: ['beznosov2019', 'ics'],
    },
    what: {
      text: 'The holotype IG KSC 705/1, “an articulated snout region”, and “106 individual bones or bone assemblies” (MS p. 3), “representing a minimum of 11 individuals” (MS p. 4), from the Sosnovskiy Geological Monument on the Izhma River, opposite Sosnogorsk, Komi Republic.',
      sources: ['beznosov2019'],
    },
    size: {
      text: '“Assuming proportions similar to Acanthostega, the maximum length of Parmastega was approximately 130 cm” (MS p. 4).',
      sources: ['beznosov2019'],
    },
    argued: {
      text: '“the poor ossification of Parmastega suggests little or no capacity for terrestrial locomotion”: “an aquatic, surface-skimming predator” of a lagoon (MS p. 9). Yet “the trackway record shows that tetrapods originated at least 20 million years before Parmastega” (MS p. 9).',
      sources: ['beznosov2019'],
    },
    where: PBDB,
  },
  {
    id: 'ichthyostega',
    name: 'Ichthyostega',
    animal: 'Ichthyostega, a stem tetrapod',
    stage: 'many-digits',
    row: 'devonian-tetrapods',
    limbs: {
      text: 'Seven toes: “In Ichthyostega the toes include seven members arranged in two sets, four large posteriorly and three small anteriorly”; “the manus is unknown” ([Coates et al. 2002](coates2002), p. 395), for it “lacks preserved metacarpals, manual phalanges, and most of the carpals” ([Strong et al. 2025](strong2025), p. 16).',
      sources: ['coates2002', 'strong2025'],
    },
    when: {
      text: 'Late Devonian, from “Famennian deposits in East Greenland” ([Ahlberg 2018](ahlberg2018), p. 115): “Late Devonian, ∼360–365 Ma” ([Strong et al. 2025](strong2025), p. 2). 362.5 Ma here, the middle of that range.',
      sources: ['ahlberg2018', 'strong2025'],
    },
    what: {
      text: 'Many specimens, among them “the Ichthyostega mass-death deposit of the so-called 1174 horizon on Sederholms Bjerg” (p. 129); “Ichthyostega and Acanthostega are still the only Devonian tetrapods for which reliable whole-body reconstructions are available” ([Ahlberg 2018](ahlberg2018), p. 129).',
      sources: ['ahlberg2018'],
    },
    size: {
      text: '“a whole-body mass of 3.66–5.08 kg, with a mean of 4.40 kg”, by a digital model ([Strong et al. 2025](strong2025), p. 3).',
      sources: ['strong2025'],
    },
    argued: {
      text: 'How it moved on land. From its joints, [Pierce et al. (2012)](doi:10.1038/nature11124) proposed “a mudskipper-like, forelimb-crutching gait on land and a hindlimb-driven paddling in the water”, as [Strong et al. (2025)](strong2025) report it (p. 9), whose model supports “forelimb-dominated movements” (p. 1). [Ahlberg (2018)](ahlberg2018) finds it “clearly more terrestrially adapted than Acanthostega” (p. 116); he accepts that the limbs of Devonian tetrapods had “tightly constrained movement arcs”, and asks “whether Ichthyostega was really quite as tightly constrained as they argue” (p. 125).',
      sources: ['strong2025', 'ahlberg2018'],
    },
    unread: {
      text: 'Its first descriptions could not be read here, nor the study of its joints by [Pierce et al. (2012)](doi:10.1038/nature11124): this card rests on later papers, a review and a digital model, and on its digits as [Coates et al. (2002)](coates2002) give them.',
      sources: ['ahlberg2018', 'strong2025', 'coates2002'],
    },
    where: mapped('Sederholm Bjerg, where its mass-death deposit is'),
  },
  {
    id: 'acanthostega',
    name: 'Acanthostega',
    animal: 'Acanthostega gunnari, a stem tetrapod',
    stage: 'many-digits',
    row: 'devonian-tetrapods',
    limbs: {
      text: 'Eight digits: “its octodactylous limbs” ([Coates et al. 2002](coates2002), p. 395), “the eight-digit feet” ([Ahlberg 2018](ahlberg2018), p. 116); “Key novelties of the Acanthostega limbs include the presence of digits and the complete absence of dermal fin rays” ([Coates et al. 2002](coates2002), p. 393).',
      sources: ['coates2002', 'ahlberg2018'],
    },
    when: {
      text: 'Late Devonian: the mass-death deposit is in the Britta Dal Formation “(Upper Devonian, Famennian)” ([Sanchez et al. 2016](sanchez2016), MS p. 2), and its horizon “Late Devonian, late Famennian” ([Ahlberg & Clack 2020](ahlbergClack2020), pp. 2, 4). 361.1 Ma here, the middle of the Famennian’s last third on the ICS chart.',
      sources: ['sanchez2016', 'ahlbergClack2020', 'ics'],
    },
    what: {
      text: 'A mass-death deposit on Stensiö Bjerg, East Greenland, which “has yielded more than 200 skeletal elements”: “at least 20 animals” ([Sanchez et al. 2016](sanchez2016), MS p. 2). Among them is MGUH 29019, ‘Boris’, a skull “in articulation with the nearly complete post-cranial skeleton” ([Porro et al. 2015](porro2015), p. 2).',
      sources: ['sanchez2016', 'porro2015'],
    },
    size: {
      text: 'Skulls of 111 mm ([Porro et al. 2015](porro2015), p. 9) and 12 cm ([Sanchez et al. 2016](sanchez2016), MS p. 4); yet “even the largest individuals from this deposit are juveniles” (MS p. 1).',
      sources: ['porro2015', 'sanchez2016'],
    },
    argued: {
      text: 'How aquatic it was. Its young were: “The late onset of limb ossification suggests that the juveniles were exclusively aquatic” ([Sanchez et al. 2016](sanchez2016), MS p. 1). Whether it always was, or went back to the water: [Ahlberg (2018)](ahlberg2018) finds its elbow “of the characteristic tetrapod type with an olecranon process, albeit small and poorly ossified” (p. 124), and it “the earliest known example of a secondary reduction in terrestriality” (p. 131); its forelimb was “poorly suited for weight-bearing but not necessarily unable to generate terrestrial limb-based movements” ([Molnar et al. 2021](molnar2021), p. 5). How it fed: an earlier study of its sutures, as [Porro et al. (2015)](porro2015) report, “predicted terrestrial-style biting (vs. aquatic suction feeding) in Acanthostega” (p. 24); their own strain results “do not match those generated by terrestrial-style biting” (p. 28).',
      sources: ['sanchez2016', 'ahlberg2018', 'molnar2021', 'porro2015'],
    },
    where: STENSIO_BJERG,
  },
  {
    id: 'brittagnathus',
    name: 'Brittagnathus, the smallest',
    animal: 'Brittagnathus minutus, a tetrapod known from one jaw',
    stage: 'not-preserved',
    row: 'carboniferous-stem',
    limbs: {
      text: 'None preserved: “Holotype and only specimen … A small complete right lower jaw ramus” (p. 4).',
      sources: ['ahlbergClack2020'],
    },
    when: {
      text: `“Late Devonian, late Famennian” (p. 4), from “the Acanthostega-yielding horizon on Stensiö Bjerg” (p. 2). ${LATE_FAMENNIAN}`,
      sources: ['ahlbergClack2020', 'ics'],
    },
    what: {
      text: 'One jaw, NHMD 116368, from Stensiö Bjerg, East Greenland, of an animal of Carboniferous kind in the Devonian: “A phylogenetic analysis places Brittagnathus crownward to other Devonian tetrapods, adjacent to the Tournaisian genus Pederpes” (p. 1).',
      sources: ['ahlbergClack2020'],
    },
    size: {
      text: '“With a total jaw ramus length of 44.8 mm, Brittagnathus is by far the smallest Devonian tetrapod described to date” (p. 1); “the total body length of Brittagnathus was approximately 25 cm” (p. 9).',
      sources: ['ahlbergClack2020'],
    },
    argued: {
      text: '“Brittagnathus was thus at least partly aquatic” (p. 9). And, its authors suggest, “tetrapods were not greatly impacted by the Hangenberg Event mass extinction, and … Romer’s Gap may be nothing more than an artefact of poor sampling” (p. 9).',
      sources: ['ahlbergClack2020'],
    },
    where: STENSIO_BJERG,
  },
  {
    id: 'ventastega',
    name: 'Ventastega',
    animal: 'Ventastega curonica, a stem tetrapod',
    stage: 'not-preserved',
    row: 'devonian-tetrapods',
    limbs: {
      text: 'No limb bones; its shoulder girdle “is clearly of tetrapod grade, quite different from those of Panderichthys and Tiktaalik, and we infer that it bore limbs with digits” (p. 1203).',
      sources: ['ahlberg2008'],
    },
    when: {
      text: `From “the late Famennian Ketleri Formation” (p. 1199). ${LATE_FAMENNIAN}`,
      sources: ['ahlberg2008', 'ics'],
    },
    what: {
      text: '“the skull, exceptionally preserved braincase, shoulder girdle and partial pelvis” (p. 1199), all from one horizon at Pavāri, Kurzeme, western Latvia, and slender rays the authors “tentatively interpret as caudal lepidotrichia of Ventastega” (p. 1203).',
      sources: ['ahlberg2008'],
    },
    argued: {
      text: '“Although Ventastega is one of the youngest Devonian tetrapods, deriving from the late Famennian, it occupies a relatively deep position in the tetrapod stem group”: every analysis places it “below both Ichthyostega and Acanthostega” (p. 1203).',
      sources: ['ahlberg2008'],
    },
    where: PBDB,
  },
  {
    id: 'strud',
    name: 'The Strud jaw',
    animal: 'An ichthyostegid-like tetrapod',
    stage: 'not-preserved',
    row: 'devonian-tetrapods',
    limbs: {
      text: 'None preserved: a lower jaw, fragments of maxillae, “a putative partial cleithrum” and a postorbital (HAL p. 6).',
      sources: ['olive2016'],
    },
    when: {
      text: `From the Upper Famennian Evieux Formation, “late Famennian in age” (HAL p. 5). ${LATE_FAMENNIAN}`,
      sources: ['olive2016', 'ics'],
    },
    what: {
      text: 'A lower jaw, PALULG 6106, first described in 1888 as a fish’s and later reattributed to an Ichthyostega-like tetrapod (HAL p. 8), and “only four isolated remains reliably attributable to tetrapods” found since in the Strud quarry, Gesves, Namur (HAL p. 6).',
      sources: ['olive2016'],
    },
    argued: {
      text: 'They “resemble the Ichthyostega material from East Greenland but are too incomplete to be formally attributable to that genus”, and the postorbital “displays whatcheeriid features”: “We could thus consider either that there are two tetrapod taxa at the Strud locality … or that all these tetrapod remains from Strud are elements of a single new taxon” (HAL p. 17).',
      sources: ['olive2016'],
    },
    where: PBDB,
  },
  {
    id: 'becco',
    name: 'The Becco maxilla',
    animal: 'A whatcheeriid-like tetrapod',
    stage: 'not-preserved',
    row: 'carboniferous-stem',
    limbs: {
      text: 'None preserved: “IRSNB A.0007, an almost complete right maxilla, is the only Devonian tetrapod specimen recorded at Becco yet” (HAL p. 6).',
      sources: ['olive2016'],
    },
    when: {
      text: `From “green shaly siltstone belonging to the Crupet Member (Evieux Formation, late Famennian)” (HAL p. 6). ${LATE_FAMENNIAN}`,
      sources: ['olive2016', 'ics'],
    },
    what: {
      text: 'One maxilla from a road embankment near Becco, Theux, Liège (HAL p. 5), “very similar to those known in the Early Carboniferous tetrapods of the whatcheeriid group” (HAL p. 17).',
      sources: ['olive2016'],
    },
    argued: {
      text: '“Thus, two different tetrapod taxa occurred in the Late Devonian (Famennian) of Belgium and both could be present in the Strud locality” (HAL p. 18).',
      sources: ['olive2016'],
    },
    where: mapped('the hamlet of Becco'),
  },
] as const satisfies readonly TetrapodFind[];
