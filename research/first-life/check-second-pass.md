# First life (#1765): second check of the research notes

Independent second pass, 2026-12-14. I did not write the notes. I checked them against the papers in this folder, Crossref, PubMed, PBDB and the Commons API. No notes, `decisions.md` or repo files were edited.

## Summary

Verdicts use the `decisions.md` key. The colours are carbon chemistry, mats and mounds, microfossils, biomarkers and chemical signs of oxygen. The flags are **disputed** (read as non-biological) and **withdrawn**.

| Area | Find id                                             | Verdict                                                       | Colour / flags                                                                 |
| ---- | --------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| a    | `jack-hills-zircon-graphite`                        | PASS                                                          | carbon chemistry; no disputed ring (see details)                               |
| a    | `nuvvuagittuq-haematite-tubes`                      | FIX (page)                                                    | microfossils; **disputed**; age dispute                                        |
| a    | `nuvvuagittuq-pectinate-filaments`                  | PASS                                                          | microfossils; **disputed** only by extension (see details); age dispute        |
| a    | `nuvvuagittuq-age` (dispute, not a find)            | FIX (pages)                                                   | n/a                                                                            |
| a    | `isua-turbidite-graphite`                           | PASS                                                          | carbon chemistry; no ring                                                      |
| a    | `isua-stromatolites`                                | PASS (+ a better coordinate source)                           | mats and mounds; **disputed**                                                  |
| a    | `akilia-apatite-graphite` (with Isua BIF folded in) | FIX                                                           | carbon chemistry; **disputed**                                                 |
| a    | `isua-bif-apatite-graphite`                         | DROP as a separate entry (folded into Akilia by decisions.md) | n/a                                                                            |
| a    | `saglek-graphite`                                   | FIX (flag wording)                                            | carbon chemistry; **disputed** (mainly the age, see details)                   |
| b    | `strelley-pool-stromatolites`                       | FIX (pages)                                                   | mats and mounds; no ring; both sides on the card                               |
| b    | `apex-chert-microfossils`                           | FIX (citation)                                                | microfossils; **disputed**                                                     |
| b    | `strelley-pool-sandstone-cells`                     | FIX (page)                                                    | microfossils; no ring (critique says "must now be tested")                     |
| b    | `dresser-hot-spring-deposits`                       | PASS                                                          | mats and mounds                                                                |
| b    | `dresser-stromatolites-drill-core`                  | PASS                                                          | mats and mounds                                                                |
| b    | `dresser-microbial-mat-structures`                  | PASS                                                          | mats and mounds                                                                |
| b    | `josefsdal-chert-mat`                               | FIX (unread errata)                                           | mats and mounds                                                                |
| b    | `moodies-land-mats` (with tidal mats merged in)     | PASS                                                          | mats and mounds                                                                |
| b    | `moodies-tidal-mats`                                | DROP as a separate entry (merged by decisions.md)             | n/a                                                                            |
| b    | `hooggenoeg-pillow-lava-tubes`                      | FIX (colour, ages)                                            | **disputed**; the "microfossils" colour is not supported (see details)         |
| c    | `pongola-chobeni-stromatolites`                     | FIX (page labels only; OCR verified)                          | mats and mounds                                                                |
| c    | `pongola-nconga-oncoids`                            | PASS                                                          | mats and mounds                                                                |
| c    | `pongola-sinqeni-manganese`                         | PASS                                                          | chemical signs of oxygen; argued                                               |
| c    | `tumbiana-stromatolites`                            | PASS                                                          | mats and mounds                                                                |
| c    | `tumbiana-light-carbon-and-nitrogen`                | PASS (flag)                                                   | carbon chemistry, plus oxygen for the nitrogen; the oxygen side is second-hand |
| c    | `roy-hill-biomarkers`                               | FIX (wording)                                                 | biomarkers; **withdrawn** = refuted, not retracted                             |
| c    | `campbellrand-malmani-reefs`                        | PASS                                                          | mats and mounds                                                                |
| c    | `mount-mcrae-whiff`                                 | PASS (flag wording)                                           | chemical signs of oxygen; **disputed** = read as late mineralisation           |
| c    | `cyanobacteria-age` (context)                       | PASS                                                          | n/a                                                                            |
| c    | `great-oxidation` (context)                         | PASS                                                          | n/a                                                                            |
| d    | syntheses: Weiss 2016                               | FIX                                                           | quote the abstract only                                                        |
| d    | syntheses: everything else                          | PASS (one minor page fix)                                     | n/a                                                                            |

**Counts (a–c finds and context markers):** 16 PASS, 11 FIX, 2 DROP. Both DROPs are only the merges that `decisions.md` already rules. No find needs dropping for a factual reason.

## How it was checked

