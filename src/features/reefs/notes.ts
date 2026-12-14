/**
 * What the reef builders story says beside its finds (#1770): what the finds show, the story's
 * plain points, each with its backing; and what could not be read, or was left out. The crises are
 * `crises.ts`'s, the disputes, both ways, `disputes.ts`'s.
 *
 * Pure.
 */

import type { Claim } from './finds';

/** What the finds show: the story's plain points, each with its backing. */
export const SHOWN: readonly Claim[] = [
  {
    text: 'Many builders, one habit. Different groups built reefs in turn, and microbes never stopped. Archaeocyath sponges built the first large animal reefs of the Cambrian, “almost entirely restricted to the transitional facies” of Siberia ([Zhuravlev et al. 2022](zhuravlev2022), p. 2). In the Ordovician “sheet-like bryozoans, stromatoporoid sponges, and tabulate corals … became the dominant reef-builders globally” ([Kröger, Desrochers & Ernst 2017](kroger2017), MS p. 1), and the Devonian’s coral–stromatoporoid reefs formed “the most extensive reef constructions in Earth history” ([Joachimski et al. 2009](joachimski2009), p. 599). Scleractinian corals joined the reefs in the Middle Triassic, among “the earliest scleractinian corals” of the Anisian ([Kelley et al. 2023](kelley2023), p. 1011); in much of the Cretaceous rudists were important “reef” builders, a label that is argued ([Kiessling 2008](kiessling2008), p. 10); and “scleractinian corals and coralline red algae” are the major builders today ([Kiessling & Simpson 2011](kiesslingSimpson2011), p. 56).',
    sources: [
      'zhuravlev2022',
      'kroger2017',
      'joachimski2009',
      'kelley2023',
      'kiessling2008',
      'kiesslingSimpson2011',
    ],
  },
  {
    text: 'A reef crisis is not a mass extinction. A crisis is a loss of reef-building, not of species: “Five significant metazoan reef crises and five significant depletions in biodiversity are recognized in our data but only three are both reef crises and mass extinctions” ([Kiessling & Simpson 2011](kiesslingSimpson2011), p. 64). The end-Ordovician and end-Cretaceous extinctions left reef-building standing: at the end-Cretaceous “There was no notable reef crisis …, extinction of corals was modest” (p. 63); while the early Eocene saw a coral reef crisis with only “Background extinction, except for benthic foraminifers” (Table 2, p. 64).',
    sources: ['kiesslingSimpson2011'],
  },
  {
    text: 'Reefs come back slowly. After the Late Devonian crisis, “Almost no coral–stromatoporoid reefs are known for the following 15 million years” ([Joachimski et al. 2009](joachimski2009), p. 606). After the end-Permian, “biodiverse metazoan-algal reefs were absent for 8–10 m.y.”, as [Kelley et al. (2023)](kelley2023) give it after [Martindale et al. 2019](doi:10.1016/j.palaeo.2017.08.014) (p. 1011), and came back gradually: “Reef recovery from severe environmental perturbation can require several million years, even after hospitable conditions return” (p. 1011).',
    sources: ['joachimski2009', 'kelley2023'],
  },
  {
    text: 'Heat, with acid, is the usual suspect. “four of five global metazoan reef crises in the last 500 Myr were probably at least partially governed by OA and rapid global warming” ([Kiessling & Simpson 2011](kiesslingSimpson2011), p. 56), OA being ocean acidification; the same authors lean to heat: “Admittedly, these tests are quite conjectural but they simultaneously suggest that global warming was the major trigger in ancient reef crises, augmented but not caused by OA” (p. 64). The Late Devonian is the exception to acidification, “evidence for OA is meagre” (p. 62), with anoxia and nutrients from the first forests’ soils as the other candidates (p. 62; [Bond & Grasby 2017](bondGrasby2017), p. 8).',
    sources: ['kiesslingSimpson2011', 'bondGrasby2017'],
  },
  {
    text: 'Booms come before busts, and the record is patchy. “The waxing and waning of Phanerozoic reefs is mostly in concord with the increase and decrease of paleontological sampling”, and “The typical pattern of substantial changes in reef abundance appears to be rapid expansions followed by collapse”, the expansions “such as those seen in the Middle Devonian-Frasnian, Late Triassic, Late Jurassic and early Neogene” ([Kiessling 2008](kiessling2008), p. 17).',
    sources: ['kiessling2008'],
  },
  {
    text: 'Today’s reef corals may have older roots than their fossils. “The Scleractinia suddenly appear in the fossil record about 240 Ma” ([Stolarski et al. 2011](stolarski2011), p. 1), but a molecular clock puts the deepest split among living scleractinians “deep in the Paleozoic (ca. 425 Ma)” (p. 2), so they began before about 425 million years ago. Whether they descend from the Palaeozoic rugose corals is still argued: the two groups differ in mineral and in “the symmetry of septal insertion” (p. 1), and one critic holds that the question “cannot be solved on the basis of current knowledge” ([Fedorowski 1997](fedorowski1997), p. 455).',
    sources: ['stolarski2011', 'fedorowski1997'],
  },
];

