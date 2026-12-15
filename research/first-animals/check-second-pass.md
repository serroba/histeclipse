# First animals (#1757): second check of the research notes

Checked 2026-12-13 against the PDFs in this folder (text from `pdftotext`, plus page images where the text layer was unreliable), Crossref (`curl -4`), the Commons API and the PBDB API. The notes, decisions.md and the repo were not changed. Stages use the decisions.md key: 1 fronds and other fixed forms · 2 quilted or segmented, no clear head · 3 bilaterians that moved · 4 shells and skeletons · 5 animals of today's groups (eyes and limbs). Weng'an is argued, outside the key.

How the quotes were checked: every quoted string in the four notes files (about 450) was matched against the full text of all the papers. The matching ignored case, spacing, hyphenation and ligatures, and split quotes at "…" and "[...]". Each match was then compared with the page the notes give. Quotes that didn't match were opened in context one by one. Most of those were line numbers in the accepted manuscripts, or the Brasier OCR. The Brasier quotes were all read off the page images.

PASS means no correction is needed, though there may be cautions. FIX means a correction is needed before use. DROP means the find is left out.

## Summary

| find id                            | verdict                                          | stage                           |
| ---------------------------------- | ------------------------------------------------ | ------------------------------- |
| `mistaken-point-e-surface`         | PASS                                             | 1                               |
| `charnia-masoni`                   | FIX (quote order; picture credit)                | 1                               |
| `auroralumina`                     | FIX (Commons file is the whole of Fig. 1)        | 1                               |
| `haootia`                          | PASS                                             | 1                               |
| `dickinsonia-nilpena`              | PASS                                             | 2                               |
| `dickinsonia-white-sea-steroids`   | PASS (but see the notes-d fix on "1.4 m")        | 2                               |
| `kimberella`                       | PASS                                             | 3                               |
| `spriggina`                        | FIX (a hedge dropped from the age quote)         | 3                               |
| `weng-an-embryos`                  | PASS                                             | argued, outside the key         |
| `avalon-cnidarian-trio`            | DROP (not a find; a merge note only)             | —                               |
| `cloudina-reefs-nama`              | PASS (decisions: leave out the detritus dispute) | 4                               |
| `cloudina-boreholes-tamengo`       | PASS                                             | 4                               |
| `namacalathus-nama`                | PASS                                             | 4                               |
| `cloudinomorph-guts-wood-canyon`   | PASS (stage-4 caveat)                            | 4                               |
| `fortune-head-gssp`                | FIX (Brasier wording: "per cent", 'Ladatheca')   | 3                               |
| `boundary-dating-spring-mountains` | PASS                                             | 3                               |
| `himatiichnus-arimas`              | PASS (tube width settled: 2–3 mm)                | 3                               |
| `shibantan-biota`                  | PASS                                             | 1                               |
| `shibantan-trackways`              | PASS                                             | 3                               |
| `saccorhytus-kuanchuanpu`          | FIX (stage-3 support quote)                      | 3 (cautious)                    |
| `nomgoliella-bayan-gorge`          | PASS                                             | 4                               |
| `end-ediacaran-extinction`         | PASS                                             | event (figure notes)            |
| Chengjiang site-age record         | PASS                                             | —                               |
| `sirius-passet-kerygmachela`       | PASS                                             | 5                               |
| `chengjiang-fuxianhuia-brain`      | FIX (stray page reference)                       | 5                               |
| `chengjiang-myllokunmingiid`       | PASS (picture caution)                           | 5 (eyes argued)                 |
| `qingjiang-isoxys-minor`           | PASS                                             | 5                               |
| `qingjiang-sanshapentella`         | PASS                                             | 4                               |
| `emu-bay-anomalocaris-eye`         | PASS                                             | 5                               |
| `emu-bay-briggsi-eye`              | FIX (a misquote)                                 | 5                               |
| `kaili-wiwaxia-microfossils`       | PASS (stage flagged)                             | 4, argued (priapulid scalids 3) |
| `guanshan-wudingeocrinus`          | DROP (decisions.md)                              | —                               |
| `burgess-opabinia`                 | PASS                                             | 5                               |
| `marble-canyon-metaspriggina`      | PASS (age label caveat)                          | 5                               |
| `marble-canyon-mollisonia`         | PASS                                             | 5                               |

Counts, over the 33 finds plus the Chengjiang site-age record: **PASS 26, FIX 7, DROP 2.**

Notes d (the tree, the disputes and the story notes) also needs **3 fixes**, listed under "Notes d" below.