- **Quotes.** I extracted 639 quoted strings from the five files (summary-table rows excluded) and searched each one against the text of every paper. The search normalised ligatures, hyphenation, whitespace and punctuation but kept digits. It made page-by-page text with `pdftotext`, and used the PMC text files and HTML as saved.
  - 507 quotes matched exactly.
  - Every other quote was reviewed by hand. Most were split by line numbers in the accepted manuscripts, by column or figure interleaving, or by running headers. All of those are verbatim.
  - A second pass checked the sign of every negative number against the sources.
  - No quote has a dropped "not", a dropped hedge or a changed number, except the omissions noted below.
- **The two OCR sources** were checked against page images rendered at 150 dpi:
  - Mojzsis 1996: PDF pp.1–3.
  - Siahi 2017: PDF pp.3, 4, 60, 62, 63, 74, 84, 86 and 87.
- **Crossref.** I fetched all 78 DOIs, plus `updated-by` and `relation` and a "notices updating this DOI" query for Brocks 1999. Authors, years, journals, volumes and pages all match the notes except where listed below.
- **Commons.** I read all 17 named files' `extmetadata` through the API, using plain `curl -4` with no disguise.
- **PBDB.** I checked collections 175541, 192064, 227837, 227539, 120886 and 227613 and their occurrences through the data1.2 API.
- **Blocked.**
  - PMC's article page for Bell 2015 returned a reCAPTCHA page, so I stopped.
  - The Westall 2006 errata are PDF-only on royalsocietypublishing.org, which I did not try.
  - Everything else worked. The PMC page for Martin & Russell 2007 loaded normally.

---

## Area (a): details

### `jack-hills-zircon-graphite`: PASS

- **Abstract quotes and licence.** Confirmed against the PMC E-utilities record:
  - "a concordant, 4.10 ± 0.01-Ga zircon"
  - "From a population of over 10,000 …"
  - "crack-free host …"
  - "δ13C PDB of −24 ± 5‰ …"
  - "Freely available online through the PNAS open access option"
- **Body quotes** (Fig. 1 legend, Results, Discussion, introduction) are verbatim in the saved PMC copy (`scratchpad/bell.txt`). An independent re-fetch was blocked by reCAPTCHA, so these rest on that copy.
- **The caution in context:** "Although we cannot rule out an abiogenic source, the eventual acquisition of a large database of Hadean carbon isotope measurements will permit the plausibility of hypothetical abiogenic origins to be more closely scrutinized." The notes use it fairly.
- **Pearce 2018** (arXiv PDF p.24): the quotes are correct, and "evidence is not strong for the existence of life before 3.7 Ga" is in context.
- **Colour:** carbon chemistry. **No disputed ring.** No paper read here reads this grain as non-biological. Pearce says the low δ13C "could result from" abiotic routes, which is a caution, not a verdict. The card should say "argued", with both quotes.

### `nuvvuagittuq-haematite-tubes`: FIX (one page)

- **Correction:** "local outcrops in the southwestern margins of the belt" is on accepted-MS **p.3**, not p.2.
- **Checked correct:**
  - All the other Dodd quotes and their pages: p.1, p.2, p.3, p.4, p.5, p.7 and SI p.37.
  - All the McMahon 2019 quotes (p.1, p.5).
  - McMahon & Cosmidis p.2.
  - Whitehouse PDF p.4.
