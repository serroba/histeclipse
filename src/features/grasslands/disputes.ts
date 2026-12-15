/**
 * What the grasslands story shows both ways (#1781): how old grasses are; when grasslands came to
 * North America and to South America, and whether high-crowned teeth tell; when C4 grass came to
 * Africa; why C4 grass spread; how the Siwaliks changed; and whether Greece and Anatolia held a
 * savanna. Each side in its own papers' words. Papers not read are given only as the papers read
 * report them, and said so; Strömberg's phytolith papers among them. Cerling et al. 1997, Herbert
 * et al. 2016 and Bond 2008 are cited by their DOIs, never quoted.
 *
 * Pure.
 */

import type { Claim } from './finds';

export interface Dispute {
  readonly id:
    'grass-age' | 'north-america' | 'south-america' | 'africa' | 'why-c4' | 'siwaliks' | 'aegean';
  readonly title: string;
  readonly claims: readonly Claim[];
}

export const DISPUTES: readonly Dispute[] = [
  {
    id: 'grass-age',
    title: 'How old are grasses?',
    claims: [
      {
        text: 'Younger, by DNA and whole plant fossils. “Analyses calibrated with only macrofossils lead to estimates for the age of core Poaceae ∼51–55 Ma, but the inclusion of microfossil evidence pushes this age to 74–82 Ma” ([Christin et al. 2014](christin2014), p. 153); without fossils inside the grasses, “all the genetic markers investigated produced dates that were incompatible with the hypothesized presence of members of the Oryzeae tribe in the Late Cretaceous” (p. 162).',
        sources: ['christin2014'],
      },
      {
        text: 'Older, by the silica bodies. With the Lameta fossils in the rice tribe, grasses are “107 Ma (new fossils excluded) to 129 Ma (preferred placement of fossils)” ([Prasad et al. 2011](prasad2011), p. 7); with Mazongshan, “a Barremian (129–125 Ma) origin for grasses is reasonable” ([Wu, You & Li 2018](wu2018), p. 724); “The family began to diversify in the Early–Late Cretaceous (crown age of 98.54 Ma) on West Gondwana” ([Gallaher et al. 2022](gallaher2022), p. 522).',
        sources: ['prasad2011', 'wu2018', 'gallaher2022'],
      },
      {
        text: 'Open. “if an Early–Late Cretaceous time frame for the origin of the grasses continues to be supported, this must be eventually reconciled with the more recent ages for the family inferred in studies that rely on calibration evidence from outside of Poaceae” ([Gallaher et al. 2022](gallaher2022), p. 529).',
        sources: ['gallaher2022'],
      },
    ],
  },
  {
    id: 'north-america',
    title: 'North America: grass first, or teeth first?',
    claims: [
      {
        text: 'Phytoliths: grass-dominated by about 22 million years ago. As [Jardine et al.](jardine2012) restate Strömberg’s papers, not read here, “open, grass dominated areas, and thus grass as a food resource, were present in the North American Great Plains region by ~22 Ma …, and possibly as early as ~26 Ma” ([Jardine et al. 2012](jardine2012), p. 2); and as [Damuth & Janis](damuthJanis2011) give it, the phytoliths show “extensive grasslands in North America considerably earlier in the Miocene, at around 22 Ma” ([Damuth & Janis 2011](damuthJanis2011), p. 752). The landscape stayed patchy “until the late Miocene, when fully open savannas developed” ([Jardine et al. 2012](jardine2012), pp. 7–8).',
        sources: ['jardine2012', 'damuthJanis2011'],
      },
      {
        text: 'Fossil soils: grassland earlier. “dry, bunch grasslands as old as 33 Ma (early Orellan, early Oligocene)” in South Dakota, “sod grasslands as old as 19 Ma” in Nebraska ([Retallack 2004](retallack2004), p. 203); “There was thus no single origin of grassland ecosystems, but several discernable thresholds of modernization corresponding to the sequential appearance and spread of early rangelands, short grasslands, and tall grasslands” ([Retallack 1997](retallack1997), p. 385).',
        sources: ['retallack2004', 'retallack1997'],
      },
      {
        text: 'Teeth: out of step. “The first occurrence of hypsodont dentitions pre-dated the appearance of grasslands at ~22 Ma … by over 7 Myr in both ungulates and Glires. With the exception of precociously high-crowned lagomorphs, highly hypsodont or hypselodont taxa appeared at least 4 Myr after the spread of grasslands had begun” ([Jardine et al. 2012](jardine2012), p. 5); “A more likely source of abrasive material is therefore grit and soil that are ingested during feeding” (p. 6).',
        sources: ['jardine2012'],
      },
      {
        text: 'Teeth: in step after all. “moderate hypsodonty in equids is indeed coincident with the appearance of grasslands, but the acquisition of a greater degree of hypsodonty occurs considerably later” ([Damuth & Janis 2011](damuthJanis2011), p. 753); “So, in fact, the fossil record does show a faunal response to the origin of grasslands” (p. 752). [Retallack](retallack2004) favours “grass-grazer coevolution” ([Retallack 2004](retallack2004), p. 231).',
        sources: ['damuthJanis2011', 'retallack2004'],
      },
    ],
  },
  {
    id: 'south-america',
    title: 'South America: grassland by 45 million years ago, or after 18?',
    claims: [
      {
        text: 'After 18 million years ago. “we reject the hypotheses that Earth’s first grass-dominated ecosystems appeared in Patagonia and that the early evolution of hypsodonty in southern South America was driven by the spread of grasslands” ([Strömberg et al. 2013](stromberg2013), p. 4); “Early Miocene rLAI fluctuations (<1 to 2.4) suggest shifts between palm shrubland and open forest without a continuous grassy understory” ([Dunn et al. 2015](dunn2015), p. 260); pollen says “grasslands were absent in the Patagonia before the Quaternary” ([Palazzesi & Barreda 2012](palazzesi2012), p. 2); and the first high-crowned fauna browsed ([Wilson et al. 2026](wilson2026), PDF p. 20).',
        sources: ['stromberg2013', 'dunn2015', 'palazzesi2012', 'wilson2026'],
      },
      {
        text: 'Since the middle Eocene. “The advent of open grassy habitats in central Patagonia precedes in 7 m.y. the oldest increase in hypsodonty, detected in 23% of the Mustersan (38 Ma) notoungulates” ([Bellosi & Krause 2014](bellosiKrause2014), p. 43), so the herbivores either “did not ingest grasses or were adapted to other source of dietary abrasives”, and the authors find the first “unlikely” (p. 43).',
        sources: ['bellosiKrause2014'],
      },
      {
        text: 'How much grass, more than whether. Counting differs: leaving out grass forms that are not diagnostic “reduces the inferred abundance of grasses relative to FIs, but does not fully explain the difference between our interpretation and that of previous authors” ([Strömberg et al. 2013](stromberg2013), p. 6). [Wilson et al.](wilson2026) list the grassland side among those who see “the majority of the phytoliths in Palaeogene deposits in Patagonia” as “coming from palms or woody plants” ([Wilson et al. 2026](wilson2026), PDF p. 17). Their 2021 rebuttal could not be read; neither side is settled here.',
        sources: ['stromberg2013', 'wilson2026'],
      },
    ],
  },
  {
    id: 'africa',
    title: 'Africa: C4 grass at 21 million years, or at 10?',
    claims: [
      {
        text: 'Early, in patches. “This finding contradicts the longstanding view that C4 grasses did not gain ecological importance in eastern Africa until the late Neogene” ([Peppe et al. 2023](peppe2023), MS p. 9): “between ~21–17 Ma, C4 grasses were locally abundant” (MS p. 3).',
        sources: ['peppe2023'],
      },
      {
        text: 'At 10 Ma, across the region. “The absence of C4 vegetation at the regional scale before 10 Ma … is supported by vegetation reconstructions from paleobotanical records of predominantly forest or wooded ecosystems” ([Uno et al. 2016](uno2016), EE pp. 3–4); “C4-dominated ecosystems expanded synchronously across Northwestern and East Africa after 10 million years ago” ([Polissar et al. 2019](polissar2019), p. 657).',
        sources: ['uno2016', 'polissar2019'],
      },
      {
        text: 'Both, by scale. “This apparent discrepancy likely reflects differences in scale and resolution between paleosols sampled in this study, which represent local vegetation, and sediments deposited at deep-sea marine core sites” ([Peppe et al. 2023](peppe2023), MS p. 5). In the Tugen Hills, “a mix of C3 and C4 plants has persisted for the last 15.5 million years” ([Kingston, Marino & Hill 1994](kingston1994), p. 955), and at the hominins’ sites of the last six million years the soils are mostly wooded grassland ([Cerling et al. 2011](cerling2011), p. 51).',
        sources: ['peppe2023', 'kingston1994', 'cerling2011'],
      },
    ],
  },
  {
    id: 'why-c4',
    title: 'Why did C4 grass spread?',
    claims: [
      {
        text: 'Falling CO2. The first and oldest answer, from horse and elephant teeth on four continents ([Cerling et al. 1997](doi:10.1038/38229)), brought back by a late-Miocene cooling of the oceans ([Herbert et al. 2016](doi:10.1038/ngeo2813)) and by Africa: “Although published pCO2 reconstructions do not indicate a CO2 decrease at this time, emerging records suggest a decline during the late Neogene” ([Polissar et al. 2019](polissar2019), p. 659). In Anatolia, “a reduction in atmospheric pCO2 between ca. 7.5 and 5.5 Ma primarily drove C4 expansion in this region” ([Meijers et al. 2026](meijers2026), p. 984).',
        sources: ['polissar2019', 'meijers2026'],
      },
      {
        text: 'Not CO2, or not alone. Of three CO2 records, [Pagani et al. 1999](doi:10.1126/science.285.5429.876) among them, as [Osborne](osborne2008) reports them: “Unless these palaeo-CO2 proxy records are challenged on technical or theoretical grounds, the geological evidence therefore stands firmly against the CO2 starvation hypothesis for C4 grassland expansion” ([Osborne 2008](osborne2008), p. 36). There is “little evidence of the latitudinal gradient in C4 grassland appearance expected from the crossover threshold model” ([Edwards et al. 2010](edwards2010), p. 589); on the Indian peninsula “pCO2 cannot be the exclusive driver” ([Dunlea, Giosan & Huang 2020](dunlea2020), p. 2539); and on the Great Plains after the last glaciation, “changes in growing season precipitation rather than atmospheric CO2 were critically important” ([Cotton et al. 2016](cotton2016), p. 1).',
        sources: ['osborne2008', 'edwards2010', 'dunlea2020', 'cotton2016'],
      },
      {
        text: 'Drier, or more seasonal. “An emerging ecological perspective explains the Miocene expansion of C4 grasslands via changes in climatic seasonality and the occurrence of fire. However, the climatic drivers of this event are debated and may vary among geographical regions” ([Osborne 2008](osborne2008), p. 35). Against, in Africa: “Rainfall δD values (δDppt) show no secular trends or changes in variability from the middle Miocene to the present” ([Polissar et al. 2019](polissar2019), p. 658).',
        sources: ['osborne2008', 'polissar2019'],
      },
      {
        text: 'Fire. As [Osborne](osborne2008) gives [Keeley & Rundel 2005](doi:10.1111/j.1461-0248.2005.00767.x): “Fire sustains C4 grasslands by killing woody plants and entrains a positive feedback because the dead foliage of grasses provides abundant fuel for fires” ([Osborne 2008](osborne2008), p. 39). In the Siwaliks fire rose with the C4 grass, “a dynamic fire–grassland feedback system was both a necessary precondition and a driver” ([Karp, Behrensmeyer & Freeman 2018](karp2018), p. 12130). In West Africa, as [Polissar et al.](polissar2019) report an earlier study, “charred grass cuticle is consistently found in post-16 Ma sediments of the Niger Delta, indicating that grass fires greatly predated the expansion of C4 grasses” ([Polissar et al. 2019](polissar2019), p. 659). Early fire is shown here for West Africa and the Siwaliks only.',
        sources: ['osborne2008', 'karp2018', 'polissar2019'],
      },
      {
        text: 'A problem for all of them: “A major problem with these Late Miocene and Pliocene scenarios is that they rely on mechanisms that today maintain the grass-to-tree/shrub balance in C4-dominated ecosystems, whereas the fossil record shows that the (much earlier) forest-to-grassland transition involved mainly C3 grass species” ([Edwards et al. 2010](edwards2010), p. 589).',
        sources: ['edwards2010'],
      },
    ],
  },
  {
    id: 'siwaliks',
    title: 'The Siwaliks: staggered, or a threshold?',
    claims: [
      {
        text: 'Staggered by place. “Rather than a uniform timing, detailed sampling of various deposits around the Siwalik regions shows that C4 vegetation expansion was staggered amongst nearby sub-environments with different local conditions” ([Dunlea, Giosan & Huang 2020](dunlea2020), p. 2537); from a study not read here, as [House, Pickering & Norris](house2023) report it, “a diachronous transition ranging in age from ~7.8 Ma in Pakistan to as late as ~6 Ma in Nepal” ([House, Pickering & Norris 2023](house2023), online p. 2, issue p. 1429).',
        sources: ['dunlea2020', 'house2023'],
      },
      {
        text: 'A threshold. “We suggest that two distinctive fire-regime states accompanied the vegetation changes”: the first rise “reflected a mostly linear system response to fire”, the second “has characteristics of a system crossing a critical ecologic threshold and transitioning to a new stable vegetation state” ([Karp, Behrensmeyer & Freeman 2018](karp2018), p. 12134).',
        sources: ['karp2018'],
      },
      {
        text: 'More than one step. Off the subcontinent, “we recognize two phases of C4 expansion starting at ~7.1 Ma, and at ~3.5 Ma, with a stepwise transition at ~2.5 Ma” ([House, Pickering & Norris 2023](house2023), online p. 1, issue p. 1428), which “supports the hypothesis that the entire C3–C4 transition from ~7.1–2 Ma was patchy” (online p. 9, issue p. 1436). The classic Siwalik papers by Quade, Cerling and Behrensmeyer could not be read.',
        sources: ['house2023'],
      },
    ],
  },
  {
    id: 'aegean',
    title: 'Greece and Anatolia: savanna, forest, or both?',
    claims: [
      {
        text: 'Savanna. “C4-grass dominated wooded grassland-to-woodland habitats of a savannah biome for the Pikermi Formation” ([Böhme et al. 2017](bohme2017), p. 1).',
        sources: ['bohme2017'],
      },
      {
        text: 'Forest. As [Meijers et al.](meijers2026) report a study not read here, fossil leaves, pollen and spores “sketch Late Miocene landscapes covered by evergreen needleleaf forests and mixed forests” and reject “a cohesive savannah biome” ([Meijers et al. 2026](meijers2026), p. 982). At Pikermi itself, older carbonates near −8‰, in the C3 range, stand against [Böhme et al.](bohme2017)’s −3 to −4‰, both as tabulated by [Meijers et al.](meijers2026) (Table S3).',
        sources: ['meijers2026', 'bohme2017'],
      },
      {
        text: 'Both. The records “can be reconciled by heterogeneous Late Miocene Anatolian landscapes with largely interconnected forested as well as savannah-like environments” ([Meijers et al. 2026](meijers2026), p. 982), and Cappadocia’s floodplains went C4 from about 7.1 Ma (p. 980). Strömberg’s phytoliths of “the (Middle-)Late Miocene rise of open-habitat grasslands in Anatolia and nearby Greece and Iran” (p. 982) could not be read.',
        sources: ['meijers2026'],
      },
    ],
  },
];