---

## Corrections (FIX), with the correct quote and page

### `charnia-masoni` (notes a, find 2)

1. **The quote order is reversed.** The notes have "Charnia masoni (Ford, 1958) is the most abundant frond … Complete fronds (i.e., with holdfast attached) dominate" (Wilby 2011, p.5). In the manuscript, the holdfast sentence comes first. Correct quote, Wilby 2011 accepted manuscript p.5: "Complete fronds (i.e., with holdfast attached) dominate and most taxa are represented by a range of specimen sizes. Charnia masoni (Ford, 1958) is the most abundant frond (Fig. 2A)". It supports stage 1 either way.
2. **Picture caution.** `File:Charnia masoni LEIUG 2328.png` is CC BY 4.0 on Commons and is truly the holotype. Its description reads "Charnia masoni holotype (LEIUG 2328), Bed B (~560 Ma) Charnwood Forest, U.K. Image credit: British Geological Survey. Scale bar 10 mm." That third-party credit may sit outside the article's CC BY. Credit the BGS, and check before cropping. Dunn 2021 Fig. 3 does list LEIUG 2328 among the six Bed B specimens (p.5).

### `auroralumina` (notes a, find 3)

- **`File:Auroralumina attenboroughii holotype.jpg` is the whole of Dunn 2022 Fig. 1.** It holds (a) the in-situ mould on the slab, (b) the plastotype, which is a cast, and (c) an interpretive drawing. Use panel a only; it is GSM 105874 "imaged under low-angle light" (p.2). The paper says the holotype "remains in situ in the field; the plastotype is housed at the British Geological Survey, Nottingham (GSM 106119)". It also says "These casts were taken from primary mould GSM 105874" (p.1). The Commons tag (CC BY-SA 4.0) differs from the paper's CC BY 4.0, as the notes say. Everything else verified.

### `spriggina` (notes a, find 8)

- **The age quote drops a hedge.** The notes quote "the oldest evidence of segmentation (~ 559–550 Ma compared with Yilingia < 551 Ma)" (p.9). The sentence is conditional. Correct quote, Evans 2026 p.9: "This would represent the oldest evidence of segmentation (~ 559–550 Ma compared with Yilingia < 551 Ma)". It depends on A–P polarity being shown in the units. Don't print "oldest evidence of segmentation" without "would". The ~559–550 Ma is still an estimate, not a radiometric date (decisions.md).

### `fortune-head-gssp` (notes b, find 5): Brasier 1994, checked on the page images

All Brasier quotes and their pages (pp. 3–7, i.e. PDF pp. 1–5) are right except these:

- **Vote, p.5.** The notes have "52 percent … 35 percent … 13 percent" and "a 61 percent majority". The text has "per cent". Correct quote, p.5: "giving an overall majority of 52 per cent to the Burin candidate, 35 per cent to China and 13 per cent to Siberia". Also p.5: "which led to a 61 per cent majority for the section at Fortune Head".
- **Ladatheca, p.6.** Correct quote: "The first occurrence of calcareous shelled skeletal fossils ('Ladatheca' cylindrica) here lies some 400 m above the Precambrian–Cambrian boundary." The quotation marks around 'Ladatheca' are in the original.
- These were verified on the images: "The boundary is defined in a coastal section near the town of Fortune in southeastern Newfoundland, Canada" (p.3, standfirst); "phosphatised micromolluscs and problematica" (p.3); "its global correlation was going to be open to wide dispute" (p.4); "The Precambrian–Cambrian boundary point (Figure 3) lies 2.4 m above the base of Member 2 in the Chapel Island Formation" (p.5; the "…" in the notes stands for "(Figure 3)"); "at the IGC in Kyoto, August 1992" (p.5); the "point in rock" sentence and "series of branched, hypichnial ridges on the lower surface of a sandstone" (p.6); "Trilobites appear some 1400 m above the boundary point" (p.6); "A provisional estimate for the age of the Precambrian–Cambrian boundary is, therefore, ca. 544 Ma." (p.7).
- **Licence.** The notes say "treat as non-commercial with credit". decisions.md supersedes this: link-only.

### `saccorhytus-kuanchuanpu` (notes b, find 10)