- **Published abstract** (PubMed 28252057): "at least 3,770 million and possibly 4,280 million years old". This confirms the notes' "use 4,280" ruling.
- **Whitehouse context:** "the IGB and NGB localities represent the most viable claims of early life, as they are constrained by well-documented field relationships with unambiguously dated lithologies". This supports the notes.
- **Colour:** microfossils, **disputed** (McMahon 2019's title: "may be iron-mineralized chemical gardens"), plus the age-dispute note.

### `nuvvuagittuq-pectinate-filaments`: PASS

- All quotes are verbatim, on Papineau pp.1, 2, 5 and 7. The "cannot completely exclude" sentence breaks across a page footer on p.7, but the words are exact.
- Licence: CC BY-NC 4.0, printed.
- **Flag on the disputed ring.** McMahon 2019 predates Papineau 2022 and was aimed at Dodd's tubes and filaments. No paper read here rebuts Papineau 2022 itself. If the ring is drawn, the card must say that the critique is of the same kind of structure in the same rock. Papineau's own hedge is quoted correctly.

### `nuvvuagittuq-age`: FIX (two pages)

- **Corrections:** two O'Neil 2008 quotes are on **p.1830**, not p.1829 (PDF p.4 carries the journal page "1830"):
  - "An alternate interpretation is that the 4.28-Gy-old isochron indeed dates the formation age of the faux-amphibolite, but this possibility is not supported by the 3.8-Gy-old 147Sm-143Nd age of this unit", **p.1830**.
  - "even if the faux-amphibolite has crystallization ages of 3.8 Gy, the steepness of the 142Nd/144Nd–Sm/Nd co-variation requires that they sample a LREE-enriched material that is at least 4.28 Gy old", **p.1830**.
- **Checked correct:** the abstract quotes (p.1828), Whitehouse PDF p.4 and Dodd SI p.37.

### `isua-turbidite-graphite`: PASS

- **Checked correct:**
  - Harding 2025: pp.1 and 6. CC BY 4.0, printed. Rosing is a co-author (Crossref).
  - Whitehouse PDF p.2.
  - Guo p.6.
  - Pearce PDF p.23.
- **Context:** Whitehouse's sentence continues: "…has not been challenged, Pb-isotopic evidence from the host rocks … which could be consistent with oxidative photosynthesis … remains equivocal". The cut does not change the meaning about biogenicity.
- **Colour:** carbon chemistry, no ring. The decision to call it "most accepted" is supported by that quote.

### `isua-stromatolites`: PASS

- **Checked correct:**
  - Nutman 2016: PDF pp.4, 6, 7, 9, 11 and 18.
  - Zawaski 2020: PDF pp.2, 3 and 14. The "highlights" quote is on p.2, the abstract quotes on p.3.
  - Nutman 2019: PDF pp.27 and 34.
  - Whitehouse PDF p.3 and McMahon & Cosmidis p.2.
- **PBDB confirmed:**
  - Collection 120886: 65.179169, −49.804169, "estimated from map". Its primary reference is Nutman et al. 2016.
  - The occurrence is "Pseudofossil indet.", reference 82836 (Zawaski 2020).
- **Better coordinate source.** Allwood et al. 2018 has an Author Correction (Nature 565:E1, doi 10.1038/s41586-018-0759-x). It reads: "The location is: 49° 48′ 15′′ W, 65° 10′ 45′′ N". That is 65.1792° N, 49.8042° W, the same point as PBDB, and it is printed by a paper on this very outcrop. Cite it beside PBDB. The paper itself was not read; only its correction notice was.
- **Colour:** mats and mounds, **disputed**.

### `akilia-apatite-graphite` (Isua BIF folded in): FIX

- **OCR verified against the page images:**
  - p.56 Fig. 1 legend: "(collected 150 km south of Isua, 63° 55′ 40″ N, 51° 41′ 30″ W; photograph by A. Nutman)". Exact. The decimal is 63.928° N, 51.692° W, about 1.3 km from the Commons specimen's 63.933, −51.667, which is consistent.
  - p.57: "3,860 ± 10 Myr (ref. 3), providing a possible minimum age". Exact.
  - p.57: apatite "typically 10–15 µm in diameter and 30–40 µm in length". Exact.
  - p.57: Akilia δ13C "from −21(±2)‰ to −49(±7)‰, with a weighted mean of −37(±3)‰". Exact.
  - p.57: Pilbara and Isua means "−26(±3)‰ and −30(±3)‰". Exact.
  - p.57 Fig. 2 legend: "field sample no. 3381, Isukasia" and ">3,700 Myr". Exact.
  - p.55: "possibly older than 3,850 Myr". Exact.
  - pp.55–56: "The carbon in the carbonaceous inclusions is isotopically light, indicative of biological activity; no known abiotic process can explain the data." Exact.
- **Fix 1: the dropped hedge.** The next sentence of the abstract is a hedge the card should carry with the claim: "Unless some unknown abiotic process exists which is able both to create such isotopically light carbon and then selectively incorporate it into apatite grains, our results provide evidence for the emergence of life on Earth by at least 3,800 Myr before present" (p.56).
- **Fix 2: an unrecorded correction.** Crossref shows a published correction: _Nature_ 386:738 (1997), doi 10.1038/386738b0. I read its text: "The model calculation presented in this Letter is corrected by Eiler et al. in Scientific Correspondence elsewhere in this issue". That refers to Eiler, Mojzsis & Arrhenius 1997, _Nature_ 386:665, which was not read. The notes do not mention it. The card should name it. Do not quote Mojzsis's model calculation, and say that the correspondence was unread.
- **Fix 3: a dropped hedge on the age.** The Whitehouse Sm-Nd age keeps its hedge: "3677 ± 36 Ma … which could represent either a protolith age or granulite-facies metamorphic disturbance". The "records a late Paleoproterozoic age" phrase is about the apatite, not the rock.
- **Checked correct:** Fedo & Whitehouse pp.1448, 1449 and 1450, and Whitehouse PDF p.4.
- **Colour:** carbon chemistry, **disputed**. The notes' "Key 5" should be recast as that.

### `saglek-graphite`: FIX (flag wording)

- **Checked correct:** Whitehouse PDF pp.1, 4, 6 and 9, and Guo pp.2, 3, 6 and 7. Guo is CC BY 4.0.
- **Fix: what the ring means here.** The dispute is mainly the **age**. Whitehouse: "In the Saglek claim neither the carbon isotopic data, nor the sedimentary character of the protolith to the host rocks, are in question." Guo's abiotic verdict covers Guo's own **marble** samples. Guo's BIF graphite comes from "syngenetic organic matter".
- So "read as non-biological" fits only part of the evidence. The card should say "age disputed; some graphite shown abiotic" rather than imply that Tashiro's graphite was shown abiotic.
- Notes line 329, "Key: 1 claimed / 5 for the marble", should become: carbon chemistry + disputed (age).

---

## Area (b): details

### `strelley-pool-stromatolites`: FIX (pages)

- **Corrections:** Allwood 2006 prints journal pages 714–718.
  - "The SPC is a sedimentary rock succession deposited unconformably over at least 3.43-Gyr-old volcanic/sedimentary rocks and overlain by 3.350–3.315-Gyr-old volcanic rocks" is on **p.714**, not p.715.
  - "about 10–20 m thick" is on **p.714**, not p.715.
- **Checked correct:** pp.714, 717 and 718 for the other quotes.
- **Checked correct:** Allwood 2009, Brasier 2006 (Fig. 3 caption "Conical and (b) pseudo-columnar 'stromatoloids' from the Strelley Pool Chert") and McMahon & Cosmidis p.4.
- **Brasier 2006 Table 1:** the row "SP chert current study 3430 … SOS SOS" supports notes-d's reading that Brasier marks Strelley chert forms as self-organising structures.
- **Betts in context:** "these data allow us to confidently use the Strelley Pool Biota as the oldest, undisputable, record of life". Betts means the Strelley Pool microfossils and stromatolites together.
- **PBDB 175541** ("Strelley Pool, near", −21.153734, 118.987663, formation "Towers", "estimated from map") is confirmed. Label it as decisions.md says.
- **Colour:** mats and mounds, no ring; both sides on the card.

### `apex-chert-microfossils`: FIX (citation)

- **Correction:** Schopf 2024 (_Life_ 14:1345) is **single-authored**, both in Crossref and on the PDF title page. Cite "Schopf JW (2024)", not "Schopf JW et al. (2024)".
- **Checked correct:**
  - Schopf 2018 abstract and results quotes.
  - Schopf 2024 p.18.
  - Brasier 2015.
  - Brasier 2006 Fig. 3 caption.
  - McMahon & Cosmidis pp.2 and 8.
- **Context:** Schopf 2018's "allocthonous" sentence ("allocthonous" is the paper's spelling) is a "seems more likely" hedge, quoted correctly.
- **PBDB 192064** is confirmed: Chinaman Creek, −21.18639, 119.711388, "~12 km west of the town of Marble Bar".
- **Colour:** microfossils, **disputed**.

