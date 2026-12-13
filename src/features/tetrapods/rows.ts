/**
 * The rows of the four-limbed animals' tree (#1728), coarse as the papers allow: the lobe-finned
 * fishes, the lungfishes beside the line toward the four-limbed animals, and along that line the
 * fishes, the Devonian's limbed animals, the stem tetrapods of Carboniferous kind and the crown,
 * split into the amphibian and amniote lines. Where a row's place or contents are argued, it says
 * so, and the figure dashes it. Each row's words as the papers give them.
 *
 * Pure.
 */

import type { Claim, TetrapodRow } from './finds';

export type RowId = TetrapodRow | 'sarcopterygians' | 'crown';

export interface Row {
  readonly id: RowId;
  readonly name: string;
  readonly parent?: RowId;
  /** Whether its place or its contents are argued: its bracket is dashed. */
  readonly argued?: true;
  /** Whether it stands outside the tree: a find its paper puts on no branch. */
  readonly outside?: true;
  /** What the papers say of it. */
  readonly about: Claim;
}

export const ROWS: readonly Row[] = [
  {
    id: 'sarcopterygians',
    name: 'Lobe-finned fishes',
    about: {
      text: 'The four-limbed animals are lobe-finned fishes’ kin, and lungfishes their nearest living relatives: “There is now a broad morphological and molecular consensus that lungfishes are the extant sister group of tetrapods” (p. 131).',
      sources: ['ahlberg2018'],
    },
  },
  {
    id: 'lungfishes',
    name: 'Lungfishes',
    parent: 'sarcopterygians',
    about: {
      text: '“The earliest known unambiguous stem-group lungfish is Diabolepis from the Lochkovian (earliest Devonian) of Yunnan, China, approximately 415 million years old” ([Ahlberg 2018](ahlberg2018), p. 131). A lungfish can make tracks: the living African lungfish “lifts its body clear of the substrate using its pelvic fins” ([King et al. 2011](king2011), Abstract).',
      sources: ['ahlberg2018', 'king2011'],
    },
  },
  {
    id: 'tetrapodomorphs',
    name: 'Fishes on the four-limbed line (tetrapodomorphs)',
    parent: 'sarcopterygians',
    about: {
      text: 'As old as the lungfishes, at least: Diabolepis’s age “is thus a minimum age for the beginning of the tetrapod stem group; i.e., for the origin of the tetrapodomorph fishes”, whose first fossils are “Tungsenia from the Pragian and Kenichthys from the Emsian, both from Yunnan” (p. 131).',
      sources: ['ahlberg2018'],
    },
  },
  {
    id: 'lobe-fins',
    name: 'Rhizodonts and tristichopterids',
    parent: 'tetrapodomorphs',
    about: {
      text: 'Big lobe-finned fishes; on fin and limb characters alone, “rhizodontids and Eusthenopteron have swapped positions” (p. 396), which most authors would put down to convergent fin and limb characters (p. 397).',
      sources: ['coates2002'],
    },
  },
  {
    id: 'elpistostegalians',
    name: 'Elpistostegalians',
    parent: 'tetrapodomorphs',
    about: {
      text: 'The fishes nearest the four-limbed animals. Their bones “range from latest Givetian to mid-Frasnian” (p. 117); if the Zachełmie tracks are tetrapods’, “the elpistostegids originated no later than the early Eifelian” (p. 118), and “Tiktaalik and Elpistostege are cast in the role of late survivors of the elpistostegid radiation” ([Ahlberg 2018](ahlberg2018), p. 131).',
      sources: ['ahlberg2018'],
    },
  },
  {
    id: 'devonian-tetrapods',
    name: 'Devonian limbed animals',
    parent: 'tetrapodomorphs',
    about: {
      text: 'Tracks from about 390 million years ago; bones from the late Frasnian: “The earliest definite tetrapod remains are those of Elginerpeton … Obruchevichthys … and Webererpeton …, all late Frasnian” ([Ahlberg 2018](ahlberg2018), p. 128), though for the first two it is “not certain” that they had limbs ([Ward et al. 2006](ward2006), opening paragraph). Their order is argued: “The great majority of recent phylogenies place Ichthyostega crownward to Acanthostega”, but to Ahlberg the humerus is “fairly compelling evidence that Acanthostega is, in fact, more crownward than Ichthyostega” (p. 130); [Marjanović & Laurin (2019)](marjanovicLaurin2019) find “Ichthyostega either crownward or rootward of Acanthostega” (p. 1).',
      sources: ['ahlberg2018', 'ward2006', 'marjanovicLaurin2019'],
    },
  },
  {
    id: 'carboniferous-stem',
    name: 'Stem tetrapods of Carboniferous kind',
    parent: 'tetrapodomorphs',
    argued: true,
    about: {
      text: 'Argued: which animals belong here, and which on the amphibian or amniote line. Some lived in the Devonian already: Brittagnathus sits “adjacent to the Tournaisian genus Pederpes” ([Ahlberg & Clack 2020](ahlbergClack2020), p. 1). The limbless aïstopods, once put in the crown, “are securely placed on the tetrapod stem, at least as stemward of the whatcheeriid taxa Whatcheeria and Pederpes” ([Pardo et al. 2017](pardo2017), MS p. 5).',
      sources: ['ahlbergClack2020', 'pardo2017'],
    },
  },
  {
    id: 'crown',
    name: 'Crown tetrapods',
    parent: 'tetrapodomorphs',
    argued: true,
    about: {
      text: 'The living four-limbed animals and all descended from their last common ancestor. “All currently known Devonian tetrapods are unambiguous members of the stem group; the earliest crown-group tetrapods are of Early Carboniferous age” ([Qvarnström et al. 2018](qvarnstrom2018), p. 1). How early is argued: “a minimum date of around 360 Ma” if Tulerpeton is a stem amniote, or “about 340 million years” ([Coates et al. 2002](coates2002), p. 395).',
      sources: ['qvarnstrom2018', 'coates2002'],
    },
  },
  {
    id: 'amphibian-side',
    name: 'Amphibian line',
    parent: 'crown',
    argued: true,
    about: {
      text: 'Toward frogs, salamanders and caecilians. Argued: which Palaeozoic animals belong. In the Tournaisian, “Except in the analysis with K=10, Koilops and Aytonerpeton emerge as stem amphibians”, “If corroborated by further evidence” ([Clack et al. 2016](clack2016), MS p. 11); else from the late Viséan, “the stem-lissamphibian Balanerpeton” of East Kirkton ([Pardo et al. 2017](pardo2017), MS p. 6).',
      sources: ['clack2016', 'pardo2017'],
    },
  },
  {
    id: 'amniote-side',
    name: 'Amniote line',
    parent: 'crown',
    argued: true,
    about: {
      text: 'Toward reptiles, birds and mammals. Argued: East Kirkton’s Westlothiana is a “stem-amniote” to [Pardo et al. (2017)](pardo2017) (MS p. 6), but to [Marjanović & Laurin (2019)](marjanovicLaurin2019) “it is the sister-group to all other amphibians” (p. 159).',
      sources: ['pardo2017', 'marjanovicLaurin2019'],
    },
  },
  {
    id: 'unplaced',
    name: 'Placed on no branch',
    outside: true,
    about: {
      text: 'A find its paper puts on no branch: “the Burnmouth foot is placed outside the tree” ([Smithson et al. 2012](smithson2012), Fig. 6).',
      sources: ['smithson2012'],
    },
  },
];

/** A row's name, as the tree and the cards name it. */
export function rowName(row: RowId): string {
  return ROWS.find((each) => each.id === row)?.name ?? row;
}
