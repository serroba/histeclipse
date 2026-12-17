/**
 * What First animals says beside its finds (#1757): what the finds show, the story's plain points,
 * and what could not be read. The disputes, both ways, are `disputes.ts`'s.
 *
 * Pure.
 */

import type { Claim } from './finds';

/** What the finds show: the story's plain points, each with its backing. */
export const SHOWN: readonly Claim[] = [
  {
    text: 'Fronds first: “The earliest assemblages still consist almost entirely of fronds and fractal forms” ([Budd & Jensen 2017](buddJensen2017), p. 453), from about 574 million years ago, “Rangeomorphs appear in the rock record at ~574 Ma” ([Dunn et al. 2021](dunn2021), p. 10).',
    sources: ['buddJensen2017', 'dunn2021'],
  },
  {
    text: 'Then movers, skeletons and predators: “the appearance of metazoan motility by ~565 Ma”, “biomineralisation by ~550 Ma”, and “bilaterian crown groups and predators by ~535 Ma” ([Wood et al. 2019](wood2019), MS p. 4).',
    sources: ['wood2019'],
  },
  {
    text: 'Three assemblages of the Ediacara biota, “the Avalon (ca. 575–560 Ma), White Sea (ca. 560–550 Ma), and Nama (ca. 550–539 Ma)” ([Evans et al. 2022](evans2022), p. 1), and between the last two a loss: “of the 70 genera identified from the White Sea interval, only 14 are recognized in the Nama assemblage, indicating the (geologically) rapid loss of ∼80% of constituent organisms” (p. 2).',
    sources: ['evans2022'],
  },
  {
    text: 'Only some were animals of today’s groups: “Aside from putative sponges, of the nine likely clades of Ediacaran organisms that we recognize, only two can confidently be assigned to the crown Metazoa” ([Erwin et al. 2011](erwin2011), p. 1093); in another reading, “crown-group cnidarians, bilaterians and sponges did not emerge until very close to, or potentially even after, the beginning of the Cambrian” ([Budd & Jensen 2017](buddJensen2017), p. 459).',
    sources: ['erwin2011', 'buddJensen2017'],
  },
  {
    text: 'A thin record of small, soft animals: the Kaili microfossils reveal “a major taphonomic bias against small, non-biomineralizing animals” ([Harvey et al. 2012](harvey2012), p. 431), and the clocks’ makers warn that “attempts to build evolutionary narratives of early animal evolution based on molecular clock timescales appear to be premature” ([dos Reis et al. 2015](dosReis2015), Summary).',
    sources: ['harvey2012', 'dosReis2015'],
  },
];

/** What could not be read, so is not used: named, never quoted. */
export const UNREAD: Claim = {
  text: 'Not read in full, so not used, or used only as other papers quote them: the first descriptions of Charnia, Spriggina, Fractofusus, Kimberella, Saccorhytus, Fuxianhuia’s brain, Myllokunmingia and Haikouichthys, Metaspriggina, Opabinia and the Emu Bay eyes, each card naming its stand-in; Ikaria, Funisia, Yilingia, Uncus, the Lantian biota, Hallucigenia and Pikaia, left out; the dates of Mistaken Point’s other laboratory and of the 538.8 Ma boundary; the challenge to Fuxianhuia’s organs ([Liu et al. 2018](doi:10.1098/rspb.2018.0051)) and the camera-type eyes of the first vertebrates ([Lei et al. 2026](doi:10.1038/s41586-025-09966-0)), named, not quoted; and the paper arguing that Cloudina’s reefs are debris, whose dispute is left out. The Guanshan biota’s echinoderm was read but too thinly described to be a find ([Hu et al. 2010](hu2010), p. 1770).',
  sources: ['hu2010'],
};