- **Stage-3 support.** decisions.md gives stage 3, cautious. But the only movement quote in the notes argues against crawling: "Saccorhytus also lacked setae or paired appendages, and was thus unable to creep or crawl" (Liu 2022, pp.4–5). The supporting quote is the next sentence, p.5: "Locomotion by hydrostatic skeleton is possible if its integument was flexible." That is the paper's whole case for movement, so state the stage with "possibly". Its bilaterian status, p.4: "The bilateral symmetry with anterior–posterior, dorsoventral and left–right axes suggests that Saccorhytus is phylogenetically affiliated with the Bilateria".
- All other quotes are verbatim (pp.1, 2, 4, 7). The PBDB coordinates were confirmed: 86620 (32.93639, 107.704445), 184099 (32.867779, 108.217499) and 278642 (32.666668, 107.333336). They really disagree.

### `chengjiang-fuxianhuia-brain` (notes c, find 2)

- The notes cite the quote "mandibulate-like characters of F. protensa … may resolve more deeply in the euarthropod total-group than conventionally assumed" as "p. 6" and then "(p. 5)". It is on **p. 6** only; delete the "(p. 5)".

### `emu-bay-briggsi-eye` (notes c, find 7)

- **Misquote.** The notes have "an estimated diameter of 38 mm (after sediment compaction)" (p.2). The text, Paterson 2020 p.2, reads: "comparing the position of the largest lenses to that of complete specimens showing a medial acute zone, we estimate a diameter of 38 mm (after sediment compaction)". The measurement is for SAM P54248, which is incomplete: "Although incomplete, SAM P54248 (Fig. 2, A to D) has an estimated long-axis diameter of 38 mm" (p.2). Say it is an estimate from an incomplete eye.

### Notes d (tree, disputes, story notes)

1. **§1b, the sponges row: the Erwin quote drops a hedge.** The notes have "crown-group demosponges … nearly 700 Ma … corroborated by Cryogenian-age fossil molecules (biomarkers) of demosponges and possible sponge body fossils reported from the Cryogenian" (p.1093). The ellipsis hides "These could represent artifacts". Correct quote, Erwin 2011 p.1093: "Our divergence estimates suggest that crowngroup demosponges … and crown-group cnidarians … have deep origins, both at nearly 700 Ma. These could represent artifacts, although the former is corroborated by Cryogenian-age fossil molecules (biomarkers) of demosponges (21) and possible sponge body fossils reported from the Cryogenian (22)." Remember too that the biomarker side is argued (§3f).
2. **§4, story note 3: "Dickinsonia, a flat, ribbed oval up to 1.4 m across".** The paper doesn't say that. Correct quote, Bobrovskiy 2018 manuscript p.4: "the presence of large dickinsoniid animals, reaching 1.4 m in size (38)". The 1.4 m is for the dickinsoniid group, and it is a size, not a width. Notes a gets this right ("The group reaches 1.4 m"). Measured _D. costata_ at Nilpena run 4.15–140.55 mm long (Evans 2017, p.5), and the steroid specimen is 5.5 cm wide (Bobrovskiy, p.9).
3. **§3a, the Retallack quotes.** Citation numbers were dropped without a mark ("in Dickinsonia [151] are found…", "[149]", "[152, 153]", "[154]"; p.13). The words are verbatim. On the site, either keep the brackets or use "…".

Everything else in notes d was verified. That covers all the Erwin, Budd & Jensen, Schultz, Redmond, Wood (manuscript pages), Sperling, Evans 2022, Zumberge and Hallmann quotes, and the dos Reis quotes by section (Summary, Results, Discussion, Experimental Procedures; the "organic biomarkers … symbiotic bacteria" quote is in the Introduction). "a series of successive, transitional radiation events" is verbatim (Wood manuscript p.20). Every dos Reis Table 1 composite interval and calibration minimum in §1b matches the table: 833.5–649.8, 746.2–625.9, 641.8–531.5, 688.3–595.7, 653.1–578.1, 628.9–566.5, 560.7–530.8, 595.1–552.2, 550.3–538.3, 662.3–587.2, 635.7–555.4; 552.85, 529, 528.82, 514, 534, 515.5; Aldanella 532.

---

## Details by find (PASS items: what was confirmed, and the cautions)

### Notes a

- **`mistaken-point-e-surface`.** All quotes are verbatim and on the stated pages. That includes Matthews pp.2, 3, 8, 10, 15, 21, 22–23; Pu's 566.25 ± 0.35 Ma (p.15) and 570.94 ± 0.38 Ma (p.15); and the 574.17 ± 0.66 Ma (p.2). Matthews keeps the "candidate" hedge for the traces. PBDB 89095 coordinates confirmed. Stage 1: "the mode of life of Fractofusus as a sessile epibenthic recliner is widely accepted" (Pérez-Pinedo, p.2). Pictures:
  - `Spindle.jpg` is CC BY 3.0 and a real black-and-white field photo of a spindle frond on a bedding plane, with a coin for scale. The specimen and locality are not stated.
  - `Fractofusus misrai.jpg` is CC BY 2.0. It is a real in-situ photo, filed in the category "Ediacaran rocks in Newfoundland and Labrador". The description is only "OLYMPUS DIGITAL CAMERA", so the surface is unverified.
  - `Fractofusus.jpg` is a 3D rendering (confirmed).
