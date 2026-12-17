/**
 * Flight, four times' bats (#1763), the Eocene's: Onychonycteris and the two Icaronycteris of the
 * Green River, the oldest bat skeletons; Vielasia, its echolocation read from the ear; and
 * Palaeochiropteryx, the commonest bat at Messel. Their wing is skin across the hand. Today's bats
 * are not finds. The last part of `FLIGHT_FINDS`: see `finds.ts`. Pure.
 */

import type { FlightFind } from './finds';
import { pbdb } from './places';

/** Every bat flies: the papers read say so of the lineage. */
const BATS_FLY = {
  text: '“Bats are also the only mammals capable of true powered flight, an adaptation that evolved early in the history of the chiropteran lineage” ([Rietbergen et al. 2023](rietbergen2023), p. 2).',
  sources: ['rietbergen2023'],
} as const;

/** The American Fossil Quarry, as its paper prints it. */
const AMERICAN_FOSSIL_QUARRY = {
  text: "Its point is the American Fossil Quarry’s, as the paper prints it: “N41˚51.872' W 110˚40.491'” ([Rietbergen et al. 2023](rietbergen2023), p. 5).",
  sources: ['rietbergen2023'],
} as const;

/** The ash near the top of the Fossil Butte Member, the Green River bats' age. */
const GREEN_RIVER_ASH =
  '“The volcanic ash layer near the top of the FBM is radiometrically dated at 51.98 ± 0.34 Ma” ([Rietbergen et al. 2023](rietbergen2023), p. 5); the abstract gives “51.98 ±0.35 Ma” (p. 1).';