### `strelley-pool-sandstone-cells`: FIX (page)

- **Correction:** the Wacey 2018 quote "Large ellipsoids (up to ∼80 μm in diameter) … must now be tested" begins on **p.551** and ends on p.552. Cite **pp.551–552**, not p.552. The same applies to the "up to ∼80 μm" size citation in line 72.
- **Checked correct:** Brasier 2015 (abstract and Strelley section) and McMahon & Cosmidis p.8.
- **Colour:** microfossils. **No ring:** Wacey says a volcanogenic origin "must now be tested", not that the cells are non-biological. Show this as "argued".

### `dresser-hot-spring-deposits`: PASS

- **Checked correct:** Djokic pp.1, 2, 4, 5 and 7. Djokic is CC BY 4.0, printed.
- **Also checked:** Noffke section 4, Wacey p.548, Baumgartner introduction, and McMahon & Cosmidis pp.4–5 (the quote crosses a page footer but is verbatim).
- **Minor:** Wacey 2018 cites the "Australian Stratigraphic **Names** Database", not "Units". Its "±" glyph does not extract.
- **Correction notice:** Djokic 2017 has a corrigendum (doi 10.1038/ncomms16149, confirmed in Crossref). Notes-d mention it; notes-b should too.
- **Colour:** mats and mounds.

### `dresser-stromatolites-drill-core`: PASS

- All quotes are verbatim.
- The printed "GPS coordinates 75°22′46′′N, 76°56′26′′E" is exact, so the typo flag stands.
- **PBDB 227837** is confirmed: −21.066999, 119.411003, "estimated from map". It is Awramik's 1977 locality A4, not the PDP2b drill site, so call it approximate.
- **Colour:** mats and mounds (with carbon chemistry support).

### `dresser-microbial-mat-structures`: PASS

