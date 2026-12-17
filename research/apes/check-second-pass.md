# Apes before Homo (#1786): independent second check of the research notes

Checked 2026-12-15 by a checker that wrote none of the four notes.

**Method**

- **PDFs.** Every PDF in `papers/apes/` (and `../grasslands/cerling-2011-…pdf`) was re-extracted from scratch with `pdftotext -layout`, `-raw` and the default mode into a private scratch folder. The Kramers & Dirks EPUB was unpacked and stripped to text.
- **Quotes.** Every string in double quotes in the four notes (about 610 strings) was searched by script after normalising ligatures, accents, hyphens, dashes, line numbers and whitespace, with a fuzzy fallback for two-column layouts. Each hit's PDF page was compared with the cited page using a per-file offset (PDF page versus printed page). Every deviation, and every quote that carries a dispute, was then read in context by hand.
- **Other sources**, all fetched with `curl -4` and curl's default User-Agent:
  - Crossref, for all 51 DOIs.
  - The PBDB API, for all 16 cited collections plus Hammerschmiede and Lomekwi.
  - The Smith & Reynolds 2026 CSV and Supporting Notes.
  - The Wikimedia Commons API: 34 file descriptions, read one at a time with a 5 s pause and back-off. One HTTP 429 was answered by waiting.
  - Wikidata, for the Taung site.
  - WIReDSpace, for Kuhn et al. 2016 (CC BY).
  - The OpenEdition page for Daver 2024.
  - The MNHN Science Press page for _C. R. Palevol_.
- **Blocked.** UNESCO's World Heritage page answered with a Cloudflare challenge (403), and the SciELO search returned 403. Both were left alone.

**Verdicts:** OK means every quote and fact checks. FIX means usable after the stated correction. DROP means not supportable as written.

## Summary

| area               | finds         | OK                               | FIX     | DROP / hold                                |
| ------------------ | ------------- | -------------------------------- | ------- | ------------------------------------------ |
| a, earliest        | 6             | 0                                | 5       | 1 hold (_Ar. kadabba_)                     |
| b, East Africa     | 9             | 3 (Laetoli G, Laetoli S, Dikika) | 5       | 1 hold (Kanapoi, as the notes already say) |
| c, south and other | 5             | 2 (Sts 14, StW 431)              | 3       | 0                                          |
| d, syntheses       | frame (§1–§9) | most rows                        | 7 items | 0                                          |

**No invented text.** Every quote taken from a PDF in the folder was found in that PDF. All quotes not found in a PDF are one of four things: Commons or PBDB descriptions, the notes' own labels, the Daver 2024 web abstract (verified on OpenEdition), or the three items below. The real problems are listed below.

## Most important corrections (all areas)

1. **A misattributed conclusion (area d, §3 table, last row).** "locomotor grasping was a functionally significant behaviour [94], not just a primitive, non-adaptive retention … (contra [95])" (Kivell 2015, proof pdf p. 7) is about _**Homo naledi**_, not _A. sediba_. The sentence before it reads: "The strong phalangeal curvature in both the proximal and intermediate phalanges of H. naledi is a clear functional indicator …". **Fix:** relabel it "_H. naledi_ (Middle Pleistocene; method example only)", or drop it from the australopith climbing argument.
2. **A lost conditional (area d, §2 savanna row; §6 point 5).** Cerling 2011, p. 55: "If either species of Ardipithecus (Ar. ramidus or Ar. kadabba) is validated as the 'long-sought potential root species for the Hominidae' then the soil carbonate data now make it clear that both species were surrounded by more open environments than Australopithecus …". The notes quote only the consequence. The grasslands check flagged the same sentence. Cerling p. 53 also says "more wooded conditions were present during roughly the same interval for Ar. ramidus-bearing sites at Gona". **Fix:** keep the "If …" clause, and add the Gona caveat. §6 point 5 ("the best walkers are found in _more_ wooded settings") must carry the same condition.
3. **A lost hedge (area a, Orrorin).** Almécija 2013 (p. 10) reports a "more recent re-analysis … based on a limited comparative sample of chimpanzees and humans" that found the midneck cortex "more similar to that of chimpanzees than to that of humans, although less so when approaching the neck-shaft junction". The notes drop both hedges. **Fix:** restore them.
4. **Quotes from papers nobody read in full.**
   - Area a, Danuvius: "unfounded on morphological grounds" comes from the third-party copy of Williams et al. 2020, which the notes themselves call not quotable (it matched `williams-2020-…pdf` p. 1). **Fix:** remove the quote marks and cite by DOI only.
   - Area b, Lucy: "Mudslide and/or animal attack are more plausible causes" (Charlier 2018) is in no PDF in the folder; it is presumably from the abstract or title page. **Fix:** remove the quote marks, or label it "abstract".
   - Area c, StW 431: "not consistent or obligate bipeds" (Toussaint 2003 abstract). The notes already say it cannot be quoted. **Fix:** drop the quote marks.
   - Area c, KT 12: the coordinate "15°58'10" N, 18°52'46" E" was "seen via Scholar". Keep it out of the build.