- **`haootia`.** All quotes verified: the 56 × 37 mm disc, the 32 mm stalk and the 49 × 72 mm body (Liu 2014, p.2); "circa 565 Ma" (McIlroy, p.1); NFM F-994. Stage 1: "Haootia was epibenthic" (Liu, p.3). Pictures:
  - `Haootia fossil Dunn et Liu2017.png` is CC BY 4.0 and looks like an in-situ field photo, probably the holotype before it was collected. It is still unconfirmed.
  - `Haootia quadriformis.jpg` is a reconstruction (confirmed).
- **`dickinsonia-nilpena`.** All quotes verified (Evans 2017 pp.1–3, 5, 8; Hoekzema manuscript pp.2, 3, 5, 6). The in-situ specimens 1TFB-01 and MM3-01, and SAM P53893, are confirmed (p.3; Fig. 2 caption p.4). Matthews' "as yet undated Ediacara Member" (p.22) is confirmed. Stage 2. Pictures:
  - `DickinsoniaCostata.jpg` is CC BY 2.5, with no specimen or locality.
  - `Dickinsonia costata.jpg` is a Brussels museum display, CC BY-SA 3.0.
- **`dickinsonia-white-sea-steroids`.** All quotes verified. The "3 µm" appears as "3 m" in the text layer because the µ glyph was lost; in context it is µm. The two Bobrovskiy PDFs are byte-identical. Stage 2.
- **`kimberella`.** All quotes verified (McCandless pp.2–4, 9, 14). "a metazoan, likely total-group bilaterian" is McCandless reporting earlier authors, as the notes say. "All data are consistent with a Lophotrochozoan affinity … and the possibility of this taxon representing a stem-group mollusc" is McCandless's own abstract. Stage 3: "This trace fossil was defined as Kimberichnus teruzzii Ivantsov, 2013 and serves as evidence that Kimberella possessed the ability to move" (p.4). Pictures:
  - `Kimberella quadrata.jpg` is CC BY-SA 4.0, credited to the Arkhangelsk Regional Museum.
  - `Kimberella quadrata fossil.JPG` is CC BY 3.0, at the Royal Belgian Institute of Natural Sciences.
- **`weng-an-embryos`.** All Yin 2022 quotes verified. PBDB 10710 is confirmed. `Yin et al. 2022 S7.jpg` is CC BY 4.0, and panel A is "SEM image showing a Megaclonophycus-stage specimen" (confirmed). It stays outside the key, as argued.

### Notes b

- **`cloudina-reefs-nama`.** All quotes verified. The coordinates are "near Rietoog (23°S, 51.50′; 16°E, 39.38′)" (p.1504), and PBDB 113370 is −23.85, 16.65. Penny gives the ash bed as 547.32 ± 0.31 Ma. Shore gives the same bed as 547.32 ± 0.65 Ma. Both are quoted correctly; they print different uncertainties, so give the one belonging to the paper cited. decisions.md: don't present the Mehra & Maloof dispute. The licence is AAAS ("personal, non-commercial use only"), so the figures are link-only.
- **`cloudina-boreholes-tamengo`.** All quotes verified; CC BY 4.0 (p.11). Pictures:
  - The James St. John photo is CC BY 2.0, from Corumbá.
  - `Cloudina-carinata-Tamengo-Formation.png` is CC BY 4.0, credited to Adôrno et al. via ResearchGate. Its source licence is unverified, as the notes say.
- **`namacalathus-nama`.** All quotes verified (Zhuravlev pp.1–3; Shore p.1, p.5). Pictures:
  - `Namacalathus hermanastes.jpg` is a "Mathematical model" (public domain).
  - The Redpath Museum file is CC0, described only as "Exhibit in the Redpath Museum". Its title says "Canada, in 545 million year old limestone". Nothing on the page names the Byng Formation, so that remains unverified.