- All quotes are verbatim.
- **Licence conflict confirmed:**
  - Crossref lists CC BY 4.0 (version of record, start date 2013-12-01).
  - PMC prints "Copyright 2013, Mary Ann Liebert, Inc."
  - Keep the paper link-only, as decisions.md rules.
- **Colour:** mats and mounds.

### `josefsdal-chert-mat`: FIX (two unread errata)

- All quotes are verbatim.
- Coordinates: 25°57.949′ S, 31°04.712′ E converts to −25.96582, 31.07853. Correct.
- **Fix: two published notices that the notes do not mention.** Crossref lists two notices for this paper:
  - _Phil. Trans. R. Soc. B_ 361:2261 (2006), doi 10.1098/rstb.2006.2500.
  - "Erratum to Implications of …", 366:464 (2011), doi 10.1098/rstb.2010.0375 (PMC3013479).
- **The "retraction" label is wrong.** Crossref's publisher metadata tags the 2006 notice as "retraction", but Retraction Watch (record 42621) classes it as a **correction**, and both notices are titled as errata. I could not read either: the text is PDF-only.
- **Action:** read both errata before publishing. They may change sample numbers, figures or values. Do not describe the paper as retracted.
- **Colour:** mats and mounds.

### `moodies-land-mats` (with the tidal mats merged in): PASS

- **Checked correct:**
  - Homann: every manuscript line number (39–40, 52–55, 81–84, 96–103, 128–132, 147–150, 170–172).
  - Heubeck: PDF pp.16, 18 and 25, and the coordinates "−25.793817° S, 31.083763° E". CC BY 4.0, printed.
- **Correction notice:** Homann 2018 has an Author Correction (doi 10.1038/s41561-018-0253-y). I read it: "author Magali Ader was wrongly linked to affiliation 3; it should have been affiliation 2". It is harmless, but list it.
- **Colour:** mats and mounds.

### `hooggenoeg-pillow-lava-tubes`: FIX (colour and ages)

- All quotes are verbatim: Grosch & McLoughlin abstract, results and discussion; Staudigel abstract and text; McMahon & Cosmidis p.11.
- **Fix 1: the ages of the tubes.** The two competing dates on the **tubes' titanite** are:
  - **3.342 ± 0.068 Ga**: Staudigel 2015, "U/Pb titanite ages for biotexture replacements in samples in the BGB yielded an age of 3.342 ± 0.068 Ba (24)".
  - **2.819 ± 0.200 Ga**: Grosch & McLoughlin 2014, "yields a U–Pb titanite age of 2.819 ± 0.2 Ga".
  - 3.47–3.46 Ga is the **eruption age of the lavas** (Staudigel: "They erupted at >2 km ocean depth between 3.47 and 3.46 Ga").
  - `decisions.md`'s "both ages (3.47 against 2.82 Ga)" compares a lava age with a titanite age. The card should give all three, labelled.
- **Fix 2: the colour.** The claim is a **trace fossil**: borings, the tunnels microbes are said to have left. It is not cell-like microfossils, and the notes themselves say "nearest 3". The quotes do not support colouring it "microfossils" without words to that effect.
  - Either colour it microfossils and have the card say "traces of microbes (borings), not cells",
  - or ask the user whether a trace needs its own treatment.
- **Disputed ring:** supported (Grosch & McLoughlin; McMahon & Cosmidis: "convincingly reinterpreted as abiotic mineral growths").

---

## Area (c): details

### `pongola-chobeni-stromatolites`: FIX (page labels only)

- **OCR check against the page images:** every Siahi quote is **verbatim**.
  - PDF p.3 (thesis abstract): "2 to 28 m in thickness", "microorganisms were responsible for microbialite formation …" and "NanoSIMS ion mapping and Raman spectroscopic imaging confirmed the biogenicity of carbonaceous matter".
  - PDF p.4: "may indicate mildly oxygenated conditions in line with the likely presence of photosynthetic microorganisms".
  - PDF p.60 (chapter abstract): "The c. 3.0 Ga old Chobeni Formation (Nsuze Group, Pongola Supergroup)" and "Microbialite textures are consistent with in-situ carbonate precipitation and to a lesser extent by trapping and binding of sediment".
  - PDF p.63: "Following deposition between c. 3.0 and 2.9 Ga ago (Hegner et al., 1984, 1994; Mukasa et al., 2013) … c. 2.99-2.87 Ga Usushwana Complex, by granite plutons as young as 2.72 Ga".
  - PDF p.74: "Carbonaceous matter is rare, but locally present in ooids, peloids, intraclasts, and some microbialite laminae".
  - PDF p.84: "Supratidal environments are characterized by stratiform stromatolites".
  - PDF p.86: "laterally linked, smallscale domal stromatolites"; "conical and columnar stromatolites are present as single and composite forms"; "Low-relief cones are 1-5 cm in width and 3-10 cm in height. Laterally-linked contiguously to closely-spaced conical stromatolites of 20-60 cm in width and up to 130 cm in height and positioned 4-25 cm apart are developed sporadically"; and the Fig. 11 caption, "Note carbonaceous matter surrounding detrital quartz (F and G), indicating trapping of quartz by microbial mat".
  - PDF p.87: "0.2-0.8 mm in thickness"; "The conical shape and crestal thickening of conical stromatolites (Fig. 13D) … can be explained with the presence of phototrophic microorganisms".
  - Map frame (PDF p.62, Fig. 1): 31°04′ E, 31°12′ E, 28°11′ S and 28°21′ S are printed. The notes' frame is right.
