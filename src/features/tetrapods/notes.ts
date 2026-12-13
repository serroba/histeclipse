/**
 * What the four-limbed animals' story says beside its finds (#1728): what the finds show, the
 * disputes, each both ways (the Zachełmie tracks, Romer's gap, how much the first tetrapods lived
 * in water, where living amphibians come from, and the finds' places on the tree), and what could
 * not be read. Each claim's words checked against its papers a second time.
 *
 * Pure.
 */

import type { Claim } from './finds';

/** What the finds show: the story's plain points, each with its backing. */
export const SHOWN: readonly Claim[] = [
  {
    text: 'Footprints come before the bones: “The earliest definite tetrapod body fossils come from Late Devonian sediments that are approximately 14 million years younger than the Zachełmie tracks” ([Qvarnström et al. 2018](qvarnstrom2018), p. 1). Their doubters are below.',
    sources: ['qvarnstrom2018'],
  },
  {
    text: 'The first limbs had more than five digits, eight in Acanthostega, seven toes in Ichthyostega, six in Tulerpeton ([Coates et al. 2002](coates2002), p. 395); after the Devonian, no four-limbed animal had more than five: digit number “stabilizes with a maximum limit of five among all later forms” ([Sallan & Coates 2010](sallanCoates2010), Discussion). Finger bones probably grew from bones already in the fin, its distal radials, which “can be interpreted as digit homologues” ([Boisvert et al. 2008](boisvert2008)). Five digits are found by the Tournaisian: “pentadactyly arose about 20 million years earlier than previously documented” ([Smithson et al. 2012](smithson2012), Discussion).',
    sources: ['coates2002', 'sallanCoates2010', 'boisvert2008', 'smithson2012'],
  },
  {
    text: 'Legs did not mean leaving the water: “Devonian tetrapods, and many post-Devonian forms, remained firmly tied to the water even as they expanded their sphere of operations on land”; for them, “‘halfway up’ … meant not so much ‘neither up nor down’ as ‘both up and down at the same time’” ([Ahlberg 2018](ahlberg2018), pp. 126, 133).',
    sources: ['ahlberg2018'],
  },
  {
    text: 'Eyes moved up before legs did: “eyes tripled in size and shifted from the sides to the top of the head long before fish modified their fins into limbs for land” ([MacIver et al. 2017](maciver2017), Significance), which “provides no significant advantage in typical fresh water, but produces huge increases in visual acuity and sensitivity in air” ([Ahlberg 2018](ahlberg2018), p. 118).',
    sources: ['maciver2017', 'ahlberg2018'],
  },
  {
    text: 'The end of the Devonian was a bottleneck: “major vertebrate clades suffered acute and systematic effects centered on the Hangenberg extinction involving long-term losses of over 50% of diversity”, and tetrapods, “scarce within the Devonian”, diversified after it ([Sallan & Coates 2010](sallanCoates2010), Abstract); “tetrapods appear to have recovered relatively rapidly from the EDME by the mid-Tournaisian” ([Smithson et al. 2012](smithson2012), Discussion).',
    sources: ['sallanCoates2010', 'smithson2012'],
  },
];

export interface Dispute {
  readonly id: 'zachelmie' | 'romer' | 'water' | 'amphibians' | 'places';
  readonly title: string;
  readonly claims: readonly Claim[];
}