- **`cloudinomorph-guts-wood-canyon`.** All quotes verified, including the hedge "Although alternative interpretations are plausible" (p.1). Stage 4 per decisions.md. Caveat: the tubes "are inferred to have been organic in original composition" (p.3), so the "skeleton" is an organic tube, not a mineral one.
- **`boundary-dating-spring-mountains`.** All Nelson 2023 quotes verified. A small page correction: "this revision … lengthens the fuse …" starts on p.6 (the notes give p.7). The ≤532.83 ± 0.98 Ma (p.5) and its caveat "could require revision" (p.5) are confirmed.
- **`himatiichnus-arimas`. Tube width settled: 2–3 mm.** The paper says both "approx. 2–3 mm in width" and "Individual tubes are 2–3 cm in width" (p.4). I measured the tubes against the figure scale bars. In Fig. 2a (the holotype, specimen A on GSN F1643), the 1 cm bar is about 127 px and the tubes are about 30–40 px wide, so about 2.4–3 mm. They are about 1 cm long. In Fig. 2d, the 1 cm bar is about 105 px and the tubes are about 20–30 px wide, so about 2–3 mm. The "2–3 cm" is an error in the paper. Use "about 2–3 mm wide, 1–3 cm long" (p.4, confirmed by the Fig. 2 scale bars). Other facts confirmed: the coordinates (p.4), 539.78 +0.63/−0.22 Ma (pp.4, 6) and "precedes the ECB by approximately one million years" (p.6).
- **`shibantan-biota`.** All quotes verified (Chen 2014 pp.1–3, 5, 7, 9). NIGP159071 (Pteridinium) and NIGP159080 (the Wutubus holotype) are confirmed. `Wutubus fossil Dunn et Liu2017.png` is CC BY 4.0 and a real fossil photo. Whether it is the same specimen is unknown.
- **`shibantan-trackways`.** All quotes verified. The figures are TW1 at about 70 mm long and about 13.8 mm wide, and TW2 at about 91 mm long and about 16 mm wide (p.2). NIGP-166148 is confirmed. The licence is CC BY-NC (printed); Crossref lists none.
- **`nomgoliella-bayan-gorge`.** All quotes verified. The tubule numbers in the text layer read "6 mm … 50 mm" because the µ glyph was lost; the notes' µm is correct. Pictures:
  - `Nomgoliella sinistrivolubilis.jpg` is a drawn **reconstruction** (a snail with soft body, 1 mm scale bar), so don't use it.
  - `Anabarites fossil.png` is actually a **photograph**, not a line drawing (128×529 px, a greyscale plate). But it has no locality or specimen, and a CC BY 4.0 claim on a 1979 treatise image is doubtful, so don't use it.
- **`end-ediacaran-extinction`.** All quotes verified, including Darroch's "highly speculative" (p.10). The Darroch PDF prints CC BY 4.0; Crossref says CC BY-NC-ND (mismatch confirmed; the PDF wins per decisions.md).

### Notes c

- **Chengjiang site record.** Yang 2018: 518.03 ± 0.69/0.71 Ma, and the Xiaolantian coordinates 24°40′53″N 102°58′50″E (manuscript lines 109–111), confirmed.
- **`sirius-passet-kerygmachela`.** All quotes verified. MGUH 32048–32062 is confirmed (p.5). `…MGUH 32048a.png` is CC BY 4.0 and is Park Fig. 1. Use panel a or c/d; b and e are drawings, and f is an X-ray map. `Head region of Kerygmachela kierkegaardi.jpg` is a reconstruction drawing (Fig. 3), so don't use it.
- **`chengjiang-myllokunmingiid`.** All quotes verified; Jianshan 24.77036°N, 102.57877°E (p.164). Pictures:
  - `Myllokunmingia fengjiaoa RCCBYU-10200a.png` is CC BY 4.0 (Saleh 2022, PeerJ). The caption cites "(Hou et al., 2017)", so the photo may come from Hou's book and may not be under the PeerJ licence. Check before using it.
  - The 2025 Chengjiang museum photo shows a small slab in a display case. It is impossible to tell whether it is an original or a cast.
  - The Yuxi museum file's title says 复制品 (replica), confirmed.