- **Fix: page labels.** The notes cite **PDF** pages, and they say so. The thesis's **printed** page numbers are PDF − 2 in chapter 3: PDF p.60 is printed p.58 and PDF p.86 is printed p.84. PDF pp.3–4 are printed pp.1–2. Any citation shown on the site should use the printed page, or say "PDF p."
- **Licence:** none printed in the thesis. Link only.
- **Colour:** mats and mounds.

### `pongola-nconga-oncoids`: PASS

- Smith 2020: all quotes verbatim (pp.1, 2, 4, 5). CC BY 4.0, printed.
- **Colour:** mats and mounds.

### `pongola-sinqeni-manganese`: PASS

- Planavsky pp.2–4: all quotes verbatim.
- Fischer pp.8, 11 and 12: all quotes verbatim. In context, Fischer's "These interpretations remain controversial" covers both Crowe/Planavsky and Rosing & Frei. The notes quote it fairly.
- **Colour:** chemical signs of oxygen; argued.

### `tumbiana-stromatolites`: PASS

- Flannery pp.6, 9, 10, 12 and 13, and Gérard p.1: all quotes verbatim.
- Gérard is CC BY, printed.
- **Colour:** mats and mounds.

### `tumbiana-light-carbon-and-nitrogen`: PASS (flag)

- All quotes are verbatim.
- Martin 2025's "very elevated C/N values up to 589 mol/mol" is about the **Tumbiana** samples, citing ref. 2 (Stüeken 2015), not Martin's Zimbabwe samples. The notes are right.
- **Flag:** the oxygen reading of the nitrogen (Thomazo 2011) is known here only through Martin's one-line summary. The card must say so.
- **Colour:** carbon chemistry, with the oxygen colour for the nitrogen's oxygen side, as decisions.md rules.

### `roy-hill-biomarkers`: FIX (wording)

- All quotes are verbatim:
  - Brocks pp.1033–1035.
  - Rasmussen pp.1–3. The WRL-1 coordinates are in Methods, PDF p.5: "22° 11.7′ S, 118° 12.6′ E".
  - French: abstract and text. AIDP-2 "(21°16'51"S, 120°50'2"E)" and AIDP-3 "(21°46'32''S, 117°34'11''E)" are exact.
  - Fischer p.9.
- **Fix: not a retraction.** Crossref shows **no retraction, correction or expression of concern** for Brocks 1999. It has no `update-to`, `updated-by` or `relation`, and a query for notices updating doi 10.1126/science.285.5430.1033 returns 0.
- The claim was **refuted by later papers that include three of its four authors**: Brocks on Rasmussen 2008; Brocks, Buick and Summons on French 2015. The notes' "The retraction, in two steps" and "their retraction" are wrong in that sense.
- The site's own `first-eukaryotes` milestone (origin/main) already says "rebutted, not retracted".
- **Suggested words:** "withdrawn by its own authors' later work (not formally retracted)".
- **Colour:** biomarkers, **withdrawn**.

### `campbellrand-malmani-reefs`: PASS

- Sumner & Grotzinger PDF pp.2, 15, 17 and 24, and Sumner & Beukes pp.2, 5 and 10: all quotes verbatim.
- Crossref lists **only Sumner** as author of the 2006 SAJG paper. The PDF title page names Nicolas J. Beukes, so the notes' "Sumner DY, Beukes NJ" is right and Crossref's metadata is incomplete.
- **PBDB 227539** is confirmed: −27.950001, 23.450001, "About 55 km south of Kuruman", "based on nearby landmark". It holds a microfossil, as the notes say.
- **Colour:** mats and mounds.

### `mount-mcrae-whiff`: PASS (flag wording)

- Slotznick 2022 pp.1–4 and 7, Anbar 2023 pp.1–2 and Slotznick 2023 pp.1–2: all quotes verbatim.
- Anbar's "implausible" sentence is interrupted by a figure caption in the extracted text, but the words are exact.
- All three papers are CC BY-NC 4.0, printed.
- **Flag:** here "disputed" means "read as late mineralisation, not a primary oxygen signal". It does not mean "non-biological". Word the card that way.
- **Colour:** chemical signs of oxygen.

