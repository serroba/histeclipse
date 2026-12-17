/**
 * What the apes story shows both ways (#1786): whether Sahelanthropus walked upright; whether the
 * earliest finds are on our line; one species or several about 3.5 million years ago; how much
 * these hominins still climbed; how old the Sterkfontein fossils are; and why upright walking
 * began. Each side in its own papers' words, and where the studies on a side share authors, said
 * so. Papers not read are given only as the papers read report them, and said so; the view that
 * the climbing traits were leftovers is given only through its critics, its own papers unread.
 *
 * Pure.
 */

import type { Claim } from './finds';

export interface Dispute {
  readonly id: 'sahelanthropus' | 'our-line' | 'species' | 'climbing' | 'sterkfontein' | 'why';
  readonly title: string;
  readonly claims: readonly Claim[];
}

export const DISPUTES: readonly Dispute[] = [
  {
    id: 'sahelanthropus',
    title: 'Did Sahelanthropus walk upright?',
    claims: [
      {
        text: 'Yes, two teams say. The femur “is most parsimonious with habitual bipedality, and the ulnae preserve evidence of substantial arboreal behavior” ([Daver et al. 2022](daver2022), PDF p. 3); it has “a femoral tubercle, a feature only found in bipedal hominins”, so Sahelanthropus walked upright habitually, “but not obligate” ([Williams et al. 2026](williams2026), pp. 1, 9).',
        sources: ['daver2022', 'williams2026'],
      },
      {
        text: 'No, one group says, in two papers that share four authors. “the TM 266 partial femur lacks any feature consistent with regular bouts of terrestrial bipedal travel” ([Macchiarelli et al. 2020](macchiarelli2020), PDF p. 23); “The most parsimonious interpretation of the femoral evidence of S. tchadensis is not consistent with habitual bipedality” ([Cazenave et al. 2025](cazenave2025), PDF p. 10).',
        sources: ['macchiarelli2020', 'cazenave2025'],
      },
      {
        text: 'And whether the bones are Toumaï’s kind at all is inferred, not shown: “none of these limb bones can be reliably ascribed to any hominin craniodental specimen found at TM 266” ([Daver et al. 2022](daver2022), PDF p. 3). Whether the skull lay in the rock it is dated by is argued by the leader of its field trip: “neither of these fossils was found in situ” ([Beauvilain 2008](beauvilain2008), p. 165).',
        sources: ['daver2022', 'beauvilain2008'],
      },
    ],
  },
  {
    id: 'our-line',
    title: 'Are the earliest finds on our line?',
    claims: [
      {
        text: 'Possibly. “possible hominins have been found as far back as the latest Miocene of Africa …: Sahelanthropus (~7 Ma), Orrorin (~6 Ma), and Ardipithecus kadabba (~5.8–5.2 Ma)” ([Almécija et al. 2021](almecija2021), MS p. 11); “Our results suggest that Sahelanthropus was an early biped that evolved from a Pan-like Miocene ape ancestor” ([Williams et al. 2026](williams2026), p. 1). Orrorin’s describers put it on our line and the australopiths off it ([Pickford et al. 2002](pickford2002), p. 202).',
        sources: ['almecija2021', 'williams2026', 'pickford2002'],
      },
      {
        text: 'Doubted. “others question the feasibility of identifying the earliest hominins among the diverse Miocene apes” ([Almécija et al. 2021](almecija2021), MS pp. 11–12); “bipedalism can no longer be seen as a requirement for inclusion in the hominin clade” if Sahelanthropus is a hominin without it ([Macchiarelli et al. 2020](macchiarelli2020), PDF p. 23); Toumaï is an ape ([Wolpoff et al. 2006](wolpoff2006), p. 47). The dataset of [Smith & Reynolds 2026](smithReynolds2026) codes Sahelanthropus and Orrorin “probable / contested”.',
        sources: ['almecija2021', 'macchiarelli2020', 'wolpoff2006', 'smithReynolds2026'],
      },
      {
        text: 'And what the common ancestor was like. Chimpanzee-like, a climber that hung from branches: “humans and chimpanzees evolved from an ancestor with suspensory adaptations” ([Prang et al. 2021](prang2021), title), and Ardi’s foot is “most similar to living chimpanzee and gorilla species” ([Prang 2019](prang2019), p. 1). Unlike any living ape: “Current evidence suggests that hominins originated in Africa from Miocene ape ancestors unlike any living species” ([Almécija et al. 2021](almecija2021), MS p. 1). The Ardi team’s own view, a generalised ancestor, could not be read.',
        sources: ['prang2021', 'prang2019', 'almecija2021'],
      },
    ],
  },
  {
    id: 'species',
    title: 'One species about 3.5 million years ago, or several?',
    claims: [
      {
        text: 'Several. The Burtele foot “indicates the presence of more than one hominin species at the beginning of the Late Pliocene” ([Haile-Selassie et al. 2012](haileSelassie2012), p. 565); the Laetoli A prints show “a minimum of two hominin taxa with different feet and gaits” ([McNutt et al. 2021](mcnutt2021), p. 468); upper jaws “quantitatively support the species status of K. platyops and A. deyiremeda” ([Hanegraef et al. 2024](hanegraef2024), p. 454). Kenyanthropus platyops, a skull from Lomekwi of “3.3 to 3.5 Myr” (p. 454), has no card: it keeps no bone that tells how it walked, and its describing paper could not be read.',
        sources: ['haileSelassie2012', 'mcnutt2021', 'hanegraef2024'],
      },
      {
        text: 'Fewer. Except for A. afarensis, these species’ validity “has been questioned on various grounds including inadequate morphological distinction, small sample size or poor preservation” ([Haile-Selassie et al. 2025](haileSelassie2025), p. 640); the Kenyanthropus skull’s differences were said to be “caused by deformation”, as [Hanegraef et al. 2024](hanegraef2024) report [White 2003](doi:10.1126/science.1078294) (p. 454), and A. bahrelghazali “has received little acceptance” (p. 454). The sceptics’ own papers could not be read; the studies for several species are their finders’ or share authors with them.',
        sources: ['haileSelassie2025', 'hanegraef2024'],
      },
    ],
  },
  {
    id: 'climbing',
    title: 'How much did they still climb?',
    claims: [
      {
        text: 'Often, and on purpose: bone that remodels in life shows it. Lucy’s “limb bone structural proportions … provide evidence for substantially more arboreal, i.e., climbing behavior than either modern humans or Homo erectus” ([Ruff et al. 2016](ruff2016), p. 19); Australopithecus shows “African ape–like interlimb strength proportions, indicating frequent arboreal behavior”, early Homo “an unambiguous departure from arboreality by ∼1.8 Ma” ([Carlson et al. 2026](carlson2026), p. 1); A. deyiremeda gives “conclusive evidence that arboreality was a significant component” ([Haile-Selassie et al. 2025](haileSelassie2025), p. 640). Ardi “retained the capacity for powerful, ape-like hip extension during vertical climbing” ([Kozma et al. 2018](kozma2018), p. 4134). The two bone-strength studies share an author.',
        sources: ['ruff2016', 'carlson2026', 'haileSelassie2025', 'kozma2018'],
      },
      {
        text: 'Less, at least some of them. “A. afarensis was the most terrestrially adapted australopith” ([Prabhat et al. 2021](prabhat2021), p. 1); adults were “occasionally arboreal but otherwise more terrestrial” ([DeSilva et al. 2018](desilva2018), p. 4); an A. africanus thigh bone “exhibits a modern human-like bipedal locomotor pattern” ([Georgiou et al. 2020](georgiou2020), p. 8416), against the bone-strength reading for its species. The older view, that the ape-like traits were leftovers of little use, is given here only through its critics: “the possibility that early hominins retained primitive traits … of little contemporaneous adaptive significance” ([Ruff et al. 2016](ruff2016), p. 1); its own papers, by Latimer, Lovejoy and Ward, could not be read.',
        sources: ['prabhat2021', 'desilva2018', 'georgiou2020', 'ruff2016'],
      },
    ],
  },
  {
    id: 'sterkfontein',
    title: 'How old are the Sterkfontein fossils?',
    claims: [
      {
        text: 'About 3.7 to 3.4 million years, by cosmogenic burial dating: Little Foot “3.67 ± 0.16”, Member 4 “near 3.4 My” ([Granger et al. 2022](granger2022), pp. 1, 5), the U–Pb flowstones that say younger being “stratigraphically intrusive” (p. 1); a molar-shape date agrees for Little Foot, “3.6 Ma” ([Thackeray 2024](thackeray2024), p. 3). Granger and colleagues include Little Foot’s finder.',
        sources: ['granger2022', 'thackeray2024'],
      },
      {
        text: 'About 2.6 to 2.0 million years, by the monkeys and the flowstones: “there are no hominin sites in South Africa significantly older than ∼2.8 Ma” ([Frost et al. 2022](frost2022), p. 1); the same cosmogenic data allow Little Foot “a maximum age for the fossil of 2.8 Ma” ([Kramers & Dirks 2017](kramersDirks2017), Significance). The dots sit at the cosmogenic ages; the cards give both.',
        sources: ['frost2022', 'kramersDirks2017'],
      },
    ],
  },
  {
    id: 'why',
    title: 'Why did they stand up?',
    claims: [
      {
        text: 'No answer can be tested directly: “There are numerous adaptive explanations for the origin of bipedalism … that are inherently difficult to test directly” ([Prang 2019](prang2019), p. 1). The middle view: “Bipedalism would have emerged due to the selection pressures created by the progressive fragmentation of forested habitats and the need for terrestrial travel from one feeding patch to the next” ([Almécija et al. 2021](almecija2021), MS p. 17). Energy: “Since extended-limb bipedalism is more energetically economical than ape-like bipedalism, energy expenditure was likely an important selection pressure on hominin bipeds by 3.6 Ma” ([Raichlen et al. 2010](raichlen2010), p. 1).',
        sources: ['prang2019', 'almecija2021', 'raichlen2010'],
      },
      {
        text: 'Open country, with a condition. “If either species of Ardipithecus (Ar. ramidus or Ar. kadabba) is validated as the ‘long-sought potential root species for the Hominidae’ then the soil carbonate data now make it clear that both species were surrounded by more open environments than Australopithecus” ([Cerling et al. 2011](cerling2011), p. 55); yet “more wooded conditions were present during roughly the same interval for Ar. ramidus-bearing sites at Gona” (p. 53). The grasslands story follows the habitats.',
        sources: ['cerling2011'],
      },
      {
        text: 'Others, each with few tests: wading, “wading behaviour not only triggers an upright posture, but also forces the individual to maintain this position and to walk bipedally”, by the author of that hypothesis ([Niemitz 2010](niemitz2010), p. 241), a minority view; and carrying food, as Niemitz reports Lovejoy’s case (pp. 247–248).',
        sources: ['niemitz2010'],
      },
    ],
  },
];
