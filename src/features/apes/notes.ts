/**
 * What the apes story says beside its finds (#1786): what the finds show, the story's plain
 * points, each with its backing; and what could not be read, the finds held or left out among it.
 * The disputes, both ways, are `disputes.ts`'s. Papers whose copies were found only on unrelated
 * hosts are cited by their DOIs, never quoted, as `UNREAD` says.
 *
 * Pure.
 */

import type { Claim } from './finds';

/** What the finds show: the story's plain points, each with its backing. */
export const SHOWN: readonly Claim[] = [
  {
    text: 'Upright walking is older than big brains. Bipedal traits appear by about 6 million years ago with Orrorin, and perhaps 7 with Sahelanthropus, though both are argued; “habitual terrestrial bipedalism, enhanced precision grasping, and loss of canine honing evolved at the dawn of the human lineage well before brain enlargement” ([Almécija et al. 2021](almecija2021), MS pp. 17–18).',
    sources: ['almecija2021'],
  },
  {
    text: 'For four million years they walked upright and climbed. Ardi walked with a near-human hip and still climbed powerfully ([Kozma et al. 2018](kozma2018), p. 4134); Lucy’s and Little Foot’s bones were loaded like a climbing ape’s in the arms, a walker’s in the legs ([Ruff et al. 2016](ruff2016), p. 1; [Carlson et al. 2026](carlson2026), p. 1). The clear break to the ground comes with Homo, “by ∼1.8 Ma” (p. 1). How much was habit and how much inheritance is argued.',
    sources: ['kozma2018', 'ruff2016', 'carlson2026'],
  },
  {
    text: 'By 3.66 million years ago the walk was human-like in its mechanics: the Laetoli prints were made with an extended leg ([Raichlen et al. 2010](raichlen2010), p. 1), though Lucy’s hip suggests a walk that “may have differed slightly from that of later Homo” ([Ruff et al. 2016](ruff2016), p. 18).',
    sources: ['raichlen2010', 'ruff2016'],
  },
  {
    text: 'There was more than one way to walk at once. At Burtele, about 3.4 million years ago, a foot with a grasping big toe lived beside Lucy’s species ([Haile-Selassie et al. 2012](haileSelassie2012), p. 565); at Laetoli, the Site A prints are argued as a second biped beside Site G’s ([McNutt et al. 2021](mcnutt2021), p. 468); at Sterkfontein, “Bipedalism or bipedalisms” is a question of the hip bones ([Crompton et al. 2024](crompton2024)).',
    sources: ['haileSelassie2012', 'mcnutt2021', 'crompton2024'],
  },
  {
    text: 'Children climbed more. The Dikika child’s foot had “more hallucal mobility and abduction ability than adult A. afarensis and modern humans” ([DeSilva et al. 2018](desilva2018), p. 2).',
    sources: ['desilva2018'],
  },
  {
    text: 'The root is uncertain: whether the 7- and 6-million-year-old finds are on our line, and whether the common ancestor of chimpanzees and humans was chimpanzee-like or “unlike any living species” ([Almécija et al. 2021](almecija2021), MS p. 1), are both open; and the ages are good where volcanic ash dates the rocks, in eastern Africa, and argued in the caves of South Africa and the sands of Chad.',
    sources: ['almecija2021'],
  },
  {
    text: 'The story ends where Homo begins, about 2.8 million years ago, which the Humans layer’s species carry on; A. sediba, about 1.98 million years ago, is shown after the end, a climber that lived beside early Homo and is “highly unlikely” to be its ancestor ([Du & Alemseged 2019](du2019), p. 1).',
    sources: ['du2019'],
  },
];

/** What could not be read, so is not used: named, never quoted. */
export const UNREAD: Claim = {
  text: 'Not read in full, so not used, or given only as the papers read report them. Held until their describing papers can be read: Ardipithecus kadabba, whose describing papers, [Haile-Selassie 2001](doi:10.1038/35084063) and [Haile-Selassie, Suwa & White 2004](doi:10.1126/science.1092978), were found only on unrelated hosts or behind a paywall, its bipedal toe bone only tentatively its species in [Smith & Reynolds 2026](smithReynolds2026); and Australopithecus anamensis at Kanapoi, whose descriptions, [Leakey et al. 1995](doi:10.1038/376565a0) and [Ward, Leakey & Walker 2001](doi:10.1006/jhev.2001.0507), could not be read, the second found only on an unrelated host. Left out: Australopithecus garhi of Bouri, [Asfaw et al. 1999](doi:10.1126/science.284.5414.629), with no paper read that gives its age; the Black Skull, KNM-WT 17000, of Paranthropus aethiopicus, [Walker et al. 1986](doi:10.1038/322517a0); and “Abel”, KT 12/H1, of Australopithecus bahrelghazali, [Brunet et al. 1995](doi:10.1038/378273a0), and its cosmogenic dating, [Lebatard et al. 2008](doi:10.1073/pnas.0708015105). Not read either: the first descriptions of Toumaï, Orrorin, Ardi, Lucy, the Dikika child, the Laetoli G prints, Kenyanthropus, Little Foot’s first date and the Taung child, later papers standing in on each card; the Woranso-Mille cranium, [Haile-Selassie et al. 2019](doi:10.1038/s41586-019-1513-8), its age read in [Saylor et al. 2019](saylor2019); [Kenyanthropus’s naming](doi:10.1038/35068500) and its critique, [White 2003](doi:10.1126/science.1078294); the study of the Laetoli G walk as unlike ours, [Hatala, Demes & Richmond 2016](doi:10.1098/rspb.2016.0235); the energy cost of walking, [Sockol, Raichlen & Pontzer 2007](doi:10.1073/pnas.0703267104), and walking in the trees, [Thorpe, Holder & Crompton 2007](doi:10.1126/science.1140799), given only as [Raichlen et al. 2010](raichlen2010) and [Niemitz 2010](niemitz2010) report them; and the review of the foot, [DeSilva et al. 2019](doi:10.1002/ajpa.23750). Papers whose only copies were found on unrelated hosts are cited by their DOIs and never quoted: [White et al. 2009](doi:10.1126/science.1175802) and [Lovejoy 2009](doi:10.1126/science.1175834) on Ardi, [Williams et al. 2020](doi:10.1038/s41586-020-2736-4) on Danuvius, [Harcourt-Smith & Aiello 2004](doi:10.1111/j.0021-8782.2004.00296.x) and [Ward 2002](doi:10.1002/ajpa.10185) on the early walkers. Two figures are linked, not shown, by the rules for pictures: Orrorin’s femora in [Pickford et al. 2002](pickford2002), and the only photograph of Toumaï’s skull as it lay, in [Beauvilain 2008](beauvilain2008).',
  sources: [
    'smithReynolds2026',
    'saylor2019',
    'raichlen2010',
    'niemitz2010',
    'pickford2002',
    'beauvilain2008',
  ],
};