### `cyanobacteria-age`, `great-oxidation` (context markers): PASS

- **Checked correct:**
  - Fischer pp.11–13.
  - Fournier pp.1, 4, 6 and 7. The "approximately 3 Ga" sentence crosses a page header, but the words are exact.
  - Warke p.1 (CC BY-NC-ND, printed).
  - Gumsley abstract.
  - Poulton pp.3, 8 and 14.
- **Confirmed:** doi 10.1073/pnas.1918953117 is Song et al. 2020 (a Permian–Triassic paper), as the notes warn.
- The `decisions.md` band, from ≤2,501.5 Ma (Warke) to ~2.22 Ga (Poulton), matches the quotes.

---

## Area (d), syntheses: details

### Weiss 2016: FIX (quote the abstract only)

- **What could be confirmed.** Crossref holds no abstract. PubMed (PMID 27562259) has the journal abstract. All 11 of its sentences appear **verbatim** in the local copy, so the copy is very likely the publisher's version.
- **What could not.** The three quotes the notes use are from the **body** (p.2 reverse gyrase; p.6 "Genome data depict LUCA …"; p.6 "arose there as well"). They are verbatim in the copy but **cannot be confirmed against journal metadata**. Under the `decisions.md` rule, do not quote them.
- **Use these confirmed abstract sentences instead:**
  - "Their functions, properties and prosthetic groups depict LUCA as anaerobic, CO2-fixing, H2-dependent with a Wood-Ljungdahl pathway, N2-fixing and thermophilic."
  - "LUCA inhabited a geochemically active environment rich in H2, CO2 and iron. The data support the theory of an autotrophic origin of life involving the Wood-Ljungdahl pathway in a hydrothermal setting."
- **New, unread:** PubMed lists a direct critique: Gogarten & Deamer 2016, "Is LUCA a thermophilic progenote?", _Nat. Microbiol._ 1:16229, doi 10.1038/nmicrobiol.2016.229. Weiss et al. replied in 1:16230. Deamer is the pools side of the vents–pools dispute, so name it as unread on the card.

### Martin & Russell 2007: PASS

- The PMC article page loaded with a plain `curl -4` and no challenge.
- All four quotes are verbatim: the Russell et al. 1994 passage, the Lost City sentences and "40–90°C" in §1 Introduction, and the ATPase sentence in the Abstract.

### Everything else in notes-d: PASS, one page fix

- **Correction:** the Djokic Corrigendum's "fluvial rather than marine" sentence is on PDF **p.9** of the local copy, not p.8.
- **Checked correct:**
  - Moody pp.1654, 1655, 1659 and 1660.
  - Betts manuscript pp.1, 2 and 4.
  - Damer pp.431, 432 and 435.
  - Boehnke & Harrison, by section.
  - Bottke & Norman pp.626 and 640.
  - Abramov & Mojzsis pp.419–421.
  - Zellner pp.261, 272 and 273.
  - McMahon & Cosmidis pp.2, 4 and 15.
  - Brasier 2006, by section.
  - French.
- **Licences** printed as stated: Moody CC BY, Zellner CC BY, Damer CC BY-NC, McMahon & Cosmidis CC BY, Weiss and Abramov "All rights reserved", Bottke "For personal use only".
- **Repo facts** (§6) are confirmed on `origin/main` (60f6f8a6):
  - `BOILINGS` 4200 and 4100, labelled "dates invented", in `src/features/formation/oceanBoiling.ts`.
  - `OLDEST_WATER_ZIRCON_MA` = 4404 in `src/deepTime/sketch.ts`.
  - The milestone ids are as listed.
  - The local `main` checkout (5d11dff8) is older and lacks these.

---

## Citations: Crossref summary

- **All 78 DOIs resolve.** Authors, years, journals, volumes and pages match the notes, with two exceptions:
  - Schopf 2024 is single-authored. The notes say "et al.", which is wrong.
  - Crossref drops Beukes from Sumner & Beukes 2006. The notes are right and Crossref is incomplete.
- **Corrections, retractions and errata found:**

| Paper        | Notice                                            | Content                                                                                      | In the notes?                        |
| ------------ | ------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------ |
| Mojzsis 1996 | Correction, Nature 386:738 (1997)                 | model calculation corrected by Eiler et al. 1997                                             | **No: add**                          |
| Allwood 2018 | Author Correction, Nature 565:E1                  | field location 65°10′45″N, 49°48′15″W                                                        | No: add as the coordinate source     |
| Homann 2018  | Author Correction, Nat. Geosci. 11:965            | an affiliation only                                                                          | No (harmless)                        |
| Djokic 2017  | Corrigendum, ncomms16149                          | adds a thesis citation                                                                       | notes-d yes, notes-b no              |
| Westall 2006 | Erratum, 361:2261 (2006); Erratum, 366:464 (2011) | **not read** (PDF only); a publisher tag says "retraction", Retraction Watch says correction | **No: read before use**              |
| Brocks 1999  | none                                              | no retraction or correction notice in Crossref                                               | notes call it a "retraction": reword |

