# Horses (#1772): independent second check of the research notes

Checked 2026-12-14. Each area was checked by a checker that had not written it. Every cited PDF in this folder was re-extracted from scratch (`pdftotext -layout` and `-raw`), and every quoted string was searched after normalising ligatures, hyphens, dashes and whitespace. Each hit was then read in context for its page, subject, hedges and attribution. Other sources: Crossref (`curl -4`), mEDRA for Wolf 2012, DataCite/Zenodo for the Outram 2021 preprint, the Wikimedia Commons API (batched `imageinfo`/`extmetadata`) and the PBDB API. The rulings already in decisions.md were applied. Rulings arising from this check are added to decisions.md under "Second check".

Key stages: 1 four front toes, low-crowned / 2 three toes, low-crowned / 3 three toes, high-crowned / 4 one toe, high-crowned / 5 domestic.

**Verdicts:** PASS means every quote and fact checks. FIX means usable after the stated correction. DROP means dropped by decisions.md, or not supportable.

## Summary

| area                         | notes file                         | finds/items | PASS | FIX          | DROP                                               |
| ---------------------------- | ---------------------------------- | ----------- | ---- | ------------ | -------------------------------------------------- |
| a, Eocene–Oligocene          | notes-a-early.md                   | 9 finds     | 3    | 5            | 1 (Mesohippus, already dropped)                    |
| b, Miocene–Pliocene          | notes-b-miocene-pliocene.md        | 9 finds     | 2    | 7            | 0                                                  |
| c, Equus, DNA, domestication | notes-c-equus-dna-domestication.md | 9 finds     | 1    | 7            | 1 (Wally's Beach as its own card; fold into Botai) |
| d, syntheses                 | notes-d-syntheses.md               | 34 items    | 16   | 18 (8 minor) | 0                                                  |

**Counts.** Finds (areas a–c): 6 PASS, 19 FIX, 2 DROP, which leaves 25 usable finds. Synthesis items (area d): 16 PASS, 18 FIX.

**No invented text.** Every quote in all four notes was found in its paper. One page number was wrong in c, and four McHorse manuscript pages and three Famoso pages were wrong in b and a. Every problem was a trimmed quote, a lost hedge, a misattribution (a paper reporting someone else's finding, given as its own), a wrong number, or a picture that is not what it claims to be. No DOI has a correction or retraction.

## Most important corrections (all areas)

1. **Simpson is not "the ladder" in any source read (d-3.1).** Cirilli 2022 p. 2 says Simpson's scheme "was vertical rather than horizontal in its view of North American equid evolution, with limited attention paid to the extension of North American taxa into Eurasia and Africa". That is about geography, not a ladder. The notes trimmed the second half. Janis & Bernor (p. 1) and MacFadden 2005 (p. 1729) put Simpson with the bush. This replaces the earlier ruling.
2. **Haringtonhippus is rejected by Barrón-Ortiz et al. 2019, not by Cirilli (d-1.11, c-3).** Barrón-Ortiz et al. write "our results suggest that Haringtonhippus should be considered a synonym of Equus" (p. 10). Its last dates are uncalibrated ¹⁴C ages. The Gypsum Cave date is Weinstock et al. 2005's, reported by Heintzman.
3. **Botai has a published reply, now read in full.** Outram, Bendrey, Evershed, Orlando & Zaibert 2021, a Zenodo preprint, CC BY 4.0, doi:10.5281/zenodo.5142604, cited by Librado 2024 p. 819. See "Addendum" under area (c). The "hunted" side regains its hedges ("at face value"; "we suggest that"). The mortality quote is on p. 2 and is Levine's and Olsen's result.
4. **Solounias's five digits has a reply (b-8, d-key caveat 3).** Vincelette et al. 2023 accept proximal remnants ("This supports the insightful conjecture [18]", p. 5) and reject distal ones ("do not support the hypothesis of [18] regarding the retention of distal remnants of the side digits", p. 17).
5. **Ages that need care.**
   - Hagerman: Bernor 2019 prints 3.3 Ma (p. 2), ~3.19 Ma (p. 13) and 3.7 Ma (Table 2), all without a source. Only the bed range of 4.18–3.11 Ma (Ruez 2009a) is sourced.
   - Ashfall: 11.86 ± 0.13 Ma is a zircon maximum age (Smith 2018), against Janis & Bernor's biochronological "ca. 11 Ma".
   - The Old World hipparion datum is three-way: Sun's 11.5 Ma at Guonigou, resting on a "potential" M3; Janis & Bernor's "ca. 11.2 Ma in Europe and China"; and Pannonian C at 11.4–11.0 Ma.
   - Klondike: lead with ~9,200 cal BP. The ~5,700 cal BP signal is only "perhaps", and the authors call the gap "concerning".
6. **Second-hand claims shown as findings.**
   - Ashfall's herd of mixed three-toed and one-toed _Pliohippus_ comes from Voorhies 1994 and Tucker 2014, via Janis & Bernor and McHorse.
   - Höwenegg's ~295 kg is Bernor 1997, via Janis & Bernor, and the quote was not verbatim.
   - The Epihippus "gave rise to" ladder is MacFadden 1998, via Kelly & Murphey.
   - The 4.5–4.0 Ma _Equus_ ancestor is Orlando 2013, via Cirilli.
7. **Trimmed quotes.**
   - Famoso's Miohippus conclusion: quote the abstract.
   - Janis & Bernor on F:AM 116128: "it seems more likely that this individual would represent a specimen of Pliohippus".
   - Murchie's climate sentence: its subject is "the rise of mesic-hydric woody shrub DNA during the Allerød oscillation", and the same paragraph also supports "both bottom-up and top-down pressures".
   - Taylor 2023 on the Lakota: "one possible implication of this finding is that".
8. **Pictures that are not what they seem.**
   - `Natural_History_Museum,_London_Hyracotherium.jpg` is a life model.
   - `Pliohippus_Pernix.jpg` is a cast.
   - `Equus simplicidens UMNH.jpg` has mixed Idaho and Nebraska categories, so it is not Hagerman.
   - The two Commons _Hippotherium_ files come from Bernor et al. 2018 (RIPS), whose licence is unconfirmed.
   - The ROM _Equus_ mount may be a cast.
9. **Story notes in area d.**
   - "Horses began in North America" contradicts Janis & Bernor p. 2 ("Equids likely originated in the Old World").
   - "Spanish ships" and "for a century museums showed a ladder" appear in no source read.
   - "Great Plains" should be "North America".
   - Key stage 3 must read "(equines)", not "(grazers)".

## Process notes (for the record)

- One checker's first batch of Crossref requests sent a User-Agent that contained the project name. It used none after that. No personal data was sent.
- The area (c) researcher saved two Cloudflare challenge pages and one 403 page into `papers/horses/` under PDF names, and then removed them. It also removed one stray file in `/tmp`. These were its own failed downloads, not existing files.
- `solounias-2018-rsos-horse-manus.pdf` and `solounias-2018-rsos-horse-manus-digits.pdf` are byte-identical duplicates. Both were left in place.
- New PDFs added in this pass: `gazin-1936-procusnm-hagerman-horses.pdf` and `bernor-2019-fevo-early-equus.pdf` (area c researcher), and `outram-2021-zenodo-botai-rebuttal.pdf` (this check).

---

# Details by area

## Area (a): Eocene–Oligocene horses (notes-a-early.md)

Method: all ten PDFs re-extracted on 2026-12-14 with `pdftotext -layout` and `-raw` into `scratchpad/horses-check/a-txt/` and `a-raw/` (earlier extractions not used). Every double-quoted passage in the notes (111 of them) was searched automatically against the raw text, after normalising ligatures, line-break hyphens, quote marks, dashes and whitespace; segments on either side of "…" and editorial brackets were searched separately. Misses and page doubts were then read by hand in context. Pages were mapped from the PDF page breaks to the printed folios: D'Ambrosia, Tissier & Smith, Franzen, Campisano are article pages = PDF pages; Bronnert & Métais PDF p. 5 = 278 (offset 273); Remy PDF p. 4 = 526 (offset 522); Smith 2024 PDF p. 1 = 859; Kelly & Murphey PDF p. 1 = 8; Famoso PDF p. 1 = 1060; Murphey 2018 PDF pp. 1–2 are a corrigendum, PDF p. 3 = article p. 1. Crossref read for all 9 DOIs and the 5 "not readable" DOIs (incl. `update-to`, `updated-by`, `relation`). Printed licences read in each PDF. PBDB: 9 collections checked with `colls/single` plus `occs/list`. Commons: 19 named files read in one `imageinfo/extmetadata` batch.

| find                                  | verdict                                                                                              | key stage                                                                                                                 |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 1 `sifrhippus-sandrae-petm`           | FIX (the ~44% figure is conditional)                                                                 | 1, inferred (no toe or crown wording in any paper read)                                                                   |
| 2 `arenahippus-etm2-dwarfing`         | PASS (one page slip)                                                                                 | 1, inferred                                                                                                               |
| 3 `hyracotherium-leporinum`           | FIX (Bronnert & Métais place it in Equoidea, not just Hippomorpha; one Commons file is a life model) | unknown; 1 at most inferred                                                                                               |
| 4 `eurohippus-messel-fetus`           | FIX (minor: naming sources; PBDB claim)                                                              | 1, inferred. The quoted hind foot (metatarsals II–IV) does not decide the stage: stages 1 and 2 both have three hind toes |
| 5 `propalaeotherium-hassiacum-messel` | PASS as a thin card, stomach claim dropped (decisions.md)                                            | 1, inferred; teeth "brachylophodont" quoted (genus diagnosis)                                                             |
| 6 `propalaeotherium-sudrei-aumelas`   | PASS (minor attribution of the diagnosis)                                                            | teeth low-crowned quoted ("brachylophodont"); toes not documented (quoted). Stage 1 or 2 cannot be shown                  |
| 7 `epihippus-rancho-mission-viejo`    | FIX (size figure is not from these teeth; ladder is MacFadden 1998 as summarised)                    | teeth low-crowned quoted; toes not in the paper. Stage 2 inferred at best                                                 |
| 8 `miohippus-annectens-turtle-cove`   | FIX (three pages wrong; trimmed conclusion quote)                                                    | 2: teeth "low-crowned" quoted, toes inferred                                                                              |
| 9 `mesohippus-white-river`            | DROP (decisions.md: no White River paper read)                                                       | (2, inferred) not used                                                                                                    |

Counts: PASS 3, FIX 5, DROP 1.

### Most important corrections

1. **Find 1, ~44%:** D'Ambrosia p. 2 makes it conditional: "Assuming pre- and post-PETM environmental conditions were equal, pre- and post-PETM body size could also be assumed as equal. In this case, on the basis of a comparison between mid- and post-PETM body size cited in the high-resolution study of Secord et al. (10), the extent of early equid PETM dwarfing may have reached ~44%." The card should say "at least 30%" (Secord, via D'Ambrosia) and give 44% only with "if pre- and post-PETM sizes were equal".
2. **Find 7, size:** "M1/2 length is about 8.5 mm (Table 5, p. 16)" is wrong. Table 5 (p. 16) is "Combined dental measurements … of middle Eocene specimens of Epihippus gracilis and Epihippus uintensis", pooled from eight earlier papers and this one; 8.50 is the M1 mean, n = 6. The Rancho Mission Viejo teeth are in Table 7 (p. 19): M1 or 2 lengths (ap) 7.36, 7.95, 8.19 and 8.50 mm.
3. **Find 8, trimmed quote:** "only Miohippus annectens, the genotype and first species recognized in the Turtle Cove [assemblage]" cuts the sentence before "… Member, can be recognized as the sole species of equid in the Turtle Cove assemblage (Marsh, 1874)" (p. 1066). That wording contradicts the paper's own Mesohippus result, so it is a slip in the paper. Quote the abstract instead (p. 1060): "Only two species of equid, one Miohippus and one Mesohippus, in the Turtle Cove Member can be identified, therefore only Miohippus annectens, the genotype and first species described from the region, can be recognized as the sole Miohippus species known from the Turtle Cove assemblage." Also, three quotes are on p. 1066, not 1067 (p. 1067 holds only the acknowledgments and references).
4. **Find 3, placement:** Bronnert & Métais put Hyracotherium under "Suborder HIPPOMORPHA … Superfamily Equoidea Gray, 1821 … Family incertae sedis" (systematics headings, pp. 281–288). So their view is "an equoid of uncertain family", and this is what Tissier & Smith contradict ("must be excluded from Equoidea, and even from Hippomorpha", p. 4). The notes' "Family incertae sedis within Hippomorpha" loses that contrast.
5. **Find 3, picture:** Commons `File:Natural_History_Museum,_London_Hyracotherium.jpg` is in the categories "Hyracotherium life restorations" and "Mammal life restorations of the Natural History Museum, London". It is a life model, not a specimen. Do not use it as a fossil photo.
6. **Find 7, ladder:** Kelly & Murphey bracket the "gave rise to" passage with "(MacFadden, 1998)" at both ends (p. 8). Label it "Kelly & Murphey 2016, summarising MacFadden 1998", not as their own view. The same goes for the Mesohippus "became abundantly represented" sentence (find 9).

### Pictures

| file                                                                   | licence                                                                        | what it shows                                                                                                            | verdict                                                                                                                       |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Sifrhippus sandrae LACM.jpg                                            | CC BY-SA 4.0, Jonathan Chen (2022)                                             | "Skeletal mount of Sifrhippus sandrae (LACM 3340/42885) on display at the Natural History Museum of Los Angeles County." | Matches the notes. A mount; locality and PETM level not stated.                                                               |
| Sifrhippus sp..JPG                                                     | CC BY-SA 3.0, Eduard Solà                                                      | "Sifrhippus sp. restoration in the Naturhistoriska Riksmuseet, Stockholm" (category "Equidae life restorations")         | A restoration. Not a fossil; agree with the notes.                                                                            |
| Hyracotherium leporinum.jpg                                            | Public domain (1841), Richard Owen; source a blog                              | "Owen's illustration of the second Hyracotherium fossil found."                                                          | A drawing, historic image only. The description says "second … fossil", so do not caption it as the holotype.                 |
| Natural History Museum, London Hyracotherium.jpg                       | CC BY-SA 4.0, Ricardalovesmonuments (2022)                                     | Description only "Natural History Museum, London"; categories "Hyracotherium life restorations"                          | **Reject as a specimen photo:** it is a life model.                                                                           |
| Pliolophus vulpiceps.JPG                                               | CC BY-SA 3.0, Ghedoghedo                                                       | "Fossil of Pliolophus, an extinct mammal-- Took the photo at Natural History Museum, London"                             | Matches. No specimen number; "probably the holotype" stays unverified.                                                        |
| Eurohippus with fetus.PNG                                              | CC BY 2.5 (Commons tag); authors Franzen, Aurich, Habersetzer; source PLOS ONE | Fig. 2 caption verbatim: SMF-ME-11034, "shoulder height ca. 30 cm"                                                       | Matches the paper's Fig. 2. The paper itself is CC BY (Crossref: CC BY 4.0). Credit the paper and photographer Sven Tränkner. |
| Urpferd, Stute mit Fötus 01.jpg and 05.jpg (02–04 not read)            | CC BY-SA 4.0, JensKunstfreund                                                  | "mare with fetus (Eurohippus messelensis), Middle Eocene, Hessian State Museum, Darmstadt, HLMD-Me 8989"                 | Matches: a different specimen (Franzen p. 2). Per decisions.md, label as another specimen or leave out.                       |
| Eurohippus parvulus with embryo 45.jpg                                 | CC BY-SA 4.0, Ghedoghedo (2017)                                                | "Took the picture at Museum Mensch und Natur, Munchen"; no specimen number                                               | Unverified as BSP.1985.L62; agree with the notes.                                                                             |
| Kleines Messeler Urpferd mit Mageninhalt.jpg                           | CC BY-SA 4.0, JensKunstfreund                                                  | "Kleines Messeler Urpferd (Eurohippus messelensis) mit Mageninhalt (Traubenkerne) … HLMD-Me 7582"                        | Matches the notes. Per decisions.md, never caption the grape seeds to a genus. Not for use.                                   |
| Propalaeotherium hassiacum - Naturmuseum Senckenberg - DSC02245.JPG    | CC0, Daderot                                                                   | "Exhibit in Naturmuseum Senckenberg"; category "Propalaeotherium hassiacum fossils"                                      | Matches. No specimen number, may be a cast.                                                                                   |
| Urpferd (Propalaeotherium hassiacum) im Senckenberg Naturmuseum 01.jpg | CC BY-SA 4.0, JensKunstfreund                                                  | "Ancient horse (Propalaeotherium hassiacum) at the Senckenberg Natural History Museum"                                   | Matches. No specimen number.                                                                                                  |
| Palaeotherium magnum skeleton complete.JPG                             | CC BY-SA 3.0, Ghedoghedo                                                       | "Fossil of Palaeotherium … Musee d'Histoire Naturelle, Paris"                                                            | Matches; a different taxon, as the notes say.                                                                                 |
| Epihippus sp.jpg                                                       | CC BY-SA 3.0, Ghedoghedo (2011)                                                | "Fossil of Epihippus sp. … De Groene Poort, Boxtel" (category Oertijdmuseum)                                             | Matches. Origin unknown.                                                                                                      |
| Orohippus pumilus - AMNH - DSC06339.JPG                                | CC0, Daderot                                                                   | "Exhibit in the fossil collection of the American Museum of Natural History"; category "Equidae skeletal mounts"         | Matches. No specimen number in the description; check the label in the photo before naming AMNH 12648.                        |
| Miohippus fossils.jpeg                                                 | Public domain (PD-author), Ted Fremd, via CalPhotos                            | "Miohippus fossils, University of California Museum of Paleontology."                                                    | Matches. No specimen numbers or locality.                                                                                     |
| Pbjohnday, John Day Fossil Beds National Monument.jpg                  | Public domain (PD-USGov-NPS), Doris Tischler, 1980s                            | Mural "John Day Paleobiome. Turtle cove localities", key includes "Three-toed 'horse' Miohippus"                         | Art, not evidence. Agree with the notes.                                                                                      |
| Mesohippus sp partial skeleton.jpg                                     | CC0, Smithsonian NMNH nmnhpaleobiology_3439461                                 | "Mesohippus sp partial skeleton"                                                                                         | Matches; find dropped. Smithsonian locality not checked.                                                                      |
| Mesohippus-teeth-Badlands-USA.tif                                      | CC BY-SA 4.0, DagdaMor (2023)                                                  | "Teeth of Mesohippus, Badlands, USA, Oligocene, … Paläontologisches Museum of Zürich University"                         | Matches; find dropped.                                                                                                        |

Not checked: the John Day "Three-toed horse" file (the notes give no file name).

---

### 1 Sifrhippus sandrae, PETM (D'Ambrosia 2017; Tissier & Smith 2026; Bronnert & Métais 2023) — FIX

All quotes verbatim on the stated pages: D'Ambrosia p. 1 (PETM ~56 Ma, ~180,000 years), p. 2 (at least 30%, 76% rebound; ~44%), p. 5 (Secord on temperature). Tissier & Smith p. 1 (abstract; the Hyracotherium/"Eohippus" paragraph; refs 6 and 7–9), p. 3 (Pliolophus with junior synonyms Sifrhippus, Minippus, Arenahippus; "Included species: … P. sandrae (Gingerich, 1989)"), p. 4 ("Pliolophus, senior synonym of Sifrhippus and Arenahippus, is now considered as a stem-perissodactyl instead"). Bronnert & Métais p. 289 (Family Equidae / Genus Sifrhippus; type species H. sandrae; "cf. Sifrhippus sandrae … IRSNB-M-130 … Erquelinnes").

- **Fix:** the ~44% is conditional (see correction 1). Keep "may have reached" and add the assumption.
- Add if useful (Tissier & Smith p. 4): "Arenahippus was also recently recovered as a nonequoid perissodactyl by Rose et al. (21), but not Sifrhippus." Their own analysis moves both.
- Tissier & Smith p. 7 (Methods) also note Minippus index as a junior synonym of Sifrhippus sandrae (ref. 62), which explains why PBDB files the occurrences under _Sifrhippus index_.
- PBDB: col:154251 "WW-71", 44.156109, -107.870003, Willwood, Washakie County, ref Rose et al. 2012 "Earliest Eocene mammalian fauna from the Paleocene-Eocene Thermal Maximum at Sand Creek Divide"; occurrence "Hyracotherium sandrae → Sifrhippus index". col:15591 FG061, 44.637619, -108.426659, Big Horn County, Gingerich 1991; same identification. col:87947 Erquelinnes, 50.333332, 4.283333; "cf. Sifrhippus sandrae → Sifrhippus index" (Missiaen et al.). All match the notes.
- Crossref: D'Ambrosia matches (Sci Adv 3(3): e1601430; issued 2017-03-03; no licence in Crossref; CC BY-NC 4.0 printed p. 1). Tissier & Smith match (PNAS 123(4): e2519690122; issued 2026-01-12; CC BY-NC-ND 4.0 in Crossref and printed p. 1). No updates or retractions.

### 2 Arenahippus pernix, ETM2 (D'Ambrosia 2017) — PASS

All quotes verbatim: p. 1 (ETM2 ~53.7 Ma; "dwarfing" definition), abstract ("ETM2 (~53 Ma)"), p. 3 (3.63 ± 0.25, 37.71 mm², ~7.70 kg, ~14% to ~6.60 kg, ~20% rebound to ~7.93 kg), p. 4 (n = 57; ~14% vs ~30%), p. 6 (WT section coordinates; taxonomy disagreement with Froehlich). "±2σ" is printed as "±2s" in the text layer (a font issue); fine.

- Minor: "mid-to-late Wasatchian (p. 7)" is on p. 6; the sampling quote "restricted to Arenahippus … relatively high molar crowns" runs pp. 6–7. The notes' reading of "relatively high molar crowns" (enough enamel to sample, not hypsodonty) is right: the sentence is about isotope sampling.

### 3 Hyracotherium leporinum (Bronnert & Métais 2023; Tissier & Smith 2026) — FIX

Verbatim: B&M p. 288 (holotype BMNH M16336; "Type locality. — Herne Bay (Kent, United-Kingdom), MP8-9"; distribution Mutigny, Avenay MP8-9, Prémontré MP10), p. 280 ("the holotype partial skull of Hyracotherium leporinum from Kyson (England)"), p. 289 ("Hyracotherium is larger than Sifrhippus sandrae."), p. 313 (Froehlich 2002 as reported; "might be a North American equid"), p. 278 (often synonymized), pp. 281–282 (Hooker 1994 resurrected; Froehlich: Pliolophus "might be the only European species belonging to the Equidae"). Tissier & Smith p. 2 (genus account; "Included species: no other species. Distribution: United Kingdom, France."), p. 4 ("must be excluded from Equoidea, and even from Hippomorpha (even in the strict consensus tree)"), p. 1 (Significance).

- **Fix 1:** B&M's placement is Superfamily Equoidea, Family incertae sedis (see correction 4). They also put Pliolophus and Cymbalophus in Equoidea, family incertae sedis, and Sifrhippus in Equidae.
- **Fix 2:** the NHM London Commons file is a life model (see the pictures table).
- Minor: the Fig. 7 caption ("Teeth of Hyracotherium leporinum … from Mutigny and Avenay") is on p. 289, not 288.
- Type locality: the contradiction is real (p. 288 vs p. 280). B&M's own reference list leans to Herne Bay: Owen 1841 is "Description of the fossil remains of a Mammal (Hyracotherium leporinum) … from the London Clay", while "the Eocene Sand at Kyson" is Owen 1842 on H. cuniculus (now Cymbalophus, type locality Kyson, p. 286). Reference titles are not a reading of Owen. Keep the decisions.md ruling ("both, or neither").
- Crossref: B&M matches (Geodiversitas 45(9); issued 2023-06-08; no licence); "© Publications scientifiques du Muséum" printed. No updates.

### 4 Eurohippus messelensis fetus (Franzen 2015; Smith 2024; Remy 2019) — FIX (minor)

All Franzen quotes verbatim on the stated pages: p. 1 (abstract; "Propalaeotherium parvulum, which was subsequently synonymized"), p. 2 (SMF-ME-11034; HLMD-Me 8989 "relatively well preserved, although the thorax is rather disarticulated"; "virtually complete"), p. 5 (metatarsals II-IV), p. 6 (dP4; Table 1 values match), p. 10 (birth imminent; death not birth-related), p. 11 (5–6.5 kg [22]; ≥200 days), p. 12 ("15 of 39 … eight of the 15 mares were pregnant"; "oldest but also the best preserved fetus"). Fig. 2, 5 and 7 captions match (Fig. 5 is dP4 and right dP1). Smith 2024 p. 860 (48.06 Ma; at least 47.22 Ma) and p. 871 (>50 specimens) verbatim.

- **Fix (names):** Remy 2019 does not simply use _E. parvulus_. Its appendix table (p. 568) heads the Messel sample "Eurohippus parvulus messelensis", a subspecies. Smith 2024's taxon list (p. 933) says: "E. messelensis is sometimes alternatively considered a sub-species of E. parvulus (Laurillard 1849)". Use these two for the naming dispute.
- **Fix (PBDB):** col:22701 Messel (49.9333, 8.7333, MP 11) lists only "Propalaeotherium sp." among horses, with no Eurohippus and no P. hassiacum. PBDB's taxonomy has both "Eurohippus parvulus" (37 European occurrences, none at Messel) and a misspelled "Eurohippus messlense (Haupt 1925)". So don't cite PBDB as using _parvulus_ for the Messel horse.
- Key stage: the hind-foot quote is right, but three hind metatarsals are true of stages 1 and 2 alike. Keep it as "hind foot: three toes (quoted)" and the stage as 1, inferred. (decisions.md says "inferred, except where quoted (the Messel fetus…)": see proposed ruling.)
- Crossref: Franzen matches (PLOS ONE 10(10): e0137985; 2015-10-07; CC BY 4.0). Smith matches (104(4): 859–940; CC BY 4.0, printed PDF p. 76 = p. 934). No updates.

### 5 Propalaeotherium hassiacum (Smith 2024; Remy 2019; Tissier & Smith 2026) — PASS (thin)

Verbatim: Remy p. 528 ("Pr. hassiacum Haupt, 1925" among included species; diagnosis "Small to large equoids … brachylophodont dentition"); Tissier & Smith p. 4 ("The genus Propalaeotherium is here paraphyletic … and should thus be entirely revised"); Smith p. 871 (">50 specimens"). Stomach claim dropped per decisions.md.

- Minor: Remy prints the diagnosis as "Emended diagnosis of genus (according to Remy et al. 2016)". Cite it as Remy et al. 2016, as given in Remy et al. 2019, p. 528.
- Possible toe evidence for the genus (not for this species): Bronnert & Métais Appendix 1 (p. 326) measures a "Metacarpe V" (MNHN.F.MA18002) of _Propalaeotherium gaudryi_. A fifth metacarpal fits four front toes, but the paper does not say so in words. Do not use it as a quote for stage 1 without a sentence that says it.

### 6 Propalaeotherium sudrei, Aumelas (Remy 2019) — PASS

All quotes verbatim with correct pages: p. 526 ("about 20 km west of Montpellier"; "attributed to the Lutetian stage"), p. 528 (holotype AUM 181; classification headings; Pachynolophinae remark), p. 555 (Escarguel 43.4 Ma; "post-cranial skeleton is not documented"; 11–34 kg; 26%, of "about 180 specimens"), p. 556 (MP 10–12; "near the base of the lineage leading to the Palaeotheriinae"). Tissier & Smith p. 4 and p. 6 verbatim.

- Minor: the diagnosis attribution as in find 5. The Pachynolophinae remark goes on: "The concept is nevertheless used here, for convenience".
- PBDB col:31717 is named "Aumelas 1", 43.616669, 3.616667, Ypresian–Lutetian; it lists "Propalaeotherium sudrei n. sp." and "P. cf. gaudryi". Matches.
- Crossref: Remy matches on authors, title and start page 525, but Crossref gives issue "1"; the PDF prints 41(13). Cite 41(13). No licence in Crossref; "© MNHN" printed. No updates.

### 7 Epihippus gracilis, Rancho Mission Viejo (Kelly & Murphey 2016; Murphey 2018; Campisano 2014) — FIX

Verbatim: p. 8 (abstract; ladder; "extremely rare"), p. 9 ("Detailed locality data…"; "about 48-45.5 Ma"), p. 10 (~47 Ma), pp. 15–16 (specimen list), p. 16 (both "low-crowned" sentences), p. 18 (Hanson / MacFadden; "tentatively recognize"). Murphey 2018 p. 29 and p. 30, and Campisano p. 15, verbatim.

- **Fix 1:** the size figure (see correction 2).
- **Fix 2:** the ladder attribution (see correction 6).
- Minor: "about 48-45.5 Ma" is Walsh's (1996b) age for member B "in northwestern San Diego County", not for the Orange County site. Say so, or give only "early Uintan".
- Minor: the specimen quote starts mid-list. The paper reads "RM1 or 2, OCPC 76439, 80084; LM1 or 2, OCPC 76440, 80097; …" (p. 15–16).
- Murphey 2018 is "Part 3: Marsupialia and a reevaluation of the Bridgerian-Uintan North American Land Mammal Age transition" (Crossref title); the equid sentences sit in that reevaluation. The PDF opens with a 2-page "PE Note: Corrigenda to Murphey et al. 2018" (17 January 2019): UCMP V- localities should read UW V- (University of Wyoming). It does not touch the quoted equid text. Its CC BY 4.0 line is on PDF p. 3 (article p. 1), not "PDF p. 2". Crossref has no relation or update for the corrigendum.
- PBDB: Rancho Mission Viejo is not in PBDB (no Epihippus collection in Orange County; "Mission Viejo" col:20080 is Blancan). col:16603 Mission del Oro (Upper), 32.9, -117.1, Uintan, and col:241740 SDSNH 4131 Legoland, 33.1267, -117.31, late Uintan–Duchesnean, both list _E. uintensis_ from Kelly & Murphey 2016. Matches.
- Licence: "© by the Rochester Institute of Vertebrate Paleontology" printed p. 8. No DOI. Campisano: CC BY printed; Crossref CC BY 4.0, PLoS ONE 9(7): e101516.

### 8 Miohippus annectens, Turtle Cove (Famoso 2017) — FIX

Verbatim and correct: p. 1061 (30.8–25.9 Ma; Whitneyan and Arikareean; "paraphyletic subfamily"; ~53.8 kg; eight species; "difficult to distinguish"; metatarsal facet), p. 1062 (202 teeth), p. 1066 ("lower-crowned anchitherine equids like Miohippus"; hypostyle; two species).

- **Fix 1 (pages):** "even in low-crowned equids like Miohippus", "there is no statistically significant evidence…" and "only Miohippus annectens…" are on p. 1066, not 1067.
- **Fix 2 (trim):** see correction 3. Use the abstract sentence (p. 1060).
- Minor: the metatarsal-facet sentence is attributed by Famoso to Prothero and Shubin 1989 and MacFadden 1998 (pp. 1061, 1066).
- PBDB col:17349 is named "John Day Unit A" (member Turtle Cove, Grant County, 44.6, -119.617, Whitneyan); it lists Miohippus sp. and Mesohippus sp. Name it as PBDB does.
- Crossref: matches (J. Paleontol. 91(5): 1060–1068; 2017-07-20; Cambridge Core terms). "Copyright © 2017, The Paleontological Society" printed. No updates.

### 9 Mesohippus — DROP

Per decisions.md. Spot-check: Kelly & Murphey p. 8 and Famoso pp. 1062, 1064, 1065, 1066 quotes verbatim ("M. bardii" is the paper's misspelling, p. 1065). PBDB col:17070 Big Basin Member (Upper), 44.9, -120.2, Wheeler County, Orellan 33.9–31.8 Ma, "Mesohippus cf. bairdi" (ref: Fremd 1994, personal communication). Matches.

### Not readable list (Crossref only)

Metadata matches for Secord et al. 2012 (Science 335(6071): 959–962), Froehlich 2002 ("Quo vadis eohippus?", Zool J Linn Soc 134(2): 141–256), Wood et al. (J Mamm Evol 18(1): 1–32; online 2010-08-05, so "2011" is the print year), Wilde & Hellmund 2010 (90(2): 153–162) and MacLaren 2021 (Proc R Soc B 288(1942): 20202465). No corrections or retractions on any of them.

### Disputes list

1. "Is the first horse a horse?": OK, but state B&M's side as "Hyracotherium an equoid of uncertain family, possibly a North American equid; Sifrhippus in Equidae".
2. Eohippus: OK.
3. Splitting versus lumping: OK. For Miohippus use the abstract sentence.
4. Eurohippus/Propalaeotherium: add the subspecies view (Remy appendix; Smith 2024).
5. Aumelas age: OK.
6. Ladder wording: attribute to MacFadden 1998 as summarised by Kelly & Murphey 2016.

### Quotes not found

None in the papers. Every quote attributed to a paper was found verbatim (one OCR variant: "±2s" for "±2σ"). The two problems are the trims (find 8 conclusion; find 1 ~44% without its assumption), not missing text. The only notes items not found in a paper are Commons descriptions, and those were all confirmed through the API.

---

## Area (b): Miocene–Pliocene horses, grasslands and teeth

Method: every quote in the notes was run against my own `pdftotext -raw` and `-layout` extractions of the PDFs in `papers/horses/` (files in `scratchpad/horses-check/b-txt/`). Before matching, ligatures, quote marks, dashes, line-break hyphens, whitespace and punctuation were normalised. Quotes with an ellipsis were matched fragment by fragment. Pages come from the PDF page breaks:

- Hulbert: pdf page = printed page.
- Smith, Carranza, Sun, Calderón, Vincelette, Janis & Bernor (J&B), Solounias and Semprebon: pdf page = article page.
- Wolf: printed page = pdf page + 184.
- Damuth & Janis: printed page = pdf page + 732.
- Ward thesis: printed page = pdf page − 11 (pdf 3–4 are pp. ii–iii).
- McHorse manuscript: MS page = pdf page − 1. Line numbers were read from the margin.

Every DOI was read in Crossref, including `update-to`, `updated-by` and `relation`. No paper has a correction or retraction. Wolf 2012 was checked through doi.org and mEDRA (see find 7). Eleven PBDB collections were re-read through the API. All 11 Commons files the notes name were read in one batched `imageinfo`/`extmetadata` request, with full descriptions and licences.

| find                                       | verdict                                                                   | key stage                                                                                                                                                                                                   |
| ------------------------------------------ | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| b-1 `parahippus-leonensis-thomas-farm`     | FIX (minor: McHorse page numbers)                                         | 2. Toes quoted at genus level: McHorse's own result. Teeth argued: Damuth & Janis's HI 2.02, their own review data.                                                                                         |
| b-2 `merychippus-primus-sheep-creek`       | PASS (one optional upgrade)                                               | 3. Teeth quoted: Hulbert's own finding. Toes can be quoted at grade level from J&B p. 4 (review statement) instead of "inferred".                                                                           |
| b-3 `anchitherium-carpetana-madrid`        | PASS                                                                      | 2, quoted. It is Calderón's introduction, not their finding.                                                                                                                                                |
| b-4 `ashfall-fossil-beds`                  | FIX (balance; the CC0 photo is now read)                                  | 3 for the three hipparionines, quoted. Ward 2023 cites McHorse 2017, Tucker 2014 and Voorhies 2015, so it is secondary.                                                                                     |
| b-5 `pliohippus-pernix-ashfall`            | FIX (attribution; McHorse pages; the Commons photo is a cast)             | Argued between 3 and 4. The Ashfall "both tridactyl and monodactyl" claim is reported by both J&B and McHorse, both citing Tucker 2014 and Voorhies 1994. F:AM 60803 is tridactyl by J&B's own observation. |
| b-6 `hippotherium-weihoense-linxia`        | FIX (J&B's China record missed; a caution is attached to the wrong claim) | 3. Toes inferred from J&B's group statement; crowns from Sun's group statement.                                                                                                                             |
| b-7 `hippotherium-primigenium-howenegg`    | FIX (body-mass quote not verbatim and second-hand; a hedge dropped)       | 3. Toes quoted from Wolf's Italian abstract (background statement). Crowns from the group.                                                                                                                  |
| b-8 `laetoli-hipparion-trackway`           | FIX (minor: citation details; "reply" wording)                            | 3. Toes quoted from Vincelette's abstract (common description). Trackmaker identification goes back to Renders 1984 and Renders & Sondaar 1987.                                                             |
| b-9 `dinohippus-mexicanus-rancho-el-ocote` | FIX (skull number misdescribed; J&B hedge trimmed)                        | 4, argued. Teeth are Carranza's own finding. Toes come only from other specimens (Solounias's own description; J&B's report), none from this species or site.                                               |

Counts: PASS 2, FIX 7, DROP 0.

---

### Most important corrections

1. **Carranza's skull number (b-9) is a 3–3 split, not one stray caption.**
   - "MPGJ 1682" appears three times:
     - p. 4 text: "It is a partial skull, MPGJ 1682".
     - p. 5 "Locality and age": "The specimen MPGJ 1682 partial skull collected in the locality Zac Juch 30 El Mixtón".
     - p. 5 "Description": "The skull (MPGJ 1682) on the left side is slightly squashed".
   - "MPGJ 1982" also appears three times:
     - p. 4, Fig. 2 caption: "MPGJ 1982 Dinohippus mexicanus, Zac Juch 30 Mixtón".
     - p. 5 "Referred specimen": "Zac Juch 30 Mixtón. MPGJ 1982, partial cranium with right region facial well preserved and P3-M3 and fragment of P2".
     - p. 12, Fig. 12 caption: "(A) MPGJ 1982 from ZAC Juch 30".
   - Crossref has no correction. The paper cannot settle it. The jaw from the same campaign is MPGJ 1683, which hints at 1682, but that is only a hint.
   - There is also a second slip: Fig. 2B is captioned "MPGJ 1683, ventral view of P3-M3", but MPGJ 1683 is the lower jaw (Fig. 3).
2. **J&B's F:AM 116128 hedge was trimmed (b-9).** The notes give it as evidence that _Dinohippus_ kept side toes. J&B go on (p. 10): "From its age, it seems more likely that this individual would represent a specimen of Pliohippus, but the well-preserved skull (of similar size to P. pernix) shows only a shallow dorsal preorbital facial fossa, and no evidence of a malar fossa, resembling the condition in Dinohippus." That doubt must go on the card.
3. **The Ashfall _Pliohippus_ toe claim is second-hand in both sources (b-5).**
   - McHorse MS l. 266–267 says the population "contains both tridactyl and monodactyl individuals [43]". Ref. 43 is Tucker et al. 2014.
   - J&B p. 9 cite "(Voorhies, 1994; Tucker et al., 2014)" for it and say the limbs "have not been studied in a quantitative fashion".
   - J&B also say of McHorse's specimen (p. 12): "Pliohippus was represented by a single specimen of P. pernix from Ashfall (University of Nebraska State Museum [UNSM] 52297), presumably one of the tridactyl individuals as its recorded TRI is barely less than the included hipparionins." Add this.
4. **J&B already put the first Old World _Hippotherium_ in China (b-6).** The notes give J&B only as "Pannonian C 11.4–11.0 Ma" (p. 4). J&B p. 5 also say: "Cormohipparion was the founding genus for Old World hipparions, although it was not the earliest known form, which was Hippotherium, known from ca. 11.2Ma in Europe and China (Bernor et al., 2017, 2018)". So the dispute is not Asia against Europe. It is:
   - Sun's 11.5 Ma, which is the age of the lower boundary of the Guonigou Fauna. The _H. weihoense_ record there is only "potential" (an isolated M3) plus an unprepared Bantu skull.
   - J&B's ca. 11.2 Ma in both regions.
5. **Sun's "this scenario should be seen as hypothetical" (p. 7) is attached to the wrong claim (b-6).** It qualifies the dispersal routes and the Cormohipparion–Hippotherium relationship: "due to the scarcity of occurrences of these earliest Old World hipparionines, particularly along the possible dispersal routes via Northern Eurasia, this scenario should be seen as hypothetical". It does not qualify the datum. Sun's own hedge on the datum is the start of that sentence: "(b) According to the current dating of its occurrence in East Asia, Hippotherium weihoense represents the earliest hipparionine in the Old World" (p. 7).
6. **The Höwenegg body-mass quote is not verbatim, and it is second-hand (b-7).**
   - The notes print "Hippotherium had a similar size (BM ∼295 kg) to a common zebra".
   - The text (J&B p. 13) reads: "Hippotherium primigenium, a basal Old World hipparionin from Höwenegg (late Miocene of Germany), was of a similar size (BM ∼295kg) to a common zebra (Equus quagga burchelli), but also evidenced a capacity for greater medio-lateral lumbar rotation (Bernor et al., 1997)".
   - Attribute it to Bernor et al. 1997 as reported by J&B.
7. **McHorse manuscript pages are off by one (b-1, b-5).** The line numbers are right. Lines 258–280 are on MS p. 13 and lines 281–295 on MS p. 14.
   - "MS p. 14, l. 266–268" should be **MS p. 13**.
   - "MS p. 14, l. 274–275" should be **MS p. 13**.
   - "MS p. 15, l. 293–294" and "MS p. 15, l. 295" should be **MS p. 14**.
   - MS p. 2, l. 18 is correct.
8. **Wolf 2012's DOI is valid (b-7).** doi.org's RA lookup returns `"RA": "mEDRA"`. mEDRA's CSL record matches: Wolf, Semprebon & Bernor; _Boll. Soc. Paleontol. Ital._ 51(3): 185–191; 2012. It is missing from Crossref only because it is registered with mEDRA. A Crossref bibliographic query finds no other DOI. Cite it with the DOI link. Separately, Crossref lists a newer Höwenegg monograph that could be useful: 10.1080/08912963.2022.2094261 (Historical Biology 35: 1376–1390, 2022; not read).
9. **Commons file `Pliohippus_Pernix.jpg` is a cast.** Its Credit field reads "Pliohippus Pernix (Cast)". Its categories include "Fossils of Nebraska". The notes flagged only its unknown museum and its age.

---

### Pictures (Commons, read 2026-12-14; description and licence in full)

| File                                                                                        | Licence, author                                                                                                                              | Description (verbatim, trimmed)                                                                                                                                                                           | Verdict                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Parahippus leonensis FLMNH.jpg                                                              | CC BY 4.0, Geekgecko (2025)                                                                                                                  | "Skeletal mount of the extinct horse Parahippus leonensis, Florida Museum of Natural History"                                                                                                             | Matches. No specimen number. It may be a composite or cast; keep the flag.                                                                                                                                                                                                               |
| Merychippus insignis.JPG                                                                    | CC BY-SA 3.0, Ghedoghedo                                                                                                                     | "Fossil of Merychippus, an extinct mammal- Took the picture at Museo di Paleontologia di Firenze"                                                                                                         | The description names the genus only; the species is in the file name only. A different specimen and species from b-2.                                                                                                                                                                   |
| Anchitherium sp. maxillary - Carpetana site - Madrid, Spain.jpg                             | CC BY-SA 4.0, PePeEfe (2018)                                                                                                                 | "Maxilar de Anchitherium sp. Yacimiento Carpetana (Madrid, España). Exposición temporal 'La colina de los tigres dientes de sable…' en el Museo Arqueológico Regional (MAR), Alcalá de Henares"           | Matches. Real Carpetana material, not one of the sectioned teeth.                                                                                                                                                                                                                        |
| Ashfall Fossil Beds - Teleoceras and Cormohipparion.jpg                                     | **CC0**, Ammodramus (2012)                                                                                                                   | "According to nearby signs, the '1' marker is on a young adult Teleoceras major, nicknamed 'Tusker' … The '2' marker is on the remains of a three-toed horse, Cormohipparion occidentale."                | **Now read in full.** Good in-situ picture. The species identification comes from the park signs.                                                                                                                                                                                        |
| Cormohipparion occidentale (sturdy three-toed horse) foot bones (… 11.83 Ma; Ashfall …).jpg | CC BY 2.0, James St. John (via Flickr)                                                                                                       | Exhibit text: "As you can see in these front feet of horse skeletons from the ash bed, most kinds had 3 toes but one has a single hoof"; "Stratigraphy: Cap Rock Member, Ash Hollow Formation … 11.83 Ma" | Matches. An exhibit photo, no specimen number. "11.83 Ma" is the uploader's figure.                                                                                                                                                                                                      |
| Pliohippus Pernix.jpg                                                                       | CC BY-SA 2.0, Claire H. (Flickr)                                                                                                             | Credit: "**Pliohippus Pernix (Cast)**"; description "8 million years old / Late Miocene"                                                                                                                  | **A cast.** Museum unknown. Do not use as the Ashfall herd.                                                                                                                                                                                                                              |
| Pliohippus pernix Wikipedia Juandertal.jpg                                                  | CC BY-SA 4.0, Juandertal                                                                                                                     | "Life reconstruction of Pliohippus pernix, based on work from Deb Bennett."                                                                                                                               | Life reconstruction. Not usable.                                                                                                                                                                                                                                                         |
| Hippotherium weihoense.jpg                                                                  | CC BY-SA 4.0 as tagged; author given as "Bernor R.L, Wang S., Liu Y., Chen Y. & Sun B. (2018) … Riv. It. Paleontol. Strat., 124(2): 361-386" | "Hippotherium weihoense IVPPV3113.3 skull lateral view"                                                                                                                                                   | Not the holotype (V 3113.1). The licence depends on the 2018 _RIPS_ article. RIPS articles in Crossref carry mixed licences (e.g. CC BY-NC-ND 4.0 in 2022, CC BY-SA 4.0 in 2023), and I could not find this article in Crossref. **Do not use until the article's own licence is read.** |
| Hippotherium primigenium 1.jpg                                                              | Same as above                                                                                                                                | "Hippotherium primigenium NHMW4229 skull lateral view"                                                                                                                                                    | Vienna (NHMW) specimen, not Höwenegg. Same licence caveat.                                                                                                                                                                                                                               |
| Laetoli trackway.jpg                                                                        | CC BY-SA 4.0, Chartep (2015)                                                                                                                 | "Laetoli footprints, Tanzania, 3,7 Ma. 1 - unexcavated; 2 - footprint tuff; 3 - older tuff …; 4 - faults; A, B - Hipparion; C - Hipparion foal; D - carnivore"                                            | **Now read in full.** A site diagram, not a photo. "3,7 Ma" is the uploader's figure.                                                                                                                                                                                                    |
| Dinohippus leidyanus skull.jpg                                                              | CC BY-SA 4.0, Ghedo                                                                                                                          | "Dinohippus leidyanus skull"                                                                                                                                                                              | A different species. No museum or specimen given.                                                                                                                                                                                                                                        |

Paper figures:

- Smith 2018 Fig. 3A is CC BY. The caption is verbatim: "(1) fully articulated fossils of Teleoceras major and (2) underlying medium-sized equid" (p. 5).
- Carranza's figures are CC BY, printed on p. 16: "Copyright © 2019 Carranza-Castañeda … Creative Commons Attribution License (CC BY)". Their captions match the notes.
  - Fig. 8 does not name a specimen in its caption. The text before it (p. 9) ties it to MPGJ 856.
  - The caption skull number of Figs 2 and 12 is the disputed "1982" (see above).
- Vincelette Figs 4 and 5 are both taken from ref. [37]: Fig. 4 "(from [37], p. 474, plate 12.16)" and Fig. 5 "(Image from [37], p. 474, fig. 12.18)". They are link only.

---

### b-1 _Parahippus leonensis_, Thomas Farm (Hulbert & MacFadden 1991; Damuth & Janis 2011; McHorse 2017): FIX (minor)

- Hulbert quotes are verbatim and on the stated pages:
  - p. 20: type and lost holotype, five crania, distribution, "relatively high crowned teeth, presence of cement", the outgroup sentence.
  - p. 23: muzzle width.
  - p. 32: habitat.
  - p. 11: Bader.
  - p. 51: sister group; "19 to 18 Ma".
- The type is from "Griscom Plantation, early (?) Hemingfordian, Leon County, Florida" (p. 20). The Thomas Farm quarry sample is "Gilchrist County" (p. 20). Correct as written.
- Damuth & Janis p. 753 is verbatim. It is their own HI compilation.
- McHorse MS p. 2, l. 18 is verbatim. The full sentence reads "without accounting for side digits, three-toed horses as late as Parahippus would have experienced physiologically untenable bone stresses". The fragment is fair for "three-toed".
- **Fix:** "MS p. 15, l. 293–294" and "MS p. 15, l. 295" should be **MS p. 14** (same lines).
- PBDB col:18597 confirmed: Thomas Farm, 29.700001, −82.599998, Alachua Fm, Hemingfordian, Gilchrist Co.
- Hulbert has no DOI and no licence beyond "Copyright © American Museum of Natural History 1991" (p. 1). Link only, as the notes say.

### b-2 "_Merychippus_" _primus_, Sheep Creek (Hulbert 1991): PASS

- All quotes are verbatim:
  - p. 2: paraphyly; "ca. 17.5 to 17.0 Ma".
  - p. 21: Fig. 6 caption, F:AM 69700.
  - p. 23: _M. gunteri_ type.
  - p. 32: distribution; "over 50 percent"; limb proportions; Radinsky.
  - p. 41: "very gracile metapodials"; sister groups; Stirton/Quinn; "diminish the likelihood".
  - p. 51: two morphs.
- "Very gracile metapodials" is one of four autapomorphies at node 13 (p. 41). It is not a toe count.
- Damuth & Janis p. 753 and Semprebon p. 2 are verbatim. Semprebon's sentence continues "even though some members of the genus Parahippus showed a slight enhancement in crown height", and their own p. 13 adds that "Merychippus, though more hypsodont than Parahippus, is not a highly hypsodont horse". This is useful for the hypsodonty-line caveat.
- **Optional upgrade (toes):** J&B p. 4 give a quotable grade-level statement: "while most of the Equinae retained the tridactyly seen in basal 'Merychippus' species, monodactyly evolved only within the Equini". J&B p. 4 also state: "'Merychippus' gunteri is the most basal equine, 'Merychippus' primus is the sister taxon to the grouping of the Equinae tribes". This is the review's own statement, not about F:AM 69700. Mark it "quoted for the grade".
- PBDB col:17920 confirmed: Greenside Quarry, 42.400002, −103.800003, Sheep Creek Fm, Hemingfordian, Sioux Co.

### b-3 _Anchitherium_, Carpetana (Calderón et al. 2026): PASS

- All quotes are verbatim:
  - p. 1: tridactyl/brachydont; Beringia MN3 → extinct MN7/8–MN9 ca. 11 Ma; 12 species, 9 endemic; "similar and stable".
  - p. 2: "shortly coexisted".
  - p. 6: 395 vs 250 days.
  - p. 9: climate "seems unlikely"; 2 Ma caveat; "less speciose"; Kaiser mixed feeder (reported).
  - p. 10: genus-level only; ages 13.8, 14.8 and 17.1 Ma.
- Table 1 (p. 3) confirms 8/17/0212.HC.3 m3, 8/17/10308.HC M1/2 (UNIZAR) and MLU.GeoS.7898 M1/2 Steinheim (ZNS). Seven teeth in total.
- The key-stage quote is the paper's introduction, not its result. Label it so.
- Solounias Fig. 1 caption (p. 4) Hypohippus sentence and p. 10 "Rudiments" are verbatim. AMNH 9407 is in the Fig. 2 caption (p. 5).
- Ward p. 17 "horse (Hypohippus sp.)" is verbatim. It is from the sandstones above and below the ash, citing Tucker 2014, Voorhies 1985 and Voorhies 2015.
- Crossref matches: 6 authors; BMC Biol 24: 231; 2026-07-25; CC BY-NC-ND 4.0 (printed p. 1 and in Crossref). No updates.
- PBDB col:235631 (Carpetana, 40.392704, −3.740994, Astaracian) and col:49520 (Steinheim am Albuch, 48.691666, 10.065278, MN 7+8) confirmed.

### b-4 Ashfall Fossil Beds (Smith 2018; Ward 2023; J&B 2019): FIX

- Smith quotes are verbatim:
  - p. 1: abstract.
  - p. 3: Cap Rock Member.
  - p. 6: coordinates (42.420, −98.156); die-offs.
  - p. 10: "crystallization age and the maximum depositional age (MDA)".
  - p. 12: "too old to support correlation with the 10.45 ± 0.10 Ma age interpolated for the Cougar Point Tuff XV" (Dobbins's tentative correlation, as reported).
  - p. 14: "first absolute age constraint".
- Smith also gives the biochron frame: "Clarendonian NALMA (13.6–10.3 Ma)" (p. 4).
- J&B p. 9 "(early Clarendonian, Cl-2 ca. 11Ma) (Voorhies, 1994; Tucker et al., 2014)" is verbatim. J&B do not cite Smith 2018. Their figure is a biochronological assignment, not a date.
- Ward quotes are verbatim:
  - p. ii: three horse species; C3 sentence.
  - p. iii: "foraged in relatively dry, open habitat". The subject is "horses and camels".
  - p. 16: "medial Clarendonian … (12-10 Ma; Tedford et al., 2004)", with 11.86 Ma adopted.
  - p. 17: death order.
  - p. 18: five species; masses (citing Cantalapiedra 2017, MacFadden 1986 and Parker 2018); toes (citing McHorse 2017, Tucker 2014 and Voorhies 2015); "two to three weeks".
  - pp. 28–29: grass and C4.
  - p. 29: Clementz value.
- Appendix: UNSM 27870 M3, UNSM 27864 P3 and PI 1625 are all _P. pernix_. PI 1625 is listed as "I3" in one table and "I" in another.
- **Fix (balance):** Ward's own background sentence on p. 18, right after "tall cheek teeth", reads: "All five species probably consumed coarse, gritty grasses. Dietary evidence comes from dental microwear patterns …, tall cheek teeth (i.e., high hypsodonty index values …), and d13C values indicative of foraging in open habitats". Show this beside his isotope result so the "grass versus grit" reading is not one-sided. It is Ward's summary of earlier work, not his data.
- Also on p. 29: the −4.1‰ Clementz value's specimen number "UNSM 117861 does not match UNSM records … it is not clear whether this specimen is, in fact, from Ashfall". The notes paraphrase this correctly.
- PBDB:
  - col:18324 Poison Ivy Quarry, aka "Ashfall; UNSM Ap-116". Its coordinates are only 42.3, −98.0 (coarse).
  - col:22636 Ashfall Fossil Beds: 42.4249, −98.158302, Ash Hollow, Clarendonian.
  - Both confirmed. Prefer Smith's paper coordinates.
- Crossref Smith matches: 5 authors; PLOS ONE 13(11): e0207103; 2018-11-08; CC BY 4.0. No updates.
- Ward thesis: no licence printed (checked). No DOI. Link only.

### b-5 _Pliohippus pernix_ (J&B 2019; McHorse 2017; Hulbert 1991): FIX

- J&B quotes are verbatim:
  - p. 9: first known late Barstovian; "excluded from ancestry"; "sister taxon"; Ashfall variable; F:AM 60812 from Hussain 1975; BM 110–170 kg.
  - p. 10: F:AM 60803 "quite definitely tridactyl"; once vs twice; Azzaroli four times; MacFadden 1992 / Voorhies 1981.
  - p. 13: "Pliohippus pernix (BM ∼175kg)", which is J&B reporting Jones 2016's lumbar study.
- Hulbert p. 39 is verbatim: F:AM numbers, Middle–late Barstovian, lateral toes "most likely nonfunctional", "unworn M1 MSCH ca. 52 mm".
- **Fix 1 (attribution):**
  - McHorse's "contains both tridactyl and monodactyl individuals" ends in "[43]", which is Tucker et al. 2014 _GSA Field Guide_ 36.
  - J&B's Ashfall statement cites Voorhies 1994 and Tucker 2014.
  - Both sources report the herd; neither describes it. Label the card "reported (Voorhies 1994; Tucker et al. 2014), via J&B and McHorse".
  - F:AM 60803 is the one tridactyl claim backed by J&B's own observation: Fig. 5 "(photographs taken by CMJ …)", p. 10.
- **Fix 2:** add J&B p. 12 on McHorse's specimen UNSM 52297: "presumably one of the tridactyl individuals as its recorded TRI is barely less than the included hipparionins".
- **Fix 3 (pages):** McHorse l. 266–268 and l. 274–275 are on **MS p. 13**, not p. 14.
- **Fix 4 (picture):** `Pliohippus_Pernix.jpg` is a cast (see the table).
- PBDB col:18124 confirmed: Devil's Gulch Horse Quarry, 42.700001, −100.0, Valentine Fm, Barstovian, Brown Co.
- Crossref:
  - J&B match: Front. Ecol. Evol. 7: 119; 2019-04-12; CC BY 4.0. No updates.
  - McHorse match: Proc. R. Soc. B 284(1861): 20171174; 2017-08-23; Royal Society TDM link only. The manuscript is pre-publication, as decisions.md says.

### b-6 _Hippotherium weihoense_, Linxia (Sun et al. 2022): FIX

- Sun quotes are verbatim:
  - p. 1: datum wording, split over the "Hipparion Datum … Hippotherium Datum" citation numbers; new skulls; Qiu.
  - p. 2: locality numbers.
  - p. 3: holotype; Bahean range; Bantu "needs to be prepared"; Guonigou M3 "more proofs are required"; size.
  - p. 4: 9.7–8.7 Ma; "run fast and stand persistently"; "(basal MN9, ca. 11.4–11.0 Ma)".
  - p. 5: Guonigou 11.5 Ma.
  - p. 6: pre-adaptations; East Asia origin.
  - p. 7: derived from Cormohipparion; conclusion (b).
- Sun's p. 3 wording on 11.5 Ma is narrower than the notes give: "an absolute age for the lower boundary of the Guonigou Fauna of 11.5 Ma, which is the earliest record for a Hipparion-fauna in Eurasia". Sun p. 5 lists all three side by side: "Vienna Basin Pannonian C: 11.3 Ma; 11.4–11 Ma; Guonigou fauna: 11.5 Ma".
- **Fix 1:** add J&B p. 5, "Hippotherium, known from ca. 11.2Ma in Europe and China (Bernor et al., 2017, 2018)", and J&B's view that _Cormohipparion_ "was the founding genus for Old World hipparions, although it was not the earliest known form". The dispute then has three positions, not two.
- **Fix 2:** move "this scenario should be seen as hypothetical" to the dispersal-route point, and give Sun's datum hedge "According to the current dating of its occurrence in East Asia" (p. 7).
- Key stage 3, as the notes say: toes inferred, crowns from the group. The J&B quote "remained persistently tridactyl over their duration (17–1 Ma)" is in the abstract (p. 1).
- No PBDB collection checked (none given). Crossref matches: Sun, Liu, Chen, Deng; Sci Rep 12: 3605; 2022-03-04; CC BY 4.0 (printed p. 10). Crossref links a Qeios review (10.32388/H3GF2U). No updates.

### b-7 _Hippotherium primigenium_, Höwenegg (Wolf et al. 2012): FIX

- Wolf quotes are verbatim:
  - p. 185: Immendingen; 10.3 Ma (Swisher 1996, reported); Italian abstract "tridattilo"; Cormohipparion similarity; "nearly fifty skeletons".
  - p. 186: specimen list.
  - p. 188: mesowear.
  - p. 189: microwear; Kaiser.
  - p. 190: conclusion; forests.
- Table 1 has HLMD Hoe M55-1 and SMNK Hoe 8. Fig. 2b caption: "HLMD Hoe M55-1; paracone, right maxillary M2". Wolf also gives the stage: "late Miocene (Vallesian age, MN9; Woodburne et al., 1996)" (p. 185).
- **Fix 1:** the body-mass quote must be replaced with J&B p. 13 verbatim (see "Most important corrections", item 6) and attributed to Bernor et al. 1997.
- **Fix 2:** the hedge on "deposited over a very short period of time" (p. 185) was dropped. The text reads "The skeletons are believed to have been deposited over a very short period of time".
- Sun p. 4 "closed habitats" and p. 6 "Höwenegg (10.3 Ma)" are verbatim.
- DOI 10.4435/BSPI.2012.21 is valid (mEDRA). See "Most important corrections", item 8. No licence is printed in the PDF. Link only.
- PBDB col:22681 confirmed: Höwenegg, 47.919998, 8.73, MN 9–MN 10.

### b-8 Laetoli trackway (Vincelette et al. 2023; Solounias et al. 2018): FIX (minor)

- Vincelette quotes are verbatim:
  - p. 1: abstract (Hipparion tridactyl; proximal retained; distal lacking).
  - p. 6: Eurygnathohippus; Australopithecus; "trackway B formed approximately 3.66 Ma"; "digits II and IV".
  - p. 7: soft ash; 5–6 cm.
  - p. 11: frog.
- Solounias quotes are verbatim:
  - p. 12: "approx. 4Ma, Pliocene".
  - p. 18: alternative interpretation; no V-shaped impression; posterior paw.
- **Is Vincelette a published reply to Solounias? Yes in substance, but not as a formal "Reply".** It is a research article whose stated aim includes testing Solounias's hypothesis:
  - p. 3: "In this contribution we address the issue of digit loss in equids, the formation of the modern type of equid hoof, and whether any portions of the supposedly lost digits have been retained in the equid hoof, as recently proposed [18]". Ref. [18] is Solounias N, Danowitz M, Stachtiaris E, Khurana A, Araim M, Sayegh M, Natale J. 2018, _R. Soc. Open Sci._ 5, e171782.
  - p. 4: "a novel hypothesis has recently been presented by Solounias et al. [18] that the distal portions of all digits in addition to the central one (digit III) are also retained".
  - p. 17: "The embryological evidence and the anatomy of the equid pedal nerves and blood vessels do not support the hypothesis of [18] regarding the retention of distal remnants of the side digits in modern horses."
  - It agrees with part of Solounias, p. 5: "This supports the insightful conjecture [18] that, although there are no obviously visible remnants of the proximal portions of digits one and five, these are preserved as ridges on the plantar surface of metapodials two and four."
  - Write "answered by" rather than "a reply".
  - Note two things: C.M. Janis co-authored both Vincelette 2023 and J&B 2019, and E. Renders described the Laetoli horse prints in 1984.
- **Fix (citations):**
  - Ref. [37] is **Renders E, Sondaar PY. 1987 "Animal prints and trails, Hipparion", in _Laetoli: a Pliocene site in northern Tanzania_ (eds MD Leakey, JM Harris), pp. 471–481**. It is not "Leakey & Harris 1987" as a whole.
  - **Renders 1984 is a journal paper, not a book:** _Nature_ 308, 179–181, doi:10.1038/308179a0 (Vincelette ref. 36). Move it in "Not readable" from "books" to "not tried".
- PBDB col:21800 (Laetoli Loc. 8, −3.0125, 35.202801, Piacenzian) confirmed. Its geography note says it "contains Footprint Site G, 3 hominid trails in Tuff 7". It says nothing about the equid trackway B, so the tie stays unverified, as the notes say.
- Crossref:
  - Vincelette matches: R. Soc. Open Sci. 10(6): 230358; 2023-06. Crossref has the TDM link and peer-review DOIs only. CC BY 4.0 is printed on p. 1.
  - Solounias matches: 7 authors; RSOS 5: 171782; 2018-01. CC BY 4.0 printed p. 1. Crossref has the TDM link only.
  - No updates on either.

### b-9 _Dinohippus mexicanus_ (Carranza-Castañeda 2019): FIX

- Carranza quotes are verbatim:
  - p. 4: Juchipila ashes "6.95 ± 0.27 My in the lower and 5.59 ± 011 in the upper". The typo is printed.
  - p. 6: junior synonym; IGM 7596, MPGJ 3946, MPGJ 3739; "4.8 ± 0.2 My", which is Kowallis et al. 1999 and Carranza et al. 2013 as reported; "4.74 ± 0.14 and 4.89 ± 0.16"; "straight and hypsodont".
  - p. 7: GTO 2 F "transitional group".
  - p. 9: MPGJ 856.
  - p. 13: P2–M3 157.9 mm; "grazing or a mixed feeding".
  - p. 14: crown >82.34 mm; cement; DPOF; "affinity with Equus".
- **Fix 1:** the skull-number conflict is a 3–3 split. See "Most important corrections", item 1. The notes' "the Fig. 2 caption says MPGJ 1982, a mismatch" understates it.
- **Fix 2:** J&B's F:AM 116128 doubt. See "Most important corrections", item 2.
- Solounias quotes are verbatim:
  - p. 3: "Dinohippus represents the direct ancestor of Equus". It is in Methods, as the reason for choosing the taxon.
  - p. 4: Fig. 1 caption, "Plio-Pleistocene".
  - p. 6: "one dominant central digit III…"; "There is one complete digit…".
  - The specimens are AMNH 17224 (Fig. 2f) and AMNH 11635 (Fig. 3c). No locality or age is given.
- J&B p. 4 "(paraphyletic with respect to Equus)" and p. 9 BM and genus range are verbatim.
- PBDB:
  - col:18737 confirmed: "Rancho El Ocote (Basal)", aka "GTO-2; TMM 41685; Arroyo de la Carreta; Rhino layer", 21.083332, −100.666664.
  - col:18738 is **"Rancho El Ocote (Medial)", aka "Arroyo de la Carreta; White layer"**, 21.200001, −100.699997. The notes call it "White/Blanco layer"; that is consistent.
- Crossref matches: sole author; Front. Earth Sci. 7: 89; 2019-05-21; CC BY 4.0. No updates or corrections.

### Disputes list (notes-b)

1. **Ashfall age:** keep both. Smith's 11.86 ± 0.13 Ma is a zircon crystallisation and maximum depositional age. J&B's "Cl-2 ca. 11 Ma" is a biochronological assignment (citing Voorhies 1994 and Tucker 2014). Smith's own Clarendonian frame is 13.6–10.3 Ma. The 10.45 Ma Cougar Point correlation (Dobbins) is reported and rejected by Smith.
2. **Pliohippus toes:** correct, with the attribution fix in b-5.
3. **Dinohippus side toes:** add J&B's own doubt about F:AM 116128.
4. **Old World datum:** three positions, not two (b-6).
5. **Laetoli:** correct. Use "answered by".
6. "Merychippus", grass versus grit, and _Anchitherium_: OK.

### Quotes not found

None missing outright. Two quotes are not verbatim or are trimmed:

- The Höwenegg "Hippotherium had a similar size (BM ∼295 kg) to a common zebra" is not verbatim (b-7).
- J&B's F:AM 116128 sentence is trimmed before its hedge (b-9).

Two more drop a hedge:

- Wolf's "believed to have been deposited" (b-7).
- Sun's "According to the current dating …" (b-6).

Several quotes only matched after removing reference superscripts, OCR "Ml" for "M1", and figure text inside the sentence (Hulbert p. 23). They are verbatim.

### Not checked

- Sun's SI figures (S2–S6).
- The primary Ashfall descriptions (Tucker 2014; Voorhies 1981, 1994, 2015).
- Renders 1984 (_Nature_, paywalled; not tried).
- The licence of Bernor et al. 2018 (_RIPS_ 124(2)), which governs both Commons _Hippotherium_ files.
- The Carpetana mandible "companion file" and the NPS mural (not named, so not read).

---

## Area (c): Equus, ancient DNA, extinction, domestication (notes-c-equus-dna-domestication.md)

Checked 2026-12-14 against `papers/horses/notes-c-equus-dna-domestication.md`, `decisions.md` and the research rules.

**Method.** I re-extracted every cited PDF myself (`pdftotext -layout` and `-raw`) into `horses-check/c-txt/`. Every string in double quotes in the notes (about 150) was searched page by page with a script that normalises ligatures, hyphens, dashes, whitespace and punctuation (`c-scripts/qall.py`, `q1.py`). Ten strings did not match on the first pass. I looked at each one by hand: all ten were extraction artefacts (a reference superscript or a soft hyphen inside the sentence, or a page break). None is missing.

Page maps used:

- Gazin 1936 (archive.org scan): PDF p. N = p. 280+N. The OCR prints each page's running head at the top of the PDF page that follows.
- Haile 2009: PDF p. 1 = 22352.
- Librado 2021: PDF p. 1 = 634.
- Librado 2024: PDF p. 1 = 819.
- Taylor 2023 (HAL): PDF p. N = 1314+N. Confirmed from the "N of 8" footers.
- Gaunitz 2018: HAL PDF pages, per decisions.md.
- All the others: PDF page = article page.

Other checks:

- Context and hedges: read around every quote used for an age, a branch or a dispute.
- Crossref: all 15 DOIs, including update-to, updated-by and relation (`c-net/crossref/`).
- Commons: all 8 named files, read in one batched API call (`c-net/commons/c1.json`).
- PBDB: 6 collections re-read (`c-net/pbdb/`).
- Gazin scan: archive.org metadata read (`c-net/archive-biostor-79802.json`).
- Zenodo: one record found during the check (`c-net/zenodo-5142604.json`).

### Summary

| find                             | verdict                                                                                                                                          | key stage                                                                                                                                                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 `equus-simplicidens-hagerman`  | **FIX** (age: Bernor 2019 prints three ages; zebra hedge; Matthew's diagnosis is of the Blanco _Plesippus_)                                      | 4, **quoted** in part: splints reduced (Gazin's own Hagerman finding, p. 290). One toe and high crown are supported by Matthew's genus diagnosis, which Gazin reports (others' finding, Blanco material). |
| 2 `equus-datum-montopoli`        | **FIX** (the "hipparion" is a single incomplete tooth that "may … be a small species of _Cremohipparion_"; same _locality_, not same _layer_)    | 4, **inferred**. Montopoli has phalanges only. Genus-level synapomorphies are quoted from Cirilli 2021 Table 1 (its own finding).                                                                         |
| 3 `haringtonhippus-stilt-legged` | **FIX** (North American LAD is Weinstock 2005's date, reported; 14C ages are uncalibrated; divergence wording; holotype undated and without DNA) | 4, **inferred** (Heintzman gives no digit or crown statement)                                                                                                                                             |
| 4 `stevens-village-sedadna`      | **FIX (minor)** (horse DNA is 16S only; ages are calendar years)                                                                                 | 4, **inferred** (DNA only)                                                                                                                                                                                |
| 5 `klondike-sedadna-ghost-range` | **FIX** (21 samples, not 25; the caution is stronger than quoted)                                                                                | 4, **inferred** (DNA only)                                                                                                                                                                                |
| 6 `wallys-beach-horses`          | **DROP as its own card** (agrees with the notes; fold into find 7). Quotes verified.                                                             | 4, **inferred**                                                                                                                                                                                           |
| 7 `botai-przewalski-horses`      | **FIX** (mortality quote is on p. 2 and is Levine/Olsen's finding, reported; "at face value" hedge dropped; **a published reply exists**)        | 5 argued / 4 argued                                                                                                                                                                                       |
| 8 `dom2-lower-volga-don`         | **PASS**                                                                                                                                         | 5 (the genomes are quoted as domestic DOM2)                                                                                                                                                               |
| 9 `plains-horses-17th-century`   | **FIX** ("one possible implication" hedge dropped; missing the dates the paper gives; author name)                                               | 5 (quoted: bit damage, nuchal ossification, "used for mounted riding")                                                                                                                                    |

**Counts: PASS 1, FIX 7, DROP 1** (find 6, as a separate card).

### Most important corrections

1. **Hagerman age (find 1).** Bernor 2019 gives three different ages for the same quarry, and none has a source:
   - p. 2: "observations and measurements on the 3.3 Ma sample of Equus simplicidens from the Hagerman Horse Quarry";
   - p. 13: "This quarry is roughly 3.19 Ma in age" (no citation in or near the sentence);
   - p. 15, Table 1: AGE "3.3" for USNM222034; Table 2: AGE "3.7" for USNM 13791. Both are "Hagerman Horse Quarry".

   No Hart & Brueseke and no other source for 3.19 is cited anywhere in Bernor 2019; "Hart" does not occur in its text. Cirilli 2021 and Cirilli 2022 give no Hagerman age at all. Only the bed range "4.18 to 3.11 Ma (Ruez Jr., 2009a)" (p. 13) is sourced.

2. **Botai: there is a reply (find 7, open question 4).** Librado 2024, p. 819, writes that the Botai tooth wear "was initially identified as bit wear15, but this interpretation has since been challenged16". Ref 15 is **Outram A., Bendrey R., Evershed R.P., Orlando L. & Zaibert V.F., "Rebuttal of Taylor and Barrón-Ortiz 2021: Rethinking the evidence for early horse domestication at Botai", Zenodo, doi:10.5281/zenodo.5142604 (2021)**. Ref 16 is Taylor & Barrón-Ortiz 2021.
   - The Zenodo record is a **preprint** (not peer-reviewed), dated 2021-07-28, licensed **CC BY 4.0**, with one PDF (440,917 bytes).
   - Its abstract says the critique "misrepresents key methodologies" and that the wild-horse data, "if correctly presented, adds more empirical weight to the conclusion that Botai-type wear patterns are only seen in bitted animals".
   - **Not read in full here.** The notes' line "No direct reply from either side was read" is true but incomplete: a reply exists and is cited.
3. **Botai mortality quote (find 7).** "are primarily breeding-age adults, split into a roughly equal balance of male and female horses" is on **p. 2**, not p. 3. It is Taylor & Barrón-Ortiz reporting others: "demographic analysis of Botai horses by Levine8 and a reanalysis by Olsen22 revealed that …", "confirmed a third time through DNA study by Fages et al.27". The p. 3 sentence also lost its hedge. The full text is: "at face value, the overall mortality patterns found at Botai appear fundamentally inconsistent with pastoral management". It comes right after a caveat about ritually sacrificed males possibly having "artificially skewed the age and sex patterns".
4. **Montopoli "bush at one site" (find 2).** Cirilli 2022, p. 17, says more than the notes' trimmed quote: "The 'Hipparion' sp. from Montopoli is represented by a single incomplete upper cheek tooth that, however, shows some morphological features distinct from the first Equus, E. livenzovensis occurring in the same locality [211] … the Montopoli specimen represents one of the last occurrences of three-toed horses in Europe and may, in fact, be a small species of Cremohipparion."
   - The paper says **same locality**, not "the same layer". The notes' "one-toed newcomer and three-toed old-timer in the same layer" overstates it.
   - The three toes are inferred from the group, not seen in this one tooth.
5. **Haringtonhippus last dates (find 3).**
   - Heintzman's own new date is the Yukon LAD: "~14.4 14C ka BP … from a metacarpal bone (YG 401.235)".
   - The North American LAD of "~13.1 14C ka BP from Gypsum Cave, Nevada" is cited to "(Supplementary file 1; [Weinstock et al., 2005])" (p. 8). It is **reported**, not new.
   - Both are **uncalibrated radiocarbon ages**. Calibrated medians are only in Supplementary file 1 (Methods, p. 21: "report median calibrated dates in Supplementary file 1"), which was not read. Do not put "14.4 ka" or "13.1 ka" on a calendar axis as calendar years.
6. **Plains horses (find 9).**
   - The Lakota sentence drops its hedge. Full text, p. 1322: "Given that the Horse Nation is foundational to Lakota lifeways (16), **one possible implication of this finding is that** relationships of the kind developed by Lakota peoples could have already been in place by the Late Pleistocene."
   - The notes give no numeric dates. The paper's dates (p. 1317):
     - American Falls Reservoir: "dated to between 1597 and 1657 CE (26)". This is an earlier date that they re-assessed, not a new one.
     - Bayesian model: "a date of between 1516 and 1599 CE (2σ modeled range) for the initial adoption of horses by Indigenous societies in western North America, with a median boundary date of ~1544 CE".
     - The radiocarbon plateau caveat: "a plateau in the radiocarbon calibration curve prevents easy discrimination between horses dating between 1670 CE and the early 20th century CE".
7. **Klondike (find 5).** Table 1 (p. 4) lists **21** samples, not 25: PHP-1–9, 11–15 and 19–25; PHP-10 and 16–18 are absent. The caution is stronger than the one sentence quoted (see find 5).

### Pictures

| file / figure                                                                                         | licence (checked)                                                      | what it shows                                                                                                                                                                           | verdict                                                                                                                                                                                |
| ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bernor 2019 Fig. 3 (p. 4)                                                                             | CC BY 4.0 (p. 19; Crossref)                                            | USNM12573 skull and mandible, _E. simplicidens_ (p. 2: "Figures 3A–C is of an adult male skull and mandible of Equus simplicidens, USNM12573")                                          | Crop candidate. Matches.                                                                                                                                                               |
| Cirilli 2021 Fig. 4a–d (p. 7), Fig. 5a–b (p. 8)                                                       | CC BY 4.0 (p. 11)                                                      | Fig. 4: skulls "E. simplicidens (USNM12573 and USNM12542"; Fig. 5: mandibles "USNM12573 and USNM12522"                                                                                  | Matches the notes.                                                                                                                                                                     |
| Bernor 2019 Fig. 4                                                                                    | CC BY 4.0                                                              | _E. stenonis_ type skull IGF 560 (Upper Valdarno)                                                                                                                                       | Not Montopoli, as the notes say.                                                                                                                                                       |
| Heintzman 2017 Fig. 2A, 2B (p. 6)                                                                     | CC BY 4.0 (p. 1; Crossref vor/am/tdm)                                  | Caption verbatim as in the notes (LACM(CIT) 109/156450; TMM 34–2518; YG 401.268, YG 421.84, YG 198.1)                                                                                   | Crop candidate.                                                                                                                                                                        |
| Taylor & Barrón-Ortiz 2021 Fig. 2 (p. 3), Fig. 3 (p. 6), Fig. 5 (p. 8)                                | CC BY 4.0 (p. 11)                                                      | Fig. 2: "Botai horse tooth cited as conclusive evidence of bit wear in Outram et al.10"; Fig. 3: Botai tooth beside MgVo-1: K8-1-2 (Bluefish Cave I, p. 6); Fig. 5: DhPg-8: 861.1       | No third-party credit line on any figure. The licence clause covers figures "unless indicated otherwise in a credit line". Fig. 2 may still be an Outram photo: flag, as the notes do. |
| Taylor 2023 Fig. 4 (p. 1321)                                                                          | © AAAS ("exclusive licensee"), HAL deposit                             | Blacks Fork foal and Kaw horse ("Kaw horse image credit: E. Scott")                                                                                                                     | Link only. Correct.                                                                                                                                                                    |
| `File:Equus simplicidens mounted.jpg`                                                                 | Public domain (PD US NPS), "NPS photo"                                 | "Mounted skeleton of the Hagerman Horse, Equus simplicidens - formerly called Plesippus shoshonensis, a fossil from the Pliocene." Category: HAFO Visitor Center                        | Matches. A mount, probably a cast: flag (notes do).                                                                                                                                    |
| `File:Equus simplicidens, Hagerman, Idaho, USA, Early Pliocene - Royal Ontario Museum - DSC00147.JPG` | CC0, Daderot                                                           | "Exhibit in the Royal Ontario Museum…"; no specimen number. Categories include "Equus simplicidens skeletal mounts" and (oddly) "Hagerman Fossil Beds National Monument Visitor Center" | Matches the notes. The locality is only in the file title. A mount: flag as a possible cast.                                                                                           |
| `File:Equus simplicidens UMNH.jpg`                                                                    | Public domain (PD-self), Daderot                                       | "Equus simplicidens fossil in the Utah Museum of Natural History"                                                                                                                       | Locality not stated. Its categories mix "Fossils from Idaho", "Cenozoic fossils from Nebraska" and "Stenomylus skeletons", so don't use it as Hagerman.                                |
| `File:Hagerman Horse 2016-10-13 2265.jpg`                                                             | CC BY-SA 4.0, Chris Light                                              | "Hagerman Horse (Equus simplicidens) at Hagerman Fossil Beds National Monument Visitor Center."                                                                                         | Matches. A display mount.                                                                                                                                                              |
| `File:Equus simplicidens.jpg`                                                                         | Public domain, "NPS drawing"                                           | "Drawing of the Hagerman Horse…"                                                                                                                                                        | A drawing: do not use (as the notes say).                                                                                                                                              |
| `File:Equus cf livenzovensis.JPG`                                                                     | CC BY-SA 3.0, Ghedoghedo, 2012-07-31                                   | "Fossil of Equus, an extinct mammal - Took the picture at Museo di Paleontologia di Firenze"                                                                                            | Matches the notes. **Unverified** specimen: the description does not even repeat the species.                                                                                          |
| `File:Haringtonhippus skulls.jpg`                                                                     | CC BY-SA 4.0; artist "Eric Scott"; credit the Heintzman et al. authors | The Fig. 2A crania                                                                                                                                                                      | Matches. The paper is CC BY 4.0: credit the paper.                                                                                                                                     |
| `File:Metatarsus horses.jpg`                                                                          | CC BY-SA 4.0; artist "Eric Scott"                                      | The Fig. 2B MTIIIs                                                                                                                                                                      | Matches.                                                                                                                                                                               |
| "line drawing of a trotting horse"                                                                    | n/a                                                                    | No file name given                                                                                                                                                                      | Could not check. Drawings are excluded anyway.                                                                                                                                         |

Gazin 1936 scan:

- archive.org `biostor-79802` metadata: licenseurl `http://creativecommons.org/licenses/by-nc/3.0/`; collections biostor and journals. The PDF size matches the copy (15,111,521 bytes).
- The scan prints no copyright notice. It is a 1936 publication of the U.S. National Museum, by an "Assistant Curator … United States National Museum" (p. 281).
- So it is public domain in the US: no notice, and in any case no renewal. Whether it counts as a "US Government work" in the strict sense is debatable (Smithsonian status), but that doesn't change the result.
- The BioStor CC BY-NC label is a claim on a faithful scan. Credit "BioStor / archive.org" anyway.
- The scan ends at p. 320, with no plates. The text cites "pl. 25", "pl. 32" and "pl. 33" (OCR "pi."), so the plates exist but are not in this file. The notes are correct.

---

### Details by find

#### Find 1: Hagerman _E. simplicidens_: FIX

**Verified verbatim, pages correct:**

- Bernor 2019, p. 2: the Gidley/Gazin/Skinner & Hibbard sentence; USNM12573; "infraorbital foramen is placed high on the maxilla reflecting the horses great cheek tooth crown height".
- Bernor 2019, p. 13: the bed range and 3.19 Ma; the flood and drought sentence (reported: McDonald 1996; Richmond & McDonald 1998).
- Bernor 2019, p. 16: the zebra sentence.
- Barrón-Ortiz 2019, p. 1 (abstract), p. 5 (both quotes) and p. 5 "(= E. shoshonensis)".
- Cirilli 2021, p. 8 and Fig. 4 (p. 7).
- Cirilli 2022, p. 6 (Forsten & Eisenmann, reported) and p. 7.
- Gazin pp. 282, 284 (×2), 285, 287, 290 (×5), 294, 310 (fig. 24 caption), 311 (×2).

**Fixes:**

- **Age.** See correction 1. Replace "roughly 3.19 Ma" with: "about 3.2–3.3 Ma. Bernor et al. 2019 give 3.3 Ma (p. 2) and roughly 3.19 Ma (p. 13) without a source; its own tables list 3.3 and 3.7 Ma for Hagerman specimens (p. 15)." The only sourced figure is the bed range, 4.18–3.11 Ma (Ruez 2009a, via Bernor p. 13).
- **Zebra.** Bernor's p. 16 sentence is a conclusion of "an initial evaluation of a restricted sample of these species skulls and dentitions meant to evaluate the plausibility of their evolutionary relatedness" (same paragraph, p. 16). Keep that hedge if the zebra line is used.
- **Matthew's diagnosis** (p. 290) is of the genus _Plesippus_ from the **Blanco** (Texas) material. Gazin quotes it; it is not a Hagerman observation. The notes label it "Matthew's diagnosis", which is fine. On the card, attribute the crown sentence ("longer crowned") to Matthew 1926 via Gazin, not to the Hagerman sample. The Hagerman-specific crown evidence is Bernor p. 2 (high infraorbital foramen, an indirect sign).
- The same p. 290 passage also says Plesippus "retains in the forefoot tiny vestigial nodules representing the trapezium and fifth digit". This fits Gazin's single Hagerman fifth metacarpal (pp. 290, 311). OK.

**Two-sided naming:**

- Correct as written.
- Add Cirilli 2022, p. 7, for the Plesippus side: "Following Matthew [4], Forsten and Eisenmann [57] also suggested E. simplicidens should be included in the subgenus Plesippus".
- PBDB col:19808 records "Plesippus shoshonensis n. sp." as a "subjective synonym of" _**Plesippus simplicidens**_. So PBDB itself uses _Plesippus_ as the accepted genus. Worth saying in the name line.

**Locality:** PBDB col:19808 re-read: "Hagerman (Gidley Horse Quarry)", 42.818733, −114.943474, Blancan, 4.7–1.4 Ma, Twin Falls, Idaho. Matches.

**Crossref:** 10.5479/si.00963801.83-2985.281: Gazin (1 author), _Proc. U.S. Natl. Mus._ 83 (2985): 281–320, 1936. Matches; no licence.

- Bernor 2019: 6 authors; _Front. Ecol. Evol._ 7: 166; 2019-05-29; CC BY 4.0. Matches; no updates.
- Barrón-Ortiz 2019: 6 authors; 7: 343; CC BY 4.0. Matches.

#### Find 2: Montopoli _Equus_ datum: FIX

**Verified:**

- Bernor 2019, p. 2 and p. 3 (both quotes). The p. 3 quote is Bernor reporting Bernor et al. 2018 (the same lead authors).
- Cirilli 2021, p. 1 (Equus Datum), Table 1 (p. 5): the caption is "List of unambiguous synapomorphies of the Equus clade (node 52 in Fig. 2)", and the hoof and metapodial rows are verbatim. Cirilli 2021, p. 7 crown-height sentence: it is the paper reporting "Recent research38,39", not its own finding. Label it as such.
- Cirilli 2022, pp. 17 (holotype; datum; stenonine morphology), 26 (Longdan 2.55 Ma), 27 (co-existence; base of the stenonine radiation).
- Cirilli 2022, Africa: 2.44 Ma Aïn Boucherit and 2.33 Ma Omo are on pp. 20 and 22–23. The paper prints the same paragraph twice, and p. 28 repeats both numbers.
- The Bernor et al. 2018 citation is printed in Bernor 2019's references (p. 17): "Equus cf. livenzovenzis [sic] from Montopoli, Italy (early Pleistocene; MN16b; ca. 2.6 Ma). Boll. Soc. Paleontol. Ital. 57, 203–216." Crossref search found no DOI for it, so its DOI is unverified.

**Fixes:**

- **"Same layer" → "same locality"**, and add that the hipparion is one incomplete upper cheek tooth that may be _Cremohipparion_ (correction 4).
- Also add Cirilli 2022, p. 27, the sentence just before the co-existence quote: "In Europe, the earliest representatives of the genus Equus co-existed with the last hipparionin horses (the genera Plesiohipparion, Proboscidipparion and Cremohipparion) in the Early Pleistocene [10], although at the present time the effective co-existance …"
- Note that Bernor 2019, p. 13, calls Montopoli "the site recording the Equus Datum in Italy".

**Stand-in sources:** acceptable under the rules ("a later paper read in full may stand in … but say so"). Bernor 2019 is by three of the four 2018 authors (Bernor, Cirilli, Rook), and both stand-ins say only "very large" first and second phalanges. **The card has no picture of its own specimen.** Proposed ruling below.

**PBDB:** col:44089 "Montopoli, Lower Valdarno", 43.666668, 10.75, Villafranchian, 3.55–1.8 Ma, Pisa; occurrence "Equus cf. livenzovensis". col:189027 "Montopoli Val d’Arno", 43.675556, 10.749444, Late Pliocene, 3.6–0.774 Ma. Both match the notes.

**Crossref:** Cirilli 2021: 4 authors; _Sci. Rep._ 11: 10156; CC BY 4.0. Cirilli 2022: 19 authors; _Biology_ 11(9): 1258; 2022-08-24; CC BY 4.0. No updates for either.

#### Find 3: _Haringtonhippus_: FIX

**Verified:**

- Heintzman pp. 1, 2, 3 (×2), 6 (holotype; Fig. 2 caption), 7 (×2), 8 (×4), 9 (×3), 10 (×3).
- Barrón-Ortiz pp. 5 and 10.
- Cirilli 2022 pp. 8 and 45.
- Notes on the quotes:
  - Barrón-Ortiz p. 10 reads "**our results suggest that** Haringtonhippus should be considered a synonym of Equus". Keep the hedge.
  - Cirilli 2022 p. 45 cites Barrón-Ortiz [9] for the "philosophical grounds" objection.

**Fixes:**

- **LAD attribution and units:** see correction 5. Write "~14.4 radiocarbon (14C) ka BP, Yukon (Heintzman's new date); ~13.1 14C ka BP, Gypsum Cave (Weinstock et al. 2005, as reported)". Calibrated ages are not in the main text.
- **Divergence wording.** "Between 4.1–5.8 and 3.8–4.5 Ma" (p. 9) are two different splits. 4.1–5.8 Ma is when the stilt-legged (NWSL) line diverged from _Equus_. 3.8–4.5 Ma is the caballine / non-caballine split **within** _Equus_, which Heintzman uses as the calibration ("robustly calibrated to the caballine/non-caballine Equus divergence at 4.0–4.5 Ma", p. 9). The notes' "divergence from _Equus_ … (NWSL and caballine respectively)" misreads the second number.
- **Holotype.** The genus is defined on DNA, but the holotype gave neither DNA nor collagen (Methods, p. 21: "We were unable to recover collagen from TMM 34–2518"). It "has no direct date", and the authors "cannot reject the hypothesis of its conspecificity with Haringtonhippus, as defined palaeogenomically" (p. 9). Worth one line on an "argued" card.
- Useful context (p. 3): "The earliest recognized NWSL equid fossils date to the late Pliocene/early Pleistocene (~2–3 million years ago, Ma) of New Mexico". This comes just before the notes' "smaller in stature" quote.
- Tentative sites (p. 8): "tentatively registered as present in Nuevo Leon (San Josecito Cave), Alberta (Edmonton area), and Alaska (Fairbanks area)". Keep these off the map, or mark them tentative.

**PBDB:** col:99602 Gypsum Cave, 36.216667, −114.900002; col:20621 and 93181 Natural Trap Cave, 44.983334, −108.199997. Match.

**Crossref:** 13 authors; _eLife_ 6: e29944; 2017-11-28; CC BY 4.0. Matches; no updates.

#### Find 4: Stevens Village sedaDNA: FIX (minor)

**Verified:**

- p. 22352: "Freely available online through the PNAS open access option"; no CC licence. Link only, correct.
- p. 22353: the site, "65° 59’N, 148° 57’W", and 15 permafrost samples with 3 OSL samples.
- p. 22354: the layer age; "2,600 and 3,700 years longer, respectively"; "12,480 ± 80 14C yr BP" = "14,180–14,960 yr BP"; south of the ice, "10,870 ± 45 14C yr BP or 12,815–12,910 yr BP"; the controls; the 8 m leaching argument.

**Fixes:**

- **Horse markers are 16S only.** Table 1, layer DNA30: Equus "16S1-2*, 16S3-4*". The control region is the mammoth's. Change "(16S, control region)" to "16S rRNA fragments (horse); 16S and control region (mammoth)".
- **Units.** "≈10,500 and 7,600 yr BP" is a calendar age, from OSL plus a chronology of calibrated 14C dates on plant macrofossils (p. 22353: "The OSL ages are compatible with the radiocarbon (14C) chronology, based on 13 ages for plant macrofossils"). Write "cal yr BP" on the card, beside the bone dates, which are 14C with calibrated ranges.
- The controls quote's ellipsis hides "or, in one case, bacterial DNA". Harmless. Note that only 6 of the 39 control samples gave PCR products.

**Context to add:**

- Murchie 2021, p. 10, calls Haile's site a "careful analysis … to plausibly infer the late survival of Mammuthus and Equus to as late as ~10,000 cal BP".
- Taylor 2023, p. 1316, cites Haile (ref 8) together with Murchie (ref 7) for "presence in arctic zones as late as 5000 to 6000 years before the present". Haile alone supports only ≥7,600.

**Crossref:** 18 authors; _PNAS_ 106(52): 22352–22357; 2009-12-29; no licence. Matches.

#### Find 5: Klondike sedaDNA: FIX

**Verified:**

- p. 2: the "Klondike goldfields … ca. 30,000–4000 calibrated (calendar) years before present (cal BP)" quote. It failed the first pass only because of the superscript "35".
- p. 4: "Equus sp. (specifically limited to caballine horse)" and the _Haringtonhippus_ note.
- p. 5: the lag "as late as ca. 6000 cal BP".
- p. 7: the vegetation turnover.
- p. 10: the ~9200 / ~5700 sentence. Its hedge "perhaps as late as" is kept.
- p. 3: the unconformity at Upper Goldbottom and Upper Quartz; p. 4: Lucky Lady II is continuous.
- Licence: CC BY 4.0, p. 18.

**Fixes:**

- **Sample count:** 21, not 25 (correction 7).
- **The ~5,700 cal BP caution: use the authors' full wording.** The single "necessitates caution" sentence understates it:
  - p. 10: "Although we acknowledge that the signals for late megafaunal persistence should be interpreted with careful skepticism, and require additional supporting evidence for verification (particularly given early Holocene thaw unconformities97–99 in the Klondike as identified at Upper Goldbottom and Upper Quartz100), these signals are reasonable and worthy of further study".
  - p. 11: "The youngest signatures for Equus and Mammuthus (ca. 5700 cal BP) are of great interest because they imply local survival of these taxa long after the Pleistocene-Holocene transition … there are no accepted radiocarbon dates on mammoth or horse fossils in mainland Beringia that fall anywhere close to the mid-Holocene … Although the authenticity of the identifications is not in question (Supplementary Fig. 57), the wide temporal gap between these sedaDNA molecules and dated bones is concerning."
  - p. 10, on the reworking risk: "reworking of older sediments can be an inherent problem when assessing last appearance dates" (the authors citing Arnold et al.).
- **Inferred, not stated: check before using.** Table 1 puts the only samples near 5,700–5,900 cal BP at **Upper Quartz** (PHP-20, median 5776; PHP-21, median 5909). Upper Quartz's upper sequence sits above "an unconformity of several thousand years" at 3.8 m (Methods, p. 12). The continuous Lucky Lady II section ends at PHP-3, median 9177 cal BP, which matches the "~9200". So the ~9,200 date seems to rest on the continuous section, and the ~5,700 date on a section the authors flag for reworking. Fig. 2 would confirm which cores carry the youngest _Equus_ reads; I did not read the figure's bars. **Suggest the card leads with ~9,200 cal BP and gives ~5,700 only as "perhaps", with the "concerning" quote.**
- Abstract wording, p. 1, useful for the card: "a lingering signal of Equus sp. (North American horse) … persisting thousands of years after their supposed extinction from the fossil record".

**Crossref:** 11 authors; _Nat. Commun._ 12: 7120; 2021-12-08; CC BY 4.0. Matches.

#### Find 6: Wally's Beach: DROP as its own card (fold into find 7)

All quotes verbatim on the stated pages:

- p. 5: "six horse mandibles". p. 4: "late Pleistocene in age" (cited to ref 33, for all sites).
- p. 6: Table 3. The specimen numbers and horse labels match exactly.
- p. 8: Fig. 5 caption; "elderly (likely 15+years …)"; the diastema-score sentence. That last one failed the first pass only because of the superscript "10".

The Waters 2015 attempt record (Not readable) is consistent with the rules. Agree with the notes' recommendation to fold it into find 7.

#### Find 7: Botai: FIX

**Verified:**

- Gaunitz, HAL p. 3: abstract ("~5,500 ya", "42 ancient horse genomes, including 20 from Botai", "feral descendants of horses herded at Botai", "~2.7%").
- Gaunitz, HAL p. 4: "~100 km west of Krasnyi Yar"; the PH / DOM2 sentence; leopard spots (TRPM1); "less robust"; the enclosure.
- Gaunitz, HAL p. 18 (supplement): "dated to ~3,500BC"; 20 samples; ">300,000" bone fragments; Borly 4 at "51°49'28.9"N 77°56'42.4"E".
- Taylor & Barrón-Ortiz: p. 1 (abstract), p. 2 (Ishim tributary; mortality, see below), p. 3 (Fig. 2 caption), p. 4 (72 / 81 premolars), p. 6 ("1/9 or 11.1%" … "15.3%"; Fig. 3).
- Librado 2024: p. 819 (abstract) and p. 822 (36 horses; the middle-ground sentence; Borly4 "around 3000 bce").

**Fixes:**

- **Mortality quote:** p. 2, and reported from Levine, Olsen and Fages (correction 3). Restore "at face value" in the p. 3 quote.
- **Add the paper's own conclusion** as the "hunted" headline, p. 1 (abstract): "we suggest that archaeological materials from Botai are most effectively explained through the regularized mass harvesting of wild Przewalski’s’ horses—meaning that the origins of horse domestication may lie elsewhere."
- **The reply:** see correction 2. Also Librado 2024, p. 819, reports both sides:
  - "evidence for horse milk consumption is supported by residue analysis of fatty acids absorbed into pottery shards (n = 5), but this is not corroborated by the palaeo-proteomic analysis of human dental calculus (n = 2)";
  - "Unchanged sex ratios in pre Botai and Botai bone assemblages have also advocated against the emergence of new horse management practices at Botai17,18".

  This is the best neutral paragraph for the card. Librado 2024 also notes, p. 822, that the Botai economy was "suggested to have been initially established through hunting40" (Levine 1999), and gives the reason for husbandry: "In response to declining food resources, Botai peoples may have exercised husbandry practices …". The notes' quote starts after that clause. Fine, but the clause explains the "prey pathway".

- **Corral hedge.** Gaunitz HAL p. 4 describes the Krasnyi Yar enclosure as "likely corresponding to a horse corral", and the Botai one as "a similar enclosure". Call it "a likely corral", not "A corral".
- Gaunitz itself frames Botai as "representing the earliest domestic horses (6, 8)" (HAL p. 2), citing others. Its own result is the ancestry, not the herding.

**Crossref:**

- Gaunitz: 47 authors; _Science_ 360(6384): 111–114; 2018-04-06; no licence; no updates. The HAL cover reads "HAL Authorization"; the copy is the "First release: 22 February 2018" text, as decisions.md says.
- Taylor & Barrón-Ortiz: 2 authors; _Sci. Rep._ 11: 7440; 2021-04-02; CC BY 4.0.
- Librado 2024: 141 authors; _Nature_ 631(8022): 819–825; published online 2024-06-06, issue 2024-07-25; CC BY 4.0 (PDF p. 6).

#### Find 8: DOM2: PASS

All quotes verbatim and on the right pages:

- Librado 2021: p. 634 (abstract, "273 ancient horse genomes", "Our results reject …"), p. 635 (Volga-Don trio; Turganik; C-PONT sister), p. 636 (homeland; 2200–2000 bc; GSDMC; Holubice), p. 637 (ZFPM1).
- Librado 2024: p. 819 (475 genomes), p. 821 (2664 bce; 2190 bce; 2033–1945 bce; close-kin mating; "chronologically incompatible").
- The "other side" is correctly flagged as reported (Librado 2024, p. 819):
  - Maier et al. 2023 (_eLife_ 12: e85492): "roughly 20% DOM2 ancestry";
  - Trautmann et al. 2023 (_Sci. Adv._): "about 5% of the human skeletons from the Carpathian Basin".

Optional precision:

- Turganik is "located further east than the western lower Volga-Don region" (p. 635).
- The Librado 2021 abstract sentence continues "… around 3000 bc driving the spread of Indo-European languages". The trim is not misleading.

**Crossref:** Librado 2021: 163 authors; _Nature_ 598(7882): 634–640; online 2021-10-20; CC BY 4.0. Matches.

#### Find 9: Plains horses: FIX

**Verified:**

- p. 1316: abstract ("strong Iberian genetic affinities"); "Historical models …"; "5000 to 6000 years before the present (7, 8)". Refs 7 and 8 really are Murchie 2021 and Haile 2009.
- p. 1317: "no earlier than 4200 years ago"; the mitochondrial rejection.
- p. 1318: Paa'ko / American Falls / Blacks Fork.
- p. 1319: Kaw bit damage.
- p. 1320: "used for mounted riding"; strontium.
- p. 1321: δ13C (its first pass failed on "δ13C" being split as "Ad13 Cspike"); the Paa'ko sentence; Fig. 4 credit.
- p. 1322: Lakota passage; "do not share an excess".

**Fixes:**

- **Hedge** in the Lakota sentence (correction 6).
- **Dates** (correction 6). The age line now gives only "first half of the 17th century" and "before 1680". Add American Falls (1597–1657 CE, an earlier date, ref 26), the modelled adoption boundary (1516–1599 CE, median ~1544 CE) and the calibration-plateau caveat. Kaw is "dating to the same period" (p. 1319). The paper's own closing line is "by the first half of the 17th century CE at the latest" (p. 1321).
- **δ13C.** The paper weighs the alternatives: "Other situations, such as herd movement south and west to rangeland higher in C4 grasses or during events such as seasonal bison hunts, could account for the enriched value but are not consistent with strontium and oxygen isotope data" (p. 1321). Keep "potentially".
- **Citation:** the last-but-one author is **Running Horse Collin, Y.** (Crossref family name "Running Horse Collin"; the paper prints "Yvette Running Horse Collin (Tašunke Iyanke Wih)"). It is not "Collin Y.R.H.".
- The 5,000–6,000 BP eDNA figure in Taylor 2023 comes from Murchie's ~5,700 signal, which Murchie itself calls "concerning" (find 5). If quoted, say so.
- Licence: the HAL copy prints "Copyright © 2023 the authors, some rights reserved; exclusive licensee American Association for the Advancement of Science. No claim to original U.S. Government Works" (HAL PDF pp. 9–10). Crossref has no licence. **Link only**, correct.

**Crossref:** 88 authors; _Science_ 379(6639): 1316–1323; 2023-03-31. Matches; no updates.

#### PDF table and other notes in the file

- Sandom 2014: Crossref lists only a Royal Society TDM link, but the PDF prints CC BY 3.0 (p. 1). The notes are right.
- Faith 2009: no licence, closed. Correct.
- "Suggested set": fine, once the fixes above are made.
- "No Thistle Creek card": the Cirilli 2022 p. 45 and Heintzman p. 9 quotes are verbatim.
- Disputes list:
  - "_Haringtonhippus_ is outside _Equus_": OK.
  - "Molecules against fossils" (Heintzman p. 9; Cirilli 2021 p. 8): verbatim. Cirilli's "concurrent evidence" sentence failed the first pass only because of the superscript "9".
  - "Hagerman zebra": hedge as in find 1.
  - "When horses died out": label Heintzman's ~13 ka as **14C ka**, and say Haile's bone ages are reported (Guthrie 2006, ref 4; Waters & Stafford, ref 32).

### Quotes not found

**None.** Every quoted string in the notes was found on the stated page. The ten first-pass misses were extraction artefacts (reference superscripts, soft hyphens, run-together words), each confirmed by hand. Strings that are not paper quotes were checked against their real sources:

- PBDB names: "Hagerman (Gidley Horse Quarry)", "Plesippus shoshonensis n. sp.", "Montopoli, Lower Valdarno", "Montopoli Val d’Arno" (curly apostrophe).
- Commons descriptions: "Mounted skeleton of the Hagerman Horse …" and "Took the picture at Museo di Paleontologia di Firenze".

**Page errors:** one. Taylor & Barrón-Ortiz 2021's "breeding-age adults" quote is on p. 2, not p. 3.

### Could not check

- Fig. 2 of Murchie 2021: which cores carry the youngest _Equus_ reads. The Upper Quartz inference above is from Table 1 and the Methods only.
- Calibrated ages in Heintzman 2017's Supplementary file 1.
- The Outram et al. 2021 Zenodo rebuttal: found and its metadata read, but not read in full.
- A Crossref DOI for Bernor et al. 2018 (_Boll. Soc. Paleontol. Ital._ 57: 203–216): none found by search.
- The unnamed "line drawing of a trotting horse" Commons file.

### Addendum: the Botai rebuttal, read in full (parent check)

`outram-2021-zenodo-botai-rebuttal.pdf`: Outram A.K., Bendrey R., Evershed R.P., Orlando L. & Zaibert V.F. 2021. Rebuttal of Taylor and Barrón-Ortiz 2021 Rethinking the evidence for early horse domestication at Botai. Zenodo preprint (not peer-reviewed), published 2021-07-28. doi:10.5281/zenodo.5142604 is registered with DataCite, not Crossref; the DataCite record resolves. The licence is CC BY 4.0 per the Zenodo record; the PDF itself prints no licence. It runs to 4 PDF pages and was read in full. Pages below are PDF pages.

- p. 1: "their critique misrepresents key methodologies applied in the original analyses[2], demonstrates fundamental scientific misunderstanding of the stable isotopic evidence, omits key details about recent proteomic evidence[5] and underplays or ignores a raft of other evidential lines[4]."
- Bit wear, p. 1: their wild specimen "has uneven dietary wear all around the tooth that extends well down the crown … This type of wear is not uncommon in older horses such as this, and is thus explicitly excluded as bit wear in Bendrey's methods[6]." Also: "What Taylor and Barrón-Ortiz[1] have, in fact, achieved is the detailed analysis of a further 72 lower P2s from wild horses that do not display bit wear as defined by our methods".
- Milk, p. 2: "horses killed in summer do not produce a 'summer' signal in their meat/adipose fats … whilst milk produces a pure summer signal because it is synthesized instantly in the season it is let down."
- Proteomics, p. 3: "The Botai negative result is based upon the only 2 samples available … the binomial probability of observing 2 negative drawings is equal to 0.7785. Therefore, Taylor and Barrón-Ortiz's conclusion is not statistically supported." The proteomic paper cited is "Wilkin, S. et al. … Nature (submitted)".
- Corrals and other evidence, p. 3: "enclosures have been evidenced by extensive geophysics at two Botai Culture sites[3,9], phosphate enhancements and have been ground-truthed by excavation revealing continuous trench features and post-holes that have been radiocarbon dated to Botai date[3]."
- Conclusion, p. 4 (hedged): "We suggest that it went through a period of husbandry in the early processes of horse domestication".

Use on the card: this is the "herded" side's direct answer to Taylor & Barrón-Ortiz. Label it a preprint and the authors' own rebuttal. Note that Orlando co-authored Gaunitz 2018 and Librado 2021/2024. Librado 2024 (p. 819) treats the question as open: the bit-wear interpretation "has since been challenged". No reply from Taylor & Barrón-Ortiz to this rebuttal was found.

---

## Area (d): syntheses (notes-d-syntheses.md)

Method: all 18 cited PDFs (plus Barrón-Ortiz et al. 2019, which the notes should cite, see d-1.11) re-extracted with `pdftotext -layout` and `-raw` into a new folder; every quote searched with a script that normalises ligatures (NFKC), curly quotes, dashes, soft hyphens and line-end hyphenation, and ignores all whitespace (several PDFs run words together). Every quote was found; each hit was then read in context for subject, hedges and attribution. Page = printed page, mapped from the PDF page by the running heads/footers: MacFadden 2005 PDF p. 2–4 = pp. 1728–1730 (PDF p. 1 is an AAAS cover sheet); Damuth & Janis PDF p. n = p. 732+n; Faith & Surovell PDF p. n = p. 20640+n; Haile PDF p. n = p. 22351+n; Librado PDF p. n = p. 633+n; Hulbert & MacFadden, Janis & Bernor, Semprebon, Solounias, Cirilli ("n of 61"), Heintzman ("n of 43"), Tissier & Smith, Calderón, Murchie, Sandom, Taylor: PDF page = printed page. McHorse 2017 is the DASH copy of the submitted manuscript: PDF p. n+1 = MS "Page n of 29", line numbers printed in the margin. Gaunitz 2018 is the HAL copy of the Science "First release" (22 Feb 2018; "Page numbers not final"), quoted by HAL PDF page (PDF p. 3 = First-release p. 1). Crossref fetched (`curl -4`) for all 17 DOIs in §0, the 7 DOIs in §5, and Barrón-Ortiz 2019: none has an `update-to`, `updated-by`, correction or retraction relation. Picture candidate checked by rendering Solounias pp. 5–6 at 70 and 200 dpi and listing the embedded images.

| item                                    | verdict                | key stage |
| --------------------------------------- | ---------------------- | --------- |
| d-sources (§0 table, §5 list)           | FIX (minor)            | –         |
| d-1-frame (what the syntheses agree on) | PASS                   | –         |
| d-1.1 earliest perissodactyls (root)    | PASS                   | 1         |
| d-1.2 hyracotheres                      | PASS                   | 1         |
| d-1.3 palaeotheres                      | PASS                   | –         |
| d-1.4 basal anchitheres                 | PASS                   | 2         |
| d-1.5 anchitheriines                    | FIX                    | 2         |
| d-1.6 stem equine anchitheres           | PASS                   | 2         |
| d-1.7 merychippines                     | FIX (minor)            | 3         |
| d-1.8 hipparionines                     | PASS                   | 3         |
| d-1.9 equins before Equus               | FIX (minor)            | 4 (3)     |
| d-1.10 Hippidion                        | FIX                    | 4         |
| d-1.11 Haringtonhippus                  | FIX                    | 4         |
| d-1.12 Equus                            | FIX (minor)            | 4         |
| d-1.13 domestic horses                  | PASS                   | 5         |
| d-rows (proposed `rows.ts` block)       | FIX                    | –         |
| d-key-1 four toes, low-crowned          | PASS                   | 1         |
| d-key-2 three toes, low-crowned         | PASS                   | 2         |
| d-key-3 three toes, high-crowned        | FIX                    | 3         |
| d-key-4 one toe, high-crowned           | PASS                   | 4         |
| d-key-5 domestic                        | PASS                   | 5         |
| d-key-caveats (§2, caveats 1–6)         | PASS                   | –         |
| d-3.1 ladder against bush               | FIX                    | –         |
| d-3.2 grass against grit                | FIX (minor)            | –         |
| d-3.3 why the side toes were lost       | PASS                   | –         |
| d-3.4 American extinction               | FIX                    | –         |
| d-3.5 Botai                             | FIX (minor)            | –         |
| d-note-1                                | FIX                    | –         |
| d-note-2                                | FIX (minor)            | –         |
| d-note-3                                | PASS                   | –         |
| d-note-4                                | FIX (minor)            | –         |
| d-note-5                                | FIX                    | –         |
| d-note-6                                | PASS                   | –         |
| d-pictures (Solounias Fig. 3)           | PASS (with conditions) | 1, 2, 4   |

Totals: 16 PASS, 18 FIX (8 of them minor), 0 DROP.

### Most important corrections

1. **Simpson and the ladder (d-3.1).** Cirilli et al. 2022 do **not** read Simpson as a ladder. The full sentence is about geography, not ladder vs bush: "Simpson [6] published his book on horses, which was the most authoritative account up to that time. His scheme was vertical rather than horizontal in its view of North American equid evolution, with limited attention paid to the extension of North American taxa into Eurasia and Africa." (p. 2). The notes trim the second half. No source read says Simpson drew a ladder; Janis & Bernor (p. 1) and MacFadden (p. 1729, ref. 2 = Simpson 1953) put him with the bush. The decisions.md ruling "show Janis & Bernor against Cirilli" rests on the trimmed quote.
2. **Haringtonhippus is rejected by Barrón-Ortiz et al. 2019, not by Cirilli et al. (d-1.11, d-rows).** Cirilli p. 45: "this taxonomy is not accepted by other authors on philosophical grounds [9]", and ref. [9] is Barrón-Ortiz, Avilla, Jass, Bravo-Cuevas, Machado & Mothé 2019, "What is Equus?", _Front. Ecol. Evol._ 7: 343 (in the folder, CC BY). Their own words: "our results suggest that Haringtonhippus should be considered a synonym of Equus" (p. 10).
3. **Murchie 2021 misquoted subject (d-3.4).** It is not "the Bølling–Allerød and early Holocene" that "are clearly associated…". The full sentence is "the rise of mesic-hydric woody shrub DNA during the Allerød oscillation (13,900–12,900 cal BP) and early Holocene are clearly associated with an abrupt decline in megafaunal sedaDNA" (p. 10). The notes also drop that the same paragraph finds "potential support in this dataset for both bottom-up and top-down pressures" (p. 10), with megafaunal declines that predate the Bølling–Allerød "partially supporting" the keystone-megaherbivore model.
4. **Key stage 3 label (d-key-3).** The notes still write "(grazers)". decisions.md says "three toes, high-crowned (equines)". The papers also contradict "grazers": early _Merychippus_ microwear shows mixed feeders (Damuth & Janis p. 753), and hipparionin mesowear "tends to be indicative of browsing-to-mixed feeding" (Janis & Bernor p. 5).
5. **Note 5 contradicts the notes' own frame (d-note-5).** "Horses began in North America" is against Janis & Bernor p. 2: "Equids likely originated in the Old World … but equid Paleogene evolutionary history was largely confined to North America". "Spanish ships" is not in any source read. MacFadden's caption says only "reintroduced by humans during the 16th century" (p. 1729).
6. **Anchitheriines did not "end" at 12 Ma in North America (d-1.5).** Damuth & Janis say the radiation "persisted until around 12 Ma, when climatic changes in North America resulted in the decline of many browsing taxa, not only the equids" (p. 753). That is a decline, not the last record. MacFadden's figure draws _Hypohippus_ and _Megahippus_ later than that (read off the figure).

### Details

**d-sources (FIX, minor)**

- **Calderón 2026, newly checked.** Crossref 10.1186/s12915-026-02698-1: Calderón T., Cuccu A., Morales J., Rozzi R., Azanza B., DeMiguel D.; "Homogeneous life histories of Anchitherium in the face of Miocene climate changes"; _BMC Biology_ 24(1), article 231; first online 25 July 2026 (received 5 Dec 2025, accepted 17 Jul 2026); licence CC BY-NC-ND 4.0. This matches the notes and the PDF (p. 1: "licensed under a Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International License"). Remove "(not checked against Crossref)".
- All other §0 rows match Crossref (authors and count, year, journal, volume, issue, pages or article number): MacFadden 2005 _Science_ 307(5716): 1728–1730; Janis & Bernor 2019 7: 119 (CC BY 4.0); McHorse 2017 284(1861): 20171174 (issued 23 Aug 2017); Solounias 2018 5(1): 171782, 7 authors; Semprebon 2019 7: 65; Damuth & Janis 2011 86(3): 733–758; Cirilli 2022 11(9): 1258, 19 authors, ending "Kaya, Bernor"; Heintzman 2017 6: e29944, 13 authors; Tissier & Smith 2026 123(4): e2519690122 (CC BY-NC-ND 4.0); Faith & Surovell 2009 106(49): 20641–20645; Haile 2009 106(52): 22352–22357, 18 authors; Murchie 2021 12: 7120, 11 authors, ending "Froese, Poinar"; Sandom 2014 281(1787): 20133254; Gaunitz 2018 360(6384): 111–114, 47 authors; Librado 2021 598(7882): 634–640, 163 authors; Taylor & Barrón-Ortiz 2021 11: 7440.
- Licences printed in the PDFs confirmed: Janis & Bernor, Semprebon, Heintzman, Cirilli ("CC BY" / creativecommons.org/licenses/by/), Murchie, Librado, Taylor (CC BY 4.0), Sandom (CC BY 3.0, p. 1), Solounias (CC BY 4.0, p. 1), Tissier & Smith and Calderón (CC BY-NC-ND 4.0), Damuth & Janis ("© 2011 The Authors. Biological Reviews © 2011 Cambridge Philosophical Society"), Hulbert & MacFadden ("Copyright © American Museum of Natural History 1991", p. 1), Haile ("Freely available online through the PNAS open access option", p. 22352). **Solounias**: as for Sandom, Crossref lists only the Royal Society text-mining link. Note this in the row as it is noted for Sandom.
- **MacFadden 2005.** The PDF is the AAAS reprint downloaded from sciencemag.org on 16 April 2014. Its cover sheet says "This copy is for your personal, non-commercial use only" and "all rights reserved". The PDF does not show where it was hosted (the notes say a Newcastle lecture page), so add the cover-sheet wording.
- **Gaunitz 2018.** The HAL copy carries "2017 © The Authors, some rights reserved; exclusive licensee American Association for the Advancement of Science" and the "First release: 22 February 2018 … (Page numbers not final at time of first release)" footer. "Closed" is right.
- **Faith & Surovell 2009.** The PDF prints no licence and no host; "an IGERT-hosted copy" cannot be confirmed from the file.
- **Heintzman 2017.** Crossref has `has-preprint` (bioRxiv 10.1101/154963) and `has-review`. This is not a correction.
- **§5 DOIs (not readable) all match Crossref:** Strömberg 2006 _Paleobiology_ 32(2): 236–258; Mihlbachler et al. 2011 _Science_ 331: 1178–1181 (4 authors); Cantalapiedra et al. 2017 _Science_ 355: 627–630; McHorse, Biewener & Pierce 2019 _ICB_ 59(3): 638–655; Outram et al. 2009 _Science_ 323: 1332–1335 (8 authors); Waters et al. 2015 _PNAS_ 112(14): 4263–4267; Guthrie 2003 _Nature_ 426: 169–171 (Crossref family name "Dale Guthrie").
- **Add Barrón-Ortiz et al. 2019** (10.3389/fevo.2019.00343, _Front. Ecol. Evol._ 7: 343, 6 authors, CC BY 4.0 in both PDF and Crossref) as a source, because it is the Haringtonhippus counter-view (d-1.11).
- House-keeping: `solounias-2018-rsos-horse-manus.pdf` and `solounias-2018-rsos-horse-manus-digits.pdf` are byte-identical (`cmp`).

**d-1-frame (PASS).** Janis & Bernor p. 2 (three subfamilies; "Equids likely originated in the Old World…") verbatim. MacFadden p. 1729 ("some three dozen extinct genera and a few hundred extinct species") and p. 1730 (two phases of body size; Cope's rule "this notion is now known to be incorrect") verbatim.

**d-1.1 (PASS).** Tissier & Smith p. 1 (abstract: "many species that were named as 'Hyracotherium' …"; Significance: "The earliest hippomorphs appear slightly later in the Wasatchian with Systemodon or Xenicohippus in North America"; Introduction: "They first appear during the Paleocene–Eocene Thermal Maximum (PETM; 56 Ma)") verbatim. Root dashed, as decided.

**d-1.2 (PASS).** MacFadden p. 1729 ("Recent work reveals that Eocene 'hyracothere' horses … between 55 and 52 Ma in North America and Europe") and Semprebon p. 5 verbatim.

**d-1.3 (PASS).** Janis & Bernor p. 2 verbatim. The rest is deferred to area (a).

**d-1.4 (PASS).** Damuth & Janis p. 752 (Fig. 2 key), Janis & Bernor p. 3 (Fig. 2 caption) and Solounias p. 2 verbatim. The MacFadden date is correctly labelled "read off the figure". On the rendered figure _Mesohippus_ starts at ~37 Ma and _Miohippus_ reaches the early Miocene (~19–20 Ma).

**d-1.5 (FIX)**

- All quotes verbatim: Janis & Bernor p. 2; Calderón p. 1 ("originated in North America, entered Eurasia via Beringia during the Early Miocene (MN3, ca. 20 Ma)") and pp. 1–2 (the extinction sentence starts on p. 1 and runs onto p. 2); Damuth & Janis p. 753 (both quotes).
- **"Ends: NA ~12 Ma" over-reads the source.** p. 753 reads: "This parallel radiation of anchitheriines alongside of the equines persisted until around 12 Ma, when climatic changes in North America resulted in the decline of many browsing taxa, not only the equids (Janis et al., 2002)". Write "declined from ~12 Ma (Damuth & Janis 2011, p. 753)". The last North American date stays open: MacFadden's figure draws _Hypohippus_ and _Megahippus_ past 12 Ma, but that is read off the figure. The `rows.ts` label "(ended ~12/11 Ma)" needs the same change.

**d-1.6 (PASS).** Damuth & Janis p. 752 (Fig. 2 key) and p. 753 ("_Parahippus leonensis_ has a HI of 2.02") and Semprebon p. 5 verbatim.

**d-1.7 (FIX, minor)**

- Hulbert & MacFadden p. 2 (abstract) verbatim, but each statement is one of the "hypotheses" the cladogram supports: "The resultant cladogram supports the following hypotheses: Merychippus as traditionally used is a paraphyletic assemblage …". Keep "the cladogram supports" in the text.
- Janis & Bernor's "none persist past the middle Miocene" (p. 4, Fig. 3 caption) is said of "'Merychippus' sensu stricto". Full quote: "italics = 'Merychippus' sensu stricto (i.e., basal species, more derived species not shown, but none persist past the middle Miocene)". Quote it with that subject rather than as the end date of the whole merychippine grade.

**d-1.8 (PASS).** Janis & Bernor p. 1 ("Hipparionini was by far the richest tribe for most of the Neogene … (17–1 Ma)", abstract), p. 4 (Pannonian Basin Zone C, 11.4–11.0 Ma), p. 5 (Protohippini) and p. 15 ("Tridactyl equines became extinct in North America at ca. 2 Ma, and at <1 Ma in southern Asia and Africa") verbatim.

**d-1.9 (FIX, minor)**

- Janis & Bernor p. 4 (Clarendonian _Pliohippus_; "Dinohippus (paraphyletic with respect to Equus)"), p. 15 ("with the genus Pliohippus in the middle Miocene around 15 Ma (definitively monodactyl forms apparent by ca. 10 Ma)", where the subject is "Incipient monodactyly … was first apparent in North America") and p. 5 (survivors into the Pliocene) verbatim.
- **Different tribe definitions.** Hulbert & MacFadden's Equini at 17.5–17.0 Ma includes the Protohippina ("The Equini consists of two monophyletic subtribes, the Protohippina and the Equina", p. 2). Janis & Bernor move the protohippins into the hipparionins (p. 5). The 17.5 Ma first Equini date therefore covers taxa this row does not hold. Say so, or date the row from the Equina.
- "Ends": the p. 5 quote gives survival into the Pliocene, not a last date. Label it "into the Pliocene (no last date quoted)".

**d-1.10 (FIX)**

- Janis & Bernor p. 4 (mtDNA sister to _Equus_), p. 5 ("surviving until the end of the Pleistocene in South America") and Heintzman p. 8 verbatim.
- **"First appears: Pliocene" has no source,** and Janis & Bernor imply otherwise: _Hippidion_ is in their list of "Miocene taxa [that] survived into the Pliocene" (p. 5). Write "late Miocene or Pliocene (no date quoted; Janis & Bernor p. 5 count it among Miocene taxa)", or leave the cell open.

**d-1.11 (FIX)**

- Heintzman p. 1 ("falls outside of crown group Equus. We therefore propose a new genus …") and p. 8 ("The LAD for Haringtonhippus as a whole is based on two dates of ~13.1 14C ka BP from Gypsum Cave, Nevada") verbatim. Cirilli p. 45 (both quotes) verbatim; the 5.7–4.1 Ma divergence is reported as "The new phylogeny from Heintzmann et al. [29]" (Cirilli's spelling).
- **Attribution.** "this taxonomy is not accepted by other authors on philosophical grounds [9]" (Cirilli p. 45), and [9] is Barrón-Ortiz et al. 2019. Cite the rejection from Barrón-Ortiz et al. 2019, p. 10: "our results suggest that Haringtonhippus should be considered a synonym of Equus, Allohippus and Plesippus should be elevated to generic rank, and 'Dinohippus' mexicanus assigned to a new genus." They also give the Heintzman divergence as "~4.1–5.7 Ma" (p. 7). Keep "suggest". Change the row label, the `rows.ts` note and open question 6 from "Cirilli" to "Barrón-Ortiz et al. 2019 (reported by Cirilli et al. 2022)".

**d-1.12 (FIX, minor)**

- Janis & Bernor p. 5 ("The genus Equus is first known from the earliest Pliocene"; Eurasia 2.6 Ma; Africa 2.3 Ma) and MacFadden p. 1729 verbatim.
- The "ca. 4.5–4.0 Ma" common ancestor is Orlando et al. 2013's genome estimate, reported by Cirilli: "Orlando et al. [27] coded the genome of a fossil horse dated ca. 780–560 ka, identifying that the most recent common ancestor for the genus Equus emerged at ca. 4.5–4.0 Ma in North America" (p. 45). Credit Orlando et al. 2013 via Cirilli. Also note that the row mixes a first appearance in the fossil record ("earliest Pliocene") with a crown-group age (4.5–4.0 Ma). Label which one the bar uses.

**d-1.13 (PASS).** Librado p. 634: "expanded rapidly across Eurasia from about 2000 bc".

**d-rows (FIX).** Carry over the d-1.5 change ("declined from ~12 Ma", not "ended") and the d-1.11 change ("argued: synonymised with _Equus_ by Barrón-Ortiz et al. 2019"). The root label "The first odd-toed hoofed mammals" should follow decisions.md: "early horse-like perissodactyls", dashed.

**d-key-1 (PASS).** Solounias p. 2 ("Hyracotherium at the onset of the equid evolution had four metacarpals"), Semprebon p. 5 (the "—at the level of extant regular browsers" tail is verbatim) and McHorse MS p. 4, l. 73–74 verbatim.

**d-key-2 (PASS).** Solounias p. 2 and McHorse MS p. 4, l. 59–60 verbatim. Nuance: the _Mesohippus_ and _Merychippus_ reconstructions are prior work that McHorse et al. report ("Using inferences from tendon scars and articular surfaces, Mesohippus has been reconstructed … [17,19,20]"). The notes' "has been reconstructed" wording keeps that, but the card should not present them as McHorse's own findings.

**d-key-3 (FIX)**

- Janis & Bernor p. 2 verbatim. The original continues "(although, as later discussed, this had its origin in derived anchitheriines)", which is worth keeping because the spring foot is not unique to the Equinae. McHorse MS p. 4, l. 60–61 and MS p. 15, l. 313–315 verbatim (the full clause: "side digits were necessary for load-bearing in earlier taxa, including Parahippus, to avoid unsafe levels of stress in the centre metapodial").
- **Label.** Replace "(grazers)" with "(equines)", per decisions.md (see correction 4).
- "the side toes are smaller and mostly off the ground" is not quoted from any paper, and McHorse disputes it for early taxa. Write "side toes smaller; whether they bore weight is argued (McHorse et al. 2017, MS p. 15)".

**d-key-4 (PASS).** Janis & Bernor p. 2 ("splint bones") and p. 4 verbatim.

**d-key-5 (PASS).**

**d-key-caveats (PASS).** Caveat 1: Damuth & Janis p. 753 both quotes verbatim (the first is preceded by "However,"); the Equinae-membership rule matches decisions.md. Caveat 2: Janis & Bernor p. 4 and p. 12 verbatim; the p. 12 subject is "P. pernix from Ashfall (University of Nebraska State Museum [UNSM] 52297), presumably one of the tridactyl individuals as its recorded TRI is barely less than the included hipparionins". Caveat 3: Solounias p. 1 (×2) and p. 2 verbatim; shown as a claim, per decisions.md. Caveat 4: Janis & Bernor p. 2 and p. 15 verbatim. Caveat 5: p. 1 verbatim. Caveat 6: confirmed. Crossref has _ICB_ 59(3): 638–655 (2019), and a Crossref author search for "McHorse" returns no _Nature Ecology & Evolution_ paper.

**d-3.1 (FIX)**

- MacFadden p. 1728 (Marsh's time; "Since the early 20th century …") and p. 1729 caption verbatim; the caption's ref. (2) is "G. G. Simpson, Major Features of Evolution (Columbia Univ. Press, New York, 1953)" and (3) is MacFadden 1992. Cirilli p. 2 (Marsh, Matthew, Stirton) verbatim. Janis & Bernor p. 1 ("originally-perceived linear pattern … (Simpson, 1951; MacFadden, 1992)") and pp. 1–2 ("nevertheless" ends p. 1, "the story of horse evolution remains one of some degree of 'progression'" starts p. 2) verbatim. "have been sidelined in the evolutionary narratives" is p. 2. Its subject is "Branches of the family that were not in the direct line of ancestry to the modern Equus", "including the two lineages … anchitheriines … and hipparionins", so the notes' use is fair.
- **Cirilli on Simpson is misread** (see correction 1). Keep "the ladder = Marsh and Matthew (and Stirton's 'revised orthogonal scheme')". On Simpson, the sources read place him with the bush (Janis & Bernor; MacFadden's caption). Cirilli's sentence is about Simpson's North American focus, not about a ladder.

**d-3.2 (FIX, minor)**

- MacFadden p. 1730, Damuth & Janis p. 752 (×3) and p. 733 (abstract) and p. 753, Semprebon p. 1 (×2) and Janis & Bernor p. 5 verbatim.
- **Trimmed subject.** Semprebon's sentence is "We mirror other studies by finding that the overall pattern of the timing of the attainment of hypsodonty is inconsistent with grazing as the main impetus for the 'Great Transition' within equids nor within the artiodactyl families as highly hypsodont ungulates post-date the spread of widespread grasslands." (p. 1). Quote from "the overall pattern of the timing…", and note "We mirror other studies".
- **Strömberg vs decisions.md.** The notes reproduce Strömberg's own sentence ("In the light of this … must be re-examined", Strömberg 2006 p. 237) as Damuth & Janis quote it (p. 752, verbatim). decisions.md says "Strömberg 2006: never quoted". Either drop the inner quotation and paraphrase it via Damuth & Janis, or label it "Strömberg 2006, as quoted by Damuth & Janis 2011, p. 752". Ruling needed.

**d-3.3 (PASS).** McHorse MS p. 15, l. 317–324 verbatim (the notes silently drop the citation "[14]" after "total bone area" and the ellipsis covers "In combination with increasingly parasagittal limb motion and lengthened distal limbs,") and MS p. 2, l. 18–19 verbatim. Janis & Bernor p. 12 (ellipses cover the citations), p. 13, p. 15 and p. 16 verbatim. Older ideas, p. 11: Sondaar 1968 "considered the retention of the side toes to be adaptive for locomotion on soft or muddy ground"; Shotwell 1961 on agility in woodland savanna; Parker et al. 2018 "no evidence of differences in habitat occupancy between monodactyl and tridactyl equids". All correctly marked as secondary.

**d-3.4 (FIX)**

- MacFadden p. 1729, Sandom p. 1 (abstract) and p. 3 (_E. ferus_, _E. semiplicatus_ "representing the stilt-legged horses"), Haile p. 22352 and Murchie p. 10 ("~9200 … ~5700 cal BP" and "functionally absent") verbatim.
- **Murchie climate quote: wrong subject and dropped balance** (see correction 3). Also, the "functionally absent" sentence continues "…being at most but one enigmatic component in a synergistic set of compounding pressures" (p. 10). The ~5700 cal BP case is discussed on pp. 10–11 ("necessitates caution", p. 10; "the youngest signatures … (ca. 5700 cal BP) are of great interest", p. 11).
- **Faith & Surovell hedge.** "fully consistent with the simultaneous extinction of all 31 genera between 12,000 and 10,000 radiocarbon years B.P." (p. 20642) applies "when the entire set of radiocarbon dates is included". Their summary is "Our results leave open the possibility for a small level of background extinctions (0–8 genera) followed by a surge in extinction rates that wiped out the remaining taxa (23–31 genera) between 12,000 and 10,000 radiocarbon years B.P." (p. 20644). Give the 23–31 range alongside the quote. "abundantly clear" (p. 20644) is verbatim and is preceded by "Whether or not background extinctions took place,".

**d-3.5 (FIX, minor)**

- Librado p. 634 verbatim (superscript reference numbers removed). Refs 2–4 behind "bridling, milking and corralling" are Outram et al. 2009, **Gaunitz et al. 2018** and Olsen 2006, so it is not a summary of Outram alone. Write "summarising Outram et al. 2009, Gaunitz et al. 2018 and Olsen 2006".
- Gaunitz HAL PDF p. 3, both quotes verbatim, but the first drops its hedge: "our data indicate that Przewalski's horses are the feral descendants of horses herded at Botai and not truly wild horses". Keep "our data indicate".
- Taylor & Barrón-Ortiz p. 1 verbatim, but the ellipsis cuts "In light of a careful reconsideration of the mid-Holocene archaeological record of northern Eurasia, we suggest that". Keep "we suggest that" before "archaeological materials from Botai…". Table 3 (Wally's Beach mandibles) is on p. 6: correct.

**d-note-1 (FIX).** "For a century museums showed horses climbing a ladder" is not in the sources. MacFadden puts the linear view in "Marsh's time" and says that "Since the early 20th century" paleontologists have seen a tree (p. 1728); his caption says the tree "has retained its 'bushy' form since the 19th century" (p. 1729). Suggested wording: "In the late 1800s horse evolution was drawn as a straight line from a small 'dawn horse' to _Equus_; by the early 1900s paleontologists saw a bush." "dog-sized" is backed: "classically have been compared in size to a small dog (~10 to 20 kg)" (p. 1730). The rest is backed (pp. 1728–1729; Cirilli p. 2).

**d-note-2 (FIX, minor).** "For most of the Miocene they were more varied than the one-toed line" stretches the source. The one-toed line only appears from ~15 Ma, and Janis & Bernor say hipparionins were "more taxonomically diverse in the late Miocene than the emerging monodactyl Equini lineage" (p. 2) and "by far the richest tribe for most of the Neogene" (p. 1). Use "in the late Miocene". "China" is backed on p. 5 (_Hippotherium_ "known from ca. 11.2 Ma in Europe and China"; _Plesiohipparion_ and _Proboscidipparion_ "originated in China"); add p. 5 to the backing. The size claim is backed by p. 2 ("many Old World hipparionins were as large or larger than modern and fossil members of Equus") and p. 12.

**d-note-3 (PASS).** Backed by Janis & Bernor p. 1 (spring foot), p. 15 (~15 Ma), p. 15 ("may not necessarily be adaptive per se") and McHorse MS p. 15.

**d-note-4 (FIX, minor).** "over the Great Plains" should be "in North America". Damuth & Janis: "the presence of extensive grasslands in North America considerably earlier in the Miocene, at around 22 Ma" (p. 752). The rest is backed (p. 753: HI > 4 "not known until the late middle Miocene, around 14 Ma"; Semprebon p. 1).

**d-note-5 (FIX).** See correction 5. Suggested wording: "Horses spent most of their history in North America and died out there at the end of the Ice Age … People brought them back in the 16th century (MacFadden 2005, p. 1729)." The sedaDNA sentence is backed (Haile p. 22352: "several thousands of years later than indicated from macrofossil surveys"; Murchie p. 10). "Whether hunters or a warming, shrubbier land ended them is still argued" is fair, given Sandom p. 1 against Murchie p. 10.

**d-note-6 (PASS).** "about 5,500 years ago" = "around 3500 bc" (Librado p. 634); "from about 4,000 years ago" = "from about 2000 bc" (p. 634); "Volga–Don" = "especially the lower Volga-Don region" (p. 634). Gaunitz HAL p. 3 and Taylor p. 1 as above.

**d-pictures (PASS, with conditions).** Solounias Fig. 3 is on p. 6. Caption verbatim: "Metacarpal photographs of several extinct taxa in ventral view. (a) Hyracotherium (MCZ VPM-3440) and (b) Mesohippus (AMNH 1195). Note the presence of the small rudiment of metacarpal V on the ventral surface of metacarpal IV. (c) Dinohippus (AMNH 11635). Scale bars are all 50 mm." The three panels are photographs, embedded as one JPEG (630 × 748 px at 200 ppi), so crops are small. Panel (b) carries the handwritten number "1195" and "Box 43" on the bone, which matches the caption. No number is legible on (a) or (c). CC BY 4.0 (p. 1), so crops are allowed with credit and a note of the change. Conditions for the key:

- each panel has its own scale bar (the panels are not to one scale), so the crops must not be shown as a size series;
- (a) shows three metacarpals fully in ventral view, not an obvious four. The stage-1 caption should say "metacarpals of the forefoot", not "four toes";
- (b) shows the central metacarpal III with thin side metacarpals, and (c) a single metacarpal III. They illustrate "three" and "one", but they are hand bones only, not whole feet.

Fig. 2 (p. 5) is line drawings, as stated. Janis & Bernor Fig. 1 is confirmed as "image from Wikimedia, in the public domain. psm_v16_d274 … Popular Science Monthly vol 16 1879-1880" (p. 2).

### Quotes not found

None. Every quote in the notes was found on the page cited (one Calderón quote spans pp. 1–2, as the notes say). Problems are of subject, hedge or attribution (listed above), not of wording. The only wording change of substance is Semprebon's dropped "the overall pattern of" (d-3.2). Superscripts and citation numbers silently removed from quotes: Librado (2–4, 3), McHorse ([14]).
