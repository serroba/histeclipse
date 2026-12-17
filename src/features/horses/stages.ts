/**
 * The horses' key (#1772): a find's stage, its toes and tooth crowns, each as the papers read here
 * define it. 1, four front toes, low-crowned; 2, three toes, low-crowned; 3, three toes,
 * high-crowned, the equines, by the papers' own definition rather than a cut-off of crown height;
 * 4, one toe, high-crowned; 5, domestic, a mark of history, not of the foot; and not shown, where
 * the papers read give the teeth but not the toes. The globe's marks, the figure's dots and its key
 * take a stage's colour; a dashed outline marks a find whose place, stage or claim is argued.
 *
 * Pure.
 */

import type { Claim, HorseFind, Stage, Standing } from './finds';

export interface StageEntry {
  readonly id: Stage;
  readonly name: string;
  /** What it is, as the papers say. */
  readonly defined: Claim;
}

export const STAGES: readonly StageEntry[] = [
  {
    id: 1,
    name: '1. Four front toes, low-crowned',
    defined: {
      text: '“Hyracotherium at the onset of the equid evolution had four metacarpals” ([Solounias et al. 2018](solounias2018), p. 2), with three toes behind; the first horses’ teeth were “low crowned teeth (i.e., are brachydont)—at the level of extant regular browsers” ([Semprebon, Rivals & Janis 2019](semprebon2019), p. 5).',
      sources: ['solounias2018', 'semprebon2019'],
    },
  },
  {
    id: 2,
    name: '2. Three toes, low-crowned',
    defined: {
      text: '“The common subsequent main taxon is Mesohippus where the digits are reduced to three” ([Solounias et al. 2018](solounias2018), p. 2), on a foot that, from earlier work [McHorse et al.](mchorse2017) report, “has been reconstructed as subunguligrade with a digital pad that helps absorb forces” ([McHorse, Biewener & Pierce 2017](mchorse2017), MS p. 4, l. 59–60). Crowns low, or a little higher: “A slight increase in crown height (i.e., mesodonty) is observed in the early Miocene in some parahippine-grade taxa” ([Semprebon, Rivals & Janis 2019](semprebon2019), p. 5).',
      sources: ['solounias2018', 'mchorse2017', 'semprebon2019'],
    },
  },
  {
    id: 3,
    name: '3. Three toes, high-crowned (equines)',
    defined: {
      text: 'The Equinae, by the papers’ own definition: “The subfamily Equinae is diagnosed by a number of dental characters, including hypsodont cheek teeth with cementum, and a characteristic feature is the ‘spring foot’” ([Janis & Bernor 2019](janisBernor2019), p. 2). Their side toes are smaller; whether they bore weight is argued, “side digits were necessary for load-bearing in earlier taxa, including Parahippus” ([McHorse, Biewener & Pierce 2017](mchorse2017), MS p. 15, l. 313–315). Papers draw the line of high crowns differently: “the most primitive Merychippus species, M. gunteri, only has a HI of 2.19”, and “Equids with a hypsodonty index of greater than around 4.0 are not known until the late middle Miocene, around 14 Ma” ([Damuth & Janis 2011](damuthJanis2011), p. 753). And some Pliohippus were three-toed (see its card).',
      sources: ['janisBernor2019', 'mchorse2017', 'damuthJanis2011'],
    },
  },
  {
    id: 4,
    name: '4. One toe, high-crowned',
    defined: {
      text: '“the loss of the medial and lateral digits (digits two and four, the proximal ends of the metapodials are retained as ‘splint bones’) and the retention of only a single (third) digit” ([Janis & Bernor 2019](janisBernor2019), p. 2), “first apparent in the early late Miocene (Clarendonian) in derived species of Pliohippus” (p. 4).',
      sources: ['janisBernor2019'],
    },
  },
  {
    id: 5,
    name: '5. Domestic',
    defined: {
      text: 'Horses kept and bred by people: a mark of history, not of the foot or the teeth. Today’s come from a lineage that “expanded rapidly across Eurasia from about 2000 bc” ([Librado et al. 2021](librado2021), p. 634); whether the horses of Botai, earlier, were herded is argued.',
      sources: ['librado2021'],
    },
  },
  {
    id: 'unknown',
    name: 'Stage not shown',
    defined: {
      text: 'Where the papers read describe the teeth but not the toes: Hyracotherium leporinum’s skull and teeth ([Bronnert & Métais 2023](bronnertMetais2023), p. 288), and the palaeotheres of Aumelas, whose “post-cranial skeleton is not documented” ([Remy et al. 2019](remy2019), p. 555). The stage is left open, not guessed.',
      sources: ['bronnertMetais2023', 'remy2019'],
    },
  },
];

/** A stage's name, as the key names it. */
export function stageName(stage: Stage): string {
  return STAGES.find((each) => each.id === stage)?.name ?? String(stage);
}

/** What a dashed outline says, by what is argued. */
const STANDINGS: Readonly<Record<Standing, string>> = {
  placement: 'its place in the bush is argued',
  stage: 'its stage is argued',
  claim: 'what it is claimed to show is argued',
};

/**
 * Its stage as the card gives it, flagged where its place, stage or claim is argued, or where it
 * is a trace whose maker is inferred: "4. One toe, high-crowned; its stage is argued".
 */
export function stageLine(find: HorseFind): string {
  return [
    stageName(find.stage),
    ...(find.standing === undefined ? [] : [STANDINGS[find.standing]]),
    ...(find.traces === true ? ['footprints: their maker is inferred, not known'] : []),
  ].join('; ');
}