export const BAT_FINDS = [
  {
    id: 'onychonycteris-finneyi',
    name: 'Onychonycteris, the claw-fingered bat',
    animal: 'Onychonycteris finneyi, an early bat',
    stage: 'hand',
    row: 'bats',
    wing: {
      text: 'Not described here: its describing paper could not be read, and the papers read do not describe its wing. It is a bat, so skin across the hand by its lineage.',
      sources: ['rietbergen2023'],
    },
    flew: BATS_FLY,
    when: {
      text: 'About 52 million years ago: “(~52.5 mya)” ([Thiagavel et al. 2018](thiagavel2018), p. 6), “the 52 mya Onychonycteris finneyi” ([Hand et al. 2023](hand2023), p. 2). Both specimens “were found in the American Fossil Quarry”, the ROM one “16.5 cm below the Tri-ash layers” ([Rietbergen et al. 2023](rietbergen2023), p. 16). 52 Ma here, as [Hand et al. 2023](hand2023) give it.',
      sources: ['thiagavel2018', 'hand2023', 'rietbergen2023'],
    },
    what: {
      text: 'Two specimens, “ROM:Palaeobiology-Vertebrate Fossils:55351A & AMNH:FM:142467” ([Rietbergen et al. 2023](rietbergen2023), p. 16).',
      sources: ['rietbergen2023'],
    },
    argued: {
      text: 'Its branch: “Onychonycteris has more frequently been recovered as the earliest diverging stem bat”, but in this analysis it “was never recovered as the most basal bat, but instead consistently formed a clade with I. index and I. gunnelli” ([Rietbergen et al. 2023](rietbergen2023), p. 14). Whether it could echolocate: both ways in the disputes.',
      sources: ['rietbergen2023'],
    },
    unread: {
      text: 'Its describing paper, [Simmons et al. 2008](doi:10.1038/nature06549), and the paper reading its ear bones for echolocation, [Veselka et al. 2010](doi:10.1038/nature08737), could not be read: no wing fact is given until the first is.',
      sources: ['rietbergen2023'],
    },
    where: {
      text: "Its point is the American Fossil Quarry’s, where its paper puts both specimens, as printed: “N41˚51.872' W 110˚40.491'” ([Rietbergen et al. 2023](rietbergen2023), p. 5). The Paleobiology Database enters it under another quarry, Finney Quarry, collection 78672.",
      sources: ['rietbergen2023', 'pbdb'],
    },
  },
  {
    id: 'icaronycteris-gunnelli',
    name: 'Icaronycteris gunnelli, the oldest bat skeletons',
    animal: 'Icaronycteris gunnelli, an early bat',
    stage: 'hand',
    row: 'bats',
    wing: {
      text: '“Like other known Eocene bats, I. gunnelli has a well-developed wing skeleton with elongated hand and finger bones” ([Rietbergen et al. 2023](rietbergen2023), p. 11): a “claw present on wing digit I and II; tiny ossified third phalanx present on wing digit III–V; relatively short forearm and broad wing” (p. 6).',
      sources: ['rietbergen2023'],
    },
    flew: BATS_FLY,
    when: {
      text: `${GREEN_RIVER_ASH} 51.98 Ma here. Its two specimens “are collected lower in the stratigraphic column than other bats mentioned above and thus represent the oldest two bat skeletons known” (p. 16).`,
      sources: ['rietbergen2023'],
    },
    what: {
      text: 'The holotype AMNH:FM:145747A,B, “an articulated skeleton including skull and mandibles with restoration”, and a paratype at the Royal Ontario Museum ([Rietbergen et al. 2023](rietbergen2023), p. 3); “sister to Icaronycteris index” (p. 1).',
      sources: ['rietbergen2023'],
    },
    size: {
      text: 'The “smallest known chiropteran from the Green River Formation” ([Rietbergen et al. 2023](rietbergen2023), p. 6): it “weighed approximately 22.5–28.9 g”, its forearm 40.6 mm long (p. 15).',
      sources: ['rietbergen2023'],
    },
    where: AMERICAN_FOSSIL_QUARRY,
  },
  {
    id: 'icaronycteris-index',
    name: 'Icaronycteris index, the first Green River bat named',
    animal: 'Icaronycteris index, an early bat',
    stage: 'hand',
    row: 'bats',
    wing: {
      text: 'Its humerus is about “~71%” of its radius ([Rietbergen et al. 2023](rietbergen2023), p. 11): a long forearm, the wing’s hand beyond it.',
      sources: ['rietbergen2023'],
    },
    flew: BATS_FLY,
    when: {
      text: `From “the famous 18-inch layer” of the Green River Formation ([Rietbergen et al. 2023](rietbergen2023), p. 16), in the same member as I. gunnelli. ${GREEN_RIVER_ASH} 51.98 Ma here. “Our stratigraphic analysis indicates no overlap in the temporal ranges of known Green River bat species, with the genus Icaronycteris including both the youngest and the oldest species” (p. 16).`,
      sources: ['rietbergen2023'],
    },
    what: {
      text: 'The holotype YPM-PU 18150, whose place is uncertain: “Details of the collection locality of the holotype … are not clear, with different sources reporting different information” ([Rietbergen et al. 2023](rietbergen2023), p. 16).',
      sources: ['rietbergen2023'],
    },
    size: {
      text: 'A forearm of 43.5 mm and a body mass of “24–27 g” ([Rietbergen et al. 2023](rietbergen2023), p. 15).',
      sources: ['rietbergen2023'],
    },
    argued: {
      text: 'Its Old World kin: the Indian tooth species “I. sigei … likely does not belong within Icaronycteris or Icaronycteridae, and may in fact be a crown bat”, so “the definitive geographic distribution of this genus … is thus restricted to North America” ([Rietbergen et al. 2023](rietbergen2023), p. 14).',
      sources: ['rietbergen2023'],
    },
    unread: {
      text: 'Its first description, [Jepsen 1966](doi:10.1126/science.154.3754.1333), could not be read: a later paper stands in.',
      sources: ['rietbergen2023'],
    },
    where: {
      text: "Placed at the American Fossil Quarry, where other specimens were found ([Rietbergen et al. 2023](rietbergen2023), p. 7, Fig. 4), at its printed point, “N41˚51.872' W 110˚40.491'” (p. 5): the holotype’s own place is unclear.",
      sources: ['rietbergen2023'],
    },
  },
  {
    id: 'vielasia-sigei',
    name: 'Vielasia, echolocation read from the ear',
    animal: 'Vielasia sigei, a stem bat',
    stage: 'hand',
    row: 'bats',
    wing: {
      text: 'Known from hundreds of bones, limbs among them: “More than 400 bat specimens referable to Vielasia sigei were recovered” ([Hand et al. 2023](hand2023), p. 2).',
      sources: ['hand2023'],
    },
    flew: {
      text: '“Like all other Eocene stem bats so far known, Vielasia sigei appears to have been capable of powered flight” ([Hand et al. 2023](hand2023), p. 8), “relatively maneuverable flight” (p. 8).',
      sources: ['hand2023'],
    },
    when: {
      text: '“late Ypresian, early Eocene (MP10, 50–49 mya)”, “2 million years younger than the Green River bats and 1 million years older than those from Messel” ([Hand et al. 2023](hand2023), p. 2). 49.5 Ma here, the middle of that range.',
      sources: ['hand2023'],
    },
    what: {
      text: 'The holotype UM-VIE-250, a “near-complete cranium … length 18.29 mm” ([Hand et al. 2023](hand2023), p. 2), its ear an echolocator’s: “petrosal is relatively isolated from the rest of the skull … as in all extant bats known to echolocate laryngeally” (p. 8); “an expanded cochlea representing 25% basicranial width, and a long basilar membrane, collectively suggest that the kind of laryngeal echolocation used by most modern bats predates the crown radiation” (p. 1). But “Vielasia lacks the greatly enlarged cochlear basal turn found in extant bats that use specialized constant frequency (CF) calls (e.g., rhinolophids)” (p. 8).',
      sources: ['hand2023'],
    },
    size: {
      text: '“relatively small (18.94 g), insect-eating, evidently oral-emitting echolocator” ([Hand et al. 2023](hand2023), p. 10), its calls estimated at “30–56 kHz with peak energy of 42 kHz” (p. 9).',
      sources: ['hand2023'],
    },
    where: pbdb('collection 183396, Vielase, in the Quercy Phosphorites'),
  },
  {
    id: 'palaeochiropteryx',
    name: 'Palaeochiropteryx, the Messel bat and its last meals',
    animal: 'Palaeochiropteryx tupaiodon, a stem bat',
    stage: 'hand',
    row: 'bats',
    wing: {
      text: 'Its family, “the smallest and most common bats from Messel … (wingspan 245–298 mm, radius length 38.6–48.7 mm …)” ([Smith, Rabenstein & O’Keefe 2024](smithRabensteinOKeefe2024), p. 980), figures the paper takes from an older study, not read here.',
      sources: ['smithRabensteinOKeefe2024'],
    },
    flew: {
      text: '“Combining information from stomach contents and wing shape, it was inferred that the bats of Messel occupied different aerial niches for foraging, e.g. closer to the ground or higher in the canopy” ([Smith et al. 2024](smith2024Messel), p. 877).',
      sources: ['smith2024Messel'],
    },
    when: {
      text: 'In a maar lake “that formed 48.06 Ma … and persisted until at least 47.22 Ma” ([Smith et al. 2024](smith2024Messel), p. 860). 47.64 Ma here, the middle of that span.',
      sources: ['smith2024Messel'],
    },
    what: {
      text: '“The most abundant of these is the bat species Palaeochiropteryx tupaiodon” ([Smith et al. 2024](smith2024Messel), p. 871); “Over 70% of identified specimens pertain to the common, small species Palaeochiropteryx tupaiodon” ([Smith, Rabenstein & O’Keefe 2024](smithRabensteinOKeefe2024), p. 991). In their stomachs, moths: “Messel bats such as Palaeochiropteryx spp. evidently consuming predominantly small moths and caddisflies” ([Hand et al. 2023](hand2023), p. 9), even in pups (p. 10).',
      sources: ['smith2024Messel', 'smithRabensteinOKeefe2024', 'hand2023'],
    },
    argued: {
      text: 'Whether it echolocated is not stated here: the two papers read give the same earlier work different readings, and that work could not be read.',
      sources: ['smith2024Messel', 'hand2023'],
    },
    unread: {
      text: 'The study of the Messel bats’ ears, [Habersetzer, Richter & Storch 1994](doi:10.1080/10292389409380479), could not be read.',
      sources: ['smith2024Messel'],
    },
    where: pbdb('collection 22701, Messel'),
  },
] as const satisfies readonly FlightFind[];