/** What could not be read, so is not used, and what was left out: named with its DOI, never quoted. */
export const UNREAD: Claim = {
  text: 'Not read in full, so not used, or used only as other papers quote them: the syntheses [Kiessling 2009](doi:10.1146/annurev.ecolsys.110308.120251), the key review of which builders reigned when, quoted only as [Kiessling & Simpson (2011)](kiesslingSimpson2011) cite it, [Flügel & Kiessling 2002](doi:10.2110/pec.02.72.0691), [Kiessling, Simpson & Foote 2010](doi:10.1126/science.1182241), [Greene et al. 2012](doi:10.1016/j.earscirev.2012.03.009) and [Hönisch et al. 2012](doi:10.1126/science.1208277); [Martindale et al. 2019](doi:10.1016/j.palaeo.2017.08.014), quoted only through [Kelley et al. 2023](kelley2023); on the corals’ origins, [Stanley 2003](doi:10.1016/S0012-8252(02)00104-6), [Romano & Palumbi 1996](doi:10.1126/science.271.5249.640), [Medina et al. 2006](doi:10.1073/pnas.0602444103), [Ezaki 1998](doi:10.1666/0094-8373(1998)024[0227:PSPOEE]2.3.CO;2) and the rugosan-ancestry papers of Schindewolf, Iljina and Cuif, given only as others report them; on the stromatoporoids, the papers of Kaźmierczak, Bogoyavlenskaya, Mistiaen and Stearn given only through [the Treatise](kershaw2015) and [Kershaw & Sendino 2020](kershawSendino2020), and the newest review of the sponges, by Kershaw and Li; on microbes, [Riding 2000](doi:10.1046/j.1365-3091.2000.00003.x). On the finds: [Zhuravlev & Wood 2026](doi:10.1098/rspb.2025.2760) and [Zhuravlev, Naimark & Wood 2015](doi:10.1016/j.earscirev.2015.04.008) on the Cambrian reefs; [Penny, Desrochers & Kröger 2020](doi:10.2110/palo.2020.010) on the Ordovician’s; [Wood 2000](doi:10.1130/0091-7613(2000)28<987:NPOAPR>2.0.CO;2), [Webb 2025](doi:10.3390/jmse13081582) and the outcrop model of Playford and colleagues, of 1989, on the Canning Basin, the last only as [Kennard et al. 1992](kennard1992) report it; [Wood, Dickson & Kirkland-George 1994](doi:10.2307/3515060) and the other studies of the Capitan’s builders; [Payne et al. 2006](doi:10.2110/palo.2005.p05-58e) on the Great Bank of Guizhou; [Brayard et al. 2011](doi:10.1038/ngeo1264), the first account of the Smithian reefs, for which [Olivier et al. 2025](olivier2025) stands in; [Kiessling et al. 2009](doi:10.2110/palo.2009.p09-030r), on an early Hettangian coral reef; [Gili, Masse & Skelton 1995](doi:10.1016/0031-0182(95)00006-X), whose argument [Skelton & Gili 2025](skeltonGili2025) restate; [Steuber et al. 2002](doi:10.1130/0091-7613(2002)030<0999:CEOCRB>2.0.CO;2), the key paper on whether the rudists lasted to the end of the Cretaceous, so that is not said here; [Cornée et al. 1994](doi:10.1016/0037-0738(94)90087-6), the first full account of the Murdjadjo reef; [Braga et al. 2026](doi:10.1016/j.palaeo.2026.114095), which argues that Porites survived the Messinian salinity crisis; [the Great Barrier Reef drilling consortium’s 2001 paper](doi:10.1130/0091-7613(2001)029<0483:NCOTOO>2.0.CO;2) on the reef’s first growth; and, on the Barbados cores, [Abdul et al. 2016](doi:10.1002/2015PA002847) and [Bard et al. 2016](doi:10.1002/2016PA002979), the other side of the meltwater-pulse revision, told here as [Blanchon, Medina-Valmaseda & Hibbert (2021)](blanchon2021) argue it. Left out: the Leduc reefs of Alberta, for no source read names their builders; the Flinders Ranges’ archaeocyath reefs, known here only from an unreviewed Master’s thesis; the Anti-Atlas mounds of Morocco, whose paper read is a taxonomy with no reef data; the Waulsortian mud mounds, whose paper names no builders; and Namapoikia and Cloudina, the Ediacaran reefs of [Penny et al. 2014](penny2014), which First animals tells.',
  sources: [
    'kiesslingSimpson2011',
    'kelley2023',
    'kershaw2015',
    'kershawSendino2020',
    'kennard1992',
    'olivier2025',
    'skeltonGili2025',
    'blanchon2021',
    'penny2014',
  ],
};