export const DISPUTES: readonly Dispute[] = [
  {
    id: 'zachelmie',
    title: 'Tracks before bones: the Zachełmie tracks',
    claims: [
      {
        text: 'For four-limbed makers: the tracks imply “that tetrapods have a ghost lineage extending back almost 20 million years before the earliest known tetrapod body fossils, and ten million years before the earliest elpistostegids” ([Ahlberg 2018](ahlberg2018), p. 117); “The digit imprints, together with the absence of body drags in association with the unambiguously quadrupedal trackways, firmly imply an early tetrapod track maker and disqualify alternative interpretations such as the structures being elpistostegid tracks or fish resting traces with fecal pellets” ([Qvarnström et al. 2018](qvarnstrom2018), p. 1). By statistics, the origin of digit-bearing tetrapods may “extend into the Early Devonian and beyond”, though “the effect is less drastic (and often not statistically significant) when other reliably dated trackways that were previously considered anachronistic are taken into account” ([Friedman & Brazeau 2011](friedmanBrazeau2011), Abstract).',
        sources: ['ahlberg2018', 'qvarnstrom2018', 'friedmanBrazeau2011'],
      },
      {
        text: 'Against, or in doubt: a living lungfish “lifts its body clear of the substrate using its pelvic fins”, so “the attribution of some of the nondigited Devonian fossil trackways to limbed tetrapods may need to be revisited” ([King et al. 2011](king2011), Abstract), though the Zachełmie prints have digits. A 2015 review by S. G. Lucas, which could not be read here, argued that the traces “could have been formed by a combination of different kinds of fish activity, including feeding traces and coprolite deposits”; a study of joints held that “the trackways might belong to tetrapods of some sort but could not have been made by animals resembling the known Devonian body fossil taxa” (both as [Ahlberg (2018)](ahlberg2018) reports them, pp. 123, 117). The skeptics’ own words are missing here.',
        sources: ['king2011', 'ahlberg2018'],
      },
      {
        text: 'In 2018 the field was “still locked in an impasse between two fundamentally incompatible timelines for the origin of tetrapods, each with its followers” ([Ahlberg 2018](ahlberg2018), p. 117).',
        sources: ['ahlberg2018'],
      },
    ],
  },
  {
    id: 'romer',
    title: 'Romer’s gap: a real gap, or too few rocks searched',
    claims: [
      {
        text: 'Real, from low oxygen: “Romer’s Gap is real, occupied an interval from 360 million years before present (MYBP) to 345 MYBP, and occurred when environmental conditions were unfavorable for air-breathing, terrestrial animals” ([Ward et al. 2006](ward2006), Abstract). Real, as a recovery: “‘Romer’s gap’ … emerges as a postextinction trough—a lull in abundance and diversity that can last for millions of years after such an event” ([Sallan & Coates 2010](sallanCoates2010), Discussion).',
        sources: ['ward2006', 'sallanCoates2010'],
      },
      {
        text: 'Too few rocks searched: “We conclude that the gap in the fossil record has been an artifact of collection failure” ([Smithson et al. 2012](smithson2012), Abstract). Charcoal shows that “fire activity persisted through Romer’s Gap and indicate that atmospheric O2 did not fall below 16%”, “directly refuting hypoxia as an explanation for Romer’s Gap”; “The wealth and diversity of tetrapod taxa from the Tournaisian refutes the proposal of a gap in the faunal fossil record” ([Clack et al. 2016](clack2016), MS pp. 13–14, 16).',
        sources: ['smithson2012', 'clack2016'],
      },
      {
        text: 'So the low-oxygen account was tested and rejected by the charcoal; whether the Tournaisian was a quiet time of recovery is a separate question, and both papers on the sampling side accept the end-Devonian extinction.',
        sources: ['ward2006', 'clack2016', 'sallanCoates2010', 'smithson2012'],
      },
    ],
  },
  {
    id: 'water',
    title: 'Legs in the water, or on land',
    claims: [
      {
        text: 'Mostly in water: “there is compelling evidence that these transformations were initiated and largely completed in animals that were mostly, and primitively, aquatic” ([Coates et al. 2002](coates2002), p. 391). “the earliest steps in tetrapod forelimb evolution were related to limb-substrate interactions, whereas specializations for weight support appeared later” ([Molnar et al. 2021](molnar2021), p. 1); the change from fish to tetrapod “is now recognized as having temporally preceded the transition from water to land, possibly by tens of millions of years” ([Strong et al. 2025](strong2025), Introduction).',
        sources: ['coates2002', 'molnar2021', 'strong2025'],
      },
      {
        text: 'Partly on land already: paddling “fail[s] to explain the origin of the sacrum, a weight-supporting structure that is unnecessary for aquatic locomotion”, and “At Valentia Island and Tarbat Ness, we have direct evidence that the tetrapods were moving about on land” ([Ahlberg 2018](ahlberg2018), pp. 126, 127); at Zachełmie, “even though the tetrapod tracks are subaquatic, the tetrapods themselves must have been capable of terrestrial locomotion” ([Qvarnström et al. 2018](qvarnstrom2018), p. 8).',
        sources: ['ahlberg2018', 'qvarnstrom2018'],
      },
      {
        text: 'Common ground: “early tetrapods occupied a distinct niche driven by musculoskeletal ‘compromise’ imposed by their amphibious habits” ([Molnar et al. 2021](molnar2021), p. 7).',
        sources: ['molnar2021'],
      },
    ],
  },
  {
    id: 'amphibians',
    title: 'Where living amphibians come from',
    claims: [
      {
        text: 'From temnospondyls: “Dissorophoid temnospondyls are widely considered to have given rise to some or all modern amphibians (Lissamphibia)”, though “alternative scenarios are still debated” ([Schoch 2019](schoch2019), p. 137).',
        sources: ['schoch2019'],
      },
      {
        text: 'From lepospondyls: “The LH is nine steps shorter than the TH (R2; constrained) and 12 steps shorter than the ‘polyphyly hypothesis’”, so “the ‘temnospondyl hypothesis’ should not be taken for granted” ([Marjanović & Laurin 2019](marjanovicLaurin2019), pp. 1, 159); yet “the TH is indistinguishable from both” (p. 158).',
        sources: ['marjanovicLaurin2019'],
      },
      {
        text: 'From both, frogs from one and salamanders and caecilians from the other: a hypothesis [Schoch (2019)](schoch2019) finds “never consistent” (p. 138), and the longest tree in [Marjanović & Laurin (2019)](marjanovicLaurin2019) (p. 1). And the lepospondyls may not be one group: “lepospondyls seem to be an assemblage of small-bodied early tetrapods sharing convergent reductions in cranial anatomy” ([Pardo et al. 2017](pardo2017), MS pp. 5–6). Lethiscus, the limbless aïstopod once “The oldest fossil attributed to the tetrapod crown group” (MS p. 1), is put on the tetrapod stem by [Pardo et al. (2017)](pardo2017) (MS p. 5), beside the living amphibians by [Marjanović & Laurin (2019)](marjanovicLaurin2019) (p. 1).',
        sources: ['schoch2019', 'marjanovicLaurin2019', 'pardo2017'],
      },
    ],
  },
  {
    id: 'places',
    title: 'Places on the tree',
    claims: [
      {
        text: 'The tree of the first four-limbed animals is weakly supported: “Even in its revised state, the matrix cannot provide a robust assessment of the phylogeny of early limbed vertebrates”, and “The bootstrap values along the ‘trunk’ of the tree are low” ([Marjanović & Laurin 2019](marjanovicLaurin2019), pp. 2, 158); placements show “the volatility of even well-established consensus topologies when exposed to new datasets” ([Pardo et al. 2017](pardo2017), MS p. 6).',
        sources: ['marjanovicLaurin2019', 'pardo2017'],
      },
      {
        text: 'The Tournaisian finds move with the method: “With characters reweighted by their rescaled consistency index, all new taxa emerge as stem tetrapods”, while “In the Bayesian analysis, Ossirarus appears as a stem amniote” ([Clack et al. 2016](clack2016), MS p. 11); “Aytonerpeton is the only Ballagan taxon showing a consistent phylogenetic placement, forming the sister taxon to Acherontiscus” ([Smithson et al. 2024](smithson2024), p. 348). Casineria, once “the earliest known pentadactyl forelimb” ([Smithson et al. 2012](smithson2012)), “emerges rather far from amniote origins” ([Marjanović & Laurin 2019](marjanovicLaurin2019), pp. 1, 159).',
        sources: ['clack2016', 'smithson2024', 'smithson2012', 'marjanovicLaurin2019'],
      },
      {
        text: 'So the tree here is coarse, and its dashed rows argued: each find sits where its own paper places it, and its card gives the other places.',
        sources: ['marjanovicLaurin2019'],
      },
    ],
  },
];

