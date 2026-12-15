# Grasslands (#1781): independent second check of the research notes

Checked 2026-12-14. Each area was checked by an agent that had not written it: (a) by the writer of (d), (b) by the writer of (a), (c) by a fresh checker, (d) by the writer of (c). Every cited PDF in this folder was re-extracted from scratch (`pdftotext -layout` and `-raw`), image-only scans (Retallack 1997, Kingston 1994, the Jacobs 1999 page images) were read as page images, and every quoted string was searched after normalising ligatures, hyphens, dashes and whitespace, then read in context for page, hedges and attribution. Other sources: Crossref, the PBDB API, the Wikimedia Commons API, PANGAEA (DSDP/ODP site positions), the bioRxiv API, the Internet Archive and CONICET metadata APIs, all with `curl -4` and curl's default User-Agent. Rulings arising from this check are in `decisions.md` under "Second check".

**Verdicts:** PASS means every quote and fact checks. FIX means usable after the stated correction. DROP means not supportable.

## Summary

| area                         | notes file                         | finds/items                                                                 | PASS               | FIX                 | DROP |
| ---------------------------- | ---------------------------------- | --------------------------------------------------------------------------- | ------------------ | ------------------- | ---- |
| a, North America             | notes-a-north-america.md           | 8 finds                                                                     | 3                  | 5                   | 0    |
| b, South America and Africa  | notes-b-south-america-africa.md    | 8 finds                                                                     | 3                  | 5                   | 0    |
| c, Eurasia, India, Australia | notes-c-eurasia-india-australia.md | 9 finds (1 provisional) + 4 disputes                                        | 2 finds, 1 dispute | 7 finds, 3 disputes | 0    |
| d, origins and syntheses     | notes-d-origins-syntheses.md       | 5 origin items, 5 key rows, 6 timeline, 9 dispute items, 7 story paragraphs | 23                 | 9                   | 0    |

**No invented text.** Every quote in all four notes was found in its paper. One page was wrong (Schubert preprint: MS p. 10, not p. 12). The problems are lost hedges, restated earlier work shown as the paper's own result, a wrong stage name (Junggar 16.2 Ma is latest Burdigalian, not Langhian), a few counts (Retallack 1997 Table 1 ~120 rows; Brennan preprint 40 pages), and pictures that are not what they claim.

## Most important corrections (all areas)

