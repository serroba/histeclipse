/**
 * What First animals shows both ways (#1757): whether Dickinsonia was an animal, clocks against
 * rocks, what set off the Cambrian explosion, whether it happened or is an artefact of what was
 * kept, the end-Ediacaran extinction, the Cryogenian sponge biomarkers, Mistaken Point's dates,
 * the base of the Cambrian, Saccorhytus, eyes against eyespots, and Fuxianhuia's brain. Challenges
 * that could not be read are named as unread, never quoted. Each claim's words checked against its
 * papers a second time.
 *
 * Pure.
 */

import type { Claim } from './finds';

export interface Dispute {
  readonly id:
    | 'sterols'
    | 'clocks'
    | 'triggers'
    | 'artefact'
    | 'extinction'
    | 'sponge-biomarkers'
    | 'mistaken-point'
    | 'cambrian-base'
    | 'saccorhytus'
    | 'eyes'
    | 'fuxianhuia-brain';
  readonly title: string;
  readonly claims: readonly Claim[];
}

export const DISPUTES: readonly Dispute[] = [
  {
    id: 'sterols',
    title: 'Was Dickinsonia an animal? Its sterols, both ways',
    claims: [
      {
        text: 'An animal: “Lichen-forming fungi only produce ergosteroids … Dickinsonia contained no, or a maximum of only 0.23% ergosteroids, conclusively refuting the lichen hypothesis”, and its steroids are “markedly distinct from steroid distributions observed in Rhizaria, rendering a protozoan affinity of these fossils extremely unlikely” ([Bobrovskiy et al. 2018](bobrovskiy2018), MS p. 4). Its growth too: “our novel developmental data phylogenetically constrain Dickinsonia to the Metazoa” ([Hoekzema et al. 2017](hoekzema2017), MS p. 2).',
        sources: ['bobrovskiy2018', 'hoekzema2017'],
      },
      {
        text: 'Not an animal: “Cholestanes (C27) in Dickinsonia … are found in animals, but also in fungi and red algae. Cholesterol (C27) is the main sterol in red algae. Glomeromycotan fungi also produce comparable C27 cholesterol” ([Retallack 2022](retallack2022), p. 13); its healing “was from microscopic apical and lateral meristems, as in plants and lichens”, and its habitat was on land, “compatible with evidence of terrestrial habitat from associated frigid and gypsic paleosols” (p. 1). Against a life on land: “the lichen hypothesis requires an implausible re-interpretation of the habitat of the Ediacara biota from a marine to a continental depositional environment” ([Bobrovskiy et al. 2018](bobrovskiy2018), MS p. 2).',
        sources: ['retallack2022', 'bobrovskiy2018'],
      },
    ],
  },
  {
    id: 'clocks',
    title: 'A burst or a long fuse: the clocks against the rocks',
    claims: [
      {
        text: 'A long fuse, by the clocks: “The results of our analyses leads us to reject the hypothesis that metazoans, eumetazoans, bilaterians, protostomes, deuterostomes, ecdysozoans, lophotrochozoans, or, for that matter, any of the component phylum-level total groups, originated in the Cambrian” ([dos Reis et al. 2015](dosReis2015), Discussion); “the major animal clades diverged many tens of millions of years before their first appearance in the fossil record, demonstrating a macroevolutionary lag” ([Erwin et al. 2011](erwin2011), p. 1091).',
        sources: ['dosReis2015', 'erwin2011'],
      },
      {
        text: 'A shorter fuse, by the rocks: “most paleontologists favor a near literal reading of the fossil record, supporting a rapid (~25-million-year) evolutionary divergence of most animal clades near the base of the Cambrian” ([Erwin et al. 2011](erwin2011), p. 1091); “there are no convincing crown-group animals in the fossil record until the first trace fossils appear at around 565 Ma or so” ([Budd & Jensen 2017](buddJensen2017), p. 458).',
        sources: ['erwin2011', 'buddJensen2017'],
      },
      {
        text: 'Narrowing the gap: Charnia’s place confirms “that the total-group Eumetazoa is minimally mid-Ediacaran in age, narrowing the gap between the fossil record and molecular clocks” ([Dunn et al. 2021](dunn2021), p. 10). And the clocks’ own limit: “the uncertain nature of ancient fossils and violations of the molecular clock impose a limit on the precision that can be achieved” ([dos Reis et al. 2015](dosReis2015), Summary).',
        sources: ['dunn2021', 'dosReis2015'],
      },
    ],
  },
  {
    id: 'triggers',
    title: 'What set off the Cambrian explosion: oxygen, predators or genes',
    claims: [
      {
        text: 'Oxygen: “only with an increase in oxygen levels could organisms evolve larger, three-dimensional body sizes … although a permissive environment does not explain innovations in metazoan architecture, it might facilitate the appearance of large and ecologically diverse animals” ([Erwin et al. 2011](erwin2011), p. 1094); but “there remains considerable debate as to whether oxygenation was the main driver” ([Wood et al. 2019](wood2019), MS p. 4).',
        sources: ['erwin2011', 'wood2019'],
      },
      {
        text: 'Predators, tied to oxygen: “Ecological triggers focused on escalatory predator–prey ‘arms races’ can explain the evolutionary pattern but not its timing, whereas environmental triggers, particularly ocean/atmosphere oxygenation, do the reverse … The recognition of a physiological control on carnivory therefore links environmental triggers and ecological drivers” ([Sperling et al. 2013](sperling2013), p. 13446).',
        sources: ['sperling2013'],
      },
      {
        text: 'Genes, not alone: “the advent of elements of the metazoan developmental toolkit was a necessary but not sufficient component of the Cambrian explosion” ([Erwin et al. 2011](erwin2011), p. 1095).',
        sources: ['erwin2011'],
      },
      {
        text: 'No special trigger: “there is no justification for invoking non-uniform mechanisms to explain the emergence of animals and their phylum-level body plans” ([dos Reis et al. 2015](dosReis2015), Discussion); such triggers “all seem to presuppose at least some of the evolutionary events that they purport to explain” ([Budd & Jensen 2017](buddJensen2017), p. 447).',
        sources: ['dosReis2015', 'buddJensen2017'],
      },
    ],
  },
  {
    id: 'artefact',
    title: 'A real event, or an artefact of what was preserved?',
    claims: [
      {
        text: 'An artefact: “there is only negative evidence (an absence of uncontroversial animal fossils) supporting a Cambrian explosion of animals … The results of our study … suggest that the Cambrian explosion is a phenomenon of fossilization, while biological diversity was established in the Neoproterozoic” ([dos Reis et al. 2015](dosReis2015), Discussion).',
        sources: ['dosReis2015'],
      },
      {
        text: 'Real: “the pattern of diversification of both body fossils and trace fossils has remained largely robust” ([Erwin et al. 2011](erwin2011), p. 1091); even the clocks’ authors grant that “the conditions required for exceptional fossil preservation, so key to evidencing the existence of animal phyla in the early Cambrian, obtained also in the Ediacaran” ([dos Reis et al. 2015](dosReis2015), Discussion).',
        sources: ['erwin2011', 'dosReis2015'],
      },
      {
        text: 'Real, but not one event: “while the Cambrian Explosion represents a radiation of crown-group bilaterians, it was simply one phase amongst several older, and younger, metazoan radiations” ([Wood et al. 2019](wood2019), MS p. 2), “a series of successive, transitional radiation events” (MS p. 20).',
        sources: ['wood2019'],
      },
    ],
  },
  {
    id: 'extinction',
    title: 'The end-Ediacaran extinction: the first of animals, or not one?',
    claims: [
      {
        text: 'A real loss, from the environment: “We find that ∼80% of White Sea taxa are absent from the Nama interval, comparable to loss during Phanerozoic mass extinctions … Counter to expectations of the biotic replacement model, there are minimal ecological differences between these two assemblages” ([Evans et al. 2022](evans2022), p. 1); “The preferential survivorship of taxa whose morphologies suggest tolerance of low-oxygen conditions may indicate that anoxia was the proximal factor”, though calling it a true mass extinction is “equivocal” (p. 4).',
        sources: ['evans2022'],
      },
      {
        text: 'Two pulses, two causes: “a first pulse of extinction is recognized at the White Sea-Nama transition driven by competition, biotic interactions … (i.e., ‘biotic replacement’) … and (3) a second pulse of extinction at the E–C boundary, potentially driven by widespread environmental perturbation (i.e., ‘catastrophe’)”, which its authors call “highly speculative” ([Darroch et al. 2023](darroch2023), p. 10); “genus extinction intensities of 74.1% for the White Sea-Nama (WS–NM) transition, and 91% over the Nama-Fortunian (NM–FN)” (p. 5).',
        sources: ['darroch2023'],
      },
      {
        text: 'Doubts: “There is currently no compelling evidence for either significant competitive replacement, or biotic replacement, from the latest Ediacaran to Cambrian” ([Wood et al. 2019](wood2019), MS p. 20); “Ediacarans and bilaterians co-existed for many tens of millions of years, and it is possible that this continued well into the Cambrian” ([Budd & Jensen 2017](buddJensen2017), p. 467). The figure shows it as a note, not a find: it has no one place.',
        sources: ['wood2019', 'buddJensen2017'],
      },
    ],
  },
  {
    id: 'sponge-biomarkers',
    title: 'Sponges in the Cryogenian? Their biomarkers, both ways',
    claims: [
      {
        text: 'Sponges: “The record of 24-ipc steranes commences in Cryogenian-aged sediments in South Oman (around 717–635 million years ago (Ma))”, and 26-methylstigmastane is “the first animal-specific sterane marker detected in the geological record that can be unambiguously linked to precursor sterols only reported from extant demosponges” ([Zumberge et al. 2018](zumberge2018), p. 1709), though they grant “24-ipc sterols are found in trace amounts in some pelagophyte algae” (p. 1709).',
        sources: ['zumberge2018'],
      },
      {
        text: 'Not diagnostic: “rhizarian protists contain precursors to both known ‘sponge biomarkers’ … thereby negating their diagnosticity for early animals”; “For now, rhizarian protists remain the most plausible biological source of Neoproterozoic C30 steranes” ([Hallmann et al. 2020](hallmann2020), pp. 37, 38).',
        sources: ['hallmann2020'],
      },
    ],
  },
  {
    id: 'mistaken-point',
    title: 'Mistaken Point’s dates: two laboratories',
    claims: [
      {
        text: 'The E Surface at “565.00 ± 0.64 Ma” ([Matthews et al. 2021](matthews2021), MS p. 2), preferred to an earlier study’s 566.25 ± 0.35 Ma, whose “U-Pb data are discordant” (MS p. 15).',
        sources: ['matthews2021'],
      },
      {
        text: 'The other laboratory’s ages, read here only as [Matthews et al. (2021)](matthews2021) report them, put the oldest fossil beds at 570.94 ± 0.38 Ma, not 574.17 ± 0.66 Ma: “the ages from the two studies differ with respect to the oldest fossiliferous levels. This disagreement requires further investigation” (MS pp. 15, 23).',
        sources: ['matthews2021'],
      },
    ],
  },
  {
    id: 'cambrian-base',
    title: 'The base of the Cambrian: 538.8 Ma, or 532.83 Ma at most?',
    claims: [
      {
        text: '538.8 Ma, the chart’s, the site’s clock ([ICS](ics)): “the current geologic time scale places the ECB at 538.8 Ma” ([Turk et al. 2024](turk2024), p. 6).',
        sources: ['ics', 'turk2024'],
      },
      {
        text: 'Younger: “the Ediacaran–Cambrian boundary, as it is currently defined by the first appearance of T. pedum, should now be recognized as ≤532.83 ± 0.98 Ma” ([Nelson et al. 2023](nelson2023), p. 5), “at least 6 My later than currently recognized” (p. 1), but “this proposed age could require revision if this index fossil assemblage is demonstrated to occur at an older stratigraphic horizon globally” (p. 5). The paper behind 538.8 Ma could not be read.',
        sources: ['nelson2023'],
      },
    ],
  },
  {
    id: 'saccorhytus',
    title: 'Saccorhytus: the earliest deuterostome, or an early ecdysozoan?',
    claims: [
      {
        text: 'A deuterostome, by its first description, which could not be read: “interpreted as an early deuterostome on the basis of purported pharyngeal openings”, as [Liu et al. (2022)](liu2022) report it (p. 1).',
        sources: ['liu2022'],
      },
      {
        text: 'An ecdysozoan: “Purported pharyngeal openings in support of the deuterostome hypothesis are shown to be taphonomic artefacts” (p. 1); “Saccorhytus thus lacks homologues of pharyngeal openings and, as such, cannot be considered as a deuterostome” (p. 4), with “overwhelmingly positive support compared with Deuterostomia” ([Liu et al. 2022](liu2022), p. 4).',
        sources: ['liu2022'],
      },
    ],
  },
  {
    id: 'eyes',
    title: 'The first fish-like chordates: eyes, or eyespots?',
    claims: [
      {
        text: 'Eyespots, perhaps: “Lenses have not been found in any specimen of myllokunmingiid ever found, nor herein ... This might indicate that the eyes of these primitive fish-like animals from Chengjiang Lagerstätte are possibly not true eyes but visual organs close to the eye spots of amphioxus” ([Zhao et al. 2019](zhaoLiSelden2019), p. 170).',
        sources: ['zhaoLiSelden2019'],
      },
      {
        text: 'Eyes: a 2026 paper reporting camera-type eyes in the earliest vertebrates ([Lei et al. 2026](doi:10.1038/s41586-025-09966-0)) could not be read, so it is named, not quoted. Their paper itself cites “The assumed lens in the eyes of Metaspriggina walcotti” (p. 165).',
        sources: ['zhaoLiSelden2019'],
      },
    ],
  },
  {
    id: 'fuxianhuia-brain',
    title: 'Fuxianhuia’s brain: tissue, or decay?',
    claims: [
      {
        text: 'Brain: “the diagnostic pseudomorphs in the brain of F. protensa argue against pyrite not having played a role in fixation of these tissues” ([Edgecombe et al. 2015](edgecombe2015), p. 5), with “carbon between the pyrite framboids” (p. 4).',
        sources: ['edgecombe2015'],
      },
      {
        text: 'Against: a study of decay that challenges these organs in fuxianhuiids ([Liu et al. 2018](doi:10.1098/rspb.2018.0051)) could not be read, so it is named, not quoted; [Edgecombe et al. (2015)](edgecombe2015) note that iron is said to have moved “late in diagenesis” in Chengjiang fossils (p. 5).',
        sources: ['edgecombe2015'],
      },
    ],
  },
];
