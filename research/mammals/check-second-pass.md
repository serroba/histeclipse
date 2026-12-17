# Second-pass check: Road to mammals notes (#1759)

Checked 2026-12-14 by an independent checker who did not write the notes. Scope: notes-a, notes-b, notes-c, notes-d. Rulings in decisions.md were applied where they settle a point.

## Summary table

Stage key: 1 reptile joint · 2 double joint · 3 mammal joint, ear bones still on the jaw · 4 ear bones held by cartilage only · 5 free middle ear. "Stated" means a read paper says it for this specimen or taxon. "Inferred" means it follows from grade or from part of the anatomy. "Unknown" means the jaw or joint is not preserved.

| Area | Find id                                                    | Verdict  | Stage                                                            |
| ---- | ---------------------------------------------------------- | -------- | ---------------------------------------------------------------- |
| a    | `archaeothyris-florensis`                                  | PASS     | 1, inferred (quadrate's lower-jaw facet described; no articular) |
| a    | `echinerpeton-intermedium`                                 | PASS     | unknown (maxillae and dentaries only)                            |
| a    | `melanedaphodon-hovaneci`                                  | PASS     | 1, inferred (articular only)                                     |
| a    | `eocasea-martini`                                          | PASS     | 1, stated (articular and quadrate identified and labelled)       |
| a    | `ophiacodon-fast-growth`                                   | PASS     | unknown (limb bones)                                             |
| a    | `mesenosaurus-efremovi`                                    | **FIX**  | 1, inferred                                                      |
| a    | `varanops-richards-spur`                                   | PASS     | unknown (postcranial)                                            |
| a    | `dimetrodon-teeth` (+ `dimetrodon-natalis-growth`, merged) | PASS     | 1, inferred                                                      |
| a    | `cotylorhynchus-romeri`                                    | PASS     | 1, stated                                                        |
| a    | `tetraceratops-insignis`                                   | PASS     | 1, stated, hedged ("tentatively accepted")                       |
| b    | `rubidgina-rc55`                                           | PASS     | 1, stated                                                        |
| b    | `anteosaurus-bp1-7074`                                     | PASS     | 1, inferred                                                      |
| b    | `viatkogorgon-kotelnich`                                   | **FIX**  | 1, stated                                                        |
| b    | `nochnitsa-kpm310`                                         | PASS     | 1, inferred                                                      |
| b    | `inostrancevia-africana`                                   | **FIX**  | unknown for PPM2018-7Z (1 by grade only)                         |
| b    | `euchambersia-venom`                                       | **FIX**  | unknown (no lower jaw known)                                     |
| b    | `diictodon-burrows`                                        | **DROP** | (decisions.md: burrow papers unread)                             |
| b    | `lystrosaurus-across-ptb`                                  | **FIX**  | 1, inferred                                                      |
| b    | `lystrosaurus-embryo`                                      | **FIX**  | 1, inferred                                                      |
| b    | `lystrosaurus-antarctic-torpor`                            | **FIX**  | unknown (tusks only)                                             |
| c    | `thrinaxodon-burrow`                                       | PASS     | 1, inferred (group-level quotes)                                 |
| c    | `brasilodon`                                               | **FIX**  | 2, stated, but for a _Brasilitherium_ specimen (see details)     |
| c    | `riograndia`                                               | PASS     | 2, inferred (the paper says "it seems")                          |
| c    | `morganucodon`                                             | **FIX**  | 2, stated                                                        |
| c    | `kuehneotherium`                                           | PASS     | 2, stated                                                        |
| c    | `hadrocodium`                                              | PASS     | 3, stated (Luo 2022)                                             |
| c    | `liaoconodon`                                              | PASS     | 4, stated (Mao 2021, read in full)                               |
| c    | `sinobaatar-pani`                                          | PASS     | 5, stated                                                        |
| c    | `arboroharamiya`                                           | PASS     | 5, inferred (no trough; the paper says "suggests")               |
| c    | `teinolophos`                                              | PASS     | unknown                                                          |
| c    | `juramaia`                                                 | **DROP** | unknown (decisions.md: not ready)                                |

**Totals: 21 PASS, 9 FIX, 2 DROP** (32 finds). Area (d) has no finds, but its notes need 5 fixes (listed at the end).

## How the check was done

- **Quotes.** Every quoted string in the four notes (684 strings) was searched by script in fresh `pdftotext -layout` and plain `pdftotext` dumps of every PDF in the folder. Before matching, the script removed ligatures, hyphenation, accents, case and punctuation. Quotes split by "…" or "..." were checked piece by piece. Strings it missed were aligned by hand. Day 2015, Viglietti 2021 (saved HTML) and Cabreira 2022 / Abdala 2023 (PMC HTML saved in the scratchpad by the note writers) were checked as text without pages.
  - All paper quotes were found verbatim, allowing for OCR noise in the 1971 thesis, line numbers in Gill's accepted manuscript, and reference numbers left out of quotes.
  - The only true wording errors are those listed below (Gill "mandibular"; King "(PP = 0.91)").
  - Strings that were not found are Commons titles, PBDB names, or snippets the notes already mark as not read: the Mann & Paterson abstract, the published 2017 Ophiacodon abstract, and the Kammerer 2023 "Laurasian immigrant" snippet. None of those should be shipped.
- **Pages.** The page of every match was compared with the page cited in the notes, using each paper's own offset between PDF page and printed page. The mismatches are listed below.
- **Citations.** All 88 DOIs named in the notes were checked against Crossref (`curl -4`) for authors, year, title, journal, volume, pages, `update-to`, `updated-by` and `relation`.
  - Authors, years, titles and venues match the notes, including the differences the notes already flag (Bonaparte 2005 is listed under Bonaparte only; Benoit 2021 drops "therapsid" from the title; Ford & Benson is online 2019, vol. 4 2020).
  - There are **no retractions**.
  - There is **one correction**: Araújo et al. 2022 _Nature_ has an Author Correction, 10.1038/s41586-023-05700-w (2023-01-09). The notes don't mention it.
  - Licences were read in the PDFs themselves.
- **Pictures.** The Commons API was queried for all 60 named files. Results are below.
- **PBDB.** Collection coordinates and names were spot-checked against the PBDB API for 26 collections. All coordinates match the notes. Two names differ (Tetraceratops and Antarctic Lystrosaurus; see below).

## The three questions put to the second check

1. **Viatkogorgon's specimen number: PIN 2212/61.**
   - The formal statement is "Holotype: PIN 2212/61, a complete skeleton from the Kotelnich locality, Kotel'nichskii District, Kirov Region, Russia." (Kammerer & Masyutin 2018, p. 14).
   - The Fig. 4 caption (p. 8) reads "PIN 2212/6". That is the only occurrence of that number in the paper, and it is a truncation.
   - The rendered figure carries no specimen label. Wikipedia's article also gives PIN 2212/61 (secondary source; not used as evidence).
   - Both Commons crops of Fig. 4 ("Viatkogorgon skull.png", "Viatkogorgon and Nochnitsa skulls.png") copy the "PIN 2212/6" caption into their descriptions. Do not copy it into the site's credit line.
2. **Lystrosaurus embryo nodule: 55 mm wide, not 5.5 mm.**
   - The text says "a 73.0 mm long and 5.5 mm wide nodule" (p. 6).
   - The volume formula is "Vegg = 4/3 × π × 3.65 cm × 2.75 cm × 2.75 cm" (p. 5, not p. 4 as the notes say). That gives a width of 2 × 2.75 cm = 55 mm.
   - Measured from Fig. 1a (p. 3) against its 10 mm scale bar (about 108 px per 10 mm at 300 dpi), the nodule is about 760 px (about 70 mm) long and about 535 px (about 50 mm) high. This agrees with 73 × ~55 mm and rules out 5.5 mm.
   - **Settled: 55 mm, a typo in the paper.** If the site gives the size, say "about 7.3 by 5.5 cm" and cite the formula (p. 5) and Fig. 1. Do not quote the "5.5 mm" sentence as written.
3. **Mesenosaurus growth lines: 14 (six annuli + eight LAGs).**
   - Fig. 9I (p. 14) marks 8 LAGs (white arrowheads) and 6 annuli (asterisks) on femur ROMVP 87799. I counted them on a 300 dpi render: 3 + 1 + 1 + 3 arrowheads, and 1 + 1 + 1 + 2 + 1 asterisks.
   - That matches "six annuli and eight LAGs" (p. 16) and the abstract's "with an estimated minimum age of fourteen" (p. 1).
   - The "17 growth lines" (p. 16) and Table 1's "13" (p. 4) are both inconsistent with the figure.
   - **Settled: quote the abstract (p. 1) only.** The bone is listed as "Mesenosaurus sp." in Table 1.

## Details

### Area (a)

**`archaeothyris-florensis`: PASS.**

- The thesis quotes check against the OCR (p. 9, 11, 20, 22, 23, 40, 44, 76, 92; PDF page = thesis page + 7). "The approximate length of the skull is 92 mm" is on thesis p. 11 (OCR: "approxima te 1ength of the sku11 is 92 mm").
- PBDB 80111 is confirmed (−60.266666, 46.290001; Westphalian C–D, 314.6–307.4 Ma).
- Commons "Archaeothyris florensis.jpg": CC0, "Own work", description is only the name. Not usable, as the notes say.

**`echinerpeton-intermedium`: PASS.**

- Commons "Echinerpeton NMNH.jpg": CC BY-SA 4.0, USNM 299544. The description is quoted correctly. It is not the holotype, and cast or original is not stated.
- "Echinerpeton intermedium Reisz, 1972.jpg": CC BY-SA 4.0, from Smithsonian nmnhpaleobiology_3441089, no number.
- "Echinerpeton intermedium.jpg" is a life restoration (Smokeybjb, CC BY-SA 3.0).

**`melanedaphodon-hovaneci`: PASS.**

- Quotes check on p. 2–8. CC BY 4.0 confirmed by Crossref.
- Commons "Melanedaphodon.jpg": CC BY-SA 4.0. It is Fig. 1 (holotype CM 93778 photo + CT + drawing). Credit the paper's CC BY.
- "Melanedaphodon 2.jpg" is a life reconstruction.
- PBDB 85292 is confirmed.

**`eocasea-martini`: PASS.**

- The holotype quote runs over p. 2–3; cite it as "p. 2–3".
- Commons "Eocasea.png" (Fig. 1) and "Eocasea martini.png" (Fig. 2): both CC BY 2.5, Reisz & Fröbisch, holotype KUVP 9616b. The paper is CC BY 4.0.

**`ophiacodon-fast-growth`: PASS** (thesis stand-in, as flagged).

- The quote marked as the published 2017 abstract ("…due to a similar cortical vascularity pattern…") is in no file read. It is correctly marked "do not ship".
- Commons "Ophiacodon FMNH.jpg" is a Field Museum mount (CC BY-SA 4.0). "Ophiacodon retroversus 1.JPG" is tagged "Public domain" with no specimen number. Both are other individuals.

**`mesenosaurus-efremovi`: FIX.**

- "The Richards Spur taxon is recovered as the sister taxon to Me. romeri in 100% of MPTs." is on **p. 12**, not p. 11 (Maho, Gee & Reisz 2019; PDF page = printed page).
- Growth: use only "the significantly smaller, more gracile predator Mesenosaurus efremovi, which also shows the presence of growth lines and the external fundamental system with an estimated minimum age of fourteen." (Maho, Bevitt & Reisz 2023, p. 1). This is backed by Fig. 9I (p. 14): 8 LAGs + 6 annuli = 14. Drop "17 growth lines" (p. 16) and Table 1's 13.
- Commons "Mesenosaurus romeri skull.jpg" is an **outline reconstruction** (drawing) of _M. romeri_, not a photo.
- Licence: RSOS 2019 prints CC BY 4.0. Crossref carries only the Royal Society data-policy link.

**`varanops-richards-spur`: PASS.**

- Quotes check (p. 1, 5, 13, 16–18).
- Commons "Varanops-Field Museum.jpg" is a Field Museum mount, CC BY-SA 4.0, another individual.

**`dimetrodon-teeth` (with `dimetrodon-natalis-growth` merged, per decisions): PASS.**

- Brink & Reisz 2014 quotes check (p. 1–8).
- Commons "Dimetrodon limbatus skeleton.jpg": CC BY-SA 2.0, Ryan Somma. The description is "two shapes of tooth Visit my blog…". It is a mount, another individual.
- The natalis source the notes did not Crossref-check: Shelton CD, Sander PM, Stein K, Winkelhorst H. Long bone histology indicates sympatric species of _Dimetrodon_ (Lower Permian, Sphenacodontidae). _Earth Env. Sci. Trans. R. Soc. Edinb._ 103: 217–236. https://doi.org/10.1017/S175569101300025X (Crossref issued 2012-09; no updates). The notes read it only as the thesis chapter.

**`cotylorhynchus-romeri`: PASS.**

- Quotes check (Reisz et al. 2022 p. 1–18; Shelton thesis p. 153–163; Werneburg p. 25 = PDF p. 26).
- Commons:
  - "Cotylorhynchus romeri holotype skull.jpg" (OMNH 00637) and "… (OMNH 04329) 1.jpg / 2.jpg" are tagged CC BY-SA 4.0 and come from the paper. The paper and Crossref say CC BY 4.0.
  - "Cotylorhynchus romeria from Norman, Oklahoma.jpg": CC BY-SA 2.0, no number. Unverified, as noted.

**`tetraceratops-insignis`: PASS**, with notes for the build.

- Quotes check (Spindler p. 1, 7, 8, 9; Amson & Laurin p. 301, 307, 308).
- PBDB 28256, the Tetraceratops type occurrence, is named **"Coffee Creek, 34 (Arroyo Formation)"** (Baylor/Wilbarger, "based on nearby landmark"). The paper says "Big Wichita River". Label the pin as PBDB's.
- Commons:
  - "Tetraceratops insignis holotype.jpg" is CC BY 2.0. Its description says "Reproduced with permission from the…" (Society of Vertebrate Paleontology). The decision stands: don't use it.
  - "Tetraceratops skull.jpg" is a drawing, tagged **CC BY-SA 4.0**. The notes gave no licence for it.
- APP 2011 prints no licence in the PDF (confirmed).

### Area (b)

**`rubidgina-rc55`: PASS.**

- Duhamel 2021 quotes check (p. 1, 3–5, 12; PDF page = PeerJ page).
- PBDB 174717 is confirmed.
- Commons "Replica of a Lemurosaurus skull.jpg" is "A cast of specimen NMQR 1702". Not usable, as noted.

**`anteosaurus-bp1-7074`: PASS.**

- Table 1 (p. 31) confirmed: skull length 280 mm, body mass 71031 g.
- Day 2015 quotes found in the PMC HTML. Its licence "All rights reserved" is confirmed.
- PBDB 176355 is named "Buffelsvlei" (Capitanian). The notes call it a proxy, which is right.
- Commons:
  - "Anteosaurus & Moschognathus.png": CC BY 4.0, a CT render of BP/1/7074.
  - "Anteosaurus SAM-PK-K360 skull.jpg": CC BY 4.0; the "about 230 million years ago" error is confirmed.
  - "Anteosaurus magnificus holotype.jpg": BMNH R3595, CC BY 4.0.
  - "Iziko … 53 retouched.jpg": SAM-PK-11296, CC BY-SA 4.0.
  - All are as stated.

**`viatkogorgon-kotelnich`: FIX.**

1. Use **PIN 2212/61** (see question 1).
2. "they are recovered as the most basal gorgonopsians in our analysis" is on **p. 26** (PDF 26/31), not p. 25.
   - The endemism quotes ("Endemism in gorgonopsians was previously unsuspected…", "no described gorgonopsian specimens exhibiting the features of the 'African clade'…") are on p. 25, which is correct.

- Commons:
  - "Vjatkogorgon ivakhnenkovi(.JPG / skull.JPG)": CC BY-SA 4.0, "Took the picture at Dinosaurium, Prague". Original or cast is not stated, as flagged.
  - The Fig. 4 crops are CC BY 4.0 but carry "PIN 2212/6" in their descriptions.

**`nochnitsa-kpm310`: PASS.**

- Quotes check (p. 1, 4, 5, 13).
- Commons "Nochnitsa geminidens fossil skull.jpg" (KPM 310, "Cropped and mirrored from fig. 4 … to reflect original orientation"), "…holotype.png" and "…holotype right side.png" are all CC BY 4.0, from Kammerer & Masyutin 2018. Confirmed.

**`inostrancevia-africana`: FIX (stage).**

- PPM2018-7Z keeps only the skull roof, occiput and part of the basicranium (p. 3), and "The articular surface for the quadrate is not preserved in PPM2018-7Z" (p. 14). By decisions.md's rule, the stage for this specimen is **unknown**, not "1 (inferred)". Stage 1 holds only by grade.
- The facts check: skull "Skull length (preserved portion) 33.5" cm (table, p. 3) and the canine 113 × 32 mm.
- The "Courtesy of Christian Kammerer" credit on Fig. 11 is confirmed (p. 18). Commons "Inostrancevia africana skulls.webp" (CC BY 4.0) is that figure, so the decision not to use it stands.
- "Inostrancevia alexandri – MUSE.jpg" returned **missing** from the Commons API under that title (the dash may differ). Not needed.

**`euchambersia-venom`: FIX (stage).**

- "No lower jaw is known" (p. 3). By decisions.md's rule (no jaw preserved means unknown), mark the stage **unknown**, not "1 (inferred)".
- Table 1 (p. 5) confirmed: basal skull lengths 122 mm (NHMUK 5696, original) and 80 mm (BP/1/4009). The table also gives 116 mm for the retrodeformed NHMUK skull.
- Commons:
  - "Euchambersia skulls.jpg" and "…liuyudongi lateral.jpg" are CC BY 4.0, from Liu & Abdala 2022 (_Biology Letters_). They include BP/1/4009 in dorsal (b) and occipital (g) views. As flagged, read that paper first.
  - "Euchambersia mirabilis Broom, 1931.jpg" is CC0, from Smithsonian nmnhpaleobiology_3584361. Unverified.

**`diictodon-burrows`: DROP** (decisions.md).

- For the record, Doody 2024 prints "This is an open access article under the terms of the Creative Commons Attribution License" (CC BY 4.0 per Crossref).

**`lystrosaurus-across-ptb`: FIX (page).**

- The BP/1/9332 map pin ("GPS: S 30° 20' 12.8" E 25° 55' 41.5"", farm Nooitgedacht 68 (Spitskop), "upper Palingkloof Member of the Balfour Formation, early Induan") is on **Benoit et al. 2026 p. 5**, not p. 4.
- The other quotes check: Botha 2020 p. 1, 3, 4–6 (the "L. maccaigi once considered…" sentence begins on p. 3 and ends on p. 4; cite "pp. 3–4", as the notes do), Botha-Brink 2016, Gastaldo 2020 and Viglietti 2021 (HTML).
- Licence: Gastaldo 2020 prints CC BY 4.0.
- Commons: the ROM 52420 skull (CC BY-SA 3.0, no species given), _L. curvatus_ (CC0, Smithsonian 3450105) and _L. georgi_ (CC BY-SA 4.0, from Nizhny Novgorod Oblast) are as stated.

**`lystrosaurus-embryo`: FIX.**

1. The nodule is 55 mm wide (see question 2). Replace the flagged quote with the size as "about 7.3 by 5.5 cm", citing p. 5 and Fig. 1.
2. The volume formula is on **p. 5**, not p. 4.
3. BP/1/9332's GPS is on p. 5.

- The rest checks:
  - Skull lengths "44.0 mm, 43.0 mm and 34.5 mm" (p. 2).
  - "This gives an Induan age for this fossil" (p. 4).
  - "the three smallest Lystrosaurus ever found" (p. 5).
  - "unfinished intermandibular symphysis" (p. 6).
  - The curl and in-ovo quotes (p. 8, 9).
- Crossref shows no correction for the nodule typo as of 2026-12-14.
- Commons "Lystrosaurus embryo.png": CC BY 4.0, Fig. 1. Panel a is the photo of NMQR 3636. Confirmed.

**`lystrosaurus-antarctic-torpor`: FIX.**

- PBDB 87414's collection name is **"Collinson Ridge (Fremouw Fm., 85 m above base)"**. "Cumulus Hills; Halfmoon Bluff; Sentinel Hill" are its aliases. The notes' "Cumulus Hills, west side of Shackleton Glacier" is not the PBDB name. Coordinates (−175.5, −85.216667) match. The link to these tusks is still unconfirmed.
- Stage: the specimens are tusks only, so mark it **unknown**, by the same rule as the limb-bone finds in area (a).
- Facts check: "six Antarctic and four South African Lystrosaurus tusks" (p. 5); the Fremouw quote (p. 2); CC BY 4.0 printed.

**Disputes in area (b).**

- The Araújo preprint quotes all check (Page 3/24 and 6/24; CC BY 4.0 printed).
- **New:** the published _Nature_ paper has an **Author Correction** (Nature 613: E2, 2023, https://doi.org/10.1038/s41586-023-05700-w). Anyone who later reads the Nature version must read the correction too.
- The card already says "preprint" (decisions.md).
- Rey 2017, Benoit 2016 and Whitney 2020 quotes check.

### Area (c)

**`thrinaxodon-burrow`: PASS.**

- Gaetano & Abdala Table 1 confirmed: BP/1/7199, 75 mm basal skull length, stapes 4.55 mm, "adult".
- Fernandez 2013 quotes check (p. 1–6).
- PBDB 34815 is named "New Castle of the Admiralty Estates farm, Field No. 3849…". Coordinates match.
- Commons:
  - "Thrinaxodon liorhinus BP 1 7199.jpg": CC BY-SA 2.5, a 3D render of BP/1/7199 in burrow cast BP/1/5558.
  - "…AMNH 5630.jpg" is a skull, CC BY-SA 3.0.
  - "…AMNH 9516 cast.jpg" is a cast.
  - "Iziko Thrinaxodon fossil.JPG": CC BY 3.0, no number.

**`brasilodon`: FIX (attribution of the stage).**

- The double-joint sentence ("The quadrate-articular joint is fully developed and functional, with a secondary and incipiently developed joint between dentary and squamosal in specimen UFRGS PV0760T", Bonaparte et al. 2005 p. 40) describes **UFRGS PV0760T, a _Brasilitherium_ specimen**. Bonaparte lists it under _Brasilitherium_ on p. 33.
- For _Brasilodon_ itself, Cabreira 2022 says only "Besides bearing contact between the posterior process of the dentary and the squamosal, no dentary condyle is present in Brasilodon" (Discussion).
- So stage 2 is **stated for Brasilitherium**. It carries over to the _Brasilodon_ card only if the card follows the synonymy (Cabreira 2022) and says so.
- Coordinates check: Soares 2011 p. 332 text layer "29◦ 330 2900 S; 53◦ 260 5500 W" decodes to 29°33'29" S, 53°26'55" W. The notes' reconstruction is right.
- The Cabreira synonymy sentence ("consider this species a synonym of Brasilitherium riograndensis") is verbatim and is ambiguous in context, as the notes flag.
- Commons:
  - "Brasilodon.jpg": CC BY-SA 4.0, from Martinelli et al. 2016; description only "Brasilodon skull", no number.
  - "Brasilodon femur.png" (UFRGS-PV-1043-T) is from Guignard et al. 2019 (CC BY 4.0), not opened in the notes.

**`riograndia`: PASS.**

- Quotes check (p. 329–350; PDF page + 328).
- The stage rests on "it seems". Mark it inferred, not stated.
- Commons "Riograndia guaibensis skulls.jpg": CC BY 4.0, Fonseca et al. 2024 (_Anat. Rec._ 308: 827–843, Crossref CC BY 4.0). It includes holotype MCN-PV 2264. Confirmed.
- "Brasilodon and Riograndia.PNG" is a reconstruction, CC BY 2.5.
- AABC 2011 prints no licence. SciELO is commonly CC BY-NC; check the journal page.

**`morganucodon`: FIX (wording).**

- The quote drops a word. The MS reads: "Morganucodon mandibular specimens were scanned using synchrotron radiation X-ray tomographic microscopy (SRXTM)" (MS l. 301–302).
- All other Gill quotes check by line number, including the specimen legend (MS l. 604–612).
- Stage 2 stated (MS l. 61–65).
- Commons "Morganucodon watsoni.JPG": CC BY-SA 3.0, NHM London, no number.
- Gill's MS Fig. 1 map is separately CC BY-SA 3.0 (Jhamez84), if it is ever linked.

**`kuehneotherium`: PASS.** Stage 2 stated, by the same "both taxa" sentence.

**`hadrocodium`: PASS.**

- Luo 2022 quotes check (p. 95–111; PDF page + 94). Holotype "IVPP 8275", 12 mm skull length.
- Commons:
  - "Hadrocodium wui lower jaw 1.png": CC BY 4.0, a CT render of IVPP 8275.
  - "Hadrocodium-000.jpg": CC BY 4.0, Lautenschlager 2017, a restored digital model.

**`liaoconodon`: PASS.** It stays (decisions.md: its stage rests on Mao 2021, read in full).

- The quotes check: "the eutriconodontan Liaoconodon"; "previously unpublished data" (Materials and methods, PDF p. 8); and the Fig. 3 caption (PDF p. 5).
- PBDB 129475 is confirmed (Aptian, 121.4–113.2 Ma). Label it as PBDB's.
- Commons "Liaoconodon hui Holotype IVPP.jpg": CC BY-SA 4.0, IVPP V16051, a museum display; not stated as a cast.

**`sinobaatar-pani`: PASS.**

- Locality "Dapingfang, Chaoyang City, Liaoning Province, China; Jiufotang Formation, Early Cretaceous (Aptian)" is confirmed (PDF p. 2).
- "The auditory bones include both pairs of the mallei and ectotympanic, one stapes and one incus" is verbatim. A figure caption interrupts the sentence in the PDF.
- Commons "Sinobaatar-Paleozoological Museum of China.jpg" is the _S. lingyuanensis_ holotype. Not usable, as noted.

**`arboroharamiya`: PASS.** It stays (stage from Meng 2014, read).

- Stage 5 is inferred: the paper says "suggests".
- PBDB 91265 is confirmed.
- Commons "Arboroharamiya.jpg": CC BY 4.0, Baoding Natural History Museum display. Not the Tianyu holotype; flag it.

**`teinolophos`: PASS.**

- Rich 2001 quotes and molar measurements check (p. 113–117).
- There is no DOI. The PDF prints no licence.
- PBDB 51961: Late Barremian. The Aptian/Barremian difference is correctly flagged.

**`juramaia`: DROP** (decisions.md). King & Beck quotes for the figure notes: see area (d), fix 1.

- Commons "Juramaia sinensis Holotype NNHM.jpg": CC BY-SA 4.0, BMNH PM1343B. Confirmed.

### Area (d) and cross-notes fixes

1. **King & Beck 2020 page numbers.** These quotes are on **p. 6**, not p. 7. notes-c finds 9 and 11 cite p. 7; notes-d cites p. 6, which is correct.
   - "euharamiyidans fall within or near the crown-clade, whereas Haramiyavia + Thomasia fall outside"
   - "this method failed to accurately identify Juramaia…"
   - "Juramaia has also been considered to be a stem therian…"
2. **King & Beck wording (notes-d 1.4).** The source reads "in a strongly supported clade with tritylodontids (posterior probability (PP) = 0.91)" (p. 3). The notes have "(PP = 0.91)".
3. **notes-d 2.1 and 3.3 rest on the superseded Hadrocodium reading.** "The Early Jurassic mammaliaform Hadrocodium is the earliest form in which both the postdentary trough and Meckel's groove … are completely lost" (Luo 2011, p. 363), and Luo's Hypothesis B (p. 369), assume the 2001 free-ear interpretation. Luo et al. 2022 withdrew it (p. 95: "Thus, Hadrocodium is similar to other mammaliaforms in retaining a mandibular middle ear, contrary to our earlier interpretation."). Show these only as the superseded view (decisions.md: Hadrocodium is stage 3). Drop the line "stage 5 for Hadrocodium is inferred".
4. **notes-d 3.5 and section 6 list Day 2015 and Viglietti 2021 as unreadable.** Area (b) read both as PMC HTML, and the quotes check in those files. Correct the "could not be read in full" sentence in 3.5. The protracted-extinction side is available: "a protracted (∼1 Ma) extinction … closer in time, but not coeval with, the more rapid marine event" (Viglietti 2021, Significance and abstract).
5. **Araújo 2022 correction.** Add the Author Correction (10.1038/s41586-023-05700-w) to the araujo2022 row.

All other notes-d quotes check, in the papers and on the pages given:

- Ford & Benson AM p. 2, 5, 7; Reisz & Fröbisch p. 1–3.
- Benoit 2021a p. 389, 392; Benoit 2021b p. 29; Kammerer & Masyutin p. 1, 5, 26.
- Huttenlocker p. 1–2; Ruta p. 1–2; Luo 2011 p. 357–373; Anthwal p. 1; Ramírez-Chaves p. 1; Urban p. 1.
- Lautenschlager p. 1910; Rey p. 1; Benoit 2016 p. 1, 5–7; Newham p. 1; Botha-Brink p. 1, 4; Gastaldo p. 1; Whitney p. 1.
- Maor preprint p. 2, 3, 10 (CC BY-NC 4.0 printed).
- Licences as listed in notes-d section 5 match the PDFs. Ruta 2013 is CC BY **3.0**, as stated.

## Pictures: Commons results not covered above

- No Commons file named in the notes is a different specimen without the notes saying so. No licence differs from the notes except:
  - Tetraceratops skull.jpg is CC BY-SA 4.0 (the notes gave none).
  - Mesenosaurus romeri skull.jpg is a drawing, not a photo.
- The CC BY-SA tags on Commons crops of CC BY papers (Melanedaphodon, Cotylorhynchus, Thrinaxodon BP/1/7199) are confirmed. Credit them as decisions.md says.
- "Iziko Diictodon Hibernating Pair.JPG" description is confirmed ("…only mature males grow tusks as a sexual signal"). The find is dropped.
