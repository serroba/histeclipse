/**
 * The apes' East African finds (#1786), about 3.7 to 3.2 million years ago: the Laetoli footprints
 * of Sites G and S, an upright, human-like walk, and of Site A, argued as a second biped by one
 * team; the Burtele foot with its grasping big toe, unassigned in 2012 and A. deyiremeda's since
 * 2025; the Dikika child's foot; and Lucy, with the First Family's feet beside her. The second
 * part of `APE_FINDS`: see `finds.ts`. Pure.
 */

import type { Claim } from './finds';
import type { ApeFind } from './finds';
import { pbdb } from './places';

/** Laetoli's three sites share the Paleobiology Database's point for Locality 8. */
const LAETOLI = (site: string): Claim =>
  pbdb(
    `collection 21800, “Laetoli - Loc. 8”, shared by the three Laetoli sites here; ${site}, so the point is approximate`,
  );

/** Who walked at Sites G and S. */
const MAKERS =
  '“It is generally accepted that Australopithecus afarensis produced the footprints at sites G and S (but see refs. 12,30–32)” ([McNutt et al. 2021](mcnutt2021), p. 469).';

export const EAST_FINDS = [
  {
    id: 'laetoli-g',
    name: 'The Laetoli footprints, Site G',
    walk: 'ground',
    anatomy: 'footprints: heel, arch and toes, and how deep each pressed',
    row: 'afarensis',
    walked: {
      text: `Upright, with an extended, human-like leg. “the Laetoli hominins walked with weight transfer most similar to the economical extended limb bipedalism of humans” ([Raichlen et al. 2010](raichlen2010), p. 1); “our results provide the earliest unequivocal evidence of human-like bipedalism in the fossil record” (p. 2). “The relative step widths of footprints from sites G and S fall squarely within the modern human distribution” ([McNutt et al. 2021](mcnutt2021), p. 469). ${MAKERS}`,
      sources: ['raichlen2010', 'mcnutt2021'],
    },
    argued: {
      text: 'How human: “researchers have argued over whether the Laetoli hominins walked with a modern human-like extended limb gait …, or a more ape-like form of bipedalism” ([Raichlen et al. 2010](raichlen2010), p. 1), and only the G1 trail was tested: “We did not analyze the G2/3 set of footprints, since they were likely made by two individuals walking one behind the other” (p. 2). The main later study for a gait unlike ours, [Hatala, Demes & Richmond 2016](doi:10.1098/rspb.2016.0235), could not be read. Who walked together: “an adult and a child (probably a parent–offspring pair)” was the first reading, as [Nakahashi 2025](nakahashi2025) gives it (p. 1); from how people fall into step, “the trackmakers were more likely to be an adult male–female pair than a parent–offspring one” ([Nakahashi 2025](nakahashi2025), p. 1); “The most parsimonious option is that sex and age of the hominins represented at Site G cannot be determined” ([Masao et al. 2016](masao2016), p. 20).',
      sources: ['raichlen2010', 'nakahashi2025', 'masao2016'],
    },
    when: {
      text: '“the earliest bipedal hominin tracks … dated to 3.66 million years ago (Ma)” ([Masao et al. 2016](masao2016), p. 4), in the Footprint Tuff, whose “overall deposition time was estimated in weeks” (p. 8). 3.66 Ma here.',
      sources: ['masao2016'],
    },
    what: {
      text: '“These hominin trackways were found in 1978 at Site G (Locality 8) and were referred to three individuals (G1, G2, G3) of different body size: the smallest individual, G1, walked side by side on the left of the largest individual, G2, while the intermediate-sized individual, G3, superimposed its feet over those of G2” ([Masao et al. 2016](masao2016), p. 4); their prints average “180 mm for G1, 225 mm for G2 and 209 mm for G3” (p. 17).',
      sources: ['masao2016'],
    },
    unread: {
      text: 'Its first description, [Leakey & Hay 1979](doi:10.1038/278317a0); later papers read in full stand in.',
      sources: ['masao2016'],
    },
    where: LAETOLI('Site G is in Locality 8'),
  },
  {
    id: 'laetoli-s',
    name: 'The Laetoli footprints, Site S',
    walk: 'ground',
    anatomy: 'footprints: heel, arch and big toe',
    row: 'afarensis',
    walked: {
      text: `Upright, as at Site G. “The overall morphology of the S1 tracks matches those at Site G … the heel has an oval shape and is pressed deeply into the ground; the medial side of the arch is higher than the lateral one … The adducted hallux extends more anteriorly than the other toes in all visible footprints” ([Masao et al. 2016](masao2016), p. 15); “these hominins were all walking at similar low speed” (p. 17). ${MAKERS}`,
      sources: ['masao2016', 'mcnutt2021'],
    },
    argued: {
      text: 'How tall, and so how varied one species was: “stature and mass estimates for S1 and S2 (about 165 cm and 44.7 kg, and 146 cm and 39.5 kg, respectively) are higher than those obtained for G1, G2 and G3” ([Masao et al. 2016](masao2016), p. 17); “The predicted stature of S1 exceeds any australopithecine” (p. 19); yet the authors warn that estimates from modern people “are probably exaggerations” (p. 17). Another team gives S1 “161–168 cm” ([McNutt et al. 2021](mcnutt2021), p. 470).',
      sources: ['masao2016', 'mcnutt2021'],
    },
    when: {
      text: 'The tracks “belong to the Footprint Tuff” with “a very good margin of confidence”, though “it is not possible to assess with reasonable confidence” whether they lie at the same level as Site G’s ([Masao et al. 2016](masao2016), p. 19). 3.66 Ma here.',
      sources: ['masao2016'],
    },
    what: {
      text: '“In 2015, fourteen hominin tracks … were unearthed in three test-pits”, “clearly referable to a single individual trackway, with an estimated total length of 32 m … approximately parallel to the G1 and G2/3 trackways”, and “one more track referable to a second individual (S2)” ([Masao et al. 2016](masao2016), p. 4).',
      sources: ['masao2016'],
    },
    where: LAETOLI(
      '“The new Site S (situated within Locality 8) is located about 150 m to the south of Site G” as [Masao et al. 2016](masao2016) put it (p. 4)',
    ),
  },
  {
    id: 'laetoli-a',
    name: 'The Laetoli footprints, Site A',
    walk: 'argued',
    anatomy: 'five footprints: foot shape and a cross-stepping gait',
    row: 'laetoli-a',
    walked: {
      text: 'A second biped, with another foot. “the inferred foot proportions, gait parameters and 3D morphologies of footprints at site A are readily distinguished from those at site G, indicating that a minimum of two hominin taxa with different feet and gaits coexisted at Laetoli” ([McNutt et al. 2021](mcnutt2021), p. 468); “the site A footprints were made by a bipedal hominin with a distinct and presumably more primitive foot than A. afarensis. The gross shape of the foot is chimpanzee-like, with slight hallucial divergence and perhaps some midfoot mobility” (p. 471).',
      sources: ['mcnutt2021'],
    },
    argued: {
      text: 'A bear, or a child of Lucy’s species. An earlier study found circus bears’ “short steps and relatively wide feet were a close match to the site A footprints”, as [McNutt et al.](mcnutt2021) report it (p. 468); they answer that “Cross-stepping is improbable, and perhaps impossible, when bears or chimpanzees walk bipedally” (p. 469) and that “Laetoli is devoid of ursid fossils” (p. 469), so a bear is “unlikely, but not impossible” (p. 469). “It is plausible that the site A tracks were made by a juvenile A. afarensis, but this hypothesis is undermined by a distinct footprint morphology” (p. 470).',
      sources: ['mcnutt2021'],
    },
    who: {
      text: 'One team only: [McNutt et al. 2021](mcnutt2021) re-excavated the prints, and no independent study of them was read. The bear reading is given only as they report it.',
      sources: ['mcnutt2021'],
    },
    when: {
      text: 'Found “at Laetoli site A within locality 7, a 490 m2 area dated to 3.66 million years ago (Ma)” ([McNutt et al. 2021](mcnutt2021), p. 468). 3.66 Ma here.',
      sources: ['mcnutt2021'],
    },
    what: {
      text: '“In 1976, Peter Jones and Philip Leakey discovered five consecutive bipedal footprints at Laetoli site A” ([McNutt et al. 2021](mcnutt2021), p. 468); re-excavated, “The hallucial impression is clearly defined and is about 30 mm wide. Crucially, we exposed the impression of the second digit” (p. 469).',
      sources: ['mcnutt2021'],
    },
    where: LAETOLI('Site A is in Locality 7, which has no collection of its own'),
  },
  {
    id: 'burtele-foot',
    name: 'The Burtele foot, BRT-VP-2/73',
    walk: 'climbing',
    anatomy: 'a foot with a grasping big toe',
    row: 'deyiremeda',
    walked: {
      text: 'A climber’s foot that also walked upright. It is “more similar to the earlier Ardipithecus ramidus in possessing an opposable great toe” ([Haile-Selassie et al. 2012](haileSelassie2012), p. 565); “retained a grasping capacity that would allow it to exploit arboreal settings more effectively” (p. 568); yet “when on the ground it was at least facultatively bipedal, although it may have practiced bipedality in a novel fashion probably similar to Ar. ramidus. Unlike Au. afarensis, it did not have a longitudinal pedal arch” (p. 568). In 2025 its finders call it “conclusive evidence that arboreality was a significant component of the positional behaviour of this australopith” ([Haile-Selassie et al. 2025](haileSelassie2025), p. 640), with toe joints that bent back “during push-off among plantigrade bipeds” (p. 645).',
      sources: ['haileSelassie2012', 'haileSelassie2025'],
    },
    argued: {
      text: 'Whose foot. In 2012: “the taxonomic affinity of BRT-VP-2/73 is currently indeterminate” ([Haile-Selassie et al. 2012](haileSelassie2012), p. 568). In 2025: “We also find it parsimonious to attribute the BRT foot to this species based on the absence of other hominin species at BRT” ([Haile-Selassie et al. 2025](haileSelassie2025), p. 640), A. deyiremeda, by a child’s jaw that “most likely eroded out from the same stratigraphic horizon as the BRT foot”, found “approximately 300 m northeast” (p. 642): near the foot, not with it. The same paper gives the other reading: “The primitive aspects of the BRT foot could suggest a taxonomic attribution to a late-surviving species of Ardipithecus” (p. 646). And A. deyiremeda itself is argued: the validity of such species “has been questioned on various grounds including inadequate morphological distinction, small sample size or poor preservation” (p. 640); for it, its upper jaw is “significantly different from A. afarensis” ([Hanegraef et al. 2024](hanegraef2024), p. 454), though that jaw is a youngster’s and might “have become more similar to the other Australopithecus specimens had it grown up” (p. 462). What all agree: it is “the strongest evidence for the presence of a non-A. afarensis species during the mid-Pliocene of eastern Africa” ([Haile-Selassie et al. 2025](haileSelassie2025), p. 640).',
      sources: ['haileSelassie2012', 'haileSelassie2025', 'hanegraef2024'],
    },
    who: {
      text: 'Both descriptions are its finders’ (Haile-Selassie, Saylor, Deino and Levin in both); the 2025 paper adds Prang, who also wrote the Dikika and Ardi foot studies here. The species’ jaw study, [Hanegraef et al. 2024](hanegraef2024), shares authors with Kenyanthropus’s namers.',
      sources: ['haileSelassie2012', 'haileSelassie2025', 'hanegraef2024'],
    },
    when: {
      text: 'The ash below it is “dated by the 40Ar/39Ar method to 3.469 ± 0.008 Myr ago”, and sedimentation rates “indicate an age of between 3.2 and 3.4 Myr ago” ([Haile-Selassie et al. 2012](haileSelassie2012), p. 569); in 2025, “contemporaneous with WYT-VP-2 (3.47–3.33 Myr)” ([Haile-Selassie et al. 2025](haileSelassie2025), p. 646). 3.4 Ma here.',
      sources: ['haileSelassie2012', 'haileSelassie2025'],
    },
    what: {
      text: '“eight mostly intact bony elements of a right foot: complete first, second, fourth metatarsals; head of third metatarsal; three proximal phalanges (rays 1, 2 and 4); and one middle phalanx (ray 2)” ([Haile-Selassie et al. 2012](haileSelassie2012), p. 565), found in 2009 “eroding out of an unconsolidated sandstone horizon” (SI p. 8).',
      sources: ['haileSelassie2012'],
    },
    unread: {
      text: 'The naming of A. deyiremeda, [Haile-Selassie et al. 2015](doi:10.1038/nature14448); later papers read in full stand in.',
      sources: ['haileSelassie2025', 'hanegraef2024'],
    },
    where: {
      text: 'Its point is converted from the grid reference its paper prints for the Burtele tuff below it, “UTM 668218 m E, 1268787 m N, zone 37P” ([Haile-Selassie et al. 2012](haileSelassie2012), SI p. 9): 11.4735° N, 40.5422° E.',
      sources: ['haileSelassie2012'],
    },
  },
  {
    id: 'selam-dikika',
    name: 'The Dikika child’s foot, DIK-1-1',
    walk: 'climbing',
    anatomy: 'a child’s ankle and foot bones',
    row: 'afarensis',
    walked: {
      text: 'Upright, with a grasping streak. “The ankle is human-like in having a moderately wedged talar trochlea … positioning the tibia orthogonally over the foot, as in A. afarensis adults”; “juvenile A. afarensis individuals already had many of the bipedal features found in adult specimens”, but “they also had medial cuneiform traits associated with increased hallucal mobility and a more gracile calcaneal tuber” ([DeSilva et al. 2018](desilva2018), p. 1). “increased mobility at the hallucal tarsometatarsal joint may have been advantageous during the exploitation of arboreal resources for sustenance or safety” (p. 4).',
      sources: ['desilva2018'],
    },
    argued: {
      text: 'A child’s climbing or a species’: “Selection for traits associated with juvenile pedal grasping in the context of arboreality or infant dependency may offer a new perspective for the retention of ape-like traits in the occasionally arboreal but otherwise more terrestrial, adult A. afarensis” ([DeSilva et al. 2018](desilva2018), p. 4). Its low arch too: “It is unclear whether this low arch persisted into adulthood or characterized the species or genus in general” (p. 2).',
      sources: ['desilva2018'],
    },
    when: {
      text: '“a nearly complete, 3.32-million-year-old juvenile foot of A. afarensis” ([DeSilva et al. 2018](desilva2018), p. 1); the child died at “2 years and 5 months” ([Gunz et al. 2020](gunz2020), p. 4). 3.32 Ma here.',
      sources: ['desilva2018', 'gunz2020'],
    },
    what: {
      text: '“DIK-1-1f is a left foot found during excavation by D. Geraads on 21 January 2002 at Dikika, Ethiopia … about a meter away from the skull of the DIK-1-1 skeleton”; it “preserves all of the tarsals, the bases of all five metatarsals, and partial shafts of all but the first metatarsal” ([DeSilva et al. 2018](desilva2018), p. 1).',
      sources: ['desilva2018'],
    },
    unread: {
      text: 'Its skeleton’s first description, [Alemseged et al. 2006](doi:10.1038/nature05047), and its shoulder blade; [DeSilva et al. 2018](desilva2018), with Alemseged an author, stands in.',
      sources: ['desilva2018'],
    },
    where: pbdb(
      'collection 69088, “Dikika - DIK.1”, “estimated from map”, on the south bank of the Awash: approximate',
    ),
  },
  {
    id: 'lucy-hadar',
    name: 'Lucy, A.L. 288-1',
    walk: 'climbing',
    anatomy: 'arm and leg bone strength, hip, ankle',
    row: 'afarensis',
    walked: {
      text: 'Upright on the ground, and often in the trees. Her arm and leg bones’ strengths are “intermediate between those of modern humans and chimpanzees, indicating more mechanical loading of the forelimb than in modern humans, and by implication, a significant arboreal locomotor component” ([Ruff et al. 2016](ruff2016), p. 1): “Although bipedal when on the ground, the limb bone structural proportions of A.L. 288–1 provide evidence for substantially more arboreal, i.e., climbing behavior than either modern humans or Homo erectus” (p. 19). With more individuals, Lucy’s are “intermediate between those of modern humans and chimpanzees, but closer to chimpanzees” ([Carlson et al. 2026](carlson2026), p. 2). Her walk “may have differed slightly from that of later Homo” ([Ruff et al. 2016](ruff2016), p. 18), and she “likely possessed asymptomatic flat feet” ([DeSilva & Throckmorton 2010](desilva2010), p. 1).',
      sources: ['ruff2016', 'carlson2026', 'desilva2010'],
    },
    argued: {
      text: 'How much she climbed. Her species’ joints point to the ground: “A. afarensis was the most terrestrially adapted australopith despite the importance of arboreality throughout much of early hominin evolution” ([Prabhat et al. 2021](prabhat2021), p. 1). The older objection, that ape-like traits were leftovers, is given here only by its critics: “the possibility that early hominins retained primitive traits (such as relatively long upper limbs) of little contemporaneous adaptive significance” ([Ruff et al. 2016](ruff2016), p. 1), which they answer with bone that remodels in life. Her death is argued too: her fractures were read as a fall “of ~13 m”, as [Fannin et al. 2024](fannin2024) report it (p. 148); a reply proposes a mudslide or an animal attack instead. Neither paper could be read.',
      sources: ['prabhat2021', 'ruff2016', 'fannin2024'],
    },
    who: {
      text: 'The two bone-strength studies share an author, Ruff; Kappelman, who proposed the fall, co-wrote [Ruff et al. 2016](ruff2016). The joint study, [Prabhat et al. 2021](prabhat2021), is from the DeSilva and Prang group. Ward, Latimer and Lovejoy’s case that the climbing traits are leftovers could not be read.',
      sources: ['ruff2016', 'prabhat2021'],
    },
    when: {
      text: '“a 3.18 Myr-old female Australopithecus” ([DeSilva & Throckmorton 2010](desilva2010), p. 1); “3.2 Myr” ([Ruff et al. 2016](ruff2016), p. 1). 3.18 Ma here.',
      sources: ['desilva2010', 'ruff2016'],
    },
    what: {
      text: 'One of “the very few early hominin (3.2 Myr) individuals to preserve relatively complete upper and lower limb bone elements … A.L. 288–1 is a young adult female” ([Ruff et al. 2016](ruff2016), p. 2), about “28.9 kg” ([Carlson et al. 2026](carlson2026), p. 2). Beside her, the First Family of locality A.L. 333, “dated to 3.2 Ma (with body masses ranging from 24.5 to 63.6 kg)” ([Masao et al. 2016](masao2016), p. 20), whose heel bones “are human-like” ([DeSilva et al. 2018](desilva2018), p. 1) and whose foot is argued as arched, as a 2011 study is reported in [Haile-Selassie et al. 2025](haileSelassie2025) (p. 646), or “low or partial relative to modern humans” ([DeSilva et al. 2018](desilva2018), p. 2).',
      sources: ['ruff2016', 'carlson2026', 'masao2016', 'desilva2018', 'haileSelassie2025'],
    },
    unread: {
      text: 'Her first description (Johanson and colleagues, 1982); the fall, [Kappelman et al. 2016](doi:10.1038/nature19332), and its reply, [Charlier et al. 2018](doi:10.1177/0025817217749504); and the arched fourth metatarsal of A.L. 333, [Ward, Kimbel & Johanson 2011](doi:10.1126/science.1201463).',
      sources: ['ruff2016', 'fannin2024'],
    },
    where: pbdb('collection 21784, “Hadar - AL.288”'),
  },
] as const satisfies readonly ApeFind[];
