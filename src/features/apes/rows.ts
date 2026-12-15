/**
 * The rows of the apes' figure (#1786): the hominins before Homo as a bush, coarse, with Danuvius
 * outside it, an ape. The earliest three genera are dashed, as argued: whether Sahelanthropus and
 * Orrorin are hominins, and whether any of them is on our line, is disputed. Under Australopithecus,
 * Lucy's species; the Burtele foot's, dashed, its species given by association; Laetoli A's maker,
 * dashed, unknown; A. africanus; Little Foot and StW 431, dashed, A. prometheus or A. africanus; and
 * A. sediba, after the story's end. Homo, from about 2.8 million years ago, is the Humans layer's.
 *
 * Pure.
 */

import type { ApeRow, Claim } from './finds';

export type RowId = ApeRow | 'hominins' | 'australopithecus';

export interface Row {
  readonly id: RowId;
  readonly name: string;
  readonly parent?: RowId;
  /** Whether its place is argued: its bracket is dashed. */
  readonly argued?: true;
  /** Whether it stands outside the bush: no bracket joins it. */
  readonly outside?: true;
  /** What the papers say of it: what it is, when it lived, and what is argued. */
  readonly about: Claim;
}

export const ROWS: readonly Row[] = [
  {
    id: 'outside',
    name: 'Danuvius: an ape, outside',
    outside: true,
    about: {
      text: 'A great ape of Europe, about 12 million years ago, not a hominin: drawn apart from the bush, for the idea that upright walking began in the trees, “an arboreal bipedal model extrapolated from 12 Ma Danuvius” ([Williams et al. 2026](williams2026), p. 1). Its card gives the critique.',
      sources: ['williams2026'],
    },
  },
  {
    id: 'hominins',
    name: 'Hominins, before Homo',
    about: {
      text: 'The line of humans after it split from chimpanzees’, “toward the end of the Miocene ~9.3–6.5 million years ago” ([Almécija et al. 2021](almecija2021), MS p. 1). What marks a hominin: “only two adaptive complexes represent synapomorphies present in all hominins: the loss of the canine honing complex and features related to habitual bipedalism” (MS p. 4). Homo, from about 2.8 million years ago, is not drawn here: the Humans layer gives its species.',
      sources: ['almecija2021'],
    },
  },
  {
    id: 'sahelanthropus',
    name: 'Sahelanthropus',
    parent: 'hominins',
    argued: true,
    about: {
      text: 'About 7 million years ago, in Chad. “if Sahelanthropus is a hominin, it would push back the human lineage presence in northcentral Africa to ~7 Ma” ([Almécija et al. 2021](almecija2021), MS p. 3); “others question the feasibility of identifying the earliest hominins among the diverse Miocene apes” (MS pp. 11–12). Its place in the dataset of [Smith & Reynolds 2026](smithReynolds2026) is “probable / contested”. Dashed.',
      sources: ['almecija2021', 'smithReynolds2026'],
    },
  },
  {
    id: 'orrorin',
    name: 'Orrorin',
    parent: 'hominins',
    argued: true,
    about: {
      text: 'About 6 million years ago, in Kenya’s Tugen Hills. Its describers put it nearer Homo than the australopiths are, making Australopithecus “a side branch” ([Pickford et al. 2002](pickford2002), p. 202); [Smith & Reynolds 2026](smithReynolds2026) code it “probable / contested”. Dashed.',
      sources: ['pickford2002', 'smithReynolds2026'],
    },
  },
  {
    id: 'ardipithecus',
    name: 'Ardipithecus',
    parent: 'hominins',
    argued: true,
    about: {
      text: 'Ar. kadabba, “~5.8–5.2 Ma”, and Ar. ramidus, 4.4 Ma ([Almécija et al. 2021](almecija2021), MS p. 11; [Prang 2019](prang2019), p. 1). “The remains of Orrorin and Ardipithecus ramidus indicate that habitual terrestrial bipedalism, enhanced precision grasping, and loss of canine honing evolved at the dawn of the human lineage well before brain enlargement” ([Almécija et al. 2021](almecija2021), MS pp. 17–18); yet “Some researchers have even begun to question its hominin status” ([Harcourt-Smith 2010](harcourtSmith2010), p. 338). Dashed. Ar. kadabba has no card: its describing papers could not be read.',
      sources: ['almecija2021', 'prang2019', 'harcourtSmith2010'],
    },
  },
  {
    id: 'australopithecus',
    name: 'Australopithecus',
    parent: 'hominins',
    about: {
      text: 'From about 4.2 million years ago, A. anamensis at Kanapoi dated 4.195–4.108 Ma in [Smith & Reynolds 2026](smithReynolds2026); Kanapoi has no card, its first descriptions unread. Whether A. anamensis turned into A. afarensis in one line is open: “The evolutionary divergence of A. afarensis … from A. anamensis … remains uncertain” ([Hanegraef et al. 2024](hanegraef2024), p. 455), and fossils of 3.76 to 3.57 Ma “seem to be transitional between A. anamensis and A. afarensis” ([Saylor et al. 2019](saylor2019), MS p. 2). The first Paranthropus, the robust australopiths, came “~2.7” million years ago ([Prang 2015](prang2015), p. 2); none has a card, as no paper on the earliest could be read.',
      sources: ['smithReynolds2026', 'hanegraef2024', 'saylor2019', 'prang2015'],
    },
  },
  {
    id: 'afarensis',
    name: 'A. afarensis: Lucy’s species',
    parent: 'australopithecus',
    about: {
      text: '“Australopithecus afarensis (3.8–2.9 Ma)” ([Prang 2015](prang2015), p. 1), or 3.9–3.0 in a later table ([Sekhavati et al. 2026](sekhavati2026), Table 1). Lucy, the Dikika child and the Laetoli G and S walkers are drawn here; the footprints’ maker is “generally accepted” to be it ([McNutt et al. 2021](mcnutt2021), p. 469).',
      sources: ['prang2015', 'sekhavati2026', 'mcnutt2021'],
    },
  },
  {
    id: 'deyiremeda',
    name: 'A. deyiremeda? The Burtele foot',
    parent: 'australopithecus',
    argued: true,
    about: {
      text: 'A second species beside Lucy’s, its fossils “3.596–3.330 Myr” old ([Haile-Selassie et al. 2025](haileSelassie2025), p. 641). The foot is given to it by association, and the species itself is questioned (see its card). Dashed.',
      sources: ['haileSelassie2025'],
    },
  },
  {
    id: 'laetoli-a',
    name: 'Laetoli A’s maker, unknown',
    parent: 'australopithecus',
    argued: true,
    about: {
      text: 'A biped “with a distinct and presumably more primitive foot than A. afarensis” ([McNutt et al. 2021](mcnutt2021), p. 471), named by no species; one team’s reading. Dashed, and drawn under Australopithecus only for where it lived and when.',
      sources: ['mcnutt2021'],
    },
  },
  {
    id: 'africanus',
    name: 'A. africanus',
    parent: 'australopithecus',
    about: {
      text: '“(~2.5–2.0 Ma)” ([Prang 2015](prang2015), p. 2), or 3.0–2.1 in a later table ([Sekhavati et al. 2026](sekhavati2026), Table 1): the young reading of its caves; the cosmogenic reading puts its Sterkfontein fossils near 3.4 ([Granger et al. 2022](granger2022), p. 5). Named on the Taung child, “a poorly defined taxon” ([Macho et al. 2026](macho2026), p. 1).',
      sources: ['prang2015', 'sekhavati2026', 'granger2022', 'macho2026'],
    },
  },
  {
    id: 'prometheus',
    name: 'A. prometheus? Little Foot and StW 431',
    parent: 'australopithecus',
    argued: true,
    about: {
      text: 'Kept apart from A. africanus by their hips and sacra ([Crompton et al. 2024](crompton2024), p. 163; [Fornai et al. 2021](fornai2021), p. 1); joined to it by the skull, A. prometheus being “a junior synonym for A. africanus” ([Martin et al. 2025](martinStw2025), p. 1). Dashed.',
      sources: ['crompton2024', 'fornai2021', 'martinStw2025'],
    },
  },
  {
    id: 'sediba',
    name: 'A. sediba, after the story’s end',
    parent: 'australopithecus',
    about: {
      text: 'About 1.98 million years ago at Malapa, later than the first Homo, so “highly unlikely” to be its ancestor ([Du & Alemseged 2019](du2019), p. 1): the closing pin.',
      sources: ['du2019'],
    },
  },
];

/** A row's name, as the figure and the cards name it. */
export function rowName(id: RowId): string {
  return ROWS.find((row) => row.id === id)?.name ?? id;
}