5. **Dispute A has been read since area (d) wrote it.** Area (d) says Macchiarelli 2020 is "damaged". Area (a) re-fetched it, and my extraction reads all 47 pages. **Fix:** in §4.2(i), §7 A and §9, replace "not readable" with the area-(a) quotes. The "against" side of §7 A becomes Macchiarelli 2020 plus Cazenave 2025, not "as reported in Williams 2026".
6. **Wrong licences.**
   - Niemitz 2010 prints "distributed under the terms of the Creative Commons Attribution Noncommercial License" (p. 259; pdf p. 19). It is **CC BY-NC**, not "no CC licence named".
   - Kivell 2015 (Kent proof) prints "© 2015 The Author(s) Published by the Royal Society. All rights reserved" (proof p. 2). That is not "no licence printed". **Link only.**
   - Wolpoff 2006's copyright line is on p. **36** (first-page footer), not p. 37.
7. **Wrong pages (minor).**
   - Macchiarelli 2020 abstract ("The results of our preliminary functional analysis …"): PDF p. **4**, not p. 2. The cosmogenic sentence spans PDF pp. **5–6**.
   - Daver 2022 "TM 266-01-050 is a left ulnar diaphysis of 239 mm …": PDF p. **6**, not 5.
   - Harcourt-Smith 2010 "There are many parts of the skull …": pp. **337–338**.
   - Every other page checked matches its file's offset. The checked offsets are: Beauvilain p1 = 165; Hanegraef p3 = 453; Haile-Selassie 2012 p1 = 565; Haile-Selassie 2025 p1 = 640; McNutt p1 = 468; Pickford p1 = 191; Harcourt-Smith p1 = 333; Kozma p1 = 4134; Niemitz p1 = 241; Crompton p1 = 163; Berger p1 = 194 (pdf p2 = 195); Saylor MS = pdf − 1; Almécija 2021 MS = pdf − 1. Daver 2022 MS line numbers 45–47, 55–57, 59–60, 70–71 and 93–97 all match.
8. **Coordinates filled.** Details are under each find.
   - Taung: −27.619, 24.633. Its PBDB point is **294 km** off.
   - TM 266: the PBDB point is the SW corner of Brunet's published box.
   - Aramis ARA-VP-6: 10.479, 40.43767. The PBDB point is 5.3 km off.
   - _Ar. kadabba_ holotype ALA-VP-2: 10.27472, 40.25522.
   - Kapsomin: 0.752917, 35.874972.
   - Burtele foot: 11.4735, 40.5422 (UTM recomputed).
   - Hammerschmiede: PBDB 34256, 47.923, 10.588.

## Per find

### Area (a), notes-a-earliest.md

**Find 1 `sahelanthropus-toumai`: FIX.**

- Quotes: all found.
  - Wolpoff: "there is not yet sufficient information …" is on p. 41 and reports Brunet 2002 second-hand, as the notes say.
  - Wolpoff: "same hominid species as _Ar. kadabba_" is on p. 36.
