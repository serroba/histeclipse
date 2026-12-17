/**
 * The apes' southern African finds (#1786): Little Foot, upright and a climber, its age argued
 * between 3.67 and under 2.8 million years; StW 431 and Sts 14, both argued, as ruled, their hips
 * and spines read two ways and their species too; the Taung child, a skull whose walking is read
 * from the adults; and Australopithecus sediba, about 2 million years ago, a closing pin past the
 * story's end, later than the first Homo and probably not our ancestor. The last part of
 * `APE_FINDS`: see `finds.ts`. Pure.
 */

import type { ApeFind, Claim } from './finds';
import { pbdb } from './places';

/** Sterkfontein's three finds share the Paleobiology Database's point for Member 4. */
const STERKFONTEIN: Claim = pbdb(
  'collection 21791, “Sterkfontein - Member 4”, which takes in the Type Site, the Extension Site, the West Pit and the Silberberg Grotto; shared by the three Sterkfontein finds here, so approximate',
);

/** The two readings of Member 4's age. */
const MEMBER_4_AGE: Claim = {
  text: 'Its age is argued. Old: “Our ages place the deposition of the bulk of Member 4 near 3.4 My, which is significantly older than the 2.61- to 2.07-My range previously proposed”, the younger flowstones being “most likely intrusive and younger than the breccia in which they are found” ([Granger et al. 2022](granger2022), pp. 5, 4). Young: Members 4 and 2 “are best estimated between ∼2.6 and 2.0 Ma … any date over ∼3.0 Ma for either Member 2 or 4 is biochronologically unlikely”, from the monkeys found with them ([Frost et al. 2022](frost2022), p. 3).',
  sources: ['granger2022', 'frost2022'],
};

