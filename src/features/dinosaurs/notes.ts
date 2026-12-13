/**
 * What the dinosaurs story says beside its finds (#1767): what the finds show, the story's plain
 * points, each with its backing; and what could not be read. The disputes, both ways, are
 * `disputes.ts`'s.
 *
 * Pure.
 */

import type { Claim } from './finds';

/** What the finds show: the story's plain points, each with its backing. */
export const SHOWN: readonly Claim[] = [
  {
    text: 'The family tree’s first fork is argued. For nearly 130 years the dinosaurs were split into the lizard-hipped and the bird-hipped ([Baron, Norman & Barrett 2017](baron2017), MS p. 1). In 2017 one team grouped the meat-eating theropods with the bird-hipped plant-eaters instead, Ornithoscelida; specialists rescored the same data and got the old split back ([Langer et al. 2017](langer2017), p. E1), a result the first team called “statistically indistinguishable” from theirs ([Baron, Norman & Barrett 2017, reply](baron2017Reply), p. E4). Both trees are drawn: the old one solid, the new one dashed.',
    sources: ['baron2017', 'langer2017', 'baron2017Reply'],
  },
  {
    text: 'The first dinosaurs were few. At Ischigualasto, the richest early dinosaur site, “dinosaurs account for 11% of recorded vertebrate specimens” ([Martinez et al. 2011](martinez2011), p. 209), “hardly ecologically ‘dominant’” ([Benton, Forth & Langer 2014](benton2014), p. R89). Their share of well-documented faunas then “shifted from <5 to >90%” ([Bernardi et al. 2018](bernardi2018), p. 2).',
    sources: ['martinez2011', 'benton2014', 'bernardi2018'],
  },
  {
    text: 'Then it rained, for about 1.6–1.7 million years, around 234–232 million years ago ([Bernardi et al. 2018](bernardi2018), p. 5). In the Dolomites no dinosaur footprint has been found below that wet spell; just after it, about 40% of the footprints are dinosaurs’, and a few million years later over 90% (p. 6). Whether the rain caused it is not proven: “More studies are needed to demonstrate a causal link” (p. 8).',
    sources: ['bernardi2018'],
  },
  {
    text: 'Not better, perhaps luckier. For their first 30 million years the dinosaurs shared the land with the crocodile line, which was more varied and evolved as fast; “It is likely that dinosaurs were the beneficiaries of two mass extinction events—and some good luck”, its authors preferring that of two readings ([Brusatte et al. 2008](brusatte2008), p. 1486). Not everyone agrees: at Ischigualasto, dinosaurs did not grow more diverse as the old plant-eaters died out ([Martinez et al. 2011](martinez2011), p. 206).',
    sources: ['brusatte2008', 'martinez2011'],
  },
  {
    text: 'Were they already fading before the asteroid? One study finds new species stopped keeping pace with extinctions “tens of millions of years before the K-Pg boundary” ([Sakamoto, Benton & Venditti 2016](sakamoto2016), Abstract); another dates a decline from about 76 million years ago ([Condamine et al. 2021](condamine2021), p. 1). Others find no global decline, and suspect the latest rocks are poorly sampled ([Brusatte et al. 2015](brusatte2015), p. 628; [Chiarenza et al. 2019](chiarenza2019), p. 1; [Bonsor et al. 2020](bonsor2020), p. 1).',
    sources: ['sakamoto2016', 'condamine2021', 'brusatte2015', 'chiarenza2019', 'bonsor2020'],
  },
  {
    text: 'What makes a dinosaur is decided by the family tree: any descendant of the last common ancestor of a sparrow and Triceratops (and of Diplodocus, in the 2017 revision) ([Baron, Norman & Barrett 2017](baron2017), MS p. 5). The bones that mark one, such as “an elongate deltopectoral crest on the humerus (a major muscle attachment of the forearm)” ([Benton, Forth & Langer 2014](benton2014), p. R89), or a “supratemporal fossa present anterior to the supratemporal fenestra” and a “fourth trochanter a sharp flange” ([Nesbitt 2011](nesbitt2011), p. 243), shift as kin are found: “Many of these characters were once seen as exclusive to Dinosauria, but they are now known to exist in larger clades” ([Benton, Forth & Langer 2014](benton2014), p. R89).',
    sources: ['baron2017', 'benton2014', 'nesbitt2011'],
  },
  {
    text: 'They lasted to the end. A horn lay “no more than 13 cm below the palynologically defined boundary” ([Lyson et al. 2011](lyson2011), Abstract), and fish at Tanis show the impact came in spring ([During et al. 2022](during2022), p. 91). The birds, theropods, lived on: their story is the Feathered animals story’s, and their flight is Flight’s.',
    sources: ['lyson2011', 'during2022'],
  },
];

/** What could not be read, so is not used: named, never quoted. */
export const UNREAD: Claim = {
  text: 'Not read in full, so not used: Africa’s oldest dinosaurs, Mbiresaurus ([Griffin et al. 2022](doi:10.1038/s41586-022-05133-x)), left out; the dating of the Santa Maria Formation ([Langer, Ramezani & Da Rosa 2018](doi:10.1016/j.gr.2018.01.005)), quoted only as later papers give it; Eoraptor’s osteology ([Sereno, Martínez & Alcober 2013](doi:10.1080/02724634.2013.820113)) and Asilisaurus’s first description ([Nesbitt et al. 2010](doi:10.1038/nature08718)), later papers standing in; Auca Mahuevo’s ([Chiappe et al. 1998](doi:10.1038/24370)) and Maiasaura’s nest’s ([Horner & Makela 1979](doi:10.1038/282296a0)) first descriptions, later papers standing in; the Skye lagoon trackways ([Brusatte et al. 2016](doi:10.1144/sjg2015-005)); the Trossingen taphonomy ([Schoch & Seegis 2014](doi:10.1007/s12549-014-0166-8)) and Plateosaurus’s redescription ([Schaeffer 2024](doi:10.1080/14772019.2024.2335387)); Giganotosaurus’s description ([Coria & Salgado 1995](doi:10.1038/377224a0)), so Giganotosaurus is not a find, only a museum history having been read; Carnotaurus’s skin ([Hendrickx & Bell 2021](doi:10.1016/j.cretres.2021.104994)); tyrannosaur growth ([Erickson et al. 2004](doi:10.1038/nature02699)); the two later “Nanotyrannus” papers ([Zanno & Napoli 2025](doi:10.1038/s41586-025-09801-6), corrected in [2026](doi:10.1038/s41586-026-10185-4); [Longrich & Saitta 2024](doi:10.3390/fossils2010001)); a later analysis of the early ornithischians ([Fonseca et al. 2024](doi:10.1080/14772019.2024.2346577)); and the clay-template mummies ([Sereno et al. 2026](doi:10.1126/science.adw3536)). The end-Triassic footprints were not covered, and the Torosaurus synonymy ([Scannella & Horner 2010](doi:10.1080/02724634.2010.483632)) was not read.',
  sources: ['bernardi2018', 'pacheco2019'],
};