- Fix the Macchiarelli pages (point 7).
- **Coordinate resolved.** Smith & Reynolds 2026 Supporting Note I: "Brunet et al. (2002) publish TM 266 as a coordinate range of 16°14′30″–16°15′30″ N and 17°28′30″–17°30′00″ E."
  - PBDB col:59839 (16.241667, 17.475; "coordinate stated in Brunet et al. (2002)") is exactly the **SW corner** of that box.
  - Beauvilain 2008 / Macchiarelli 2020 (16°15′12″N 17°29′29″E = 16.2533, 17.4914) lies inside the box. It is 2.2 km from PBDB and 0.56 km from Smith's midpoint (16.25, 17.4875; "within 2.5 km").
  - **Use 16.2533, 17.4914** (the field leader's Google-Earth point), with the note "inside the range published by Brunet 2002". Do not use PBDB.
- Pictures (descriptions read):
  - `Sahelanthropus tchadensis - TM 266-01-060-1.jpg`: "**Cast** of the … holotype cranium", Didier Descouens, CC BY-SA 4.0.
  - `… (left side) in the Musée de l'Homme, Paris.jpg`: original or cast not stated (Soul Train, CC BY 4.0). Treat as a cast; the original is in N'Djamena.
  - `… Toumai IMG 5597 BMNH.jpg`: "Hominid fossil **reconstruction** in the Beijing Museum of Natural History", CC BY-SA 4.0.
  - `Cranium … (cast) – Chieti …`: **cast**, CC0.
  - No photo of the original is on Commons. The only original photo found is Beauvilain 2008 Fig. 2 (licence unresolved; see Decisions).

**Find 2 `sahelanthropus-tm266-femur-ulnae`: FIX.**

- Quotes: all found. Pages: as point 7 (ulna p. 6; abstract p. 4).
- Numbers in context, checked:
  - Cazenave: "≥140°, with a range between 145° and 148°" (PDF p. 4).
  - Williams: the ulna:femur "83 … (72 to 97)".
- **Independence, add to the card.**
  - Cazenave 2025 shares four of its 12 authors with Macchiarelli 2020 (Macchiarelli, Bergeret-Medina, Marchi, Wood), and adds Böhme and Begun (the Danuvius team). The "against" side is **one research group**.
  - The "for" side is two teams: the MPFT (Daver 2022/2024; Brunet 2020 is the same team) and Williams 2026. Williams 2026 shares authors (Williams, Meyer) with Prang 2021 and Meyer 2023.
- Williams 2026 Fig. 1 is built from first-generation **casts** (p. 9 Methods, confirmed). Label it so.

**Find 3 `orrorin-bar-1002-femur`: FIX.**

- Quotes: found. Restore the Almécija 2013 hedges (point 3).
- **Coordinate.** Smith 2026 row 14d gives Kapsomin 0.752917 N, 35.874972 E ("high"; Pickford & Senut 2001). PBDB col:230935 is 0.39 km away. Use Smith.
- Smith codes _Orrorin_ "probable / contested", and its Note H gives 20 specimens: "17 from Kapsomin".
- **Pictures.**
  - `File:Orrorin tugenensis.jpg` shows BAR 1002'00, 1215'00, 1003'00, 1004'00, teeth and mandible. It was uploaded in 2004 to it.wp by "Lucius", credit "it:wp". It looks like a reproduction of a published figure with no source, so its provenance is doubtful. **Do not use.**
  - `File:Orrorin NMNH.jpg`: "femur **cast** (BAR 1002'00)", Smithsonian, CC BY-SA 4.0. Usable as a labelled cast.
  - `Distal-phalanges-comparison-Journal.pone.0011727.g002.png` (Almécija 2010, CC BY 3.0) shows the thumb phalanx BAR 1901'01. That is a different specimen, and original versus cast was not checked.
- **Pickford 2002 licence.**
  - The PDF says "Tous droits réservés".
  - Williams 2026 Fig. 7 credits the Orrorin panel as "modified from Pickford et al. (48) … licensed under a CC BY 4.0 license" (ref. 48 = Pickford 2002, confirmed).
  - The MNHN Science Press page says "Articles from the journal are licensed under … CC BY 4.0", but for 2002–2018 says only "available online in open access".
  - Not resolved: user decision. Note also that Williams Fig. 7 contains an Ardi panel "modified from Lovejoy et al.", a _Science_ figure, so the figure is **not cleanly CC BY as a whole**. Crop only the Orrorin panel, and only if the user accepts the CC BY claim.

**Find 4 `ardipithecus-kadabba`: hold (as the notes suggest).**

- Quotes: found.
- **Coordinate.** Use Smith row 2a, ALA-VP-2 (holotype), 10.27472 N, 40.25522 E ("high", the published GPS in Haile-Selassie 2001). PBDB col:22161 is 6.8 km from it; it is the map-derived Saitune Dora point.
- **Key evidence is weaker than the notes say.** The toe bone AME-VP-1 that carries the "bipedal" inference is coded by Smith (row 2d) as "_Ardipithecus_ **cf.** kadabba", taxonomic confidence "**tentative**" (10.4078, 40.45705; within 2.5 km). Add that to the card.
- **Pictures.**
  - `Ardipithecus kadabba fossils.jpg`: same 2004 it.wp uploader with no source. **Do not use.**
  - `Ardipithecus kadabba specimens.jpg`: "list of specimens", a table or drawing. Not a photo.

**Find 5 `ardipithecus-ramidus-ardi`: FIX.**

- Quotes: found.
- **Coordinate.** Smith row 4b, ARA-VP-6: 10.479 N, 40.43767 E ("high"; "ARA-VP-6 uses the locality coordinate published by White, Suwa and Asfaw (1994)"). The PBDB points (230941 and 22160, "head of Aramis stream") are 5.3 km off. **Use Smith.**
- Habitat: add Smith's summary ("interpretations range from predominantly woodland with small forest patches to more open tree/bush savanna"). Give Cerling's reading with its conditional (point 2).
- **Pictures.**
  - `Ardipithecus Gesamt.jpg`, `Ardipithecus Fuß.jpg` and `Ardipithecus Hand.jpg` are "Own drawed remake of p.36/37, 'Science' of 2nd October 2009": drawings derived from a copyrighted figure. **DROP.**
  - `Ardipithecus ramidus 6547.JPG`: "Took the picture at Royal Belgian Institute of Natural Sciences", CC BY-SA 4.0. A museum display, so a **cast**.

**Find 6 `danuvius-guggenmosi` (outside the hominins): FIX.**

- Remove the quote marks from "unfounded on morphological grounds" (point 4).
- **Coordinate.** PBDB col:34256 "Hammerschmiede", 47.923 N, 10.588 E, "stated in text".
- **Pictures.**
  - `Danuvius Udo kräftige Greifzehen.jpg` and `Danuvius Udos Zähne und Kiefer.jpg` are both described only as "Molassic Park, eine Expedition zu Bayerns Menschenaffen …" (Burkhard Mücke, CC BY-SA 4.0, taken 2026-05-20). They are exhibition photos; original or replica is not stated. Flag them.
  - Site: `Tongrube Hammerschmiede 02.jpg` (Ordercrazy, **CC0**, January 2015) is usable for the locality.

### Area (b), notes-b-east-africa.md

**Find 1 `kanapoi-anamensis-tibia`: hold (as recommended).**

- Quotes OK.
- Smith row 8 gives Kanapoi 4.195–4.108 Ma, 2.3167, 36.0667 ("high"; Manthi et al. 2020), which matches PBDB 22234. Smith supplies a sourced age, 4.195–4.108 Ma, which the notes lack.

**Find 2 `laetoli-g-footprints`: OK.**

- All quotes and pages verified (Masao offset 0; Raichlen offset 0; McNutt p1 = 468).

**Find 3 `laetoli-s-footprints`: OK.**

**Find 4 `laetoli-a-footprints`: FIX (pictures).**

- Quotes OK.
- McNutt Methods (PDF p. 7, online Methods) adds: before the 2019 fieldwork, the team "modelled the original trackway photogrammetrically using extant photography … taken by J.R. We obtained his photographs of trackway A through **Science Photo Library**."
  - Fig. 1a ("A model of site A generated using photogrammetry") carries no third-party credit line, so the paper's CC BY applies. It is probably the 2019 model.
  - Fig. 2a's G1 photo is SPL ("reproduced with permission", p. 470, Fig. 2 caption, not p. 471).
- Commons descriptions confirmed:
  - `Laetoli Footprints Site A (1).jpg`: CC BY 4.0, credit "Fig. 1a/b". Use it.
  - `(2).jpg`: credit "Fig. 2 A+C". It includes the SPL G1 panel. **Crop A3 only, or don't use.**

**Find 5 `al-288-1-lucy`: FIX.**

- Remove the quote marks from the Charlier sentence (point 4). Otherwise OK.
- Commons `Lucy (Australopithecus) National Museum of Ethiopia.jpg`: the description does not say original or cast. Keep it as "probable cast". Ruff 2016 Fig. 1 (originals, CC BY) remains the best picture.

**Find 6 `al-333-first-family`: OK as a line on Lucy's card.**

- Quotes OK.
- Ward 2011 (the arch) is still second-hand, through Haile-Selassie 2025.

**Find 7 `dik-1-1-selam`: OK.**

- All quotes verified.
- Commons `SelamAustralopithecus.jpg` says only "Selam … or DIK 1-1": original or cast unknown.

**Find 8 `brt-vp-2-73-burtele-foot`: FIX.**

- Quotes OK. The SI page "p. 8" for the discovery sentence is SI p. 8 = PDF p. 14. Write it as "SI p. 8".
- **Coordinate.** UTM 37P 668218 E, 1268787 N converts to **11.4735 N, 40.5422 E** (WGS84). The notes' 40.55 is slightly off.
- Commons: only `Burtele foot.png`, a "Reconstruction" (John Nygren, CC BY 4.0). A drawing, so no.
- Independence: Prang co-authors Haile-Selassie 2025, DeSilva 2018 and Prabhat 2021.

**Find 9 `knm-wt-40000-kenyanthropus`: FIX.**

- Quotes OK.
- **Locality.** PBDB has Lomekwi collections, for example 21354 "Lomekwi I" (3.892, 35.75) and 21280 "Lomekwi IX" (3.867, 35.725). None is tied to KNM-WT 40000 (LO-6N). Use a named place labelled approximate.
- `Kenyanthropus platyops IMG 2945.JPG` has no description (Rama, public domain): unknown specimen, so **do not use**.
- `Kenyanthropus-Lomekwi.jpg` is a site photo (Chartep, CC BY-SA 4.0). Usable.

### Area (c), notes-c-south-and-other.md

**Find 1 `taung-child`: FIX.**

- Quotes OK (Rowan p. 2, Macho p. 1–3).
- **Coordinate resolved.**
  - Wikidata Q17134054 "Taung Skull Fossil Site" (UNESCO World Heritage component **915-003**) gives **−27.6194, 24.6331**. The coordinate has no reference on Wikidata, and the UNESCO page itself was behind a bot check.
  - Kuhn et al. 2016, _Palaeontologia africana_ 51: 10–26 (CC BY 4.0; read from WIReDSpace hdl:10539/21251), Fig. 1 caption: "The Buxton-Norlim Limeworks is 16 km south west of Taung". The WHS point is 13 km WSW of Taung town (Wikidata −27.5625, 24.7481), which agrees.
  - **Caveat:** Kuhn's abstract says "15 km SE of the town of Taung", which contradicts its own figure caption.
  - PBDB 71071 (−25.0, 25.0, "estimated from map", degree precision) is **294 km** from the WHS point. The "~300 km" in the notes is right.
  - **Use −27.619, 24.633, approximate**, citing Kuhn 2016 Fig. 1 plus WHS 915-003.
- **Age display.** The suggested "~3.0–2.6 Ma" is not from any source. **Fix:** show Macho's 2.96–3.03 Ma (U-Pb minimum plus palaeomagnetism) and Frost's faunal ~2.8–2.4 Ma (Table 2: 2.8–2.0) as two readings.
- Pictures: both Commons files are replicas (confirmed: "replica, Senckenberg-Museum"; "Replica … at Sterkfontein").

**Find 2 `sts-14-pelvis`: OK.**

- All quotes and pages verified (Fornai offset 0; Crompton p1 = 163).
- `Mrs Ples.jpg` is confirmed "The original complete skull …" (Braga & Descouens, CC BY-SA 4.0). Its "2.1 million year" wording should not be copied.

**Find 3 `little-foot`: FIX (pictures, independence).**

- Quotes OK. Heaton pdf p. 42 (brachial index) and p. 28 (bicondylar angle) are confirmed.
- **Independence.** Every "climbing" source for StW 573 (Heaton 2018, Beaudet 2020, Crompton 2024, Carlson 2026) and the 3.67 Ma date (Granger 2015/2022) has R.J. Clarke as co-author. Thackeray 2024 is the only independent support for the old age. Frost 2022 and Kramers & Dirks 2017 are independent of each other and of Clarke. Say so on the card.
- Pictures:
  - `Litte Foot, Skull.JPG`: "Little Foot skull (StW 573)", Wits University, CC BY 4.0, credit an EurekAlert release. The licence is asserted by the uploader and the EurekAlert terms were not checked.
  - `Ron Clarke and Little Foot Skull.jpg`: CC BY-SA 3.0, same source.
  - `Little Foot 01.jpg`: a drawing "remake from 'Science' … 1995". **DROP.**

**Find 4 `stw-431`: OK.**

- Quotes OK.
- Drop the quote marks around Toussaint's "not consistent or obligate bipeds" (point 4).

**Find 5 `sediba-malapa` (epilogue): FIX (pictures).**

- Quotes OK (Berger offset: pdf p2 = 195).
- `Ankle of Australopithecus sediba.jpg` reads: "Image created by Kristian Carlson … Red is adhering matrix". That is most likely a **CT/surface render**, not the photograph "original, with matrix" the notes describe. Treat it as a render.
- `Australopithecus sediba.JPG` is confirmed as MH1, photo Brett Eloff, CC BY-SA 4.0.
- `Australopithecus sediba (MH1).JPG` is confirmed as casts at the NHM.

### Area (d), notes-d-syntheses.md

- **§0 table.**
  - Niemitz is CC BY-NC.
  - Kivell 2015 proof is "All rights reserved".
  - Daver 2022's last author is "N. D. Clarisse" on Crossref (the notes write "Nékoulnang C."). Use the Crossref form.
  - Beauvilain: no licence printed in the PDF. The SciELO CC BY claim could not be re-checked (SciELO search 403).
- **§2.** Restore Cerling's conditional and the Gona caveat (point 2). The Almécija 2021 "fragmentation" sentence (MS p. 17) is the review's own synthesis. OK.
- **§3.** Fix the Kivell row (_H. naledi_, point 1). The Georgiou row is fair: the abstract confirms StW 522 shows "a modern human-like bipedal locomotor pattern". Add that Georgiou, Syeda and Kivell share authors (Kivell, Skinner, Dunmore).
- **§4.1 timeline.** Fill the † rows (see Coverage). Add Kanapoi 4.195–4.108 and Smith's source column.
- **§4.2(i), §7 A, §9.** Macchiarelli 2020 is now read (point 5).
- **§5.** OK. The Beauvilain numbers (7.18 ± 0.69 etc.) were found on pp. 166–167.
- **§6 point 5.** This point needs the conditional (point 2).
- **§9.** Remove the Macchiarelli row.

## Cross-cutting issues

1. **The keys differ between areas.** The user should pick one.
   - Orrorin: area (a) says "upright with climbing", area (d) §6 says "unclear / argued".
   - _A. africanus_ (Sts 14): area (c) says "upright on the ground, climbing argued", area (d) says "argued".
   - Sahelanthropus: area (a) says "unclear / argued" for both skull and femur; area (d) puts its ulnae under "upright with climbing if accepted".
   - The quotes support the area (a)/(c) wording. Orrorin's climbing claim rests on the describers alone (Pickford 2002, "probably also capable of climbing trees"), and the "how human-like" dispute is about the gait, not about bipedality.
2. **Independence clusters to state on cards.**
   - **Prang/Williams/DeSilva/Meyer/Spear:** Prang 2019, Prang 2021, Williams 2021, Williams 2026, Prabhat 2021, DeSilva 2018, McNutt 2021, Haile-Selassie 2025.
   - **Macchiarelli/Wood:** Macchiarelli 2020, Cazenave 2025.
   - **MPFT:** Brunet 2020, Daver 2022/2024.
   - **Clarke/Wits:** Heaton, Beaudet, Crompton, Granger, Carlson.
   - **Ruff:** Ruff 2016, Carlson 2026.
   - **Kivell/Skinner:** Kivell 2015, Georgiou 2020, Syeda 2025.
   - **Leakey/Spoor:** Hanegraef 2024 and the Kenyanthropus namers.
3. **The directionalist / Lovejoy side** (australopith ape-like traits are leftovers) still has **no readable primary source**, as area (d) says. Until one is read, cards must say "the opposing view is reported only by its critics".
4. **Third-party or author-site copies in the folder.**
   - `williams-2020-…pdf`: DeSilva's Dartmouth site, but DeSilva is not an author. Cite by DOI.
   - `berger-2010-…pdf`: publisher PDF on co-author Churchill's department site.
   - `haileselassie-2012-…pdf`: co-author Levin's lab site. This matches the grasslands precedent of accepting Levin-lab copies.
   - `wolpoff-2006`: publisher (paleoanthro.org), all rights reserved.
   - No copy was found on a course page or a file-sharing host.
   - `evolhumsci-2022-hominin-foot-variation.pdf` is in the folder, but none of the four notes lists it.
5. **Cast flag.** Of the hominin specimens on Commons, only `Mrs Ples.jpg` (Sts 5), `Australopithecus sediba.JPG` (MH1) and probably `Litte Foot, Skull.JPG` show originals. Every Toumaï, Orrorin, Ardi, Taung, Lucy and Selam file read is a cast, a reconstruction, a drawing, or unstated.
6. **Smith & Reynolds 2026** (CC BY) checks out against the papers for every 7–3.8 Ma pin. It is better than PBDB at Aramis (5 km), _kadabba_ (7 km) and TM 266 (2 km). Its coding of the _kadabba_ toe as "cf., tentative" should reach the card.

## Coverage: ages the notes left unsourced (†)

- **_A. afarensis_ range.**
  - Prang 2015 (_Sci. Rep._, CC BY, read), p. 1: "Australopithecus afarensis (3.8–2.9 Ma)".
  - Sekhavati et al. 2026 (_AJBA_, CC BY, read), Table 1: "3.9–3.0" (FAD–LAD; citing Kimbel & Delezene 2009 and others).
  - Both are secondary. Show ~3.9/3.8–3.0/2.9 Ma.
- **_Paranthropus_ ~2.7 Ma.**
  - Prang 2015, p. 2: "Paranthropus (~2.7–1.2 Ma)". This is the genus, not _P. aethiopicus_ by name.
  - Sekhavati 2026 Table 3 node N10 "LCA of Paranthropus 2.7" is a model node, so do not use it as a fossil date.
  - Rowan & Wood 2024 Fig. 2 plots _P. aethiopicus_ only as a chart bar, with no number.
  - **The _P. aethiopicus_ / KNM-WT 17000 age stays unsourced.** Walker 1986 is unread.
- **_A. garhi_ ~2.5 Ma.** No read paper gives a number. Rowan & Wood 2024 names it ("at least two (Australopithecus afarensis and Australopithecus garhi)", p. 3) and plots it in Fig. 2. **Stays unsourced.** Asfaw 1999 is unread.
- **Also available.** Prang 2015 p. 2 gives _A. africanus_ "(~2.5–2.0 Ma)", and Sekhavati gives 3.0–2.1. Neither matches the Sterkfontein cosmogenic camp; show them as the young-age camp's figure.

## Decisions only the user can make

1. **Keys:** settle Orrorin and _A. africanus_ (cross-cutting issue 1).
2. **Pickford 2002 Fig. 1 / Williams 2026 Fig. 7 Orrorin panel:** accept Williams' CC BY claim, given MNHN's general CC BY statement, or link only?
3. **Beauvilain 2008 Fig. 2** (the only photo of the original Toumaï in the field): its PDF prints no licence. Use it, ask, or link only?
4. **Author-site copies:** may Berger 2010 (Duke) and Haile-Selassie 2012 (Levin lab) be quoted?
5. **Taung pin:** accept −27.619, 24.633 (WHS 915-003 via Wikidata, consistent with Kuhn 2016 Fig. 1), given Kuhn's contradictory abstract?
6. **Coordinates:** adopt Smith & Reynolds 2026 over PBDB for all 7–3.8 Ma pins?
7. **Holds:** keep _Ar. kadabba_ and Kanapoi out until a describing paper is read, or ship them with "first description not read"?
8. **Unsourced ages:** leave out _A. garhi_ and the first _Paranthropus_ / _P. aethiopicus_ until Asfaw 1999 and Walker 1986 can be read (library copies)?