- **`qingjiang-isoxys-minor`.** All quotes verified. Carapace length is 10.4 mm (JY1287) to 27.1 mm (JY1005). The egg figure appears as "~300 per clutch" in the abstract, as "≤306 per clutch" on p.7, and as "may reach 306 per female" on p.4. Both Commons .webp files are CC BY 4.0. Their panels JY0874 and JY1681A are confirmed.
- **`qingjiang-sanshapentella`.** All quotes verified; LELE-TZ-001; CC BY 4.0.
- **`emu-bay-anomalocaris-eye`.** All quotes verified. `Anomalocaris eye.jpg` is CC BY 4.0, Potin & Daley 2023 Fig. 6F–H, "Compound stalked eye of Anomalocaris aff. canadensis from the Emu Bay Shale, Australia. SAM P45920". Its image credit is J. Paterson. That is the 2011 specimen, not the 2020 SAM P49070, so the card must name SAM P45920. `Fossilised Anomalocaris eye.jpg` is CC BY 2.0 ("preserved in pyrite"), but the specimen is not named.
- **`emu-bay-briggsi-eye`.** See the FIX above. `Echidnacaris eye.jpg` is Fig. 6I–K (SAM P48377, P54853), CC BY 4.0. Commons uses the name _Echidnacaris_; keep 'Anomalocaris' briggsi per decisions.md.
- **`kaili-wiwaxia-microfossils`.** All quotes verified (pp.424, 428, 429, 431). decisions.md gives no stage. Stage 4 is argued: the sclerites are organic, "substantially sclerotized" (p.428), not mineral. The priapulid scalids would be stage 3. Mark it argued.
- **`burgess-opabinia`.** All quotes verified (Briggs pp.1, 3–8). Pictures:
  - `USNM PAL 57683 Opabinia regalis Image 3.jpg` is CC0, but Commons tags it "License review needed".
  - `Opabinia smithsonian.JPG` is public domain.
- **`marble-canyon-metaspriggina`.** All quotes verified; ROM 62938 (Fig. 3e). The age is a caveat. decisions.md asks for a stage-level age, but no paper read gives one for Marble Canyon: Caron gives only "youngest assemblage yet identified from the Burgess Shale". Stage 5 is an inference from Edgecombe 2015 p.3 (the Burgess Shale "dates to Cambrian Stage 5"). Label it as such. `Metaspriggina.jpg` is CC BY-SA 4.0 and shows a real specimen at the ROM. The site and specimen are unstated.
- **`marble-canyon-mollisonia`.** All quotes verified; ROM 62978. The Commons file is CC BY 4.0, from Ortega-Hernández et al. 2022 (_Nat. Commun._ 13:410), USNM 305093, Walcott Quarry. That is a different site and specimen, as the notes say.

---

## Citations (Crossref, 2026-12-13)

- I checked all 77 DOIs in the notes. Authors, title, journal, volume, pages and year match the notes everywhere. The exceptions are already noted in the notes: the Darroch 2023 title ("– an update") and licence; Matthews online 2020 / print 2021; Hallmann print 2020 (online 2019); Hua 2003's DOI, which resolves to a different paper (Davies et al. 2006), so don't use it.
- **No retractions.** Two papers have **corrections**:
  - **Redmond & McLysaght 2021**: Author Correction 10.1038/s41467-022-33707-w (4 Nov 2022). An IQ-TREE bug affected the "R20" partition test topologies. The old Fig. 3 was removed and the figures renumbered. The sponge-sister conclusion quoted in the notes is unchanged, and the PDF read (created Nov 2022) contains it. Cite the correction next to the paper.
  - **Wood et al. 2019**: Author Correction 10.1038/s41559-019-0897-z. It only adds a missing reference (Mitchell & Kenchington 2018). No quote is affected.
- **Licences** as printed in the PDFs match the notes for every paper.

## Pictures that must not be used as specimen photos

- Reconstructions or models: `Fractofusus.jpg`, `Haootia quadriformis.jpg`, `Namacalathus hermanastes.jpg`, `Saccorhytus coronarius.jpg` (still drawn as a deuterostome), `Saccorhytus microscopic.jpg`, `Nomgoliella sinistrivolubilis.jpg`, `20211117 Fuxianhuia protensa.png`, `Haikouichthys NT.jpg`, `Kerygmachela kierkegaardi.JPG`, `Kerygmachela kierkegaardi's body.jpg`, `Head region of Kerygmachela kierkegaardi.jpg`.
- Replicas or casts: `Charnia masoni.jpg` ("replica of holotype"), the Yuxi `…复制品 Myllokunmingia fengjiaoa.jpg`, and panel b of the Auroralumina file.
- Not a specimen: `Fortune Head GSSP, Newfoundland.jpg` shows delegates at the section. `T pedum at base of Cambrian.jpg` (CC BY-SA 4.0) shows a cliff face at the GSSP; no trace is clearly visible at thumbnail size. Check it at full resolution before calling it the marker trace.
