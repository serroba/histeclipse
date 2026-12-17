/**
 * What the dinosaurs story shows both ways (#1767): Ornithoscelida against the classic split; the
 * silesaurids; the herrerasaurids' four placements; Nyasasaurus; Eoraptor; Pisanosaurus; the rise,
 * in three positions; the decline before the impact; Spinosaurus in the water, and its size;
 * "Nanotyrannus"; Triceratops and Torosaurus; the giants' masses; and Tanis. Each side in its own
 * papers' words, each side's own statement of how well it is supported. A side known only from
 * papers that could not be read is named, linked, never quoted. Brusatte et al. 2008 is cited as it
 * argues, against the dinosaurs' superiority, never for it.
 *
 * Pure.
 */

import type { Claim } from './finds';

export interface Dispute {
  readonly id:
    | 'ornithoscelida'
    | 'silesaurids'
    | 'herrerasaurids'
    | 'nyasasaurus'
    | 'eoraptor'
    | 'pisanosaurus'
    | 'rise'
    | 'decline'
    | 'spinosaurus-water'
    | 'spinosaurus-size'
    | 'nanotyrannus'
    | 'torosaurus'
    | 'giant-masses'
    | 'tanis';
  readonly title: string;
  readonly claims: readonly Claim[];
}

export const DISPUTES: readonly Dispute[] = [
  {
    id: 'ornithoscelida',
    title: 'Ornithoscelida, or the classic split?',
    claims: [
      {
        text: 'The classic split: “Since 1887 theropods and sauropodomorphs, which retain a classically ‘reptile-like’ pelvic anatomy, have been regarded as forming a natural group (Saurischia), distinct from the Ornithischia”, and “this hypothesis of relationships has been universally accepted ever since” ([Baron, Norman & Barrett 2017](baron2017), MS p. 1).',
        sources: ['baron2017'],
      },
      {
        text: 'The proposal, from 74 taxa “scored for 457 characters” ([Baron, Norman & Barrett 2017](baron2017), MS p. 2): “a sister-group relationship between Ornithischia and Theropoda (Ornithoscelida), with Sauropodomorpha + Herrerasauridae forming its monophyletic outgroup” (MS p. 1). In its authors’ words, “Ornithoscelida is strongly supported by 21 unambiguous synapomorphies” (MS p. 2), “well supported, with Bremer support of 4” (MS p. 3), and “20 additional steps would be needed to recover Saurischia as previously defined” (MS p. 4); its weak nodes, in their words too: “Saurischia (new definitions – see below) has a relatively low Bremer support value of 2. Further to this, Dinosauria is also poorly supported, with a Bremer support value of 1” (MS p. 3).',
        sources: ['baron2017'],
      },
      {
        text: 'The reply, by nine specialists who rescored the same data: “Our rescored dataset produced a strict consensus tree (Fig. 1), showing the traditional arrangement of the three major dinosaur groups: sauropodomorphs and theropods united as Saurischia, with Ornithischia on a separate branch” ([Langer et al. 2017](langer2017), p. E1). In their words: “Relationships are, however, not particularly well supported: it would take two (full dataset) or three (original taxon sample) additional steps to enforce an ornithischian–theropod clade” (p. E1), and “Templeton tests show no significant differences between the Ornithoscelida and Saurischia–Ornithischia topologies” (p. E2). Their verdict: “we do not currently find strong evidence to discard the traditional Ornithischia–Saurischia division”, with a third option, “that sauropodomorphs and ornithischians may form their own herbivorous group, separate from the ancestrally meat-eating theropods” (p. E1).',
        sources: ['langer2017'],
      },
      {
        text: 'The proposers’ answer: the rescoring would change “approximately 2,500 scorings, around 10% of the character data. This extensive re-scoring results in recovery of the ‘traditional’ topology, although with less resolution and very weak support; their result is statistically indistinguishable from the possibility that our topology provides a better explanation of the data” ([Baron, Norman & Barrett 2017, reply](baron2017Reply), p. E4).',
        sources: ['baron2017Reply'],
      },
      {
        text: 'By other methods, with one of the proposers among its authors: “Using Bayesian inference and implied weighting, we recover the same fundamental topology for Dinosauria as the original study, with a monophyletic Ornithoscelida”; on the rescored matrix, the classic split is supported “under implied weighting, but not under the Mkv model” ([Parry, Baron & Vinther 2017](parry2017), p. 1). Its correction says its data included the proposers’ rescoring of Pisanosaurus, which the paper had not made explicit ([Parry, Baron & Vinther 2018, correction](parry2017Correction)).',
        sources: ['parry2017', 'parry2017Correction'],
      },
      {
        text: 'From an independent matrix: “Dinosauria … is composed of a traditional Saurischia/Ornithischia arrangement”, and “a monophyletic Ornithoscelida … is 25 steps longer”, though in its authors’ words “the branch support and bootstrap values of the present topology are generally low” ([Müller & Garcia 2020](mullerGarcia2020), §3, §4). The figure draws the classic split solid and Ornithoscelida dashed.',
        sources: ['mullerGarcia2020'],
      },
    ],
  },
  {
    id: 'silesaurids',
    title: 'The silesaurids: dinosaur kin, or the first ornithischians?',
    claims: [
      {
        text: 'Kin, outside the dinosaurs: “A key recent discovery has been the new clade Silesauridae …, the immediate sister group to Dinosauria” ([Benton, Forth & Langer 2014](benton2014), p. R89); “the placement of silesaurids, especially Silesaurus, is well supported outside Dinosauria” ([Nesbitt 2011](nesbitt2011), p. 243). The 2017 trees agree: “Dinosauria is recovered in a polytomy with Silesauridae and … Saltopus elginensis” ([Baron, Norman & Barrett 2017](baron2017), MS p. 4), and their reply finds “the silesaurid–ornithischian clade” of an earlier tree “recovered in neither our original analysis”, nor in the rescored one ([Baron, Norman & Barrett 2017, reply](baron2017Reply), p. E5).',
        sources: ['benton2014', 'nesbitt2011', 'baron2017', 'baron2017Reply'],
      },
      {
        text: 'The first ornithischians: “silesaurids appeared as paraphyletic within Ornithischia. Lewisuchus admixtus is the basalmost member of Ornithischia, and Pisanosaurus mertii is the sister taxon to all traditional ornithischians” ([Müller & Garcia 2020](mullerGarcia2020), §3), so that “Ornithischia changes from an obscure to a well-documented clade in the Triassic” (Abstract), at a cost they give: “a monophyletic Silesauridae (constrained analysis) is five steps longer”, the support values “generally low” (§4). An earlier tree had “herbivory and/or omnivory appearing independently in Ornithischia (including silesaurids)” ([Cabreira et al. 2016](cabreira2016), p. 3094).',
        sources: ['mullerGarcia2020', 'cabreira2016'],
      },
      {
        text: 'Asilisaurus’s describers give both: “more closely related to Silesaurus opolensis than to dinosaurs” ([Nesbitt, Langer & Ezcurra 2020](nesbitt2020Asilisaurus), pp. 1–2), while other analyses “still found a ‘core’ Silesauridae, but this clade fell into Dinosauria at the base of Ornithischia” (p. 2). The figure dashes the silesaurids under the dinosauromorphs, as kin. A later analysis of the early ornithischians ([Fonseca et al. 2024](doi:10.1080/14772019.2024.2346577)) could not be read.',
        sources: ['nesbitt2020Asilisaurus'],
      },
    ],
  },
  {
    id: 'herrerasaurids',
    title: 'The herrerasaurids, in four placements',
    claims: [
      {
        text: 'Early theropods, as older work sometimes had them; one 2011 paper still says “the basal theropod Herrerasaurus” ([Martinez et al. 2011](martinez2011), p. 206), and a review: “herrerasaurids are placed as basal saurischians rather than basal theropods, as sometimes suggested” ([Benton, Forth & Langer 2014](benton2014), Fig. 3 caption, p. R92).',
        sources: ['martinez2011', 'benton2014'],
      },
      {
        text: 'Early saurischians outside the theropods and the sauropodomorphs: “Herrerasauridae nests external to the Theropoda/Sauropodomorpha dichotomy, as is also the case of some other saurischians (e.g., Daemonosaurus chauliodus; Eodromaeus murphi; Tawa hallae)” ([Pacheco et al. 2019](pacheco2019), p. 16); an earlier tree marks them a node apart from Eusaurischia ([Cabreira et al. 2016](cabreira2016), Fig. 2, p. 3093). In the 2017 reply’s tree they sit in an unresolved fan inside Saurischia, outside the theropods ([Langer et al. 2017](langer2017), Fig. 1, p. E2).',
        sources: ['pacheco2019', 'cabreira2016', 'langer2017'],
      },
      {
        text: 'The sauropodomorphs’ sister, in the Ornithoscelida tree: “Herrerasauridae is recovered as the sister group to Sauropodomorpha, suggesting that some of the theropod-like features of their anatomy evolved independently” ([Baron, Norman & Barrett 2017](baron2017), MS p. 4).',
        sources: ['baron2017'],
      },
      {
        text: 'Or not dinosaurs at all: “The clade has been positioned among basal theropods (…), as outgroups to other saurischians (…), or as non-dinosaur dinosauriforms (…)” ([Martínez et al. 2013](martinez2013), p. 28). The figure dashes them under the saurischians.',
        sources: ['martinez2013'],
      },
    ],
  },
  {
    id: 'nyasasaurus',
    title: 'Nyasasaurus: the oldest dinosaur?',
    claims: [
      {
        text: 'Its describers hedge their own result: “The holotype was found in a polytomy with all members of Dinosauria … but was found as the sister–taxon of Dinosauria or within Dinosauria in the various most parsimonious trees”, and they “do not consider the phylogenetic positions within Dinosauria as a robust portrayal of the available evidence” ([Nesbitt et al. 2013](nesbitt2013), §4).',
        sources: ['nesbitt2013'],
      },
      {
        text: '“Nyasasaurus could be a dinosaur”, a review says, then: “The last two characters remain uncertain, however, because the vertebrae assigned to Nyasasaurus may not belong with the holotype humerus. Even if Nyasasaurus is not a dinosaur, it and Asilisaurus are close outgroups of Dinosauria” ([Benton, Forth & Langer 2014](benton2014), p. R89); another, “even if Nyasasaurus is not a dinosaur, Asilisaurus is definitely a silesaurid” ([Bernardi et al. 2018](bernardi2018), p. 2).',
        sources: ['benton2014', 'bernardi2018'],
      },
      {
        text: 'Where it was found: the describers give a single locality, Parrington’s B36 ([Nesbitt et al. 2013](nesbitt2013), §2(c)); a later paper leaves it off its chart since “Nyasasaurus parringtoni is not included because its stratigraphic position is not clear” ([Nesbitt et al. 2017](nesbitt2017), Fig. 1 caption, p. 484). And a third placement: “the potential ‘massospondylid’ sauropodomorph Nyasasaurus parringtoni” ([Baron, Norman & Barrett 2017](baron2017), MS, Extended Data Fig. 5 caption).',
        sources: ['nesbitt2013', 'nesbitt2017', 'baron2017'],
      },
    ],
  },
  {
    id: 'eoraptor',
    title: 'Eoraptor: a theropod, a sauropodomorph, or neither?',
    claims: [
      {
        text: '“Eoraptor was initially considered a basal theropod … Other studies positioned Eoraptor outside other saurischians” ([Martínez et al. 2013](martinez2013), p. 28).',
        sources: ['martinez2013'],
      },
      {
        text: 'A sauropodomorph: “Reinterpretation of Eoraptor as a basal sauropodomorph closely related to Panphagia … differs from previous phylogenetic assessments of this early dinosaur as a basal saurischian … or basal theropod … requiring nine additional steps to reposition Eoraptor at the base of Theropoda” ([Martinez et al. 2011](martinez2011), p. 208); the 2017 reply’s tree has it first among the sauropodomorphs ([Langer et al. 2017](langer2017), Fig. 1, p. E2).',
        sources: ['martinez2011', 'langer2017'],
      },
      {
        text: 'A theropod still, in the Ornithoscelida tree: “the early theropod Eoraptor” ([Baron, Norman & Barrett 2017](baron2017), MS p. 4). And its diet: “omnivorous, if not wholly herbivorous” ([Martinez et al. 2011](martinez2011), p. 208), or among the “Carnian faunivorous sauropodomorphs” ([Pacheco et al. 2019](pacheco2019), p. 17).',
        sources: ['baron2017', 'martinez2011', 'pacheco2019'],
      },
    ],
  },
  {
    id: 'pisanosaurus',
    title: 'Pisanosaurus: the first ornithischian, a silesaurid, or a chimaera?',
    claims: [
      {
        text: 'An ornithischian, the oldest: “it has invariably been considered the oldest representative of that dinosaurian clade” ([Agnolín & Rozadilla 2018](agnolinRozadilla2018), p. 1); in one tree “Pisanosaurus mertii is the sister taxon to all traditional ornithischians”, the silesaurids below it ([Müller & Garcia 2020](mullerGarcia2020), §3).',
        sources: ['agnolinRozadilla2018', 'mullerGarcia2020'],
      },
      {
        text: 'A silesaurid: “The phylogenetic analysis presented here suggests that Pisanosaurus may be better interpreted as a member of the non-dinosaurian Silesauridae” ([Agnolín & Rozadilla 2018](agnolinRozadilla2018), p. 1); its supposed mandibular fenestra, “a preservational artifact” (p. 3). The Ornithoscelida proposers agree: “Re-scoring of Pisanosaurus alone, based upon our personal observations of the material, results not only in the recovery of Ornithoscelida, but also in the identification of this enigmatic taxon as a silesaurid” ([Baron, Norman & Barrett 2017, reply](baron2017Reply), p. E4). Against: “this new hypothesis regarding the affinities of Pisanosaurus mertii has not been recovered by subsequent studies” ([Müller & Garcia 2020](mullerGarcia2020), §4).',
        sources: ['agnolinRozadilla2018', 'baron2017Reply', 'mullerGarcia2020'],
      },
      {
        text: 'One animal or two: some suggested “that the only known specimen may be a chimaera”; the reassessment replies, “we here consider the holotype of Pisanosaurus mertii to be a single individual” ([Agnolín & Rozadilla 2018](agnolinRozadilla2018), p. 3).',
        sources: ['agnolinRozadilla2018'],
      },
    ],
  },
  {
    id: 'rise',
    title: 'The rise: luck, the rains, or neither?',
    claims: [
      {
        text: 'Not superiority, but contingency. Comparing the first dinosaurs with their “chief ‘competitors,’ the crurotarsan archosaurs”, one study found “dinosaurs exhibited lower disparity and an indistinguishable rate of character evolution … The results strongly suggest that historical contingency, rather than prolonged competition or general ‘superiority,’ was the primary factor in the rise of dinosaurs” ([Brusatte et al. 2008](brusatte2008), p. 1485). Its results “are consistent with at least two explanations: (i) Crurotarsans died out by chance, despite their larger range of morphospace and similar evolutionary rates to dinosaurs; (ii) dinosaurs prevailed because of one or several key adaptations”, and its authors prefer the first: “It is likely that dinosaurs were the beneficiaries of two mass extinction events—and some good luck” (p. 1486).',
        sources: ['brusatte2008'],
      },
      {
        text: 'A review: competitive replacement “has been refuted …, and numerical studies tend to reject such a ‘competitive’ replacement model” ([Benton, Forth & Langer 2014](benton2014), p. R91); “It seems that dinosaurs owed their rise to three extinctions”, the end-Permian, a turnover “in the Carnian–Norian transition, some 225 Ma” and “the substantial ETME 201 Ma” (p. R92); yet “even though active competitive replacement models have been rejected, dinosaurs had a range of adaptations that provided them with advantages over other taxa in post-crisis ecosystems” (p. R92).',
        sources: ['benton2014'],
      },
      {
        text: 'After the rains, opportunistically: “We argue then that dinosaurs diversified explosively in the mid Carnian, at a time of major climate and floral change and the extinction of key herbivores, which the dinosaurs opportunistically replaced” ([Bernardi et al. 2018](bernardi2018), Abstract), the authors adding that “More studies are needed to demonstrate a causal link between the CPE and the DDE, but we note that the link is plausible” (p. 8). A review with two of them among its authors: “while dinosaurs originated in the Early to Middle Triassic, they remained rare and at low diversity and only radiated explosively during the CPE” ([Dal Corso et al. 2020](dalCorso2020), p. 1), with “uncertainty on the precise age of some of the recorded biological changes” (p. 1). Benton is an author of the footprint study and of the 2014 review above, which puts the turnover later, about 225 Ma.',
        sources: ['bernardi2018', 'dalCorso2020'],
      },
      {
        text: 'Neither replacement, at Ischigualasto: “The extinction of nondinosaurian herbivores is sequential and is not linked to an increase in dinosaurian diversity, which weakens the predominant scenario for dinosaurian ascendancy as opportunistic replacement” ([Martinez et al. 2011](martinez2011), p. 206); “The disappearance of rhynchosaurs at the Carnian-Norian boundary was not linked to an increase in dinosaur diversity but rather coincided with the local extinction of dinosaurs” (p. 210). And the first dinosaurs’ features “are thus unlikely to have functioned as the competitive advantage to account for the dominance of dinosaurs … some 30 million years later” (pp. 209–210). From Brazil, “rapid replacement as a very unlikely scenario for the initial radiation of dinosaurs” ([Cabreira et al. 2016](cabreira2016), p. 3092).',
        sources: ['martinez2011', 'cabreira2016'],
      },
      {
        text: 'Competition, read here only inside the dinosaurs, not against their rivals: “the extinction of herrerasaurids and the diet shift seen in sauropodomorphs (from faunivory to omnivory/herbivory) could both be related to the competition with theropods” ([Pacheco et al. 2019](pacheco2019), p. 18).',
        sources: ['pacheco2019'],
      },
    ],
  },
  {
    id: 'decline',
    title: 'Were the dinosaurs already in decline before the impact?',
    claims: [
      {
        text: 'Yes, long before: “We find overwhelming support for a long-term decline across all dinosaurs and within all three dinosaurian subclades (Ornithischia, Sauropodomorpha, and Theropoda), where speciation rate slowed down through time and was ultimately exceeded by extinction rate tens of millions of years before the K-Pg boundary. The only exceptions to this general pattern are the morphologically specialized herbivores, the Hadrosauriformes and Ceratopsidae” ([Sakamoto, Benton & Venditti 2016](sakamoto2016), Abstract): for all dinosaurs, “extinction rate exceeds speciation rate from ∼24 My before the K-Pg boundary”, “earlier at 48–53 My” for the three subclades (Results and Discussion), though “we cannot positively identify a causal mechanism for the speciation downturn” (Results and Discussion).',
        sources: ['sakamoto2016'],
      },
      {
        text: 'Yes, from about 76 million years ago, in six families: “we … find a decline across dinosaurs, where diversification shifted to a declining-diversity pattern ~76 Ma … the decline of dinosaurs was likely driven by global climate cooling and herbivorous diversity drop. The latter is likely due to hadrosaurs outcompeting other herbivores” ([Condamine et al. 2021](condamine2021), p. 1), though “we did not explicitly take into account the geographic bias in sampling fossils” (p. 10).',
        sources: ['condamine2021'],
      },
      {
        text: 'No global decline: “Little support exists for a global, long-term decline across non-avian dinosaur diversity prior to their extinction at the end of the Cretaceous. However, restructuring of latest Cretaceous dinosaur faunas in North America led to reduced diversity of large-bodied herbivores” ([Brusatte et al. 2015](brusatte2015), p. 628). The evidence it reviews “is therefore limited to ornithischian dinosaurs, with the signal almost certainly being driven by declines among two large-bodied subclades (Ceratopsidae, Hadrosauridae) within North America” (p. 636): the very groups the 2016 study finds the exceptions to its decline.',
        sources: ['brusatte2015'],
      },
      {
        text: 'No, a sampling bias: “a continent-wide projection demonstrates habitat stability, or even a Campanian-to-Maastrichtian increase, that is not preserved … We suggest that Maastrichtian North American dinosaur diversity is therefore likely to be underestimated, with the apparent decline a product of sampling bias” ([Chiarenza et al. 2019](chiarenza2019), p. 1).',
        sources: ['chiarenza2019'],
      },
      {
        text: 'No, on the same kind of models rerun: “We do not find strong support for the downturn model in our analyses, which suggests that dinosaur speciation rates were not in terminal decline prior to the K-Pg boundary” ([Bonsor et al. 2020](bonsor2020), p. 1); their results “agree with those of” the 2016 study, “but we disagree in our interpretation of those results … it is unfair to say there is ‘overwhelming support’ for a downturn”, since “only 518 (approx. 19%) unambiguously favoured the downturn model” (p. 6). They “advocate caution in interpreting the results of such models” (p. 1).',
        sources: ['bonsor2020'],
      },
    ],
  },
  {
    id: 'spinosaurus-water',
    title: 'Spinosaurus in the water, or at its edge?',
    claims: [
      {
        text: 'In the water: “adaptations for a semiaquatic lifestyle … the pelvic girdle is downsized, the hind limbs are short, and all of the limb bones are solid without an open medullary cavity, for buoyancy control in water” ([Ibrahim et al. 2014](ibrahim2014), MS p. 1); then its tail, “Contrary to recent suggestions that Spinosaurus was confined to wading … the morphology and function of the tail … point to an active, highly specialised aquatic predator that pursued and caught its prey in the water column” ([Ibrahim et al. 2020](ibrahim2020), MS p. 7), the tail “capable of generating more than eight times the thrust of the other theropod tail shapes” (MS p. 6). From bone density, “We find strong support for aquatic habits in spinosaurids, associated with a remarkable increase in bone density”, and “subaqueous foraging behavior in Spinosaurus and Baryonyx, and non-diving habits in Suchomimus” ([Fabbri et al. 2022](fabbri2022), MS p. 2).',
        sources: ['ibrahim2014', 'ibrahim2020', 'fabbri2022'],
      },
      {
        text: 'At its edge: “the pursuit predation hypothesis for Spinosaurus as a ‘highly specialized aquatic predator’ is not supported. In contrast, a ‘wading’ model … is not contradicted by any line of evidence … Spinosaurus almost certainly fed primarily from the water and may have swum, but there is no evidence that it was a specialised aquatic pursuit predator” ([Hone & Holtz 2021](honeHoltz2021), p. 1). Modelled: “on land S. aegyptiacus was bipedal and in deep water was an unstable, slow-surface swimmer (<1 m/s) too buoyant to dive … best understood as a semiaquatic bipedal ambush piscivore” ([Sereno et al. 2022](sereno2022), p. 1), its solid bones read otherwise: “Enhanced bone strength is an alternative explanation for solid hind limb long bones” (p. 29).',
        sources: ['honeHoltz2021', 'sereno2022'],
      },
      {
        text: 'And the bone-density method: “These findings not only invalidate the conclusions of the particular analysis” of the bone-density study “but also have important implications for future quantitative uses of bone compactness” ([Myhrvold et al. 2024](myhrvold2024), pp. 1–2). No reply from the bone-density study was found.',
        sources: ['myhrvold2024'],
      },
      {
        text: 'Who wrote what, on both sides: Fabbri, who led the bone-density study, was a co-author of the 2014 paper ([Ibrahim et al. 2014](ibrahim2014)), as was Sereno, who led the 2022 model ([Sereno et al. 2022](sereno2022)) and is the last author of the 2024 critique ([Myhrvold et al. 2024](myhrvold2024)); Myhrvold is an author of the 2014 paper, the 2022 model and the 2024 critique.',
        sources: ['ibrahim2014', 'sereno2022', 'myhrvold2024'],
      },
    ],
  },
  {
    id: 'spinosaurus-size',
    title: 'How long was Spinosaurus?',
    claims: [
      {
        text: 'Over 15 m: the 2014 digital skeleton “measures over 15 m in length, longer than Tyrannosaurus specimens (~12.5 m)” ([Ibrahim et al. 2014](ibrahim2014), MS p. 3).',
        sources: ['ibrahim2014'],
      },
      {
        text: 'Under 14 m: “Adult S. aegyptiacus had a body length of under 14 m with the axial column in neutral pose” ([Sereno et al. 2022](sereno2022), p. 15).',
        sources: ['sereno2022'],
      },
    ],
  },
  {
    id: 'nanotyrannus',
    title: '“Nanotyrannus”: young Tyrannosaurus, or a species of its own?',
    claims: [
      {
        text: 'Young Tyrannosaurus: the bone histology of two juveniles “support the synonomization of ‘Nanotyrannus’ into Tyrannosaurus and fail to support the hypothesized presence of a sympatric tyrannosaurid species of markedly smaller adult body size” ([Woodward et al. 2020](woodward2020), p. 1).',
        sources: ['woodward2020'],
      },
      {
        text: 'Reopened since, by two papers that could not be read, so their arguments are not given here: one titled “Nanotyrannus and Tyrannosaurus coexisted at the close of the Cretaceous” ([Zanno & Napoli 2025](doi:10.1038/s41586-025-09801-6), with a [2026 correction](doi:10.1038/s41586-026-10185-4)), and one on its status as “A Distinct Taxon of Small-Bodied Tyrannosaur” ([Longrich & Saitta 2024](doi:10.3390/fossils2010001)).',
        sources: ['woodward2020'],
      },
    ],
  },
  {
    id: 'torosaurus',
    title: 'Is Torosaurus the adult Triceratops?',
    claims: [
      {
        text: 'Yes, as one study reads a mature skull, the “‘Torosaurus’ ontogenetic morph” ([Scannella et al. 2014](scannella2014), Results); the paper that first argued it ([Scannella & Horner 2010](doi:10.1080/02724634.2010.483632)) was not read.',
        sources: ['scannella2014'],
      },
      {
        text: 'No: “Torosaurus is a distinct genus of horned dinosaur, not the adult of Triceratops”, the frill openings of Torosaurus differing from the depressions in Triceratops frills “in shape and position” ([Longrich & Field 2012](longrichField2012), p. 1).',
        sources: ['longrichField2012'],
      },
    ],
  },
  {
    id: 'giant-masses',
    title: 'How heavy were the giant titanosaurs?',
    claims: [
      {
        text: 'Patagotitan: “Applying the scaling equation for Patagotitan yields an estimated body mass of 69 tonnes (±17 tonnes standard error)”; its volumetric models “resulted in estimates of 45, 51 and 77 tonnes (depending on the amount of soft-tissue reconstructed)” ([Carballido et al. 2017](carballido2017), §5). The paper itself: “Uncertainties in large dinosaur body mass estimations from scaling equations are notably large and error bars in the cases of Patagotitan and Dreadnoughtus overlap between 59 tonnes … and 74 tonnes” (§5).',
        sources: ['carballido2017'],
      },
      {
        text: 'Dreadnoughtus by scaling: “these values yield an estimated body mass of 59,291 kg” ([Lacovara et al. 2014](lacovara2014), p. 7).',
        sources: ['lacovara2014'],
      },
      {
        text: 'Dreadnoughtus by volume: “We find that 59 300 kg for Dreadnoughtus is highly implausible and demonstrate that masses above 40 000 kg require high body densities and expansions of soft tissue volume outside the skeleton several times greater than found in living quadrupedal mammals” ([Bates et al. 2015](bates2015), p. 1), its models giving “total body masses of 22 117, 27 741 and 38 225 kg” (p. 4).',
        sources: ['bates2015'],
      },
    ],
  },
  {
    id: 'tanis',
    title: 'Tanis: the impact’s hour, argued',
    claims: [
      {
        text: 'The claim rests on one paper: a surge deposit in which “Acipenseriform fish, densely packed in the deposit, contain ejecta spherules in their gills”, read as “a seismically coupled seiche inundation”, the surges arriving “sometime between ∼13 min and 2 h after impact” ([DePalma et al. 2019](depalma2019), Abstract, p. 8196). That paper describes no dinosaur fossil.',
        sources: ['depalma2019'],
      },
      {
        text: 'A later paper by the same lead author says dinosaurs were entombed there, and proposes a season from the same site ([DePalma et al. 2021](depalma2021)); since 9 December 2022 its publisher’s page carries an Editor’s Note, “the reliability of data presented in this manuscript is currently in question”. It is named here with that note, and none of its data is used.',
        sources: ['depalma2021'],
      },
      {
        text: 'The spring is told from an independent study of six Tanis fish: “the impact that caused the Cretaceous–Palaeogene mass extinction took place during boreal spring” ([During et al. 2022](during2022), p. 91).',
        sources: ['during2022'],
      },
    ],
  },
];