1. **Lost hedges.** Cerling 2011's savannah sentence is conditional ("If either species of Ardipithecus … is validated …", p. 55). Kingston 1994: "These data, if representative of the original vegetation, suggest an increase in the proportion of C4 vegetation between 8.5 and 6.8 Ma" (p. 958). Frederickson 2022's "limited northward expansion" rests on _Teleoceras_ (rhino) mesowear and is followed by "However, the Optima LF is slightly younger than the Cambridge LF" (p. 232). Karp 2018's "We suggest"; House 2023's "supports the hypothesis that"; Brennan 2019 lines 432–435; Cerling 1997's "slightly more gradual" for Pakistan.
2. **Restated work shown as the paper's own.** Meade Basin's ~78% modern C4 is Fox et al. 2012a, restated by Fox 2015. Gallagher 2024's "for the first time in the Cenozoic" is Karatsolis et al. 2020. The Siwalik "aridity" causes are all literature summaries. Osborne's black-carbon figures, Bond's marine charcoal and Polissar's Niger Delta charred grass (Morley & Richards 1993) are second-hand; the early-fire point holds for West Africa only. The grass-pollen percentages in the key are Leopold et al. 1992 via Jacobs 1999.
3. **Disputes sharpened by the check.** Cañadón Vaca: Strömberg 2013 has first-hand phytolith data there too (Fig. 3 "Gran Barranca and Cañadon Vaca"), so the grassland dispute is first-hand on both sides at one locality. Pikermi: Meijers 2026 Table S3 reproduces Böhme's 15 carbonate values unchanged; the C3-range Pikermi value (~−8.0‰) is Quade et al. 1994, so the real data conflict is Böhme 2017 vs Quade 1994. Equijubus: Pittman et al. call the structure on _Equijubus_ itself a "cementum jacket".
4. **Ages.** Thomasson's 18 ± 3.6 Ma K/Ar age is real (recomputed ~18.6 Ma), not a table artefact, and conflicts with the Hemphillian fauna: do not show it. Hermans NE17/NE19 (23 and 24 Ma): one level of ~23–24 Ma, not a sequence. Lameta 65–67 Ma; Zhonggou 101–113 Ma. Junggar 16.2 Ma is late early Miocene (Burdigalian). Chinchilla's −14.5 / −10.3‰ are Suess-corrected (raw −13.3 / −9.1).
5. **Pictures.** Ellis County caliche photo: drop (Thomasson says that limestone is Quaternary). Equijubus Commons file is IVPP 12534; Wu 2018 prints no specimen number, so "same individual" is inferred. Chinchilla `Macropodids fossils.jpg` is tagged CC BY-SA 4.0 but its APP source is CC BY 4.0; only panels D, I, M, N, O are Rifle Range. New: Meijers supplement Fig. S1 e–f (Orta Tepe S, CC BY 4.0); `File:Hipparion gracile MNHN1.jpg` (CC0, a Pikermi skull, fauna not the phytolith find). The Gran Barranca _Rhynchippus_ photo is a different specimen, but "different locality" is not established.
6. **Copies of doubtful provenance (flagged, none deleted).** Bond 2008 (ETH library "For personal use only" download from a research group's folder, via Wayback), Cerling 1997 (WHOI course page), Herbert 2016 (publisher PDF on a University of Bern page; no author there). Mild: Edwards 2010 (Safari print, host unconfirmed). Confirmed fine: Dunn 2015 (UNLP Naturalis), Peppe 2023 (Calgary PRISM, with copyright owner's authorisation), Cerling 2011 (co-author Levin's lab), Uno 2016 and Polissar 2019 (Uno's site), Jacobs 1999 (Internet Archive, permission granted by rights holder), Brennan 2019 (Wayback capture of bioRxiv's own PDF, CC BY-NC-ND), Wu 2018 (publisher PDF, free on OUP). Gallaher 2022: the CONICET CC BY-NC-SA tag looks like a repository default; the printed © holds, link only.
7. **Coordinates filled by the checks.** DSDP/ODP (PANGAEA): 228 at 19.0860, 39.0033; 232 at 14.4822, 51.9145; 235 at 3.2343, 52.6940; 241 at −2.3707, 44.6795; 659 at 18.0772, −21.0262; 959 at 3.6276, −2.7355; 763A at −20.587, 112.2083. Gran Barranca PBDB col:141368 (−45.6747, −68.7092). Cañadón Vaca ~45°18′S, 68°07′W (read off Bellosi & Krause Fig. 1). Retallack 2004 Oregon longitudes printed "E" (no erratum): show as west.

## Process notes (for the record)

- No request in the research or the checks used a browser User-Agent, the project name or a personal detail. No bot check, captcha or paywall was worked around; blocked sources are listed as "Not readable".
- Area (a): one Python request to the Commons API without a User-Agent was refused (403) and redone with curl's default.
- Area (c) writer: a downloaded gzip (the Brennan preprint) was placed in `/tmp` for a moment before being moved to its scratch folder; nothing was executed.
- Area (b) writer downloaded a duplicate of `polissar-2019-…pdf` and deleted only its own duplicate. Writers deleted only their own failed downloads.
- Commons rate-limited (HTTP 429) or returned "too busy" during several picture searches; checks for Tianshui/Yaodian, Junggar/Halamagai and Cappadocia were done by category listings and may miss uncategorised files.

---

## Area (a), North America: notes-a-north-america.md

Checked 2026-12-14 by a checker that did not write area (a). Method:

- **PDFs.** Every cited PDF in `papers/grasslands/` was re-extracted from scratch (`pdftotext -layout` and `-raw`) into `scratchpad/grass-check-a/`. Every quoted string (about 120) was searched by script after normalising ligatures, soft hyphens, line-break hyphens, dashes, quotes and whitespace. Each hit was then read in context for its page (PDF page mapped to the printed page), hedges and attribution.
- **Retallack 1997** (image-only scan). I read the page images of pp. 380, 383, 384 and 385 myself.
- **Thomasson 1979.** I re-fetched the KGS HTML myself: index, 01_contents, 02_intro, 03_geol, 04_bios, 05_paleo, 06_syst and 08_plates, with `curl -4` and the default User-Agent.
- **Hermans 2026 Table S2.** I re-downloaded `NPH-252-2671-s001.xlsx` from the PMC OA bucket (PMC13778412.1) and parsed it.
- **Other sources.** DOIs via Crossref (`curl -4`). Coordinates via the PBDB API (`colls/list.json?coll_id=…`). Pictures via the Wikimedia Commons API (`imageinfo`/`extmetadata`).

### Summary

| finds/items                           | PASS               | FIX                     | DROP |
| ------------------------------------- | ------------------ | ----------------------- | ---- |
| 8 finds + disputes A/B + extra points | 3 (Finds 3, 7*, 8) | 5 (Finds 1, 2, 4, 5, 6) | 0    |

\*Find 7 passes on its quotes; it needs only a row-count correction and the key decision below.

**No invented text.** Every quote in the notes was found in its source, on the stated page or section. One section label and one page claim are slightly off (below). The problems are lost hedges, attribution of numbers to the paper when it is restating earlier work, a few labels, and one row count.

### Most important corrections

1. **Thomasson's K/Ar date is not scrambled. It is a real, discordant date.** In the HTML, Table 2 (Geology section) reads, for KA 74-155 at site 21: "18±3.6" m.y. Duplicate rows give 40Ar rad ".38" and ".28" ×10⁻⁵ scc/g, "% Ar Rad" "19.6" and "4.1", and "% K" "4.54" and "4.56". I recomputed K–Ar ages from those values: about 21.4 and 15.8 Ma, mean about 18.6 Ma. So the columns are coherent, and 18 ± 3.6 Ma is what the bulletin reports. Thomasson himself warns that "the fine grain size resulted in a rather high atmospheric argon correction relative to the radiogenic argon. For this reason no less than the 20% error was reported" (Geology, Volcanic Ash). The site-21 tuff lies in the same correlated group (sites 28, 29, 21) as the Hemphillian Bemis local fauna at site 29 ("Another group of sites almost equally well correlated is 28, 29, and 21"). The date therefore conflicts with the fauna. The writer was right not to use it. **Fix open question 2:** "not a table artefact; an imprecise K/Ar age (18 ± 3.6 Ma) that conflicts with the Hemphillian fauna; do not show it."
2. **Find 5 lost hedges.**
   - The "limited northward expansion" rests on mesowear of the **rhino _Teleoceras_**, not horses, and the authors add a caveat: "The decrease in abrasives supports a limited northward expansion of grasslands by 7 Ma. However, the Optima LF is slightly younger than the Cambridge LF, so a time-related difference cann[ot be ruled out]" (Frederickson et al. 2022, p. 232). Keep the "However" sentence.
   - The horse means are −5.49 to −6.85‰ (Table 3, p. 230). That means a **partly C4** diet. The headline "horses … ate C4 grass by ~6.6 Ma" should say "ate a substantial share of C4 grass".
   - The "sufficiently present" sentence leans on Passey et al. 2002 ("found 41% of Hemphillian horses tested from the High Plains of Texas had δ13C values above the −7‰ threshold …, meaning C4 grasses were sufficiently present", p. 231).
3. **Find 6 attribution.** "The modern percent C4 estimate for the Meade Basin is 78% ± 11%" is followed in the paper by "(Fox et al., 2012a)" (author p. 10). It is Fox 2012a's figure restated, not a new result: add the citation. "Percent C4 increased from approximately 28% at 4.5 Ma to 60% at 1.8 Ma" is the new result. It comes from the δ13C of the same nodules used for clumped isotopes, converted "using the linear mixing model described by Fox et al. (2012a)". The label "new clumped-isotope carbonates" is acceptable with that clarification.
4. **Retallack 2004 longitudes.** I confirm the PDF's text layer prints "N44.663814j E119.66659j", "(N44.692465j E119.638896j)" and "(N44.752470j E119.654222j)". The "j" is the extracted degree glyph, and "E" is printed. Crossref lists no update or erratum ("updated-by": none). PBDB col:170311 (44.70129, −119.623795) and Kimberly's position both show these are **west** longitudes. **Fix:** show −119.66659, −119.638896, −119.654222 with a note "printed as E in the paper". No erratum is known.
5. **Hermans 2026 NE17/NE19.** I confirm in Table S2 (my own download):
   - NE17: field no. "NE00-334", UWBM PB 13065, Monroe Creek Canyon, Harrison, "Late Oligocene", "Early late Arikareean", 21 meshes, ~Age **23**, 42.75, −103.93.
   - NE19: "NE00-323", 13063, same place and zone, 22 meshes, ~Age **24**.

   The other four rows match the notes exactly (NE1 35.1, NE5 33.9, NE22 21, NE41 17; coordinates and mesh counts as stated). Field and UWBM numbers do not establish stratigraphic order, and Strömberg 2005 is still unreadable (I confirmed that PMC1189350 is absent from the PMC OA bucket). **Ruling:** treat NE17 and NE19 as one ~23–24 Ma, early late Arikareean level. Do not plot them in sequence.

6. **Fox et al. 2015 page numbers.** The co-author copy prints its own pagination 1–22. Its footer on p. 1 reads "In: Earth-Life Transitions … The Paleontological Society Papers, Volume 21 … The Paleontological Society Short Course, October 31, 2015. Copyright © 2015 The Paleontological Society." Crossref gives 197–218, which is also 22 pages, so "author page + 196" is plausible. It cannot be confirmed without the Cambridge PDF (Cambridge refuses scripts). All author-page locations I checked are right: p. 3 (basin; 0–10%/~40%/~80%), p. 10 (28%→60%; 78%), p. 13 (n = 11; 15–86% vs 20–58%; Table 1 ages 4.32/4.28/3.88/3.31), p. 14 (N = 11 vs >100; "first and most likely explanation"), p. 17 (waxes; charcoal sites). **Fix:** cite as "Fox et al. 2015, author copy p. N (journal p. N+196, derived)". Never give the journal page alone.
7. **Retallack 1997 Table 1 size.** The table runs about 66 rows on p. 383 and about 54 on p. 384, so about 120, not "about 150". Its title, the Ellis rows and ref. 15 = "Thomasson (1979)" (table footnote, p. 384) are confirmed from the page images.

### Per find

**Find 1, `nebraska-phytoliths-bamboo-to-pooid` (Hermans et al. 2026): FIX (minor).**

- All 10 quotes are verbatim, on the stated pages:
  - p. 2679: bamboos, NE1 and the Pooideae majority (73%→94%), plus the 412-phytolith count and breakdown;
  - p. 2684: conclusion, climate, "(yet)" and "provisional";
  - p. 2683: Stipeae not replicated;
  - p. 2672: Burke slides.
- The Nebraska climate quote ("8°C in Nebraska, with both receiving roughly 40 cm") spans pp. 2683–2684, as stated.
- Table S2 matches (see correction 5). The Fig. 4 site-to-panel list (NE1 c2, d1–d3; NE5 e2, i2; NE17 a2, b5; NE19 a1, b2; NE22 h1) matches the caption.
- **Fix 1:** the "intro framing" quote (p. 2672) is Hermans et al. summarising earlier work ("(Thomasson, 1987; Thomasson et al., 1990; Strömberg, 2005, 2011; …)"). Present it as their summary of the literature, not as their own result.
- **Fix 2:** note that Fig. 4 also places single phytoliths in **Anomochlooideae** at NE17 (a2) and NE19 (a1). That is an odd result the notes omit; the caption calls one "assigned specifically to the monotypic tribe Anomochloeae". Worth a line as a sign of how far the classifier can be pushed.
- Licence CC BY ("open access … Creative Commons Attribution License", p. 2671; Crossref CC BY 4.0). Copy from PMC OA: legitimate. DOI checks (vol. 252, issue 6, pp. 2671–2688).

**Find 2, `john-day-bunch-to-sod-grassland` (Retallack 2004): FIX.**

- All quotes are verbatim:
  - p. 203: abstract (30 Ma; 19 Ma; root traces; Great Plains comparison);
  - p. 204: "not easily inferred from phytoliths" and "C4 grasses never spread into Oregon";
  - p. 207: JODA;
  - p. 224: Fig. 18;
  - p. 225: Fig. 19 (the Pallichnus string is two caption fragments joined with "…": acceptable);
  - p. 226: sod under short grassland;
  - p. 230: dry climate;
  - p. 231: coevolution and "unlikely that climatic drying".
- **Fix:** the west-longitude correction above. The bunch-grassland age carries Retallack's hedge "as old as".
- Licence: the PDF prints "© 2004 Elsevier B.V. All rights reserved." (extracted as "D 2004 …"). Copy from the author's UO blog: legitimate. DOI checks.
- Commons file `John Day River, Kimberly - DPLA - …jpg` confirmed: "John Day River east of Kimberly. Grant County.", Gary Halvorson, Oregon State Archives, CC BY 4.0, 26 June 2009. It is a site-area landscape, as flagged.
- Commons file `Agate Fossil Beds … (d316f176…).jpg` confirmed: "View of multiple bluffs on small hills …", NPS staff, public domain. It is a regional landscape, as flagged.

**Find 3, `great-plains-hypsodonty-grit-not-grass` (Jardine et al. 2012): PASS.**

- All quotes are verbatim:
  - p. 2: incidence data; 39.6–1.9 Ma; 23 NALMA divisions; ~22/~26 Ma; "~17 Ma … Merychippus";
  - p. 3: 416/813 and 489/726;
  - p. 5: ">7 Myr"/"4 Myr";
  - p. 6: grit and soil;
  - pp. 7–8: "despite a gradual increase … fully open savannas developed".
- Table 1 values checked (p. 3): Large mammals Ar1 (29)/He1 (18.15); Perissodactyla He1 (18.15)/Ba2 (13.7); Glires Ch2 (36.2)/Or (32.85).
- The ~22 Ma grassland date is Strömberg's, restated by Jardine. The notes say so.
- Licence: "© 2012 Elsevier B.V. All rights reserved." Copy on co-author M.J. Benton's lab site: acceptable. DOI checks.

**Find 4, `ellis-county-berriochloa-anthoecia` (Thomasson 1979): FIX (minor).**

- All quotes found verbatim in the KGS HTML:
  - abstract (index page): "32 sites in Ellis County, Kansas";
  - Introduction: "three-dimensional silifications";
  - Field Studies: "Detailed locations…", "Field collections were made during 1972-1977 at 47 sites…", "permanently stored…";
  - Geology: bed 4 at 9a; Fig. 5A "Mass accumulation…"; Hemphillian/Tallan; "In summary…";
  - Paleoecology and Paleoclimatology: "leave little doubt…", tortoises;
  - Origin of Treeless Grasslands: both quotes.
- Section labels: "Field collections…" sits under the heading "Field Studies" (within Materials and Methods), and "In summary…" under the "Remarks" sub-heading of the Geology section. Both are close enough.
- _Berriochloa pumila_: type locality "bed 2, at site 9a … sec. SW NW NW 3, T. 12 S., R. 20 W., Ellis Co."; holotype "Thomasson SEM No. BP137 … in Sternberg Memorial Museum (FHSM)"; Plate 2C "holotype … BP137, bed 2 at locality 1, site 9a". All confirmed.
- PBDB col:79633 confirmed: "Joseph R Thomasson Site 9a", 39.016666, −99.51667, Hemphillian, Ogallala, Ellis, Kansas.
- **Fix 1:** "These are stipoid (C3, pooid) grasses" should exclude _Panicum elegans_, which is in the list and is a panicoid. Say "mostly stipoid (C3 pooid) grasses, with one _Panicum_".
- **Fix 2:** add Thomasson's own hedge on correlation with the Nebraska sequence: "If the sediments in Ellis County can be assigned within the Ogallala framework, then they most likely represent Ash Hollow strata. There is considerable question, however, as to the applicability of the Valentine, Ash Hollow, Kimball sequence in a regional sense outside Nebraska" (Geology). This matters because Retallack 1997 labels Ellis rows "Ash Hollow" (6 Ma) and "Kimball" (5–5.5 Ma) (Table 1, p. 383, confirmed).
- **Fix 3:** the K/Ar point (correction 1).
- No licence is printed ("Placed on web May 1, 2009; originally published September 1979"; "This is, in general, the original text as published"): link only. KGS is the publisher: legitimate.
- Commons `Ogallala, Algal Limestone bed, sample, Ellis County, Kansas 20200614 154704.jpg` confirmed: IveGoneAway, CC BY-SA 4.0, "The material is caliche …". The flag should be stronger: Thomasson says the "algal" limestone "is now considered by most workers to be an edaphic structure formed as a result of climatic events of the Quaternary" (Geology). So it is not even Miocene. Do not use it.

**Find 5, `optima-horses-eat-c4` (Frederickson et al. 2022): FIX.**

- All quotes verbatim:
  - p. 221: "from a single site collected by the Oklahoma Museum of Natural History";
  - p. 222: "Messinian, late Hemphillian North American Land Mammal Age", Coffee Ranch 6.62 Ma, Fraser & Theodor, ≤25% C4, eolian sand;
  - p. 225: 36.6° N/~950 m and "filled in and unrecognizable";
  - p. 228: 6.6 Ma;
  - p. 231: −8‰ boundary, "sufficiently present", DFA 100%;
  - p. 232: northward expansion;
  - p. 234: "diverse ecosystem … closed forests", "agnostic…", Nebraska lower δ13C;
  - p. 235: "fundamentally pervaded".
- Table 3 (p. 230): all horse and _Mammut_ values match. The artiodactyl range is −9.45 to −9.95‰ (_Platygonus_ −9.95; _Megatylopus_ −9.79; _Pediomeryx_ −9.81; _Texoceros_ −9.45). The notes' "artiodactyls and the mastodon range −8.84 to −9.95‰" is right as written.
- **Fixes:** correction 2 (Teleoceras basis and the "However" caveat; "partly C4"; Passey attribution).
- PBDB col:18304 confirmed: "Optima", 36.700001, −101.400002, Hemphillian, Ogallala, Texas County, Oklahoma.
- Licence CC BY 4.0, printed on p. 221 ("…creativecommons.org/licenses/by/4.0/"). DOI checks; Crossref gives no pages, and the PDF prints 221–238.

**Find 6, `meade-basin-c4-soils-and-waxes` (Fox et al. 2015): FIX.**

- All quotes verbatim at the stated author pages (correction 6).
- **Fixes:** correction 3 (the 78% is Fox 2012a's), and correction 6 (page style). The waxes quote is preceded by context the notes should keep: "there was no observable temporal trend in the n-alkanoic acids that indicated an expansion of C4 vegetation as recorded in the paleosol carbonates" (author p. 17). That is a disagreement between proxies the notes understate.
- PBDB col:19936, 19932 and 19927 confirmed, all at 37.200001, −100.300003 (Meade, Kansas): a rounded shared point, as flagged.
- Copy on co-author K.T. Uno's site: acceptable. "Copyright © 2015 The Paleontological Society." DOI checks (vol. 21, pp. 197–218).

**Find 7, `great-plains-mollic-paleosols-6-7-ma` (Retallack 1997): PASS with fixes to size and key.**

- I read the page images of pp. 380, 383, 384 and 385. All quotes are verbatim:
  - p. 380: abstract, three stages and "5–7 Ma … tall C4 grasslands";
  - p. 383: Table 1 title;
  - p. 384: "These observations of fossil mollic epipedons…" and "Rangelands lacking sod-forming grasses may be as ancient as Oligocene in South Dakota"; the sentence continues "(Retallack, 1983), and Eocene in Argentina";
  - p. 385: Fig. 3 caption, "no single origin…" and Fig. 4C "from Wang and others, 1994".
- The PLSS examples are in the table: Morrill "SW NW S21 T19N R47W"; Ellis "NE NE S4 T12S R20W … Ash Hollow 6 mollic 79"; Meade "NW NE S21 T33S R28W".
- **Fix:** about 120 rows (correction 7).
- Copyright "Copyright © 1997, SEPM (Society for Sedimentary Geology)" (p. 380) confirmed. Copy from the author's site. DOI checks (vol. 12, issue 4, pp. 380–390).
- Worth adding from p. 380, Retallack's own case for paleosols as a separate line of evidence: "Fortunately, there is also evidence of ancient grasslands from the nature of fossil soils. Paleosols can be considered trace fossils of terrestrial ecosystems". And on isotopes: "those grasses using the C3 photosynthetic pathway cannot be distinguished from woody C3 plants using the isotopic approach".

**Find 8, `bison-mammoth-c4-since-lgm` (Cotton et al. 2016): PASS.**

- All quotes verbatim:
  - p. 1: LGM to present; "From the LGM to the present, C4 grass abundances substantially increased…"; tissues; "growing season precipitation rather than atmospheric CO2";
  - p. 2: 632/115; 281/256/95;
  - p. 4: "may be underestimating…";
  - p. 5: 30–50%; "across South Dakota (~44°N)"; "higher abundances of C4 grasses in the northern Great Plains".
- Licence "Creative Commons Attribution NonCommercial License 4.0 (CC BY-NC)" (p. 1) confirmed. PMC copy. DOI checks.

**Disputes A and B: PASS** (the quotes are the ones checked above). Carry fixes 2–4 into dispute B wherever Frederickson and Fox are quoted.

### Extra points asked for

- **Paleosols as an evidence kind.** My view: **add a sixth key, "fossil soils (soil structure)"**, distinct from "isotopes (soil carbonates)". Do not file these finds under plant macrofossils.
  - The inference rests on soil structure (mollic epipedon, crumb vs blocky peds), depth to the calcic horizon and trace fossils. These are not plant remains: root traces are trace fossils.
  - Retallack frames it as its own line of evidence (p. 380, quoted above).
  - If the story keeps both Retallack finds (2 and 7), a separate colour is honest.
  - If the build cannot take a sixth key, move Finds 2 and 7 into the dispute-A text rather than mislabel them.
  - Either way, mark them **argued**. Retallack's dates for grasslands (bunch grassland 33–30 Ma, sod 19 Ma) are earlier than the phytolith reading (~22 Ma), and Retallack himself favours grass–grazer coevolution (2004, p. 231), against Jardine's grit (2012, p. 6).
- **Crepet & Feldman 1991 (Tennessee grass).** It fits area (a) geographically: Tennessee, the oldest grass macrofossil in North America. It is **not readable** (Wiley/BSA and JSTOR only; I found no legitimate copy). It stays held.
  - From area (d)'s reading, the secondary sources **disagree** on formation and age. Jacobs, Kingston & Jacobs 1999 (_Ann. Missouri Bot. Gard._ 86, pp. 593, 599) say "early Eocene Claiborne Formation of Tennessee". Gallaher et al. 2022 (_J. Syst. Evol._ 60, pp. 529–530) say "55−60 Ma grass spikelet from the Wilcox formation in Tennessee".
  - Christin et al. 2014 calibrate it at 55 Ma (Table 1, p. 157).
  - If area (a) wants it, use it as a held/argued pin only after reading the original.

### Process notes (slips)

- **Copy legitimacy:** all fine (PMC OA, publisher OA, author's and co-authors' sites, the publisher KGS). No doubtful paywalled copies.
- **Crossref:** all eight DOIs resolve with the stated authors, years, volumes and pages. No updates or retractions.
- **Commons:** all three files are as described. The Ellis caliche sample should be dropped (see Find 4).
- **Writer's slips:**
  - Fox 2015 journal pages are given as derived; that is honest, but they should be paired with the author page everywhere.
  - "About 150 rows" was an uncounted estimate.
  - The 78% figure was attributed to Fox 2015 rather than to Fox 2012a.
  - One rhino-based inference was shown as a horse/grassland result without its caveat.
  - Fox et al. 2018 (`fox-2018-fevo-c4-grassland-model-data.pdf`, CC BY 4.0) was downloaded but not used. Area (d) has not used it either; it could serve the global C4 synthesis later.

---

## Area (b), South America and Africa: second check of `notes-b-south-america-africa.md`

Checked 2026-12-14 by a checker that did not write area (b). All ten cited PDFs were re-extracted (`pdftotext -layout` and `-raw`) into my own scratch folder (`scratchpad/check-b/`). Every quoted string was then searched twice:

- word-by-word with fuzzy matching;
- space-insensitively, because the raw text layer runs words together.

Both searches normalised ligatures, hyphens, the Nature Communications "~"→"B", ">"→"4" and "<"→"o" glyphs, superscript citation numbers, and δ/‰ symbols. Each hit's PDF page was mapped to the printed page:

- Strömberg 2013 and Palazzesi 2012: PDF page = article page.
- Dunn 2015: PDF p. 1 = p. 258.
- Bellosi & Krause 2014: PDF p. 1 = p. 29.
- Polissar 2019: PDF p. 1 = p. 657.
- Cerling 2011: PDF p. 1 = p. 51.
- Peppe 2023 manuscript (MS) and Uno 2016 Early Edition (EE): MS/EE page = PDF page.
- Wilson 2026: PDF page.

Kingston 1994 has no text layer; I read all five page images (pp. 955–959) and checked its quotes by eye.

Other checks:

- DOIs: re-checked on Crossref.
- PBDB collections: re-fetched by id.
- Commons pictures: re-read through the Commons API.
- DSDP/ODP site coordinates: taken from PANGAEA campaign event lists. deepseadrilling.org would not complete a TLS connection from here.

**Verdicts:** PASS means every quote and fact checks. FIX means usable after the stated correction. DROP means not supportable.

### Summary

| notes file                      | items               | PASS              | FIX                                                   | DROP |
| ------------------------------- | ------------------- | ----------------- | ----------------------------------------------------- | ---- |
| notes-b-south-america-africa.md | 8 finds + PDF table | 3 (Finds 3, 4, 7) | 5 (Finds 1, 2, 5, 6, 8) + table (provenance, 3 lines) | 0    |

**No invented text.** All 140-odd quote fragments were found in the paper the notes name, on the page the notes give. The only exceptions are the two Kingston wording slips and the Cerling hedge below. The Kingston transcriptions from page images are accurate except one dropped word.

### Most important corrections

1. **Cerling 2011, lost hedge (Find 8).** The savannah sentence is conditional in the paper. It reads: "If either species of Ardipithecus (Ar. ramidus or Ar. kadabba) is validated as the ''long-sought potential root species for the Hominidae'' then the soil carbonate data now make it clear that both species were surrounded by more open environments than Australopithecus" (p. 55).
   - The notes quote it unconditionally, with an inserted "[of Ardipithecus]".
   - Restore the "If … is validated …" clause.
   - The paper's framing sentence just before it is also hedged: "Our observations of the environment of some of the earliest hominins do not contradict the longstanding hypothesis that savannahs in Africa may have had a role" (p. 55).
2. **Cañadón Vaca is in Strömberg's own data too (Find 2).** The dispute is first-hand on both sides at the same locality.
   - The notes treat Strömberg's coverage as "nearby Vacan-aged deposits" only (p. 6).
   - Strömberg 2013 states the result there: "Grass short-cell phytoliths occur only sparsely in middle Eocene samples from near the base of the Sarmiento Formation (~42 Myr ago) and in nearby Vacan-aged deposits (~43 Myr ago; Fig. 1), indicating that grasses formed a minor part of vegetation at this time" (p. 2; "~" printed "B").
   - The Fig. 3 caption reads "Eocene–Miocene phytolith records from Gran Barranca and Cañadon Vaca" (p. 3).
   - Add this as the direct counter-quote in Find 2. The Zucol 2010 numbers remain second-hand via Bellosi & Krause, who credit them correctly: "(Zucol et al., 2010)" at p. 41.
3. **Kingston 1994 (Find 6).**
   - One quote drops a word. The paper reads "yielded δ13C values greater than **that of** any modern whole plant tissue (<−10 per mil), suggesting diagenetic 13C enrichment" (Fig. 3 caption, p. 958).
   - The "no shift" summary needs Kingston's own hedge beside it: "These data, if representative of the original vegetation, suggest an increase in the proportion of C4 vegetation between 8.5 and 6.8 Ma" (p. 958, from soil organic δ13C). Without it, "never dominant / no shift" slightly overstates the paper.
4. **Coordinates now available.** These fill open question 1.
   - **DSDP/ODP sites** (PANGAEA campaign events Leg23/24/25/108/159; lat, long):
     - 23-228: 19.0860, 39.0033 (Red Sea)
     - 24-232: 14.4822, 51.9145 (Gulf of Aden)
     - 24-235: 3.2343, 52.6940 (Somali Basin)
     - 25-241: −2.3707, 44.6795 (Somali Basin)
     - 108-659: 18.0772, −21.0262 (NW Africa)
     - 159-959: 3.6276, −2.7355 (equatorial W Africa)
     - These agree with Uno's printed "19.1°N to 2.4°S" (EE p. 2 of 9).
   - **Patagonian pollen sections.** PBDB collections with matching names exist. They are **name matches, not confirmed as Palazzesi's sampled sections**, since Palazzesi Suppl. Fig. S1 is unread.
     - Punta Nava: col:142150 "1N - Perfil Punta Nava", −47.0783, −66.3936, Monte León Fm.
     - Cerro Antena: col:241015 "Cerro Antena, near Comodoro Ricadavia", −45.8519, −67.5031, Chenque Fm., Burdigalian.
     - Cañadón Baumann: col:136170 "Cabeceras del Cañadón Baumann", −45.7319, −67.5142, Chenque Fm.
     - Punta Pirámide: if Palazzesi's site is Puerto Pirámides (Península Valdés), col:211703, −42.5721, −64.2837, Puerto Madryn Fm.
     - Punta Delgada (Península Valdés): col:205959 "Coastal cliffs between Punta Delgada and Pico Lobo", −42.7736, −63.6556, Puerto Madryn Fm.
     - Avoid col:169464–169466 (Viteau, Baumann, Antena "Hill" records): they share one point at ~−45.30, −69.03, inland and inconsistent with coastal Comodoro sections.
     - No PBDB match for Cerro Chenque, Playa Las Cuevas or Restinga Norte.
   - **Gran Barranca.** col:141368 "Gran Barranca - southern cliff of lake Colhué Huapí", −45.6747, −68.7092 (Colhuehuapian) is more precise than the rounded col:13779 (−45.6667, −68.6667) cited. Both are valid.
   - **Cañadón Vaca.** The star on Bellosi & Krause Fig. 1 (p. 30) reads at about 45°18′ S, 68°07′ W (my reading of the map grid). PBDB col:44956 (−45.333, −68.0) lies within ~10 km of it.
5. **Provenance.** All copies look legitimate. Three should have their source recorded:
   - **Dunn 2015:** confirmed. It is the UNLP Naturalis institutional repository (api.naturalis.fcnym.unlp.edu.ar bitstream; the record lists co-author Carlini).
   - **Peppe 2023 accepted manuscript:** confirmed. It is the University of Calgary PRISM (ucalgary.scholaris.ca item 022de545-…). The repository's dc.rights reads "made available with authorization from the copyright owner"; the dc.date.issued is 2023-04-13. Add that rights line to the table.
   - **Cerling 2011:** confirmed as the co-author's lab. The file URL is `sites.lsa.umich.edu/levin-lab/wp-content/uploads/sites/430/2016/08/Cerling_2011_nature10306.pdf`, which is N.E. Levin's lab. Replace "provenance to confirm" with this.
   - **Kingston 1994:** plausible but not fully confirmed. John Kingston's own publications page at sites.lsa.umich.edu/jkingst/publications/ exists (found by search). The page returned a Cloudflare challenge to curl, so I could not see the PDF link itself. Record the exact download URL.
   - **Uno 2016:** from first author K.T. Uno's site (kevinuno.com). Fine.
   - **Polissar 2019:** publisher PDF of a subscription paper. The notes don't say where it came from; another helper downloaded it. Co-author copies exist: a Squarespace file "Polissar+et+al%2C+2019+…pdf", likely the Uno Lab site, and eScholarship item 1pd1b49w. Record the source.
   - **Strömberg 2013 and Palazzesi 2012** (Nature Communications, "© Macmillan … All rights reserved", not in PMC): source not recorded. "Free to read at nature.com" suggests the publisher's free-to-read copy; record where each was downloaded from.

### Per-find verdicts

**PDF table: FIX (minor).**

- Licences match each PDF as printed. Kingston pp. 955–959 show none; I viewed p. 959 too, which is the notes and the next article.
- All DOIs resolve on Crossref with matching titles, volumes and pages. Two Crossref quirks to note:
  - Crossref lists Kingston's authors as Kingston, Hill, Marino. The printed byline is "John D. Kingston, Bruno D. Marino, Andrew Hill", so keep the printed order.
  - Crossref gives Bellosi & Krause under its Spanish title. The notes already say this.
- Wilson 2026 is CC BY 4.0 (PDF p. 21; Crossref agrees; "© The Author(s) 2026" on p. 1). Its pages carry no printed numbers, only "Palaeobio Palaeoenv", so "PDF p." is right.
- Provenance lines: see correction 5.

**Find 1, `gran-barranca-phytoliths`: FIX (picture wording; optional better PBDB point).**

- Quotes: all quotes and pages check (Strömberg 2013 pp. 1–6; Dunn 2015 pp. 258–261).
- Sample sizes check: 53 + 5 assemblages, ~140 processed, 58 analysed, 438 collected, 57 counted; Dunn's 45 modern sites and 46 fossil assemblages spanning 49–11 Ma.
- Pictures:
  - `File:Lago colhue huapi.JPG`: Gonce, CC BY-SA 3.0, "Desde la ruta 26 la inmensidad del lago Colhue Huapi". Correct as "site-adjacent".
  - `File:Rhynchippus equinus - upper palate and dentition - Sarmiento Formation, Argentina.jpg`: artist "Martínez et al. 2016", CC BY-SA 4.0. Its description is "from the Sarmiento Formation, Golfo San Jorge Basin". **Gran Barranca itself lies in the Golfo San Jorge Basin**, so "different locality" is not established by the description. The credited paper is on "the Late Oligocene Patagonian Notohippid Rhynchippus equinus", so the specimen is late Oligocene (Deseadan).
  - Replace the flag with: "different specimen, late Oligocene; exact locality not stated on Commons".
- PBDB: optionally use col:141368 (see correction 4).

**Find 2, `canadon-vaca-eocene-savanna`: FIX (add Strömberg's first-hand Vaca result).**

- All Bellosi & Krause quotes check (pp. 29, 30, 31, 41, 43). Attribution of the phytolith data to Zucol et al. 2010 is correct, and "five 'type profiles'" is on p. 31.
- Notes' rendering versus the printed abstract:
  - "Central Patagonia (46°S, Argentina)": printed as "Central Patagonia (46oS, Argentina)" (the degree sign is a superscript o; p. 29). Fine.
  - The map frame (Fig. 1, p. 30) does run ~45°15′–45°40′ S, 68°00′–68°30′ W.
- Add the counter-quote from correction 2.
- The Zucol 2018 title in "Not readable" checks on Crossref: "Emergence of Grassy Habitats during the Greenhouse–Icehouse Systems Transition in the Middle Eocene of Southern South America", _Ameghiniana_ 55(4): 451ff. Wilson et al.'s reference list (PDF p. 27) cites it differently ("Onset of grassy habitats … central Patagonia … 55: 451–482"). Keep the Crossref title.

**Find 3, `tinguiririca-mesowear`: PASS.**

- Every quote checks on the PDF pages given (pp. 1, 2, 3, 7, 15, 17, 18, 20). That includes "a finding contradicting previous work (e.g. Wyss et al. 1994; Flynn et al. 2003)" on PDF p. 20.
- "taken from a surface scan produced by Polycam" is on PDF p. 7, so Fig. 2 is correctly flagged as a 3D-scan render.
- PBDB col:38072: −34.9833, −70.4333, Abanico Fm., Early Oligocene. Matches.
- Commons `File:PAISAJE TERMAS DEL FLACO.JPG`: Vivi1974, CC BY-SA 3.0, "VISTA DESDE LA HOSTERIA". Matches.

**Find 4, `patagonia-coastal-pollen`: PASS (coordinates now partly fillable, see correction 4).**

- All quotes and pages check: pp. 2, 3, 4, 5. Section list, sample counts (405 / 165 / 70 / 10; 250–300 per slide) and the 80-sample matrix check.
- "Fig. 4 is a landscape reconstruction" is correct; it does not count as a picture.

**Find 5, `moroto-early-miocene-c4`: FIX (minor, provenance line only).**

- All manuscript quotes check on MS pp. 3, 5, 6, 7, 8, 9, 10, 29, 30, 31, including the Rusinga, Bukwa, Napak and Kalodirr ages.
- The ⪆30% working definition is on MS p. 3.
- PBDB:
  - col:21722 "Moroto II": 2.5333, 34.75, MN 2, 22.4–20 Ma.
  - col:21725 "Rusinga Island": −0.4, 34.1167, Burdigalian.
  - Both match. Note that PBDB's 22.4–20 Ma bracket for Moroto II sits a little older than "a 21 Ma site".
- Commons `File:Rusinga Island - Lake Victoria - Kenya.jpg`: Küchenkraut, CC BY-SA 3.0. The full description is "Rusinga Island, Lake Victoria, Kenya - Panorama picture taken from the south-eastern direction." Correct as "the island, not a sampled section".
- Add the PRISM rights line (correction 5).

**Find 6, `tugen-hills-mosaic`: FIX (one word, one hedge).**

- Read from page images: p. 955 abstract quotes; p. 956 locality sentence; p. 957 (95 paleosol sites, "1 to 8 km", "14 sites along a roughly 20-km transect", the mosaic and "no abrupt shifts" sentences, the Pakistan 7.4 Ma sentence); p. 958 (15.3 Ma "oldest evidence for C4 flora", the closing "heterogeneous mosaic" sentence, the Fig. 3 caption "(15.3 to 15.2 Ma)"). All verbatim except the "that of" slip; add the 8.5–6.8 Ma hedge (correction 3).
- Fig. 1A (p. 956) is a map with a 35°–37° E, 0°–4° N grid and the Tugen Hills block at about 0.5–1.2° N, 35.7–35.9° E. That is consistent with the PBDB points cited.
- PBDB:
  - col:22290: 0.9, 35.85, Ngorora A, Serravallian.
  - col:22274: 0.5, 35.6667, Lukeino, Messinian.
  - col:22303: 0.8417, 35.8167, Langhian–Serravallian; PBDB gives formation "Tiim". The name "East Turkana - Muruyur beds" is PBDB's, and the notes flag it correctly.
- Uno 2016's critique quote (MU 453) checks on EE p. 4 of 9.
- Commons:
  - `File:Orrorin localities.jpg`: Chartep, CC BY-SA 3.0, "Orrorin, paleoanthropological localities, Tugen Hills, Kenya". The Commons text does not name the Lukeino Formation. That attribution is the notes' inference (sound, since _Orrorin_ is from the Lukeino Fm.); say so.
  - `File:Facing kerio valley from anin.jpg`: Shadychiri, CC BY-SA 4.0, "Kerio valley and tugen hills from Anin, lake Kamnarok also visible". Matches.

**Find 7, `somali-basin-plant-waxes`: PASS (coordinates now available, see correction 4).**

- All Uno quotes check on the EE pages given:
  - 3.1‰ jump between 10.08 and 9.65 Ma (EE p. 4)
  - 1.1‰ and 8.0% C4 per My (EE p. 5)
  - n = 46, 26 and 372; 0.5–1.4 My resolution
  - the Fort Ternan "isotopic lens" sentence (EE p. 4)
- All Polissar quotes check on pp. 657–659.
- **Uno page conversion.** The PDF is the Early Edition: footers "x of 9", 9 article pages plus SI. Crossref gives issue pages 6355–6363, also 9 pages. The notes' mapping EE p. x = issue p. 6354 + x is therefore consistent, but it is not printed anywhere; keep it labelled as derived.
- One quote is interrupted in the PDF by Fig. 1's map labels: "is supported by vegetation reconstructions from paleobotanical records of predominantly forest or wooded ecosystems". It runs across a column break on EE pp. 3–4 and is verbatim once the figure text is skipped.

**Find 8, `awash-turkana-woody-cover`: FIX (hedge, correction 1).**

- All other quotes check on pp. 51, 53 and 55. That includes "More than 70% … <40%. Less than 1% … >70%", 1,300 palaeosols, the 76 calibration locations (citation superscripts omitted in the quote, fine) and the "total rejection" sentence.
- PBDB:
  - col:230941 "Aramis, Central Awash Complex": 10.5167, 40.4667, Zanclean, Sagantole Fm.
  - col:21332 "Lothagam 1": 2.883, 36.067, Messinian–Piacenzian.
  - Both match.
- Pictures still unchecked (as the notes say).

### Process notes (slips)

- None found against the access rules. The Calgary, UNLP, Michigan (Levin lab) and kevinuno.com sources are institutional or author repositories.
- The two Nature Communications copies and the Polissar copy lack a recorded download source. That is a documentation gap, not evidence of a bad copy.
- My own checks:
  - deepseadrilling.org (TLS failure) and the two sites.lsa.umich.edu pages (Cloudflare challenge) could not be fetched. I did not work around either; site coordinates came from PANGAEA instead.
  - Commons and PBDB calls used curl's default User-Agent.
- No files in `papers/grasslands/` were changed or deleted; the notes file was not edited.

---

## Area (c): Eurasia, the Indian subcontinent and Australia (`notes-c-eurasia-india-australia.md`)

Checked 2026-12-14 by a checker that did not write the notes. All 11 cited PDFs were re-extracted (`pdftotext -layout` and `-raw`) into `scratchpad/grass-check-c/`. Every quote was searched after normalising ligatures, dashes, primes, hyphen breaks and whitespace, then read in context. Pages were mapped from the PDF's running heads. Other sources used: Crossref (all 12 DOIs), the bioRxiv API, OpenAlex (to look for open copies), the Adelaide DSpace API, PANGAEA (for the ODP 763A position), the PBDB API (4 collections), the Copernicus supplement of Meijers 2026 (CC BY 4.0, unpacked and read in full, including Table S3), and the Commons API (see process notes).

### Summary

| item                                          | verdict                                                                               |
| --------------------------------------------- | ------------------------------------------------------------------------------------- |
| 1 `potwar-siwalik-fire-and-waxes`             | FIX (minor: restore a hedge)                                                          |
| 2 `bay-of-bengal-u1445-indian-peninsula`      | PASS                                                                                  |
| 3 `pikermi-c4-phytoliths`                     | PASS (add one picture)                                                                |
| 4 `central-anatolia-c4-floodplains`           | FIX (picture found: supplement Fig. S1)                                               |
| 5 `tianshui-yaodian-pollen`                   | FIX (two second-hand statements; photo source of Fig. 2)                              |
| 6 `junggar-halamagai-open-c3`                 | FIX (stage name wrong; a hedge; a range conflict inside the paper)                    |
| 7 `south-china-sea-1146-c4-late`              | PASS                                                                                  |
| 8 `chinchilla-marsupial-enamel`               | FIX (values are Suess-corrected; 100 % C3 vs "mixed"; picture provenance and licence) |
| 9 `odp-763-northwest-australia` (provisional) | FIX (the stand-in holds; one misattribution; coordinates confirmed)                   |
| Dispute 1, Siwalik                            | FIX (the "aridity" causes are all second-hand)                                        |
| Dispute 2, Aegean/Anatolia                    | FIX (the Böhme vs Meijers conflict is resolved by Meijers' Table S3, see below)       |
| Dispute 3, Australia                          | FIX (Brennan hedge; line numbers; page count)                                         |
| Dispute 4, East Asia                          | PASS                                                                                  |

**Finds:** 9, with 2 PASS, 7 FIX and 0 DROP. **Disputes:** 4, with 1 PASS and 3 FIX.

**No invented text.** Every quote in the notes was found verbatim in its paper. Every page number checked out, every Table 1 number in Meijers checked out (site, coordinates, age ± error, n, mean δ13C), and every DOI and citation matched Crossref. None has an update or retraction. All four PBDB collections (13474, 202631, 42246, 13318) have the name, coordinates and stage the notes give. The problems are lost hedges, second-hand statements shown as the paper's own, one wrong stage name, and picture provenance.

### Most important corrections

1. **Böhme 2017 vs Meijers 2026 on the Pikermi soil carbonates (Dispute 2, open question 3): resolved by Meijers' Table S3.**
   - Table S3 (supplement, CC BY 4.0) reproduces Böhme's 15 values unchanged: Pyrgos n = 12, mean −4.06 ‰; "Pikermi B" (PV3) n = 3, mean −3.60 ‰; range −3.03 to −4.38 ‰.
   - The C3-range values in Meijers' "ca. 10 to 6.5 Ma … indicate C3 vegetation" set all come from **Quade, Solounias & Cerling 1994**:
     - Pikermi at 7.5 Ma: −8.02 ‰, n = 5;
     - Pikermi at 10 Ma: −8.6 ‰, n = 2;
     - Samos at 6.5 Ma: −7.7 ‰, n = 11;
     - Lower Axios: −7.6 to −9.2 ‰.
   - So Meijers' sentence on p. 980 groups Böhme's citation with Quade's C3 values. Its very next sentence cites Böhme and Quade again for C4 at "Pikermi and Samos": "However, phytoliths, as well as δ13C values of published pedogenic carbonate and fossil herbivore tooth enamel, imply the presence of C4 vegetation between ca. 9 and 7 Ma in the CAVP …, Pikermi and Samos (Aegean, Greece; Fig. 1b; Böhme et al., 2017; Quade et al., 1994)". The notes reduce this sentence to "phytoliths" only.
   - **The real conflict in the data is Böhme 2017 (−3.0 to −4.4 ‰) against Quade et al. 1994 (about −8 ‰) at Pikermi.** It is not Böhme against Meijers. Quade 1994 was not read; its values are known only through Meijers' Table S3. Recommend showing it that way, and noting that Quade 1994's title reads the Greek record as "forest or woodlands over the past 11 Ma".
2. **ODP 763 stand-in (Find 9): it holds, with one fix.**
   - Three independent things point the same way:
     - Gallagher 2024 p. 25;
     - Dunlea 2020 p. 2538, whose **Fig. 3g replots Andrae's δ13C C33 data** (CC BY 4.0, a link candidate) and shows values near −31 ‰ before about 3.5 Ma that rise to about −26 to −24 ‰ in the Pleistocene;
     - Andrae's own title (Crossref): "Initial Expansion of C4 Vegetation in Australia During the Late Pliocene".
   - **Fix:** the notes' ellipsis hides a citation. Gallagher credits "for the first time in the Cenozoic" to **Karatsolis et al. 2020**, not to Andrae. The full text reads "… across northwestern Australia (cf. Broccoli et al. 2006) for the first time in the Cenozoic (Karatsolis et al. 2020)". Drop that phrase from the Andrae attribution, or credit it to Karatsolis.
   - Add Gallagher's caveat on the method (p. 11): "A weakness is that reworking can impact the δ13C values of leaf wax n-alkanes in sedimentary records (Baczynski et al. 2019). Despite this, Andrae et al. (2018) used …".
   - **Coordinates confirmed.** PANGAEA, from the ODP Janus database (Haq, von Rad et al., doi:10.1594/PANGAEA.796476), gives event 122-763A at **−20.587, 112.2083**, 1379 m water depth. Gallagher's −20.587, 112.209 matches. The ODP site (www-odp.tamu.edu) did not answer over IPv4.
   - Andrae is still not readable. I also tried the Adelaide repository record (hdl 2440/113550): its DSpace API lists only a SubmissionAgreement.txt, with no PDF. Rights there: "© 2018. American Geophysical Union. All Rights Reserved."
3. **Second-hand statements shown as findings.**
   - Dispute 1, "Cause: aridity": all three quotes are literature summaries:
     - Zhou p. 6 cites its ref. 64;
     - Meijers p. 983 cites Huang 2007 and Wen 2023;
     - House p. 1 cites "e.g. Quade et al. 1989; Cerling et al. 1997; Freeman & Colarusso, 2001; … Karp et al. 2018".
   - Find 5: the ~8 Ma _Hipparion_ fauna reading sits in a passage of Liu's summary that closes with "(Zhang et al., 2013)". The Poaceae 3–6 % caveat cites Tong et al. 1995.
   - Find 1: the microwear sentence cites refs 16 and 42. The notes already say "citing earlier work", so that is fine.
   - Strömberg 2007, Denk 2018 and Solounias 1999 are correctly shown only through Meijers or Böhme. Tauxe & Feakins 2020 is correctly shown through House ("They argued …", p. 2). Fortelius 2019 appears only as Meijers' "see also". Keep all of these labelled "as reported by".
4. **Junggar (Find 6): 16.2 Ma is not Langhian.** The Langhian starts at about 15.97 Ma, so 16.2 Ma is latest **Burdigalian** (late Early Miocene). That matches the paper's own abstract: "late early Miocene (ca. 20.4–15.9 Ma)". Kekemaideng (14.3 Ma) is Langhian. PBDB's "Serravallian" for col:42246 rests on Qiu 1990; quote the paper.
5. **Chinchilla (Find 8).**
   - The quoted means are **Suess-corrected** (1.2 ‰ subtracted, Table 1 note): _Protemnodon_ raw −13.3, corrected −14.5; _Macropus_ raw −9.1, corrected −10.3. The minus signs are confirmed on the rendered p. 1.
   - Table 5 gives _Protemnodon_ a "100.0" % C3 diet, while the abstract says it "consumed both C3 and C4". Show both.
6. **Brennan 2019 (Dispute 3).**
   - Provenance is fine. The file is the Wayback capture, on scholar.archive.org, of bioRxiv's own v2 PDF (`biorxiv/early/2019/09/20/772558.full.pdf`).
   - The bioRxiv API lists v1 (2019-09-18) and v2 (2019-09-20), both `cc_by_nc_nd`, and "no articles found for published version". It is still an unpublished preprint.
   - The PDF has **40 pages**, not the 11 the rule notes say. The CC BY-NC-ND line is stamped on all 40 pages.
   - Restore the hedge that follows the "grass" summary (lines 432–435): "It remains possible however, depending on the estimated age of kangaroos, that taller molar crowns are also the result of either greater abrasion from increasing atmospheric dust, or some undetermined correlate with paleotemperature."
   - The first quote runs over lines 76–79, not 76–80.
   - Couzens & Prideaux 2018 is doi:10.1126/science.aas8788.
   - Brennan's 2019 ANU PhD thesis ("Macroevolution across a Changing Australian Landscape") probably holds the same chapter. It was not looked for.

### Per-find verdicts

**1. `potwar-siwalik-fire-and-waxes`: FIX (minor).**

- All 16 quotes are verbatim. Pages 12130–12134 are right. The licence is CC BY-NC-ND 4.0 (p. 12130). PBDB col:13474 matches.
- Restore the hedge before "Mixed conifer communities were replaced…" (p. 12133): "We suggest that similar changes took place in Pakistan, as indicated by the observed decline in relative retene abundance 2 My before the C4 grassland transition".
- The two-stage reading on p. 12134 is introduced by "We suggest that two distinctive fire-regime states accompanied the vegetation changes".
- The Sivapithecus replica flag is correct ("replica, based on GSP 15000", CC BY 2.0, James St. John).

**2. `bay-of-bengal-u1445-indian-peninsula`: PASS.**

- All quotes are verbatim and every page is right. pdftotext renders the coordinates as "17◦44.720 N"; the PDF itself reads 17°44.72′N, 84°47.25′E. Licence CC BY 4.0.
- Optional addition, p. 2537: "From ∼1.5 Ma to the present, the average proportion of C4 vegetation decreased".
- Fig. 1 is a map partly "modified from Ponton et al. (2012)", so it is not a photo, as the notes say.

**3. `pikermi-c4-phytoliths`: PASS.**

- All quotes are verbatim. The page splits are right: Graecopithecus pp. 13–14 and fauna 7.33–7.29 Ma pp. 14–15, both split across a figure. Refs 75 and 76 are as stated. Licence CC BY 4.0. PBDB col:202631 matches.
- The woody-cover quote drops a reference marker, "[70]"; that is harmless.
- Fig 3 (p. 10) and Fig 13 (p. 23) captions are as described. Fig 3a is the PV1 section, not PV3; both are in the Red Conglomeratic Member.
- Commons checks:
  - `Pikermi fossil sites.png`: CC BY 4.0, Böhme et al., the paper's Fig 2a map. Confirmed.
  - `Pikermi Rock.jpg`: "Pikermi Hill", not the site. Confirmed.
  - **New candidate:** `File:Hipparion gracile MNHN1.jpg` (CC0, Jebulon, 2011). Its description: "Hipparion gracile, skull, 8 millions years ago, Miocene, Pikermi (Greece)", in the Paris MNHN gallery. It is a real Pikermi fossil of the fauna, not of the phytolith find; flag it as a different subject.
  - `Category:Fossils from Pikermi` has 12 more files, mostly museum specimens.

**4. `central-anatolia-c4-floodplains`: FIX (picture).**

- All quotes are verbatim. Pages 976–984 are right. The Table 1 values (p. 977) match exactly. Licence CC BY 4.0.
- **Picture found:** supplement Fig. S1 (Supplementary_Materials.pdf p. 3). The supplement title page reads "© Author(s) 2026. CC BY 4.0 License" and adds "The copyright of individual parts of the supplement might differ". Panels:
  - (b), (c), (e), (f): outcrop photos of the sampled intervals.
  - **(e) and (f) are section 12C025-046, which is Orta Tepe S, the 7.05 Ma anchor.** (e) is "calcretes and rhizoliths" and (f) is "carbonate rhizoliths". These are the crop candidates.
  - (d): a landscape view of the floodplain beds between the Gördeles and Kızılkaya ignimbrites (section 12C099-101).
- Commons: Şahinefendi and Güzelöz have no categories. Mustafapaşa photos are of the village and countryside, not the section (which lies "just below the Damsa lavas"). `Damsa Stausee bei Mustafapaşa…JPG` shows the reservoir. Not suitable.

**5. `tianshui-yaodian-pollen`: FIX.**

- All quotes are verbatim. Pages 1475–1479 are right. Licence CC BY 3.0.
- Label as second-hand:
  - the _Hipparion_-fauna sentence (p. 1479; the passage closes with "(Zhang et al., 2013");
  - the Poaceae 3–6 % caveat (p. 1477, "(Tong et al., 1995)").
- "So 9 % grass pollen can mean a lot of grass" is the note-writer's inference; mark it as such.
- The Fig. 2 caption begins "Lithology and magnetic stratigraphy of the Yaodian Section (according to Li et al., 2006)". Confirm the photos are Liu's own before cropping.
- Commons: no Yaodian or Tianshui Basin geology photo in `Category:Tianshui` (first 200 members) or elsewhere found.

**6. `junggar-halamagai-open-c3`: FIX.**

- Quotes are verbatim (pp. 2, 5, 6–8). The licence is CC BY-NC-ND 4.0 (last page).
- Correct the stage: see correction 4.
- Add the hedge on p. 7: higher δ13C values "indicate either severe water-stressed conditions or the consumption of small amounts of C4 grasses by some animals".
- The Junggar range is "−11.5‰ to −4.9‰" on p. 5, but "−11.5‰ to −6.5‰, with an average of −9.1±1.3‰" on p. 8. The paper is inconsistent; quote p. 5 and note the conflict.
- `Category:Junggar Basin` holds only maps and diagrams. No Halamagai category.

**7. `south-china-sea-1146-c4-late`: PASS.**

- All quotes are verbatim (pp. 1–3, 5). Licence CC BY 4.0.
- "Variations in abundances of C4 taxa have been attributed to …" (p. 5) is Zhou summarising refs 10, 12, 15, 16, 18, 58 and 59. It is fine as written, but present it as a literature summary.

**8. `chinchilla-marsupial-enamel`: FIX.**

- Quotes are verbatim (pp. 1–7). Table 1 n values and Table 5 % C3 values are right. PBDB col:13318 matches. The licence is "Creative Commons Attribution License" (p. 1); Crossref gives CC BY 4.0.
- Value fixes: see correction 5.
- Picture `Macropodids fossils.jpg`:
  - Its source is Louys & Price 2015, _Acta Palaeontologica Polonica_ 60: 551–572, doi:10.4202/app.00042.2013. The Commons tag is **CC BY-SA 4.0**, but APP's copyright policy says its articles are CC BY 4.0. Credit the APP paper. The article PDF itself was not read.
  - Only panels **D, I, M, N and O are from "Chinchilla Rifle Range"**. Panel K is "50 yards east of" it. The rest are "unspecified locality near Chinchilla" or "probable Chinchilla provenance". The notes' _Troposodon_ example (panel E, _T. gurar_) is one of the uncertain ones. Montanari's _Protemnodon_ corresponds to panels F and H, both "near Chinchilla".
  - None of these are the sampled teeth; the notes' flag is correct.

**9. `odp-763-northwest-australia` (provisional): FIX.**

- See correction 2. The Gallagher quotes are verbatim (pp. 11, 25; Table 1 p. 13, "Oldest 9000 ka, youngest 0"). The Dunlea quote is verbatim (p. 2538).
- Keep it provisional. It gives no sample count or values, and the rise is shown only as plotted in Dunlea's Fig. 3g.

### Disputes

- **1. Siwalik: FIX.** The House quotes are verbatim, at online pp. 1, 2 and 9 (= issue pp. 1428, 1429, 1436). Two fixes:
  - Add House's hedge on "patchy": "supports the hypothesis that the entire C3–C4 transition from ~7.1–2 Ma was patchy".
  - Relabel the "aridity" bullet as second-hand (correction 3).

  House's PDF is the CUP online-first version, CC BY 4.0, from UCL Discovery (a co-author's institution). It is legitimate.

- **2. Aegean/Anatolia: FIX.** See correction 1. Strömberg 2007 and Denk 2018 are correctly kept second-hand.
- **3. Australia: FIX.** See correction 6. The Montanari p. 7 quote is verbatim.
- **4. East Asia: PASS.** The Liu pp. 1473/1479 quotes and the Li p. 1 quote are verbatim. Zhou is fine as stated.

### Process notes (slips)

- **Notes header:**
  - "Crossref's licence field agreed with the PDF in every case" is not quite right. Brennan's Crossref record has no licence field (the licence comes from bioRxiv), and Andrae has no PDF.
  - The rule notes say the Brennan PDF was checked as "11 pages"; it has 40.
  - The writer also reports briefly moving that download to `/tmp/x.gz` against the scratchpad rule. Nothing was executed.
- **Copy provenance:** all 11 PDFs look legitimate. Sources: publisher OA (Copernicus ×3, PLOS ×2, Springer Nature/SpringerOpen ×3, CUP via UCL Discovery), PMC OA (Karp), and bioRxiv via Wayback (Brennan). None is a paywalled copy.
- **Commons:**
  - Full-text search (`list=search`) returned HTTP 200 with `cirrussearch-too-busy-error` on every retry (backoff 30–150 s). That is a server-load error, not a 429. I stopped and switched to `list=categorymembers` and `prop=imageinfo`, with 6 s between requests. No HTTP 429 was received.
  - Categories checked: Pikermi, Fossils from Pikermi, Mustafapaşa, Country around Mustafapaşa, Şahinefendi (none), Güzelöz (none), Tianshui, Junggar Basin, Chinchilla Queensland, Chinchilla Sand (none), Fossils from Queensland (none).
  - A keyword search for Yaodian or Halamagai could not be run, so a lone uncategorised file could have been missed.
- **New files**, all in my scratch folder, none in `papers/`:
  - the Meijers supplement zip and its unpacked contents (`grass-check-c/dl-meijers/`);
  - the Adelaide and APP metadata pages;
  - PANGAEA search results.

  Nothing was executed from them. The xlsx was parsed as XML with `python3 -I` from a script kept outside the download folder.

- I used no custom User-Agent; every request used `curl -4` with timeouts. I made no edits to the notes or repo files and did no git operations.

---

## Area (d): origins and syntheses (`notes-d-origins-syntheses.md`)

Checked 2026-12-14 by a checker who did not write area (d) (I wrote area c). Every cited PDF was re-extracted with `pdftotext -layout` and `-raw`. All quoted strings in the notes (177 of 6+ characters) were searched by script after normalising ligatures, hyphens, dashes, quotes and whitespace, split at ellipses. The PDF page of each hit was mapped to the printed page and compared with the page the notes cite. Every miss was then read by hand in context. The Jacobs 1999 scan (OCR garbled) was checked against the page images of p. 590 (abstract) and p. 593.

Other sources:

- Crossref for all 22 DOIs.
- PBDB API: col:26370, col:277329, col:45413 and occ:460641.
- Wikimedia Commons API, one batched `imageinfo`/`extmetadata` call for the three named files.
- Internet Archive metadata API for the Jacobs scan.
- CONICET DSpace API for Gallaher 2022.
- Google Scholar (SerpApi) for the free-copy routes.

The notes file was not edited.

### Summary

| part                   | items       | PASS                                          | FIX                                                 | DROP                                                             |
| ---------------------- | ----------- | --------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------- |
| Origin finds (1.1–1.5) | 5           | 3 (1.3, 1.4, 1.5; 1.4 has a tiny wording fix) | 2 (1.1 story age, 1.2 picture/specimen and wording) | 0                                                                |
| Key table (§2)         | 5 rows      | 4                                             | 1 (pollen row attribution)                          | 0                                                                |
| Timeline (§3)          | 6           | 5                                             | 1 (minor, restore a hedge)                          | 0                                                                |
| Disputes (§4.1–4.4)    | 9 sub-items | 7                                             | 2 (4.1 Schubert page; 4.3c secondary sources)       | 0                                                                |
| Story paragraphs (§5)  | 7           | 4                                             | 3 (paras 1, 3, 6)                                   | 0                                                                |
| Copies / provenance    | 14 PDFs     | 9                                             | —                                                   | 0 (3 flagged as doubtful copies, 2 as unconfirmed, none deleted) |

**No invented text.** Every quote in area (d) was found in the paper it is attributed to, on the cited page, with one exception: Schubert "nearly doubled" is on MS p. 10, not p. 12. Every DOI resolves in Crossref and matches author, journal, volume and pages. The online-first years differ from the issue years for Wu (2017/2018), Christin (2013/2014) and Osborne (2007/2008); that is normal, and the notes use the issue years. Every licence is as printed in its PDF.

### Most important corrections

1. **Equijubus picture and specimen (1.2).** Wu et al. 2018 never print a specimen number for the sampled _Equijubus_. The only specimen number in the paper is IVPP V22529, the Nei Mongol maxilla studied by Pittman et al. (p. 723). Commons `File:Equijubus maxilla.jpg` (CC BY 4.0; authors Pittman, Xu, Ali, Pei, Ma, Meng & Bi; source peerj.com/preprints/1329) does describe _Equijubus normani_ "IVPP 12534, You et al., 2003c: Fig. 1E". It adds: "unlike IVPP V22529 this is observed in alternating teeth rather than on each tooth".
   - **Say instead:** "probably the same individual: the holotype IVPP V12534 photographed by Pittman et al. Wu et al. do not print the number, so the identity is inferred."
   - **Do not say** "This photographs the holotype maxilla showing the very 'special structure' that was sampled" as fact.
   - **The dispute is stronger than the notes say.** Pittman et al. call the structure on _Equijubus_ itself a "cementum 'jacket'", not only on V22529. Add this to the cementum-versus-calculus point.
   - **Wording:** _Equijubus_ is a "basal hadrosauroid" (Wu p. 721), not a duck-billed dinosaur. Use "an early relative of the duck-billed dinosaurs" (story para 1).
2. **Schubert page (4.1 and story para 3).** "nearly doubled the age for Poaceae (crown node 101–103 Ma vs. 56–71 Ma)" is on **MS p. 10, l. 273–274**, not MS p. 12, l. 341–342. Its full subject is "Including the two old grass fossils and our age estimate for the Brachypodium stem node as secondary calibration, versus excluding them". Keep that qualifier; the jump is not from the fossils alone. "Three recently published grass fossils …" is correctly on MS p. 12, l. 337–339.
3. **Second-hand evidence shown as the citing paper's own (4.3c fire).**
   - **Black carbon:** "BC increases by 100- to 1000-fold … 5-fold in the South China Sea" is Osborne (p. 39) reporting Herring 1985, Keeley & Rundel 2003 and Jia et al. 2003.
   - **Charcoal:** "Charcoal records in marine sediments increased exponentially …" is Bond (p. 654) citing Beerling & Osborne 2006 and Keeley & Rundel 2005.
   - **Niger Delta:** the "charred grass cuticle … Niger Delta" point is Polissar (p. 659) citing their ref. 25, Morley & Richards 1993 (_Rev. Palaeobot. Palynol._ 77).
   - **The fix:** label each as "X, as reported by Y". The fire-before-C4 point is one West African record. Story para 6 should say so ("in West Africa, burnt grass appears long before C4 took over"), not imply a global pattern.
4. **Pollen row of the key (§2).** "from 1% to 25% in Wyoming steppe, to 20% to 55% in Ethiopian savanna" is verbatim on Jacobs p. 593 (page image checked). The numbers are data that "Leopold et al. (1992) compiled". Attribute them as "Leopold et al. 1992, via Jacobs et al. 1999".
5. **Story para 1 ages.**
   - **Lameta:** Prasad 2011 gives "67–65 Ma" (p. 2) and Christin "∼67–66 Ma" (pp. 158, 162). "About 66–67" fits neither exactly; write "about 65–67 million years ago".
   - **Chinese find:** "about 100–113" should be "about 101–113" (Albian, 113–101 Ma, Wu p. 721). PBDB col:45413 narrows the type locality to Early Albian, 113.2–110.1 Ma.
6. **Three copies of doubtful provenance (flag only; nothing deleted).**
   - **Bond 2008** is an ETH library download stamped "For personal use only" (27 Mar 2011). Scholar shows it was captured by scholar.archive.org from `sysecol2.ethz.ch/Refs/EntClim/B/Bo248.pdf`, a research group's literature folder, not an author or repository copy.
   - **Cerling 1997** is the 1997 Nature publisher PDF (Acrobat Distiller 3.0, created 4 Sep 1997). The notes say it came from a WHOI course page, which would be a course-reserve copy, not an author's site.
   - **Herbert 2016** is the publisher PDF on a University of Bern (Oeschger Centre) page. None of its six authors is at Bern.

   The quotes from these three are accurate. Keep them link-only. The coordinator may want to ask the user whether to keep them or find author copies.

### Per-item verdicts

**1.1 `lameta-coprolite-grass`: PASS (story age: FIX, see 5).**

- **Quotes:** all verbatim on the cited pages (pp. 1, 2, 3, 6, 7).
- **Locality and map:** Pisdura East and Pisdura South are on p. 2. The map ticks read 79°00′/79°30′ E and 20°15′/20°30′ N (raw text p. 3).
- **Counts:** BSIP 13160, "56 extant grass species" and "titanosaurid" are on p. 2; "~2 g" is on p. 7.
- **PBDB:** col:26370 "Pisdura Hill (claystone)", 20.350834 N, 79.051941 E, Lameta, Maastrichtian (72.2–66 Ma), and col:277329 "Pisdura", 20.365 N, 79.025002 E. Both are as stated.
- **Christin:** "the 67 Ma phytolith fossils …", "Whether these traits evolved only once is unknown" and "placement should be considered as hypothetical" are all on p. 162. One tiny fix: Christin writes "∼67–66 Ma", not "ca. 67–66 Ma".
- **Prasad's hedge:** "the reconstruction yields relatively low support" (p. 6) is kept.
- **Licence:** "© 2011 Macmillan Publishers Limited. All rights reserved." is on every page. Correct.
- **Picture:** Commons `File:Lameta Formation at Bara Simla (GeoDIL number - 85).jpg` is by Joseph H. Hartman, CC0, from 1995. Its description reads "Upper Cretaceous Lameta Formation at Bara Simla Hill, near Jabalpur". The notes correctly flag it as a different Lameta locality.
- **Stand-in:** the stand-in for Prasad 2005 is labelled correctly.

**1.2 `mazongshan-equijubus-grass`: FIX (see 1).**

- **Quotes:** all verbatim on pp. 721–726:
  - "Two pieces of silicified epidermis …" (p. 722)
  - "Three isolated slightly bilobate phytoliths …" (p. 722)
  - the dental-calculus sentence (pp. 723–724)
  - "labeled as a cementum 'jacket' …" (p. 723)
  - "cementum never covers the enamel" (p. 722)
  - "4% of the palynoflora" (pp. 725–726)
  - the contamination controls (p. 726)
  - "the matrix has been largely removed during previous preparation" (Fig. 1 caption, p. 722)
  - "a Barremian (129–125 Ma) origin" (p. 724)
- **PBDB:** occ:460641 is in col:45413 "Equijubus type, Mazongshan", 41.583332 N, 97.583336 E, Zhonggou Fm, Early Albian, 113.2–110.1 Ma. The quoted string "Mazongshan area, Gongpoquan Basin, Gansu province" is PBDB's `ggc` field. Correct.
- **Gallaher's "titanosaur" error:** confirmed on p. 530, verbatim.
- **Schubert:** "firmly reject a Paleogene origin" is MS p. 4, l. 88–90. Schubert cites the paper as "Wu, You, & Li, 2017", the online year. Correct.
- **Second Commons file:** `File:Equijubus normani.jpg` is by ★Kumiko★, CC BY-SA 2.0, a Flickr photo of 2017-08-31 captioned only "Equijubus normani". It is a museum mount; "probably a cast" is a fair flag.
- **Licence:** "© The Author(s) 2017 … All rights reserved." Correct.

**1.3 `oldest-grass-pollen`: PASS.** The Jacobs p. 593 quotes were checked on the page image. The p. 591 quotes are verbatim. Christin's Table 1 row "First grass pollen d | 70 | Po", with footnote "d Herendeen and Crane 1995, compared with age of the crown Poaceae" (p. 157), is correct.

**1.4 `tennessee-eocene-grass` (held): PASS, with one wording fix.**

- **Jacobs:** p. 593 ("Undoubted grass macrofossils occur in the early Eocene Claiborne Formation … although no further age refinement was supplied") is verbatim. The p. 599 quote matched by script.
- **Gallaher:** pp. 529–530, "Crepet & Feldman (1991) described a well preserved 55−60 Ma grass spikelet from the Wilcox formation", is verbatim. The formation conflict is real.
- **Christin Table 1:** "Puelioideae+BEP-PACMAD c | 55 i | M", with "i age estimate based on Bremer 2002 and Vicentini et al. 2008", is correct. Wording fix: Table 1 is headed "Compatibility of dating analyses with fossil evidence", so write "lists … as a 55 Ma macrofossil constraint" rather than "calibrate".

**1.5 (text statements): PASS.** "Grasses are known from all continents except Antarctica between the early Paleocene and middle Eocene" was read on the p. 590 page image. Gallaher pp. 523 and 530 are verbatim.

**§2 key table: PASS for phytoliths, tooth wear, isotopes and macrofossils; FIX for pollen (see 4).**

- **Pages and quotes:** all cited pages check, including:
  - Osborne pp. 37–38: "> 85% reliability (Nelson et al. 2007)". That is Osborne reporting Nelson; it is labelled.
  - Bond p. 646.
  - Cerling p. 153 ("fractionate carbon isotopes …") and p. 154 (",14.3‰").
  - Edwards p. 589.
  - Polissar p. 657.
  - Jacobs p. 594 ("the Last Supper Syndrome …", with the Solounias 1994 citation inside the sentence; fine), pp. 596–597 ("dietary filter") and p. 628 (Kranz anatomy "about 12.5 Ma"; the original cites Nambudiri et al. 1978 and Whistler & Burbank 1992, so a "via" would be good).
  - Damuth & Janis p. 733.
- **About text:** accurate.

**§3 timeline: PASS, with one minor fix.**

- **Item 1:** the five-phase abstract was checked on the p. 590 image and is verbatim. The same abstract also says "C4 grasses are present from approximately 15 Ma and undergo a dramatic expansion … between 9 and 4 Ma", which could back story para 4.
- **Items 2–6:** verbatim on the cited pages:
  - Jacobs p. 590 (South America grazing morphology by the Eocene–Oligocene boundary; the same sentence recurs on p. 628).
  - Damuth & Janis p. 751.
  - Edwards pp. 587–589.
  - Osborne pp. 37–38.
  - Bond p. 642.
  - Cerling pp. 153–157: ">500 equids" p. 153; "226 different mammals" p. 154; "Neither equids nor proboscideans" p. 155; the latitude sequence p. 157.
- **Minor fix:** the Cerling p. 157 ellipsis drops a hedge. Restore "in Pakistan (32–33° N) the transition is slightly more gradual and occurs between about 7.8 and 6 Myr".

**§4.1: FIX (see 2).** The other quotes are correct: Christin p. 153, Wu p. 721 ("between 59 and 129 Ma"), Prasad p. 7, Gallaher pp. 522 and 529.

**§4.2: PASS.**

- **Secondary label:** Christin et al. 2008 is labelled "(not read) are summarised", via Edwards p. 588. That is correct.
- **Quotes:**
  - Christin 2014 p. 162 ("by at least 32.0 … or 41.2 …").
  - Prasad pp. 6–7 ("a mechanism other than low CO2 must be invoked"), verbatim across the column break.
  - Polissar p. 657 ("32–25 million years ago").
  - Osborne p. 35.

**§4.3: (a) PASS; (b) PASS; (c) FIX (see 3); (d) PASS; (e) PASS.**

- **(a) secondary label:** Pagani et al. 1999 is labelled "(not read) are summarised" via Osborne p. 36. The Edwards p. 588 CO2 quote is verbatim.
- **(a) Herbert:** all verbatim with hedges kept:
  - "17 marine sea surface temperature (SST) estimates" (p. 843). The full phrase continues "based on the organic Uk′37 proxy".
  - "show no significant shifts" (p. 843).
  - "from above 500 to below 350 ppm" (p. 846, a "We propose" sentence).
  - "actually unfavourable …" (p. 846).
- **(a) Polissar:** "emerging records suggest a decline during the late Neogene" (p. 659) is correct.
- **(b):** Osborne Table 1 pp. 38–39 and Polissar pp. 658–659 are correct.
- **(c) secondary label:** Keeley & Rundel are correctly labelled "(not read) as Osborne summarises them". The fix is only for the evidence sentences that follow (see 3).
- **(e):** Bond p. 642, Edwards p. 589 and Polissar p. 659 ("asynchronous") are correct.

**§4.4: PASS.** Damuth & Janis pp. 733, 752–753 and Semprebon p. 1 (abstract) are verbatim. Strömberg 2006 is quoted only through Damuth & Janis, as the brief requires. Jacobs p. 627 is correct.

**§5 story paragraphs.**

- **Para 1: FIX.** Ages (see 5), and "duck-billed dinosaur" should be "early relative of the duck-billed dinosaurs".
- **Para 2: PASS.**
- **Para 3: FIX.** Backing page: Schubert MS p. 10 for the ~100 Ma crown age. Keep "with a secondary calibration" in mind.
- **Para 4: PASS.** Better backing for "10 to 4 million years ago": Jacobs p. 590 abstract ("between 9 and 4 Ma"), Polissar p. 657 (~10 Ma) and Cerling p. 157 (Nebraska ~4 Myr).
- **Para 5: PASS.**
- **Para 6: FIX.** "most CO2 records show no drop" rests on Pagani 1999, Pearson & Palmer 2000 and Royer 2001 as reported by Osborne p. 36, and on Edwards p. 588. Say so in the backing line, and limit the early-fire statement to the Niger Delta record (see 3).
- **Para 7: PASS.**

**Secondary claims (the caller's question).** Christin 2008 (via Edwards), Pagani 1999 (via Osborne) and Keeley & Rundel (via Osborne) are labelled "(not read)" in §4. Those labels do not carry into the §5 backing lines. Para 6 cites only Osborne, Edwards and Bond, so add "reporting Pagani et al. 1999; Keeley & Rundel 2005". Three further unlabelled second-hand items are in correction 3.

### Copies and licences

| file                      | what the PDF is                                                                                                                                                       | licence printed                                                                                          | provenance verdict                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| prasad-2011               | publisher PDF                                                                                                                                                         | © 2011 Macmillan, all rights reserved                                                                    | carried over from an earlier story; route not recorded in these notes                                                                                                                                                                                                                                                                                                                                                         |
| wu-2018                   | OUP publisher PDF, "Downloaded … by guest on 22 November 2018" (pp. 721, 722, 723 …)                                                                                  | "© The Author(s) 2017 … All rights reserved"                                                             | notes say it is on the authors' institute site (ivpp.cas.cn), not re-fetched by me. Scholar lists a free publisher PDF at academic.oup.com, so it is free to read. Acceptable.                                                                                                                                                                                                                                                |
| jacobs-1999               | pages cut from the BHL/IA volume scan, 54 PDF pages = pp. 590–643                                                                                                     | none printed                                                                                             | IA metadata for `mobot31753003566236`: possible-copyright-status "Permission to digitize granted by rights holder", rights http://www.biodiversitylibrary.org/permissions, sponsor Missouri Botanical Garden. Legitimate; link only.                                                                                                                                                                                          |
| christin-2014 (published) | OUP PDF                                                                                                                                                               | "© The Author(s) 2013 … All rights reserved"                                                             | Edwards lab reprint page (a co-author); not re-fetched. Acceptable.                                                                                                                                                                                                                                                                                                                                                           |
| gallaher-2022             | publisher PDF                                                                                                                                                         | "© 2022 Institute of Botany, Chinese Academy of Sciences." (p. 522)                                      | CONICET API confirms handle 11336/209856: dc.rights openAccess, dc.rights.uri CC BY-NC-SA 2.5 AR. The same search returns item 11336/300301 marked **restrictedAccess** with the same CC URI, so the URI looks like a repository default, not the publisher's licence. The printed © governs: link only, as the notes say. The copy itself (CONICET institutional repository; co-author Zuloaga is at CONICET) is legitimate. |
| schubert-2018             | bioRxiv preprint                                                                                                                                                      | CC BY-NC-ND 4.0, printed                                                                                 | legitimate                                                                                                                                                                                                                                                                                                                                                                                                                    |
| edwards-2010              | "Downloaded from www.sciencemag.org on April 30, 2010". PDF metadata: Creator Safari, created 30 Apr 2010, i.e. a browser print of the article on its publication day | © AAAS                                                                                                   | notes say Edwards lab reprint; I could not confirm the host. Plausibly the author's own print. Mild flag.                                                                                                                                                                                                                                                                                                                     |
| cerling-1997              | Nature publisher PDF (Acrobat Distiller 3.0, 4 Sep 1997)                                                                                                              | "Nature © Macmillan Publishers Ltd 1997"                                                                 | **doubtful**: WHOI course-page copy per the notes, not an author site. Flag.                                                                                                                                                                                                                                                                                                                                                  |
| osborne-2008              | PMC copy                                                                                                                                                              | "Re-use … Creative Commons Deed, Attribution 2.5, which does not permit commercial exploitation" (p. 35) | legitimate. Licence correctly read as CC BY-NC 2.5.                                                                                                                                                                                                                                                                                                                                                                           |
| bond-2008                 | Annual Reviews PDF stamped "by ETH- Eidgenossische Technische Hochschule Zurich - BIBLIOTHEK on 03/27/11. For personal use only."                                     | "Copyright © 2008 by Annual Reviews. All rights reserved" (p. 641)                                       | **doubtful**: Wayback capture via scholar.archive.org of `sysecol2.ethz.ch/Refs/EntClim/B/Bo248.pdf`, a research group's reference folder. The notes already flag it.                                                                                                                                                                                                                                                         |
| herbert-2016              | Nature Geoscience publisher PDF                                                                                                                                       | "© 2016 Macmillan Publishers Limited … All rights reserved"                                              | **doubtful**: hosted by Univ. Bern Oeschger Centre, which is not an author's institution. Flag.                                                                                                                                                                                                                                                                                                                               |
| polissar-2019             | Springer PDF                                                                                                                                                          | "© The Author(s), under exclusive licence to Springer Nature Limited 2019"                               | co-author K. Uno's website: legitimate                                                                                                                                                                                                                                                                                                                                                                                        |
| damuth-2011               | Wiley PDF                                                                                                                                                             | © 2011 The Authors / Cambridge Philosophical Society                                                     | carried over from the horses story                                                                                                                                                                                                                                                                                                                                                                                            |
| semprebon-2019            | Frontiers                                                                                                                                                             | CC BY (p. 15)                                                                                            | legitimate                                                                                                                                                                                                                                                                                                                                                                                                                    |

**Not readable list (§6): checked.** All eight DOIs resolve in Crossref with the stated author, journal, volume and pages. One note to add: Crossref lists Christin et al. 2008 (_Curr. Biol._) under Elsevier's open-archive user licence, so it should be free on cell.com. It was blocked only by the bot check, and a later retry, or Europe PMC, is reasonable.

### Process notes

- All requests used `curl -4` with curl's default User-Agent; no personal or project details were sent.
- No files were deleted or created in `papers/grasslands/`. Scratch work is in `scratchpad/grass-chk-d/` (text extractions, page images of Jacobs pp. 590 and 593, scripts).
- Before this check, while doing area (c), I briefly placed one downloaded file in `/tmp` (reported in my area-c handback). There were no slips during this check.

---