/** What could not be read in full here, so is not on the globe. */
export const UNREAD: Claim = {
  text: 'Some often-cited papers could not be read in full here, so their finds, or the parts of finds they hold, are left out: Elpistostege’s complete specimen and hand ([Cloutier et al. 2020](doi:10.1038/s41586-020-2100-8)); Gogonasus’s fins ([Long et al. 2006](doi:10.1038/nature05243)); Tiktaalik’s pectoral fin ([Shubin et al. 2006](doi:10.1038/nature04637)); the Zachełmie tracks’ first description ([Niedźwiedzki et al. 2010](doi:10.1038/nature08623)) and the critique of Devonian tracks by [Lucas (2015)](doi:10.1080/10420940.2015.1063491); Ichthyostega’s joints ([Pierce et al. 2012](doi:10.1038/nature11124)); the first count of Acanthostega’s and Ichthyostega’s digits ([Coates & Clack 1990](doi:10.1038/347066a0)); Tulerpeton ([Lebedev & Coates 1995](doi:10.1111/j.1096-3642.1995.tb00119.x)); the Valentia Island trackways ([Stössel 1995](doi:10.1144/gsjgs.152.2.0407)); Elginerpeton ([Ahlberg 1995](doi:10.1038/373420a0)); Pederpes ([Clack 2002](doi:10.1038/nature00824)); Whatcheeria’s limbs ([Otoo et al. 2021](doi:10.1093/zoolinnean/zlaa182)); Casineria ([Paton et al. 1999](doi:10.1038/19071)); and Hylonomus’s first description ([Carroll 1964](doi:10.1111/j.1096-3642.1964.tb00488.x)). Lethiscus’s paper gives no place or age for it, so it is not on the globe either.',
  sources: [],
};
