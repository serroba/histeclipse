/**
 * What First life shows both ways (#1765): how to tell life from its look-alikes, the age of the
 * Nuvvuagittuq belt, the clocks against the rocks, vents against pools, the bombardment and
 * whether it sterilised the Earth, the three claims of the oldest life on land, the withdrawn
 * biomarkers, the cyanobacteria's age, and the Great Oxidation's. Studies that could not be read
 * are named with their DOIs, never quoted. Each claim's words checked against its papers a second
 * time.
 *
 * Pure.
 */

import type { Claim } from './finds';

export interface Dispute {
  readonly id:
    | 'criteria'
    | 'nuvvuagittuq-age'
    | 'clocks'
    | 'vents-pools'
    | 'bombardment'
    | 'sterilised'
    | 'land'
    | 'biomarkers'
    | 'cyanobacteria'
    | 'great-oxidation';
  readonly title: string;
  readonly claims: readonly Claim[];
}

export const DISPUTES: readonly Dispute[] = [
  {
    id: 'criteria',
    title: 'How to tell life from its look-alikes',
    claims: [
      {
        text: 'A sign counts only if nothing but life could have made it: “a biosignature is more than simply a phenomenon produced by life: it is a phenomenon that specifically requires a biological agent – that is, it could not have been produced naturally by non-living systems”, and “it is not enough to have ‘multiple lines of evidence’ for biogenicity (an oft-repeated mantra) if each line of evidence is ambiguous” ([McMahon & Cosmidis 2022](mcmahonCosmidis2022), p. 2).',
        sources: ['mcmahonCosmidis2022'],
      },
      {
        text: 'The null hypothesis: “microfossil- and stromatolite-like structures older than about 3.0 Gyr should not be accepted as of biological origin until alternative hypotheses for their abiogenic origin have been tested and falsified” ([Brasier et al. 2006](brasier2006), §1); “we need to ask not ‘what do these structures remind us of?’, but ‘what are these structures?’” (Abstract). The burden: “multiple, in situ and mutually supporting lines of evidence for a well-constrained age and context, evidence for a morphology unique to biology and more than a single line of geochemical evidence for metabolic cycling, together with falsification of the null hypothesis of plausible abiogenic origins” (§3).',
        sources: ['brasier2006'],
      },
      {
        text: 'Not everyone sets the bar there. Of Strelley Pool, “these features are beyond the scope of pseudofossils”, “the oldest, undisputable, record of life” ([Betts et al. 2018](betts2018), MS p. 2), where [Brasier et al. 2006](brasier2006) mark several Strelley chert forms as self-organising structures (Table 1). And [McMahon & Cosmidis 2022](mcmahonCosmidis2022) give no checklist: “we do not attempt to provide ‘biogenicity criteria’ … Rather, we emphasize that such criteria will become more reliable as the formation of false biosignatures becomes better understood” (p. 2).',
        sources: ['betts2018', 'brasier2006', 'mcmahonCosmidis2022'],
      },
    ],
  },
  {
    id: 'nuvvuagittuq-age',
    title: 'The age of the Nuvvuagittuq belt: 3.77 or 4.28 billion years?',
    claims: [
      {
        text: 'Hadean: “a 146Sm-142Nd isochron with an age of 4280 +53/−81 million years”, rocks that “may represent the oldest preserved crustal section on Earth” ([O’Neil et al. 2008](oneil2008), p. 1828). The paper names the other reading itself: “An alternate interpretation is that the 4.28-Gy-old isochron indeed dates the formation age of the faux-amphibolite, but this possibility is not supported by the 3.8-Gy-old 147Sm-143Nd age of this unit”, and “even if the faux-amphibolite has crystallization ages of 3.8 Gy, the steepness of the 142Nd/144Nd–Sm/Nd co-variation requires that they sample a LREE-enriched material that is at least 4.28 Gy old” (p. 1830).',
        sources: ['oneil2008'],
      },
      {
        text: 'Eoarchean: “minimum ages from cross-cutting ca. 3.77 and 3.75 Ga trondhjemites and ca. 3.65 Ga metamorphism …, along with a maximum age of deposition from detrital zircon in quartzite (ca. 3.78 Ga …)” ([Whitehouse et al. 2019](whitehouse2019), MS p. 4). The 4.29 Ga age “has been challenged by some who interpreted the Nd/Nd vs. Sm/Nd correlation to reflect mixing with a Hadean-enriched reservoir”, and “there is still no consensus on the exact age of the NSB, but nonetheless, it is at least 3770 Ma and possibly as old as 4290 Myr” ([Dodd et al. 2017](dodd2017), SI, PDF p. 37). The critics’ own dating papers could not be read. The finds are drawn at the belt’s minimum.',
        sources: ['whitehouse2019', 'dodd2017'],
      },
    ],
  },
  {
    id: 'clocks',
    title: 'The family tree’s clocks against the rocks',
    claims: [
      {
        text: 'The newer clock: “we infer that LUCA lived ~4.2 Ga (4.09–4.33 Ga)” ([Moody et al. 2024](moody2024), p. 1654), “within our composite age estimate for LUCA ranging from 3.94 Ga to 4.52 Ga” (p. 1655), and LUCA was no first cell: “a prokaryote-grade anaerobic acetogen that possessed an early immune system … we infer LUCA to have been part of an established ecological system” (p. 1654).',
        sources: ['moody2024'],
      },
      {
        text: 'The earlier, from the same group: “We find that the last universal common ancestor of cellular life (LUCA) predated the end of late heavy bombardment (>3.9 Ga)” ([Betts et al. 2018](betts2018), MS p. 1), its 95% interval “(4519-4477 Ma)” (MS p. 4). On the rocks: “it remains perhaps the only episode in the history of Life where literal interpretations of the fossil record hold sway, revised with every new discovery and reinterpretation” (MS p. 1).',
        sources: ['betts2018'],
      },
      {
        text: 'So the clocks put life older than the rocks can prove: “the inferred age of LUCA (~4.2 Ga) compared with the origin of the Earth and Moon suggests that the process required a surprisingly short interval of geologic time”, and the earliest plausible biogenic matter, “of 3.8–3.7 Ga …, although that considerably postdates our inferred age of LUCA” ([Moody et al. 2024](moody2024), p. 1660). LUCA is the last common ancestor of living cells, not the first life, which was older still.',
        sources: ['moody2024'],
      },
    ],
  },
  {
    id: 'vents-pools',
    title: 'Where did life begin: vents in the deep sea, or pools on land?',
    claims: [
      {
        text: 'Vents: “We propose that life emerged from growing aggregates of iron sulphide bubbles containing alkaline and highly reduced hydrothermal solution. These bubbles were inflated hydrostatically at sulphidic submarine hot springs sited some distance from oceanic spreading centers four billion years ago”, as [Martin & Russell 2007](martinRussell2007) quote their earlier work; “Such warm, alkaline vents, like Lost City near the Mid-Atlantic ridge, bear very H2-rich water of about 40–90°C” (§1 Introduction). LUCA’s genes, by one reading: “Their functions, properties and prosthetic groups depict LUCA as anaerobic, CO2-fixing, H2-dependent with a Wood-Ljungdahl pathway, N2-fixing and thermophilic. LUCA inhabited a geochemically active environment rich in H2, CO2 and iron. The data support the theory of an autotrophic origin of life involving the Wood-Ljungdahl pathway in a hydrothermal setting” ([Weiss et al. 2016](weiss2016), Abstract).',
        sources: ['martinRussell2007', 'weiss2016'],
      },
      {
        text: 'Pools: “Darwin’s intuition of a warm little pond makes perfect sense. In contrast to the dilution that inevitably would occur in a global salty ocean, potential organic reactants can accumulate and be concentrated sufficiently for reactions to occur in small bodies of fresh water on volcanic land masses emerging from the ocean” ([Damer & Deamer 2020](damerDeamer2020), p. 431). Against the vents, their gradient lies across a mineral wall “three orders of magnitude thicker than a lipid bilayer”, and “In our view, submarine hydrothermal vents represent a later adaptation for extremophilic microbial life” (p. 435). A critique of the genes’ reading, [Gogarten & Deamer 2016](doi:10.1038/nmicrobiol.2016.229), could not be read.',
        sources: ['damerDeamer2020'],
      },
      {
        text: 'Between them: LUCA “could have occupied two major potential habitats”, and “Another possibility may be that LUCA inhabited a shallow hydrothermal vent or a hot spring”; “the reconstruction was not definitive with respect to the optimal growth environment of LUCA” ([Moody et al. 2024](moody2024), p. 1659). The Dresser hot springs show life living on land at 3.48 Ga, not beginning there: [Damer & Deamer 2020](damerDeamer2020) take them as “a good analog for an early Earth volcanic landscape” (p. 432). And where LUCA lived is not where life began: hyperthermophiles “are not necessarily the first life … but may be merely the only kind of organism to survive possible sterilizing events due to impact” ([Zellner 2017](zellner2017), p. 273).',
        sources: ['moody2024', 'damerDeamer2020', 'zellner2017'],
      },
    ],
  },
  {
    id: 'bombardment',
    title: 'A late rain of impacts, three ways',
    claims: [
      {
        text: 'An illusion of how the Moon’s rocks were dated: “monotonically declining impact histories yield apparent age peaks that could be misinterpreted as LHB-type”; “Until such evidence is gathered, we conclude that a monotonic decrease in impactor flux explains all existing 40Ar/39Ar data from both lunar and meteoritic samples”, though “it does not preclude the existence of such events” ([Boehnke & Harrison 2016](boehnkeHarrison2016), Abstract and Discussion).',
        sources: ['boehnkeHarrison2016'],
      },
      {
        text: 'A long decline, no spike: “most evidence supports a prolonged lunar (and thus, terrestrial) bombardment from ~4.2 to 3.4 Ga and not a cataclysmic spike at ~3.9 Ga” ([Zellner 2017](zellner2017), p. 261).',
        sources: ['zellner2017'],
      },
      {
        text: 'Real, but long: “current data provide compelling evidence that the LHB extended back in time to at least 4.2 Ga and possibly before. The LHB is real” ([Bottke & Norman 2017](bottkeNorman2017), p. 626), in two phases, the second “initiated by late giant planet migration that starts near ∼4–4.2 Ga” (p. 640); even so, “nearly 40 such colossal events took place on Earth … Now that is a late heavy bombardment!” (p. 640).',
        sources: ['bottkeNorman2017'],
      },
    ],
  },
  {
    id: 'sterilised',
    title: 'Did the impacts wipe life out?',
    claims: [
      {
        text: 'Not below the surface: “there is no plausible situation in which the habitable zone was fully sterilized on Earth, at least since the termination of primary accretion of the planets and the postulated impact origin of the Moon”; “Habitats at the immediate surface of the early Earth were almost certainly repeatedly destroyed by the LHB … new subsurface habitats would have formed from impact-induced hydrothermal systems” ([Abramov & Mojzsis 2009](abramovMojzsis2009), p. 419); “even if all LHB impacts had occurred simultaneously, Earth still would not have been sterilized” (p. 420).',
        sources: ['abramovMojzsis2009'],
      },
      {
        text: 'The clocks agree that the bombardment bounds nothing: “the LHB hypothesis should not be considered a credible maximum constraint on the age of LUCA” ([Moody et al. 2024](moody2024), p. 1655); it “would not have been violent enough for planet sterilization” ([Betts et al. 2018](betts2018), MS p. 2). Yet “How these impacts would have affected early life is pure speculation, however” ([Zellner 2017](zellner2017), p. 273).',
        sources: ['moody2024', 'betts2018', 'zellner2017'],
      },
    ],
  },
  {
    id: 'land',
    title: 'The oldest life on land: three claims',
    claims: [
      {
        text: 'Hot springs on volcanic land, about 3.48 billion years ago: “direct evidence that at least some of Earth’s earliest life thrived on land, in hot springs” ([Djokic et al. 2017](djokic2017), p. 7), “These findings extend the known geological record of inhabited terrestrial hot springs on Earth by ∼3 billion years” (p. 1); the same formation is read by others as a seashore or a caldera lake, as the Dresser cards show.',
        sources: ['djokic2017'],
      },
      {
        text: 'Rivers, 3.22 billion years ago: “direct fossil evidence for life on land 3,220 million years ago (Ma)” ([Homann et al. 2018](homann2018), Abstract), whose paper grants the earlier claim: “A suite of suggestive biosignatures in hot spring deposits indicate that life may have already been occupying terrestrial niches by 3,480 Myr” (MS ll. 39–40). Two kinds of land, two claims to be first.',
        sources: ['homann2018'],
      },
      {
        text: 'A third, a mat that dried in the air at Josefsdal, Barberton, is left out until its two errata are read: [Westall et al. 2006](doi:10.1098/rstb.2006.1896), with notices in [2006](doi:10.1098/rstb.2006.2500) and [2011](doi:10.1098/rstb.2010.0375). The first claim stands on the Dresser’s card, the second on the Moodies’.',
        sources: ['djokic2017', 'homann2018'],
      },
    ],
  },
  {
    id: 'biomarkers',
    title: 'Molecules that came in later',
    claims: [
      {
        text: 'Claimed: “The presence of abundant 2α-methylhopanes, which are characteristic of cyanobacteria, indicates that oxygenic photosynthesis evolved well before the atmosphere became oxidizing” ([Brocks et al. 1999](brocks1999), p. 1033).',
        sources: ['brocks1999'],
      },
      {
        text: 'Withdrawn by its own authors’ later work (not formally retracted): “These results are inconsistent with an indigenous origin for the biomarkers”, and “The oldest fossil evidence for eukaryotes and cyanobacteria therefore reverts to 1.78–1.68 Gyr ago and 2.15 Gyr ago” ([Rasmussen et al. 2008](rasmussen2008), PDF p. 1); “previously studied Archean samples host mixtures of biomarker contaminants and indigenous overmature hydrocarbons” ([French et al. 2015](french2015), Abstract).',
        sources: ['rasmussen2008', 'french2015'],
      },
      {
        text: 'How a withdrawal ripples: a paper on the Campbellrand platform, written between, took the claim as given, “by 2.5 Ga, cyanobacteria had evolved and diversified” ([Sumner & Grotzinger 2004](sumnerGrotzinger2004), PDF p. 24).',
        sources: ['sumnerGrotzinger2004'],
      },
    ],
  },
  {
    id: 'cyanobacteria',
    title: 'When did oxygen-making cyanobacteria appear?',
    claims: [
      {
        text: 'Late: “(a) Anoxygenic phototrophy is an old process that was present on the Archean Earth, (b) the oldest direct evidence for Cyanobacteria is 1.9 Ga microfossils, and (c) the oldest certain evidence for O2 produced by Cyanobacteria is the rise of oxygen at ∼2.35 Ga” ([Fischer et al. 2016](fischer2016), p. 659); “Indeed the rise of oxygen can be easily explained if it records the proximal origin of oxygenic photosynthesis between 2.4 and 2.35 Ga” (p. 657).',
        sources: ['fischer2016'],
      },
      {
        text: 'Early, by a clock: “these results support oxygenic photosynthesis evolving at least several hundred million years before the Great Oxygenation Event (GOE)” ([Fournier et al. 2021](fournier2021), p. 1); but not too early: “These age estimates are sufficiently restrictive to argue against a default cyanobacterial interpretation of all geochemical and morphological biosignatures older than approximately 3 Ga” (p. 7). The early view leans on Pongola and the whiff, the late one on the withdrawn biomarkers and the sulfur record.',
        sources: ['fournier2021'],
      },
    ],
  },
  {
    id: 'great-oxidation',
    title: 'The Great Oxidation: when, and how long',
    claims: [
      {
        text: 'Its onset: the sulfur signal’s change, “the key indicator of the GOE, between 2,501.5 ± 1.7 Ma and 2,434 ± 6.6 Ma”, and “the S-MIF/S-MDF transition preceded the Paleoproterozoic snowball Earth” ([Warke et al. 2020](warke2020), p. 1), a signal that “could lag the atmospheric transition by as much as 10 to 200 My” (p. 1); by another dating, “between ca. 2,460 and 2,426 Ma, ∼100 My earlier than previously estimated” ([Gumsley et al. 2017](gumsley2017), Abstract).',
        sources: ['warke2020', 'gumsley2017'],
      },
      {
        text: 'Not one step: the rise “was not monotonic, but was instead characterized by oscillations” that “may have continued over the next ∼200 My until ≤2,250–2,240 Ma” ([Gumsley et al. 2017](gumsley2017), Abstract); oxygen “fluctuated across the 10-5 PAL threshold for ~200 million years, with permanent atmospheric oxygenation finally arriving with the Lomagundi carbon isotope excursion at ~2.22 Ga” ([Poulton et al. 2021](poulton2021), MS p. 3), so they “redefine the GOE as the Great Oxidation Episode, a transitory period that lasted more than 200 million years” (MS p. 8). The figure’s band runs from 2,501.5 to 2,220 million years ago, past the axis’s end.',
        sources: ['gumsley2017', 'poulton2021'],
      },
    ],
  },
];