---

## Pictures: Commons API check

| File                                                           | Licence (API)                             | What the description says                                     | Notes' use                                                                                 |
| -------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Jack Hills detrital zircons BSE micrographs.jpg                | Public domain (Cavosie, Valley; NAI 2014) | other Jack Hills zircons                                      | OK, flagged as a different specimen                                                        |
| Nuvvuagittuq belt rocks.jpg                                    | Public domain (NASA)                      | Porpoise Cove outcrop                                         | OK for the locality                                                                        |
| Porpoise Cove … Redpath Museum … DSC07889.jpg                  | CC0 (Daderot)                             | BIF, magnetite and quartz, museum exhibit                     | OK as the rock type, not the jasper                                                        |
| Graphitic BIF (meta-BIF) … (15056531391).jpg                   | CC BY 2.0 (James St. John), FMNH Li 9223  | graphitic BIF                                                 | OK as a different rock, context only                                                       |
| Estonian Museum … No 175780 (g308-1 1)                         | CC BY-SA 4.0 (Tõnis Saadre)               | fine-grained quartz-pyroxene rock, Akilia, 63.933°N −51.667°W | quote exact; same unit, not G91-26                                                         |
| Estonian Museum … No 175781 (g308-2 1)                         | CC BY-SA 4.0                              | coarse-grained quartz-pyroxene rock, Akilia                   | OK; three photos exist (g308-2 1, 2, a)                                                    |
| Saglek Fjord Labrador 2008.JPG                                 | Public domain (Paul Gierszewski)          | landscape                                                     | OK, landscape only                                                                         |
| Silicified stromatolite (Strelley Pool …) (15177778617).jpg    | CC BY 2.0                                 | slice, 10.5 cm                                                | OK; "same formation, other locality"                                                       |
| Stromatolite (Strelley Pool …) 1 (17346619166).jpg             | CC BY 2.0                                 | Cranbrook collection                                          | OK                                                                                         |
| Stromatolithe Paléoarchéen - MNHT.PAL.2009.10.1.jpg            | CC BY-SA 4.0 (Didier Descouens)           | locality "Strelley Pool Chert (SPC)…"                         | OK                                                                                         |
| Stromatolite, Proterozoic, Strelly Pool … DSC01359.JPG         | CC0                                       | Houston exhibit; title says "Proterozoic"                     | avoid, as the notes say                                                                    |
| Apex Chert microfossils, 14 different specimen.jpg             | CC BY 4.0 (J. William Schopf)             | Schopf 2024 _Life_, Fig. 20 (confirmed in the PDF)            | OK: the claimant's own specimens                                                           |
| Stromatolite (Dresser …; Normay Mine …) 1 (32857204117).jpg    | CC BY 2.0                                 | Cranbrook collection                                          | OK; "same formation, different specimen"                                                   |
| Chert and stromatolite-rich dolomite rock (Pelindaba Rock).jpg | CC BY-SA 4.0                              | "probably from the Malmani Formation (Paleoproterozoic)"      | not used (decisions.md)                                                                    |
| Siphonophycus transvaalensis … Gamohaan … .png                 | CC BY-SA 4.0 per Commons                  | from Schirrmeister et al. (Cambridge IJA)                     | out of scope (decisions.md); the uploader's BY-SA claim for a journal figure is unverified |
| Lost City (hydrothermal field)02.jpg                           | Public domain (NSF; UW/WHOI)              | description matches the notes' quote exactly                  | OK; PD rests on the Commons tag                                                            |
| Formation at Lost City Field.jpg                               | Public domain (NOAA)                      | description matches the notes' quote exactly                  | OK                                                                                         |

- **Do not reuse the Commons wording.** The St. John descriptions say stromatolites are "built up by mats of cyanobacteria" and call this "the oldest known definite fossil occurrence". Both are contested by the papers here.
- Every licence matches what the notes state.

## Items still unverified

- **Bell 2015 body quotes:** checked only against the note writer's saved PMC copy. The abstract and licence were confirmed independently.
- **Westall 2006 errata:** contents unread.
- **Eiler et al. 1997:** the correspondence that corrects Mojzsis's model calculation, unread.
- **Gogarten & Deamer 2016:** the critique of Weiss, unread.
- **Nutman 2016 repository licence:** "Copyright - All rights reserved" is a repository-page claim that I did not see.
