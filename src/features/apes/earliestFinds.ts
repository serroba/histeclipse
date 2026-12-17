/**
 * The apes' earliest finds (#1786), from about 12 to 4.4 million years ago: Danuvius, an ape
 * outside the hominins argued to have walked upright in the trees; Toumaï's skull and the femur
 * and ulnae of its locality, read as a biped's by two teams and as an ape's by one group; Orrorin's
 * femur, a biped's to most, its kind of walking argued; and Ardi, upright and a climber. The first
 * part of `APE_FINDS`: see `finds.ts`. Pure.
 */

import type { ApeFind } from './finds';
import { audited, pbdb } from './places';

/** Where Toumaï and the limb bones were found: the field leader's point, inside the published box. */
const TM266 = {
  text: 'Its point is “locality TM 266 (16°15′12″ N; 17°29′29″ E)” as [Macchiarelli et al. 2020](macchiarelli2020) give it (PDF p. 8), citing the leader of the 2001 field trip; it lies inside the range the describers published, “16°14′30″–16°15′30″ N and 17°28′30″–17°30′00″ E”, as [Smith & Reynolds 2026](smithReynolds2026) quote it. The Paleobiology Database’s point is that range’s south-west corner, about 2 km away, and is not used.',
  sources: ['macchiarelli2020', 'smithReynolds2026'],
} as const;

