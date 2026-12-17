/**
 * What the reef builders story shows both ways (#1770): whether the stromatoporoids were sponges;
 * whether the rudists built reefs and outcompeted corals; what caused the reef crises; where the
 * scleractinian corals came from, in three positions; how fast reefs recovered; whether the gaps
 * are real or the record's; whether the Ordovician's burst of reefs is real; and the Late
 * Devonian collapse's date and sea level. Each side in its own papers' words, its hedges kept. A
 * side known only from papers that could not be read is named, linked, never quoted, and said to
 * be second-hand where another paper reports it.
 *
 * Pure.
 */

import type { Claim } from './finds';

export interface Dispute {
  readonly id:
    | 'stromatoporoids'
    | 'rudists'
    | 'causes'
    | 'scleractinian-origins'
    | 'recovery'
    | 'gaps'
    | 'ordovician-burst'
    | 'late-devonian';
  readonly title: string;
  readonly claims: readonly Claim[];
}

export const DISPUTES: readonly Dispute[] = [
  {
    id: 'stromatoporoids',
    title: 'Were the stromatoporoids sponges?',
    claims: [
      {
        text: 'Sponges, the reading today: the Treatise diagnoses them as “Invertebrate organisms of poriferan affinities with calcareous, basal skeletons … normally without preserved spicules” (Stearn, Webby, Nestor and Stock, in [the Treatise](kershaw2015), p. 707, unnumbered); “Recently, the most commonly adopted rank for this group has been a class of the Porifera” (Stearn, p. 699); “Interpreted as sponges, stromatoporoids were filter feeders” ([Kershaw 2015](kershaw2015), p. 631). Yet “the modern hypercalcified sponges are only partially analogous to fossil stromatoporoids” (p. 632).',
        sources: ['kershaw2015'],
      },
      {
        text: 'Hydrozoans, the older reading, given here only as the Treatise reports it: “Although the first writers describing the stromatoporoids suggested they were sponges … the consensus from the 1870s to the 1970s was that they were Hydrozoa” (Stearn, in [the Treatise](kershaw2015), p. 699); Bogoyavlenskaya’s classification “reflected her belief that the stromatoporoids were hydrozoans” (p. 702).',
        sources: ['kershaw2015'],
      },
      {
        text: 'Cyanobacteria, a minority reading, its papers unread and given only through the Treatise: “there is no evidence that stromatoporoids contained symbiotic photosynthetic algae (notwithstanding the views of … that stromatoporoids were cyanobacteria)”, views of Kaźmierczak and his co-authors ([Kershaw 2015](kershaw2015), p. 632).',
        sources: ['kershaw2015'],
      },
      {
        text: 'And when they ended: the Treatise’s own range runs “Middle Ordovician (Darriwilian)–Lower Carboniferous (Serpukhovian), ?Triassic” ([the Treatise](kershaw2015), p. 707, unnumbered). An Early Carboniferous Labechia carbonaria is a stromatoporoid “approximately 22 million years after their purported disappearance at the end-Devonian Hangenberg Crisis”, one study finds ([Kershaw & Sendino 2020](kershawSendino2020), p. 1); against it, as that study reports him, Stearn held “that there is no certainty that L. carbonaria is a stromatoporoid and thus no confirmed stromatoporoids occur after the end of the Devonian Period” (p. 2).',
        sources: ['kershaw2015', 'kershawSendino2020'],
      },
    ],
  },
  {
    id: 'rudists',
    title: 'Did the rudists build reefs, and outcompete the corals?',
    claims: [
      {
        text: 'Reef builders that displaced corals, a side read here only second-hand, as its critics summarise it: “the extinct rudist bivalves … have often been portrayed as having displaced corals to become the principal ‘reef builders’ of the Cretaceous … The key to this purported ecological take-over, according to those authors, was the acquisition of photosymbiosis by rudists, which conferred on them a capacity for rapid upward growth that enabled them to outcompete corals in constructing ‘reef frameworks’” ([Skelton & Gili 2025](skeltonGili2025), p. 2). On their output, Skelton and Gili report that Steuber, in 2000, “estimated annual community carbonate production rates ranging from 4.6 to 28.5kg/m², comparing favourably with those estimated from modern coral reefs (1 to 35kg/m²)” (p. 15), set against long-term accumulation of “50kg/m² per 1000 years” on one platform. Papers read here use reef words for them: “reef-like ecosystems built by rudists” ([de Winter et al. 2025](deWinter2025), p. 2361); “In late Cretaceous times rudist bivalves became the most important benthic carbonate producers”, their deposits reefs in “the general sense” ([Schafhauser et al. 2003](schafhauser2003), p. 187).',
        sources: ['skeltonGili2025', 'deWinter2025', 'schafhauser2003'],
      },
      {
        text: 'Sediment-dwellers on banks: “rudists were thus essentially sediment-dwelling forms, spreading widely across unrimmed platforms to form relatively thin tabular, lenticular or low mounded lithosomes”; “Nor is there any evidence for the hypothesized competitive displacement of corals by rudists”; “Although rudist lithosomes may still qualify as fossil ‘reefs’ under much more generalized definitions, little is gained from the latter beyond a mere label”, and “the term ‘rudist banks’ … is preferable” ([Skelton & Gili 2025](skeltonGili2025), p. 17). Photosymbiosis: “For rudists, the only well-substantiated case for photosymbiosis made to date is for the Late Cretaceous genus Torreites”, and “the frequently repeated suggestion that photosymbiosis was widespread among rudists … remains unsubstantiated” (pp. 8–9). Their argument restates [Gili, Masse & Skelton 1995](doi:10.1016/0031-0182(95)00006-X), not read here.',
        sources: ['skeltonGili2025'],
      },
    ],
  },
  {
    id: 'causes',
    title: 'What caused the reef crises: acidification, warming or anoxia?',
    claims: [
      {
        text: 'Acidification with warming: “four of five global metazoan reef crises in the last 500 Myr were probably at least partially governed by OA and rapid global warming. However, only two of the big five mass extinctions show geological evidence of OA” ([Kiessling & Simpson 2011](kiesslingSimpson2011), p. 56). Against it at the end-Permian: “the relatively modest extinction of coralline sponges” (p. 62). At the end-Triassic, “CO2-driven ocean acidification has become a popular kill mechanism … consistent with the selective loss of shelly marine forms with little physiological buffering, especially corals” ([Bond & Grasby 2017](bondGrasby2017), p. 11).',
        sources: ['kiesslingSimpson2011', 'bondGrasby2017'],
      },
      {
        text: 'Warming first, the same authors suggest: “the geographic patterns of at least two reef crises suggest that global warming was probably the dominant trigger: the Triassic–Jurassic and the Paleocene–Eocene”, earliest Jurassic reefs “suggesting a heat escape rather than a pH escape” (pp. 63–64); “Admittedly, these tests are quite conjectural but they simultaneously suggest that global warming was the major trigger in ancient reef crises, augmented but not caused by OA” ([Kiessling & Simpson 2011](kiesslingSimpson2011), p. 64).',
        sources: ['kiesslingSimpson2011'],
      },
      {
        text: 'The Late Devonian, the exception to acidification: it “is usually attributed to the Kellwasser events …, which are characterized by marine anoxia reaching shelf settings”, or to land plants ([Algeo & Scheckler 1998](algeoScheckler1998)), and “evidence for OA is meagre” ([Kiessling & Simpson 2011](kiesslingSimpson2011), p. 62); “Oxygen depletion has also been implicated in the demise of shallow water reefs” ([Bond & Grasby 2017](bondGrasby2017), p. 8); “A nutrient-triggered crisis due to land-plant evolution … would well explain why reefs were especially affected while the general extinction intensity was moderate” ([Kiessling 2008](kiessling2008), p. 14); or heat: “climatic warming in the Late Frasnian in conjunction with short-term cooling pulses may have contributed to the extinction of coral–stromatoporoid reef ecosystems” ([Joachimski et al. 2009](joachimski2009), p. 608).',
        sources: [
          'kiesslingSimpson2011',
          'algeoScheckler1998',
          'bondGrasby2017',
          'kiessling2008',
          'joachimski2009',
        ],
      },
      {
        text: 'A caution on all of it: “it is difficult to disentangle the effects of multiple, possibly synergistic, environmental stresses implicated in mass extinctions, made more complicated for past episodes by the fact that proxies for these stresses in the ancient are inconclusive” ([Bond & Grasby 2017](bondGrasby2017), p. 19).',
        sources: ['bondGrasby2017'],
      },
    ],
  },
  {
    id: 'scleractinian-origins',
    title: 'Where did the scleractinian corals come from?',
    claims: [
      {
        text: 'Independently of the rugose corals. They differ in mineral and in septa: a rugosan ancestry “requires major changes in both the composition of the skeleton, which was calcite in the case of Rugosa, but is aragonite in Scleractinia, and the symmetry of septal insertion” ([Stolarski et al. 2011](stolarski2011), p. 1). “Scleractinia have no immediate phylogenetic relationship to Rugosa”, and the Permian Numidiaphyllum’s kin “survived the end-Permian extinction in ‘deep-water’ refuges … and they are possible scleractinian ancestors in the Triassic” ([Ezaki 1997](ezaki1997), p. 1). A molecular clock puts the deepest split among living scleractinians “deep in the Paleozoic (ca. 425 Ma)”, the Robusta/Complexa split “(ca. 415 Ma)” ([Stolarski et al. 2011](stolarski2011), p. 2), so they began no later than that: “consistent with an independent origin from a soft-bodied ancestor but inconsistent with the rugosan ancestry hypothesis” (p. 5), with the caveats “Although skeletal evidence is still lacking” and that its markers “should be verified using a range of additional markers” (p. 5).',
        sources: ['stolarski2011', 'ezaki1997'],
      },
      {
        text: 'From the rugose corals, a side read here only second-hand: “Rugosa were direct ancestors of Scleractinia (‘direct-origin hypothesis’) represented by …” Schindewolf, Iljina and Cuif ([Ezaki 1997](ezaki1997), p. 1); scleractinians as “descendants of late Paleozoic rugose corals that survived the mass extinction at the Permian/Triassic boundary” ([Stolarski et al. 2011](stolarski2011), p. 1). Stolarski himself had drawn such a lineage in 1996, Fedorowski reports, one that “attempted to show a direct connection between the Rugosa and the Scleractinia via Zardinophyllum” ([Fedorowski 1997](fedorowski1997), p. 454), before the 2011 clock.',
        sources: ['ezaki1997', 'stolarski2011', 'fedorowski1997'],
      },
      {
        text: 'Not solvable yet: their likenesses may be “similar in the two groups (analogous), rather than truly related (homologous)” ([Fedorowski 1997](fedorowski1997), p. 450); “a direct linkage between particular uppermost Permian rugose and Triassic scleractinian taxa must be established in order to demonstrate a direct relationship between these two subclasses” (p. 451), and Ezaki’s Numidiaphyllum is to him “unsupported” (p. 451). The question “cannot be solved on the basis of current knowledge of these groups of animals” (p. 455).',
        sources: ['fedorowski1997'],
      },
    ],
  },
  {
    id: 'recovery',
    title: 'How fast did reefs recover?',
    claims: [
      {
        text: 'Quickly, once conditions allowed, the view one study tests: “The recurrence of coral-sponge-algal reefs has been regarded as geologically rapid …, implying that biodiverse benthic ecosystems with high levels of integration can develop over geologically short time scales (<<1 m.y.)” ([Kelley et al. 2023](kelley2023), p. 1011). The record may flatter it: “the relatively rapid recovery of reefs after the Permian-Triassic mass extinction may be overestimated due to observations in countries with a high GDP density (in this case Austria and Italy …)” ([Kiessling 2006](kiessling2006), p. 23).',
        sources: ['kelley2023', 'kiessling2006'],
      },
      {
        text: 'Slowly, step by step: at the Great Bank of Guizhou “calcareous sponges, calcareous algae, and early scleractinian corals occurred progressively in the GBG reef and that biotic recovery metrics increased gradually … biodiverse metazoan-algal reefs were delayed until the late Pelsonian or early Illyrian, postdating broader marine ecosystem recovery and isotopic evidence for carbon-cycle stabilization by 2–4 m.y.”; “Reef recovery from severe environmental perturbation can require several million years, even after hospitable conditions return” ([Kelley et al. 2023](kelley2023), p. 1011). After the end-Permian, “taxonomic and ecological recovery can be decoupled, and full recovery of functioning marine communities may have taken longer” ([Nicholls et al. 2026](nicholls2026), p. 3). After the Late Devonian, “Almost no coral–stromatoporoid reefs are known for the following 15 million years” ([Joachimski et al. 2009](joachimski2009), p. 606).',
        sources: ['kelley2023', 'nicholls2026', 'joachimski2009'],
      },
    ],
  },
  {
    id: 'gaps',
    title: 'Were the reef gaps real, or gaps in the record?',
    claims: [
      {
        text: 'Mostly the record, counted against sampling: “the Big Five mass extinction events … are not pronounced in the sampling-standardized patterns of changes in reef abundance … Just two mass extinctions are matched by significant reef declines: the Frasnian-Famennian crisis and the Triassic-Jurassic mass extinction. Even the Permian-Triassic boundary exhibits only a very minor drop of reef abundance after controlling for sampling” ([Kiessling 2008](kiessling2008), p. 14).',
        sources: ['kiessling2008'],
      },
      {
        text: 'Real: the same author adds “This is not to say that there was no reef crisis at the Permian-Triassic boundary. The ecological crisis of reefs is well documented” ([Kiessling 2008](kiessling2008), p. 15), that “Sampling and reef abundance may be affected by the same underlying processes such as sea-level change and plate tectonic regimes” (p. 14), and that “The standardization may overcompensate for bias” (p. 17). Measured by reef volume, not counts, “the most profound post-Cambrian reef crisis occurred after the Permian–Triassic boundary” ([Kiessling & Simpson 2011](kiesslingSimpson2011), p. 62).',
        sources: ['kiessling2008', 'kiesslingSimpson2011'],
      },
    ],
  },
  {
    id: 'ordovician-burst',
    title: 'The Ordovician’s burst of reefs: real, or an artefact?',
    claims: [
      {
        text: 'A real lag, then a burst: “The diversification of these sheet-like metazoans (SLM), however, clearly lagged behind the first appearance of their respective skeletal ancestors” ([Kröger, Desrochers & Ernst 2017](kroger2017), MS lines 22–23), a “dramatic diversification in the Middle Ordovician” (MS line 367) as they took to soft sediment.',
        sources: ['kroger2017'],
      },
      {
        text: 'Largely an artefact of the rocks: the Great Ordovician Biodiversification Event “appears to mark the abrupt rise of diverse reef-building metazoans during the late Darriwilian (~460 Ma)”, but “this apparent burst is largely an artifact of a global sea-level fall (~475 to 460 Ma) that produced widespread unconformities … Rather than a discrete evolutionary event, the GOBE reflects a continuous trajectory” ([Jeon, Li & Lee 2025](jeon2025), p. 1).',
        sources: ['jeon2025'],
      },
    ],
  },
  {
    id: 'late-devonian',
    title: 'The Late Devonian collapse: when, and how',
    claims: [
      {
        text: 'Its date, two ways: “These huge reef systems collapsed during the Late Devonian Mass Extinction (ca. 372 Ma)” ([Bridge et al. 2022](bridge2022), p. 2; its [Author Correction](bridge2022Correction) changes only the supplementary tables); the crisis comes in the “Famennian stage, after the boundary of the Frasnian and Famennian stages (374.5 Ma)” ([Kiessling & Simpson 2011](kiesslingSimpson2011), p. 60). The two numbers come from different timescales, by our reading, not either paper’s.',
        sources: ['bridge2022', 'bridge2022Correction', 'kiesslingSimpson2011'],
      },
      {
        text: 'Warming and lost symbionts: “Our results suggest that the collapse of the huge Devonian reef systems was correlated with a breakdown of photosymbiosis and extinction of photosymbiotic tabulate coral taxa” ([Bridge et al. 2022](bridge2022), p. 1); the collapses “coincided with spikes in sea surface temperatures (late Givetian) and a more gradual rise in the late Frasnian (Late Devonian Hothouse)” (p. 3). For anoxia, land plants and acidification, see the causes.',
        sources: ['bridge2022'],
      },
      {
        text: 'Sea level on the Canning Basin’s platform: the outcrop model of Playford and colleagues, of 1989, not read here, as [Kennard et al. 1992](kennard1992) report it, has the cycles “separated by a brief regression at the Frasnian-Famennian boundary” (p. 1135). Kennard and colleagues’ own sequence model reads a “major relative sealevel fall that resulted in a marked basinward shift of facies” and “prolonged subaerial exposure of the Pillara cycle prior to marine flooding associated with Famennian sequence 1” (p. 1136).',
        sources: ['kennard1992'],
      },
    ],
  },
];