export const SOUTH_FINDS = [
  {
    id: 'little-foot',
    name: 'Little Foot, StW 573',
    walk: 'climbing',
    anatomy: 'hip bones, limb lengths and strengths, the first neck vertebra',
    row: 'prometheus',
    walked: {
      text: 'Upright, and a climber. Its hip: “StW 573 and StW 431 … are consistently classified together with modern humans” ([Crompton et al. 2024](crompton2024), p. 163). Its limbs: longer than Lucy’s but in similar proportions, its forearm long like a gorilla’s ([Heaton et al. 2018](heaton2018), a preprint, pdf pp. 3, 42). Its bones’ strength: “Australopithecus individuals of varying body sizes spanning at least 0.5 Ma exhibit African ape–like interlimb strength proportions, indicating frequent arboreal behavior, and that the Australopithecus lower limb exhibits human-like intralimb strength proportions” ([Carlson et al. 2026](carlson2026), p. 1). Its neck: the atlas analyses “confirm the presence of an arboreal component in the positional repertoire of Australopithecus” ([Beaudet et al. 2020](beaudet2020), p. 1). Its foot is argued: one reading has it lacking “the ape-like ability to oppose the great toe”, “although its reliance on arboreality is clear in other parts of its skeleton”, as [Crompton et al.](crompton2024) put it (p. 166).',
      sources: ['crompton2024', 'heaton2018', 'carlson2026', 'beaudet2020'],
    },
    argued: {
      text: 'Its age, and its species. Old: “A previous cosmogenic isochron burial date of 3.67 ± 0.16 million years (My) places the A. prometheus skeleton StW 573 … similar in age to Australopithecus afarensis at Laetoli” ([Granger et al. 2022](granger2022), p. 1); from its molars, “The result of 3.6 Ma for Little Foot … falls within one standard deviation of” that date ([Thackeray 2024](thackeray2024), p. 3). Young: “Data on chert samples taken close to StW573 impose a maximum age for the fossil of 2.8 Ma – younger than the 3.67 Ma originally reported” ([Kramers & Dirks 2017](kramersDirks2017), Significance); “we find no support for the proposed ∼3.67 Ma date for the Stw 573 skeleton in the Silberberg Grotto” ([Frost et al. 2022](frost2022), p. 3). Its species: its finder’s A. prometheus, kept apart from A. africanus by the hip ([Crompton et al. 2024](crompton2024)), against “the morphology preserved by StW 573 does not support assigning that specimen to A. prometheus”, though “it also differs in meaningful ways from specimens conventionally attributed to A. africanus” ([Martin et al. 2025](martinStw2025), p. 1).',
      sources: [
        'granger2022',
        'thackeray2024',
        'kramersDirks2017',
        'frost2022',
        'crompton2024',
        'martinStw2025',
      ],
    },
    who: {
      text: 'Every source here for its climbing and for the 3.67 Ma date has R. J. Clarke, its finder, among its authors ([Heaton et al. 2018](heaton2018), [Beaudet et al. 2020](beaudet2020), [Crompton et al. 2024](crompton2024), [Carlson et al. 2026](carlson2026), [Granger et al. 2022](granger2022)); only [Thackeray 2024](thackeray2024) supports the old age without him. The young readings, [Frost et al. 2022](frost2022) and [Kramers & Dirks 2017](kramersDirks2017), are independent of each other and of Clarke.',
      sources: [
        'heaton2018',
        'beaudet2020',
        'crompton2024',
        'carlson2026',
        'granger2022',
        'thackeray2024',
        'frost2022',
        'kramersDirks2017',
      ],
    },
    when: {
      text: '3.67 ± 0.16 million years by cosmogenic burial dating ([Granger et al. 2022](granger2022), p. 1), or no older than 2.8 ([Kramers & Dirks 2017](kramersDirks2017)), or about 2.6 to 2.0 ([Frost et al. 2022](frost2022), p. 3): the dot sits at 3.67 Ma here, the radiometric date, and the card gives the others.',
      sources: ['granger2022', 'kramersDirks2017', 'frost2022'],
    },
    what: {
      text: 'Its foot bones were “first reported … as a partial foot, but later found to belong to a progressively more complete skeleton … it is now the most complete hominin individual prior to Homo ergaster KNM WT 15000” ([Crompton et al. 2024](crompton2024), p. 164).',
      sources: ['crompton2024'],
    },
    unread: {
      text: 'The first cosmogenic date, [Granger et al. 2015](doi:10.1038/nature14268); its skull’s description, [Clarke & Kuman 2019](doi:10.1016/j.jhevol.2019.06.005); the first report of its foot, of 1995; and the reply to [Kramers & Dirks 2017](kramersDirks2017).',
      sources: ['granger2022', 'crompton2024'],
    },
    where: STERKFONTEIN,
  },
  {
    id: 'stw-431',
    name: 'StW 431, a pelvis and spine',
    walk: 'argued',
    anatomy: 'hip bone, sacrum, lower spine and elbow',
    row: 'prometheus',
    walked: {
      text: 'Upright, its hip like ours. “StW 573 and StW 431 appear to resemble humans in having a long ischium compared with Sts 14 and KNM WT 15000 … StW 573 and StW 431 from Sterkfontein Member 4 are consistently classified together with modern humans” ([Crompton et al. 2024](crompton2024), p. 163).',
      sources: ['crompton2024'],
    },
    argued: {
      text: 'Upright, or climbing too. A trait of its buttock muscles, shared with Little Foot, “might be attributed to either, or both, tree climbing or bipedal walking in the hilly terrain” ([Crompton et al. 2024](crompton2024), p. 171); the bones of Australopithecus as a whole show “African ape–like interlimb strength proportions, indicating frequent arboreal behavior” ([Carlson et al. 2026](carlson2026), p. 1). Its describers read its elbow and small lower vertebrae as not those of a committed biped; their paper could not be read in full, so that is said, not quoted. And its species: StW 431 and Sts 14 “are unlikely to be conspecific” ([Fornai et al. 2021](fornai2021), p. 1).',
      sources: ['crompton2024', 'carlson2026', 'fornai2021'],
    },
    who: {
      text: '[Crompton et al. 2024](crompton2024) and [Carlson et al. 2026](carlson2026) share authors, R. J. Clarke among them; [Fornai et al. 2021](fornai2021) is another team.',
      sources: ['crompton2024', 'carlson2026', 'fornai2021'],
    },
    when: {
      text: `It lies “∼2.5 m higher and 2 to 3 m northwest within the same deposit” as samples whose “best fit age is 3.41 ± 0.11(0.14) My” ([Granger et al. 2022](granger2022), p. 4). ${MEMBER_4_AGE.text} 3.41 Ma here.`,
      sources: ['granger2022', 'frost2022'],
    },
    what: {
      text: '“StW 431, an adult individual that probably weighed considerably more than 40 kg, was possibly of male sex … the StW 431 sacrum is narrower and more elongated” ([Fornai et al. 2021](fornai2021), p. 2); “StW 431 is probably a relatively young individual”, with lesions on two lower vertebrae “likely due to early stages of brucellosis” ([Crompton et al. 2024](crompton2024), p. 171).',
      sources: ['fornai2021', 'crompton2024'],
    },
    unread: {
      text: 'Its description by Toussaint and colleagues, 2003, in the South African Journal of Science, which refused the download; later papers read in full stand in.',
      sources: ['fornai2021', 'crompton2024'],
    },
    where: STERKFONTEIN,
  },
  {
    id: 'sts-14',
    name: 'Sts 14, a pelvis and spine',
    walk: 'argued',
    anatomy: 'pelvis, sacrum and spine',
    row: 'africanus',
    walked: {
      text: 'Upright, and walking well. “Although clearly exhibiting the classic ‘basin shaped’ bipedal pelvis, Sts 14 …, AL 288-1 Australopithecus afarensis, MH2 Australopithecus sediba and KNM-WT 15000 occupy a position more peripheral to modern humans” ([Crompton et al. 2024](crompton2024), p. 163). “Hip extension capability was essentially human-like in Australopithecus afarensis and Australopithecus africanus, suggesting an economical walking gait” ([Kozma et al. 2018](kozma2018), p. 4134). In a thigh bone of its species, StW 522, the spongy bone “exhibits a modern human-like bipedal locomotor pattern” ([Georgiou et al. 2020](georgiou2020), p. 8416).',
      sources: ['crompton2024', 'kozma2018', 'georgiou2020'],
    },
    argued: {
      text: 'Climbing too. The limb bones of Australopithecus show “African ape–like interlimb strength proportions, indicating frequent arboreal behavior” ([Carlson et al. 2026](carlson2026), p. 1), against the human-like hip of [Georgiou et al.](georgiou2020): the two methods disagree for this species. An older human-like arm-to-leg ratio for it rested on an overestimate of Sts 14’s femur, as [Heaton et al. 2018](heaton2018) note (a preprint, pdf p. 7). And its species: “The probabilities of sampling morphologies as distinct as Sts 14 and StW 431 from a single species ranged from 1.3 to 2.5% for the human sample … they are unlikely to be conspecific” ([Fornai et al. 2021](fornai2021), p. 1).',
      sources: ['carlson2026', 'georgiou2020', 'heaton2018', 'fornai2021'],
    },
    who: {
      text: 'The climbing side, [Carlson et al. 2026](carlson2026) and [Heaton et al. 2018](heaton2018), shares authors with Little Foot’s finder’s team; [Georgiou et al. 2020](georgiou2020) is the Kivell and Skinner group’s, and [Kozma et al. 2018](kozma2018) another team’s.',
      sources: ['carlson2026', 'heaton2018', 'georgiou2020', 'kozma2018'],
    },
    when: {
      text: `“The exact provenience of Sts 14 is unknown but there are claims that it originated from sediments close to the top of Member 4” ([Fornai et al. 2021](fornai2021), p. 5), for which they give “between 2.61 and 2.07 Ma” (p. 5). ${MEMBER_4_AGE.text} 3.4 Ma here, the cosmogenic age of the member’s bulk.`,
      sources: ['fornai2021', 'granger2022', 'frost2022'],
    },
    what: {
      text: '“In Sts 14, the unfused apophyses of the iliac crests and ischial tuberosities and the partially fused epiphyseal plates of the sacral alae suggest an age of about 15 years … Its acetabulum … predicts a body size of 25.4 kg, and the pubic morphology suggests a female sex” ([Fornai et al. 2021](fornai2021), p. 2). It “was said to be found within a single block not far from Sts 5 (‘Mrs. Ples’)” (p. 5).',
      sources: ['fornai2021'],
    },
    unread: {
      text: 'Its fuller descriptions, of 1972 and 1995, from before the web; later papers read in full stand in.',
      sources: ['fornai2021'],
    },
    where: STERKFONTEIN,
  },
  {
    id: 'taung-child',
    name: 'The Taung child',
    walk: 'argued',
    anatomy: 'a child’s skull: where the spine met it',
    row: 'africanus',
    walked: {
      text: 'Upright, by its skull alone. Dart “cited the relatively anterior placement of the foramen magnum as evidence that Au. africanus placed ‘greater reliance…upon the feet as organs of progression’, thus freeing the hands from their role as ‘accessory organs of locomotion’” ([Rowan & Wood 2024](rowanWood2024), p. 2).',
      sources: ['rowanWood2024'],
    },
    argued: {
      text: 'A child’s skull cannot settle it: no bone of its limbs survives, so its walking is read from the adults at Sterkfontein, Sts 14 and StW 431, which are argued both ways on their cards. Whether they are its species is argued too: “Strictly speaking, only one unequivocal A. africanus specimen exists: the Taung child … These analyses confirm that A. africanus is a poorly defined taxon” ([Macho et al. 2026](macho2026), p. 1).',
      sources: ['macho2026'],
    },
    when: {
      text: 'Two readings. By a uranium–lead date on a flowstone above it and palaeomagnetism, “the time interval 2.96–3.03 Ma” ([Macho et al. 2026](macho2026), p. 2); by its monkeys, “e.g., ∼2.8 to 2.4 Ma” ([Frost et al. 2022](frost2022), p. 3), and 2.8–2.0 Ma in their table. 3.0 Ma here, about the middle of the radiometric interval.',
      sources: ['macho2026', 'frost2022'],
    },
    what: {
      text: 'Bones of the forearm and fingers were in the rock, but “these proved too fragmentary and too friable to develop …”, so “the skull and the natural endocranial cast (i.e. brain-cast) were all that remained of the Taung juvenile’s skeleton” ([Rowan & Wood 2024](rowanWood2024), p. 2).',
      sources: ['rowanWood2024'],
    },
    unread: {
      text: 'Its description, [Dart 1925](doi:10.1038/115195a0), quoted only as [Rowan & Wood 2024](rowanWood2024) give it.',
      sources: ['rowanWood2024'],
    },
    where: {
      text: 'Its point is that of the Taung Skull Fossil Site, component 915-003 of a World Heritage site, as [Wikidata](taungWikidata) gives it; [Kuhn et al. 2016](kuhn2016)’s map caption reads “The Buxton-Norlim Limeworks is 16 km south west of Taung”, which agrees. The Paleobiology Database’s point is 294 km off and is not used. Exactly where in the quarry is unknown: “the exact provenance of the Taung child has been lost during mining operations” ([Macho et al. 2026](macho2026), p. 2).',
      sources: ['taungWikidata', 'kuhn2016', 'macho2026'],
    },
  },
  {
    id: 'sediba-malapa',
    name: 'Australopithecus sediba, Malapa: after the story’s end',
    walk: 'climbing',
    anatomy: 'hip, knee, ankle, lower back, arms and hands',
    row: 'sediba',
    walked: {
      text: 'Upright, and a climber. “Numerous features of the hip, knee, and ankle indicate that Au. sediba was a habitual biped”, with “an australopith pattern of long upper limbs, a high brachial index … long, robust, and curved manual phalanges” ([Berger et al. 2010](berger2010), p. 202). “MH2 possessed a lower back consistent with lumbar lordosis and other adaptations to bipedalism”, and “A. sediba used its lower back in both bipedal and arboreal positional behaviors” ([Williams et al. 2021](williams2021), p. 1). Its finger bones resemble great apes’, “signaling a hand used primarily for locomotion” ([Syeda et al. 2025](syeda2025), p. 7). Its foot walked another way: it “is indistinguishable from extant African apes in the angular configuration of its rearfoot, which strongly suggests that it lacked a longitudinal arch” ([Prang 2015](prang2015), p. 1).',
      sources: ['berger2010', 'williams2021', 'syeda2025', 'prang2015'],
    },
    argued: {
      text: 'Our ancestor, or a late cousin. Its describers named it “a new species of Homo-like australopith” ([Berger et al. 2010](berger2010)). Against: it “postdates earliest Homo by 800,000 years … it is highly unlikely that A. sediba is ancestral to Homo” ([Du & Alemseged 2019](du2019), p. 1); Malapa “may sample a more recent part of the Au. africanus lineage” ([Rowan & Wood 2024](rowanWood2024), p. 4). It closes the story because it shows climbing australopiths lived on beside the first Homo, not because it led to us.',
      sources: ['berger2010', 'du2019', 'rowanWood2024'],
    },
    who: {
      text: 'The walking and climbing papers share authors with its describers, Berger in all three; [Prang 2015](prang2015) is a single author’s, though he co-wrote the lower-back paper, and [Du & Alemseged 2019](du2019) is another team’s.',
      sources: ['prang2015', 'du2019'],
    },
    when: {
      text: '“dated to 1.977 million years (Ma) ago” ([Du & Alemseged 2019](du2019), p. 1); first given as “1.95 to 1.78 million years” ([Berger et al. 2010](berger2010), p. 195); 2.3–2.0 Ma by its monkeys ([Frost et al. 2022](frost2022), Table 2). 1.98 Ma here: half a million years after the story’s end, a closing pin.',
      sources: ['du2019', 'berger2010', 'frost2022'],
    },
    what: {
      text: '“MH1 is a juvenile individual represented by a partial cranium, fragmented mandible, and partial postcranial skeleton … MH2 is an adult individual represented by isolated maxillary teeth, a partial mandible, and partial postcranial skeleton” ([Berger et al. 2010](berger2010), p. 195), MH1’s brain at least “420 cm3” (p. 196); later, “A complete talus and calcaneus” ([Prang 2015](prang2015), p. 1) and MH2’s lower back ([Williams et al. 2021](williams2021)).',
      sources: ['berger2010', 'prang2015', 'williams2021'],
    },
    unread: {
      text: 'The papers of 2011 and 2013 on its foot, hand and walk, [DeSilva et al. 2013](doi:10.1126/science.1232999) among them; later papers read in full stand in.',
      sources: ['williams2021', 'prang2015'],
    },
    where: pbdb('collection 95150, “Malapa Cave”, “based on nearby landmark”: approximate'),
  },
] as const satisfies readonly ApeFind[];