export const EARLIEST_FINDS = [
  {
    id: 'danuvius-hammerschmiede',
    name: 'Danuvius, an ape outside the hominins',
    walk: 'argued',
    anatomy: 'limb bones read as an upright climber’s; not a hominin',
    row: 'outside',
    walked: {
      text: 'Upright in the trees, as its describers read it in [Böhme et al. 2019](doi:10.1038/s41586-019-1731-0), which could not be read here. As [Williams et al. 2026](williams2026) sum up the model it gave for the common ancestor of chimpanzees and humans: “an arboreal bipedal model extrapolated from 12 Ma Danuvius from Germany” (p. 1). Danuvius is a great ape, not a hominin: it stands here for the idea that upright walking began in the trees.',
      sources: ['williams2026'],
    },
    argued: {
      text: 'Not a biped. “a critique to the original study concluded that the morphological affinities of Danuvius with modern great apes support a positional repertoire including orthogrady and suspension, but not bipedalism” ([Almécija et al. 2021](almecija2021), MS p. 14); that critique, [Williams et al. 2020](doi:10.1038/s41586-020-2736-4), was read only in a copy on an unrelated site, so it is cited, not quoted. Femoral antetorsion “is absent in the putative arboreal biped Danuvius guggenmosi” ([Daver et al. 2022](daver2022), PDF p. 3). [Williams et al. 2026](williams2026) count it among the “purported analogous cases of ‘biped-like’ adaptations in distantly related Miocene apes” (p. 9).',
      sources: ['almecija2021', 'daver2022', 'williams2026'],
    },
    who: {
      text: 'The “for” side is its describers’, unread here, and their reply, [Böhme et al. 2020](doi:10.1038/s41586-020-2737-3), unread too; so its own words are not on this card. [Williams et al. 2020](doi:10.1038/s41586-020-2736-4) and [2026](williams2026) share authors (Williams, Meyer).',
      sources: ['williams2026'],
    },
    when: {
      text: '“12 Ma Danuvius from Germany” ([Williams et al. 2026](williams2026), p. 1). 12 Ma here.',
      sources: ['williams2026'],
    },
    what: {
      text: 'Limb bones and teeth of a great ape, described in [Böhme et al. 2019](doi:10.1038/s41586-019-1731-0), not read; the papers read argue over its femur and its ulna, which [Daver et al.](daver2022) call straight “likely due to pathological conditions” (PDF p. 6).',
      sources: ['daver2022'],
    },
    unread: {
      text: 'Its describing paper and its describers’ reply, both found only on academia.edu: [Böhme et al. 2019](doi:10.1038/s41586-019-1731-0), [Böhme et al. 2020](doi:10.1038/s41586-020-2737-3). Its critics’ paper, [Williams et al. 2020](doi:10.1038/s41586-020-2736-4), is cited by its DOI only.',
      sources: ['almecija2021'],
    },
    where: pbdb('collection 34256, “Hammerschmiede”, its coordinates stated in the text'),
  },
  {
    id: 'toumai-tm266',
    name: 'Toumaï, the skull of Sahelanthropus',
    walk: 'argued',
    anatomy: 'the skull’s base: where the spine met it',
    row: 'sahelanthropus',
    walked: {
      text: 'Upright, by the skull’s base. Its describers wrote, as [Wolpoff et al. 2006](wolpoff2006) quote [Brunet et al. 2002](doi:10.1038/nature00879) (p. 41), that “there is not yet sufficient information to infer reliably whether Sahelanthropus was a habitual biped”, but “such an inference would not be unreasonable given the skull’s other basicranial and facial similarities to later fossil hominids that were clearly bipedal.” Their leader since: “Sahelanthropus tchadensis, nicknamed Toumaï (7 My), bipedal by its cranial anatomy” ([Brunet 2020](brunet2020), PDF p. 2). On the reconstruction, “a short basioccipital and inferiorly oriented foramen magnum, suggests upright head carriage and potential adaptation to bipedalism” ([Williams et al. 2026](williams2026), p. 1); “in the reconstruction its position and angulation are more hominin-like, indicating an affinity for bipedal locomotion” ([Harcourt-Smith 2010](harcourtSmith2010), p. 339).',
      sources: ['wolpoff2006', 'brunet2020', 'williams2026', 'harcourtSmith2010'],
    },
    argued: {
      text: 'An ape’s. “Sahelanthropus was an ape living in an environment later abandoned by apes but subsequently inhabited by australopithecine species” ([Wolpoff et al. 2006](wolpoff2006), p. 47). “Although in its recovered state the foramen magnum of the TM 266 cranium is more anteriorly placed than is generally the case in chimpanzees, it is located in the zone of overlap between the ranges for bonobos and modern humans” ([Macchiarelli et al. 2020](macchiarelli2020), PDF p. 6). Its inner ear “has been interpreted as that of a semiterrestrial quadruped and occasional biped” ([Williams et al. 2026](williams2026), p. 1). Whether it is a hominin at all: one analysis gave “the bootstrap support for S. tchadensis being a hominin” as “absolutely low (41%)”, as [Macchiarelli et al.](macchiarelli2020) report it (PDF p. 8).',
      sources: ['wolpoff2006', 'macchiarelli2020', 'williams2026'],
    },
    who: {
      text: 'The skull’s describers (the Franco-Chadian team, [Brunet 2020](brunet2020)) and [Williams et al. 2026](williams2026) read it as a biped; [Wolpoff et al. 2006](wolpoff2006), two of whom named Orrorin, and [Macchiarelli et al. 2020](macchiarelli2020) read it as an ape, or doubt it. The limb bones’ card gives the sharper dispute.',
      sources: ['brunet2020', 'williams2026', 'wolpoff2006', 'macchiarelli2020'],
    },
    when: {
      text: 'About 7 million years: “Cosmogenic nuclide (10Be/9Be) dating methods suggest that the Toros-Menalla localities are older than 6.83 ± 0.45 Ma and younger than 7.04 ± 0.18 Ma”, which “assume the fossils were found in situ in the sediments” ([Macchiarelli et al. 2020](macchiarelli2020), PDF pp. 5–6). Whether they were is argued: the leader of the 2001 field trip writes that “Toumaï was picked up from a land surface comprised of loose sand, which is constantly reworked by the wind” ([Beauvilain 2008](beauvilain2008), p. 165). 7.0 Ma here.',
      sources: ['macchiarelli2020', 'beauvilain2008'],
    },
    what: {
      text: 'The holotype skull, TM 266-01-060-1: “a nearly complete cranium (TM 266-01-60-1), three mandibles, and several isolated teeth representing a minimum of four adult individuals” were found ([Daver et al. 2022](daver2022), PDF p. 3). “The cranium of S. tchadensis, while relatively complete, is distorted, and many areas are permeated by matrix-filled cracks” ([Macchiarelli et al. 2020](macchiarelli2020), PDF p. 6); its brain size, “360–370 cm3”, “is African ape-like” (PDF p. 6).',
      sources: ['daver2022', 'macchiarelli2020'],
    },
    unread: {
      text: 'Its describing paper, [Brunet et al. 2002](doi:10.1038/nature00879); its reconstruction, [Zollikofer et al. 2005](doi:10.1038/nature03397); and its cosmogenic dating, [Lebatard et al. 2008](doi:10.1073/pnas.0708015105), quoted only as the papers read give them.',
      sources: ['wolpoff2006', 'macchiarelli2020'],
    },
    where: TM266,
  },
  {
    id: 'tm266-femur-ulnae',
    name: 'The femur and ulnae of Toumaï’s locality',
    walk: 'argued',
    anatomy: 'a thigh bone’s shaft and two forearm bones',
    row: 'sahelanthropus',
    walked: {
      text: 'A habitual biped that also climbed. “The morphology of the femur is most parsimonious with habitual bipedality, and the ulnae preserve evidence of substantial arboreal behavior” ([Daver et al. 2022](daver2022), PDF p. 3); “we consider that the Chadian hindlimb bone indicates habitual bipedalism …, likely on terrestrial substrates” (PDF p. 8); a 2024 meeting abstract keeps it: “nous réaffirmons nos interprétations concernant sa bipédie” ([Daver et al. 2024](daver2024)). A second team: “while we find that both limb bones are most similar in size and geometric morphometric shape to chimpanzees (genus Pan), we demonstrate that their relative proportion is more hominin-like. Furthermore, we confirm two features linked to hominin-like hip and knee function and identify a femoral tubercle, a feature only found in bipedal hominins” ([Williams et al. 2026](williams2026), p. 1), so “Sahelanthropus may represent an early form of habitual, but not obligate, bipedalism” (p. 9).',
      sources: ['daver2022', 'daver2024', 'williams2026'],
    },
    argued: {
      text: 'Not a habitual biped. “The results of our preliminary functional analysis suggest the TM 266 femoral shaft belongs to an individual that was not habitually bipedal” ([Macchiarelli et al. 2020](macchiarelli2020), PDF p. 4); it “lacks any feature consistent with regular bouts of terrestrial bipedal travel; instead, its gross morphology suggests a derived Pan-like bauplan” (PDF p. 23). After the 2022 paper: “none of them are unique to hominin bipeds, whereas several of TM 266-01-063’s attributes are only found in great apes among hominids” ([Cazenave et al. 2025](cazenave2025), PDF p. 10). The ridge inside the femur cited for bipedalism “cannot be used to distinguish habitually bipedal hominins from nonhabitually bipedal hominids” (PDF p. 8), from [Cazenave et al. 2022](cazenave2022). The numbers clash: Cazenave and colleagues put the ulna at “108%” of the femur, “well above the 33.2–86.9% range” of their humans (PDF p. 9); [Williams et al.](williams2026) estimate “83, with prediction intervals (72 to 97)” (p. 4), by another method.',
      sources: ['macchiarelli2020', 'cazenave2025', 'cazenave2022', 'williams2026'],
    },
    who: {
      text: 'The “against” side is one research group: [Cazenave et al. 2025](cazenave2025) shares four of its twelve authors with [Macchiarelli et al. 2020](macchiarelli2020) (Macchiarelli, Bergeret-Medina, Marchi, Wood), and adds two of Danuvius’s describers. The “for” side is two teams: the bones’ describers ([Daver et al. 2022](daver2022), [2024](daver2024)) and [Williams et al. 2026](williams2026). “We leave the task” of settling it, the critics write, to teams “with access to the original three-dimensional microcomputed tomography data” ([Cazenave et al. 2025](cazenave2025), PDF p. 10).',
      sources: ['cazenave2025', 'macchiarelli2020', 'daver2022', 'daver2024', 'williams2026'],
    },
    when: {
      text: 'As Toumaï: the unit has “biochronological estimates and radiochronological age at circa 7 Ma” ([Daver et al. 2022](daver2022), PDF p. 3). 7.0 Ma here.',
      sources: ['daver2022'],
    },
    what: {
      text: '“a left femoral shaft (TM 266-01-063) about 242 mm long … lacking the distal epiphysis and most of the proximal one” ([Daver et al. 2022](daver2022), PDF p. 3), and two ulnae: “TM 266-01-050 is a left ulnar diaphysis of 239 mm long” (PDF p. 6) and a right one, TM 266-01-358, “a proximal-half shaft that is 155 mm long” (PDF p. 6). Whose they are is inferred: “none of these limb bones can be reliably ascribed to any hominin craniodental specimen found at TM 266”, but “the most parsimonious hypothesis is to assign these postcranial remains to the sole hominin species so far identified in this locality” (PDF p. 3). The femur shows “surface weathering and damage consistent with gnawing by a carnivore” ([Macchiarelli et al. 2020](macchiarelli2020), PDF p. 9), and was first recognised in 2004, among the non-hominin fossils (PDF p. 8).',
      sources: ['daver2022', 'macchiarelli2020'],
    },
    unread: {
      text: 'The study of the ulnae as a knuckle-walker’s, [Meyer et al. 2023](doi:10.1016/j.jhevol.2023.103355), which both sides cite; found only on academia.edu.',
      sources: ['daver2022', 'williams2026'],
    },
    where: TM266,
  },
  {
    id: 'orrorin-bar-1002',
    name: 'Orrorin’s femur, BAR 1002′00',
    walk: 'argued',
    anatomy: 'the top of a thigh bone: its head, neck and shaft',
    row: 'orrorin',
    walked: {
      text: 'A biped, human-like, and a climber. “Orrorin must have been a habitual biped and orthograde”; “Although Orrorin was bipedal, the morphology of its humeral shaft and the curvature of the manual phalanx, reveal that it was probably also capable of climbing trees, as were australopithecines” ([Pickford et al. 2002](pickford2002), p. 202); “the femur of Orrorin is closer morphologically to that of modern humans than it is to those of australopithecines” (p. 191). One describer since: the femora “prouvent l’existence d’une bipédie de type humain dès 6 millions d’années” ([Senut 2020](senut2020), PDF p. 6).',
      sources: ['pickford2002', 'senut2020'],
    },
    argued: {
      text: 'A biped of another kind, between apes and australopiths. “Orrorin appears intermediate between Miocene apes and australopiths in shape space” ([Almécija et al. 2013](almecija2013), p. 1); its traits “collectively are consistent with enhanced facultative bipedalism (as compared with fossil and modern apes) as early as 6 Ma” (p. 10). Its insides are doubted: a “more recent re-analysis … based on a limited comparative sample of chimpanzees and humans” found the cortex of its neck “more similar to that of chimpanzees than to that of humans, although less so when approaching the neck-shaft junction” (p. 10); “a thick inferior femoral neck and obturator externus groove are features only weakly related to bipedal locomotion”, as [Harcourt-Smith 2010](harcourtSmith2010) reports a critique (p. 338). Australopith-like rather than human-like, as [Almécija et al.](almecija2013) give [Richmond & Jungers 2008](doi:10.1126/science.1154197): the femur “more closely resembled later australopiths in having a small head, a long and anteroposteriorly compressed neck and a wide proximal shaft” (p. 2). A survey of the field: “most authors concluding that BAR 1002′00 is consistent with australopith-like habitual bipedalism” ([Macchiarelli et al. 2020](macchiarelli2020), PDF p. 18).',
      sources: ['almecija2013', 'harcourtSmith2010', 'macchiarelli2020'],
    },
    who: {
      text: 'The human-like reading and the climbing are its describers’ ([Pickford et al. 2002](pickford2002), [Senut 2020](senut2020)); the readings that differ are other teams’ ([Almécija et al. 2013](almecija2013); [Richmond & Jungers 2008](doi:10.1126/science.1154197), as reported). That it walked upright is widely accepted; how is argued, so it is dashed, as ruled.',
      sources: ['pickford2002', 'senut2020', 'almecija2013'],
    },
    when: {
      text: 'The Kapsomin femora lie in sediments “close to the base of the succeeding reversed polarity interval, the age of which is estimated to be 5.83 Ma … or 5.89 Ma” ([Pickford et al. 2002](pickford2002), p. 194); “un âge compris entre 6,1 et 5,7 Ma” ([Senut 2020](senut2020), PDF p. 4). 5.9 Ma here.',
      sources: ['pickford2002', 'senut2020'],
    },
    what: {
      text: '“BAR 1002′00, a left femur, is the most complete and retains the head. The greater trochanter has been badly chewed … The shaft is preserved for about 180 mm below the base of the greater trochanter”; it is “a young adult” ([Pickford et al. 2002](pickford2002), p. 194). Orrorin also keeps teeth, jaws, a finger bone and part of a humerus ([Senut 2020](senut2020), PDF pp. 5–6). Whether the femur and the teeth are one species: “They were found a very long distance from each other” ([Harcourt-Smith 2010](harcourtSmith2010), p. 339).',
      sources: ['pickford2002', 'senut2020', 'harcourtSmith2010'],
    },
    unread: {
      text: 'Its describing paper, [Senut et al. 2001](doi:10.1016/S1251-8050(01)01529-4), and [Richmond & Jungers 2008](doi:10.1126/science.1154197); later papers read in full stand in.',
      sources: ['pickford2002', 'almecija2013'],
    },
    where: audited(
      'the point for Kapsomin (row 14d, 0.752917° N, 35.874972° E, its precision “high”)',
    ),
  },
  {
    id: 'ardi-aramis',
    name: 'Ardi, ARA-VP-6/500',
    walk: 'climbing',
    anatomy: 'pelvis, foot with a grasping big toe, hands',
    row: 'ardipithecus',
    walked: {
      text: 'Upright, and a climber. Its hip: “Ardipithecus was capable of nearly human-like hip extension during bipedal walking, but retained the capacity for powerful, ape-like hip extension during vertical climbing” ([Kozma et al. 2018](kozma2018), p. 4134), from the describers’ model of the pelvis. Its pelvis keeps “a structure present called the anterior inferior iliac spine … which indicates a strong attachment for both the iliofemoral ligament, which helps with balance during upright walking” ([Harcourt-Smith 2010](harcourtSmith2010), pp. 338–339). Its foot “has an opposable hallux (or big toe), which would make it the only hominin with such a primitive feature” (p. 338). Even a critic of the describers grants that its midfoot “is consistent with hypotheses of increased propulsive capabilities associated with an early form of bipedalism” ([Prang 2019](prang2019), p. 1).',
      sources: ['kozma2018', 'harcourtSmith2010', 'prang2019'],
    },
    argued: {
      text: 'What kind of climber, and what kind of ancestor. Its describers saw “specialist adaptations to careful climbing in the trees” and “no knuckle-walking features” ([Harcourt-Smith 2010](harcourtSmith2010), p. 338), and a monkey-like foot ([Prang 2019](prang2019), p. 2). Against: “the foot of Ar. ramidus is most similar to living chimpanzee and gorilla species among a large sample of anthropoid primates”, so upright walking “likely emerged in the context of semi-terrestrial quadrupedalism” ([Prang 2019](prang2019), pp. 1, 8); “Ardipithecus retains suspensory adapted hand morphologies shared with chimpanzees and bonobos” ([Prang et al. 2021](prang2021), p. 1). And the grasping toe: “it is difficult to see how its abducted hallux is compatible with terrestrial bipedality” ([Macchiarelli et al. 2020](macchiarelli2020), PDF p. 23). “Some researchers have even begun to question its hominin status” ([Harcourt-Smith 2010](harcourtSmith2010), p. 338).',
      sources: ['harcourtSmith2010', 'prang2019', 'prang2021', 'macchiarelli2020'],
    },
    who: {
      text: 'The describers’ own papers could not be read; their view is given as [Harcourt-Smith 2010](harcourtSmith2010) and [Prang 2019](prang2019) report it. The ape-like readings of the foot and hand share an author (Prang).',
      sources: ['harcourtSmith2010', 'prang2019', 'prang2021'],
    },
    when: {
      text: '“The dating of the deposits is very accurate at 4.4 Ma, based on underlying volcanic ash layers” ([Harcourt-Smith 2010](harcourtSmith2010), p. 337). 4.4 Ma here.',
      sources: ['harcourtSmith2010'],
    },
    what: {
      text: '“There are many parts of the skull, including most of the teeth. Below the neck, there is a rather crushed and distorted pelvis, most of the forearm and hands, and most of the lower leg and foot. There is an incomplete femur but sadly, no humerus or scapula, and little in the way of ribs or vertebrae” ([Harcourt-Smith 2010](harcourtSmith2010), pp. 337–338), with a brain of “between 300 and 350 cubic centimeters” (p. 338).',
      sources: ['harcourtSmith2010'],
    },
    unread: {
      text: 'The 2009 papers that describe it, [White et al. 2009](doi:10.1126/science.1175802) and [Lovejoy 2009](doi:10.1126/science.1175834) among them, found only in copies on unrelated sites, so cited by their DOIs and never quoted; its habitat is argued, wooded grassland or more open, and is the grasslands story’s.',
      sources: ['harcourtSmith2010', 'prang2019'],
    },
    where: audited(
      'the point for Aramis ARA-VP-6 (row 4b, 10.479° N, 40.43767° E, “high”), about 5 km from the Paleobiology Database’s',
    ),
  },
] as const satisfies readonly ApeFind[];
