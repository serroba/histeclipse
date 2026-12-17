# Reef builders (#1770): independent second check of the research notes

Checked 2026-12-14 against the PDFs in this folder (text from `pdftotext -layout`), Crossref (`curl -4`), and the Wikimedia Commons API (`curl -4`, default user agent, one batched request; no rate limiting). The rulings in decisions.md were applied. Builder-group key: 1 microbes, 2 sponges, 3 Palaeozoic corals, 4 scleractinians, 5 bivalves (rudists) and others; bryozoans go in 5.

**Verdicts:** PASS = every quote and fact checks. FIX = usable after the stated correction. DROP = dropped by decisions.md, or not supportable.

## Summary table

| find                                                                                 | verdict      | builder group                                                                                                                                  |
| ------------------------------------------------------------------------------------ | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| a-1+2 `siberia-first-archaeocyath-reefs` + `siberia-oy-muran-reef-massif` (one card) | FIX          | 2 (archaeocyaths), with microbes (1) named                                                                                                     |
| a-3 `anti-atlas-archaeocyath-mounds`                                                 | DROP         | –                                                                                                                                              |
| a-4 `flinders-wirrealpa-thrombolites`                                                | DROP         | –                                                                                                                                              |
| a-5 `nama-first-metazoan-reefs`                                                      | DROP         | –                                                                                                                                              |
| a-6+7 `chazy-day-point-bryozoan-reefs` + `chazy-stromatoporoid-reefs` (one card)     | FIX          | 5 (bryozoans) for the older reefs, then 2 (stromatoporoids); 2 if the card has one colour                                                      |
| a-8 `vasalemma-bryozoan-echinoderm-reefs`                                            | PASS         | 5 (bryozoans, echinoderms), with minor 3                                                                                                       |
| a-9 `ordovician-reef-gap-argued`                                                     | PASS         | argued: 2 / 3 / 5                                                                                                                              |
| a-10 `gotland-hogklint-patch-reefs`                                                  | FIX          | 2, with 3 (halysitid tabulates) named as co-builders                                                                                           |
| a-11 `canning-basin-reef-complex`                                                    | FIX          | 2 with 3 and 1 (Frasnian); 1 (Famennian)                                                                                                       |
| a-12 `alberta-leduc-reefs`                                                           | DROP         | –                                                                                                                                              |
| a-13 `frasnian-famennian-reef-collapse`                                              | FIX          | 2 + 3 lost (crisis card)                                                                                                                       |
| b-1 `houchang-gzhelian-coral-reef`                                                   | FIX          | 3 (rugose _Fomitchevella_)                                                                                                                     |
| b-2 `kansas-phylloid-algal-mounds`                                                   | FIX          | 5 (calcareous algae), with 1                                                                                                                   |
| b-3 Waulsortian                                                                      | DROP         | –                                                                                                                                              |
| b-4 `capitan-reef`                                                                   | FIX          | **not supported as 2**: the source names "bryozoans, calcareous sponges and other organisms" with no dominant builder; show as argued (2 or 5) |
| b-5 `jablonna-zechstein-reef`                                                        | FIX          | 5 (bryozoans), then 1                                                                                                                          |
| b-6 `ptb-microbialites-south-china`                                                  | FIX          | 1                                                                                                                                              |
| b-7 `iran-sponge-microbial-buildups`                                                 | FIX          | 1, with 2 argued                                                                                                                               |
| b-8 `rock-canyon-smithian-sponge-microbial`                                          | PASS         | 1, with 2 argued                                                                                                                               |
| b-9 `gbg-anisian-reef-recovery`                                                      | FIX          | **1** (_Tubiphytes_ and cement), not "2 then 4"; sponges (<1%), algae and the first scleractinians named                                       |
| b-10 `silesia-anisian-coral-bioherms`                                                | PASS         | 2 (scleractinians subordinate)                                                                                                                 |
| b-11 `alpe-di-specie-carnian-patch-reefs`                                            | PASS         | 2 (scleractinians subordinate)                                                                                                                 |
| b-12 `dachstein-reef-margin`                                                         | PASS         | 2, with 4                                                                                                                                      |
| b-13 `rotelwand-rhaetian-reef`                                                       | FIX          | 4                                                                                                                                              |
| b-14 `reef-crises-acidification` (synthesis card)                                    | PASS         | –                                                                                                                                              |
| b-15 `le-perthus-sinemurian-patch-reef`                                              | FIX          | **4** (corals are the "primary framebuilders" in the body text), not "1 with 4"; microbialites named                                           |
| b-16 `swabian-sponge-reefs`                                                          | PASS         | 2, with 1                                                                                                                                      |
| b-17 `late-jurassic-coral-reefs`                                                     | FIX          | 4                                                                                                                                              |
| c-1 `saiwan-vaccinites-biostromes`                                                   | FIX          | 5                                                                                                                                              |
| c-2 `cardenas-coral-rudist-reefs`                                                    | PASS         | 5, with 4 named                                                                                                                                |
| c-3 `maiella-kpg-rudists-to-corals`                                                  | PASS (minor) | 4 (Danian blocks); 5 for the rudist blocks below                                                                                               |
| c-4 `galala-paleocene-patch-reef`                                                    | PASS (minor) | 4                                                                                                                                              |
| c-5 `murdjadjo-messinian-fringing-reef`                                              | FIX          | 4                                                                                                                                              |
| c-6 `huon-peninsula-reef-terraces`                                                   | FIX          | 4                                                                                                                                              |
| c-7 `aldabra-limestone`                                                              | FIX          | 4                                                                                                                                              |
| c-8 `gbr-iodp-325-fossil-reefs`                                                      | PASS         | 4                                                                                                                                              |
| c-9 `barbados-drowned-acropora-reefs`                                                | FIX          | 4                                                                                                                                              |
| c-10 `fourth-global-bleaching`                                                       | PASS         | 4                                                                                                                                              |
| c-11 `rudist-reef-myth` (dispute card)                                               | FIX          | 5                                                                                                                                              |
| d-sources (§0 table)                                                                 | FIX          | –                                                                                                                                              |
| d-1a definitions, bias                                                               | PASS         | –                                                                                                                                              |
| d-1b builders through time                                                           | FIX          | –                                                                                                                                              |
| d-crisis-bands (§1c)                                                                 | FIX          | –                                                                                                                                              |
| d-1d booms and busts                                                                 | PASS         | –                                                                                                                                              |
| d-key-1 … d-key-5                                                                    | PASS         | 1 … 5                                                                                                                                          |
| d-3a stromatoporoids                                                                 | FIX          | 2                                                                                                                                              |
| d-3b scleractinian origins                                                           | FIX          | –                                                                                                                                              |
| d-3c causes                                                                          | FIX          | –                                                                                                                                              |
| d-3d recovery pace                                                                   | FIX          | –                                                                                                                                              |
| d-3e were the gaps real                                                              | PASS         | –                                                                                                                                              |
| d-note-1                                                                             | FIX          | –                                                                                                                                              |
| d-note-2                                                                             | PASS         | –                                                                                                                                              |
| d-note-3 … d-note-6                                                                  | FIX          | –                                                                                                                                              |
| d-pictures (§5)                                                                      | PASS         | –                                                                                                                                              |

**Counts.** Finds (areas a–c, merged cards counted once): 13 PASS, 21 FIX, 5 DROP. Synthesis items (area d, key rows counted separately): 10 PASS, 12 FIX.

## Most important corrections

1. **Kiessling & Simpson 2011, p. 64 (decisions.md "Causes").** The sentence has a hedge in front. Quote it in full: "Admittedly, these tests are quite conjectural but they simultaneously suggest that global warming was the major trigger in ancient reef crises, augmented but not caused by OA." Bond & Grasby's "inconclusive" (p. 19) is verbatim.
2. **Murdjadjo "colonies over 20 m": not confirmed. Do not quote it** (see c-5). The p. 53 sentence is printed without a hedge, but it is grammatically ambiguous between colonies and reef bodies. It cites no source, neither abstract mentions it, and the paper's own Plate I labels the same _Porites_ sheaves "gerbes sur 1 m".
3. **Kennard 1992 (a-11, a-13).** The "brief regression at the F–F boundary" is the Playford et al. 1989 outcrop model that Kennard reports, not Kennard's finding. Kennard's own view is "prolonged subaerial exposure of the Pillara cycle" and "a major relative sealevel fall" (p. 1136).
4. **Builder groups changed:** b-9 GBG goes from 2→4 to 1; b-15 Le Perthus goes from 1 to 4. b-4 Capitan's 2 is not supported by its only source.
5. **Scleractinian origins (d-3b).** Ezaki 1997 argues for an independent origin. So the "from rugose corals" position has no first-hand source read: label it second-hand. Stolarski 1996 is characterised correctly. Story note 6's "~425 Ma" is a minimum age for the split among living groups, and the paper itself is inconsistent (it gives ~415 Ma on p. 2).
6. **Skelton & Gili (c-11).** They do not reject rudist photosymbiosis. _Torreites_ is "the only well-substantiated case" (pp. 8–9). "Tenuous candidate" refers to _Osculigera_ (p. 8), and they call the _widespread_ claim "unsubstantiated".
7. **Saiwan coordinates:** 20°39′ N, 57°31′ E (final paper, p. 2363) is confirmed. The 19.2–44.2 °C range is from one specimen; across the shells it is 18.7–42.6 °C.
8. **Bridge et al. 2022** has an Author Correction (10.1038/s41598-022-08420-9) that changes only the Supplementary Tables. "~388 Ma" is printed as the notes say, and it is a slip.
9. **No retractions.** Crossref shows none for any DOI, and Bridge 2022 is the only one with a correction. Kiessling 2006's licence is CC BY-NC-SA 2.5 per Crossref, though the PDF names no version.
10. **Internal contradictions settled:**
    - Kershaw: 15 km, not 30 km.
    - Russo: no conflict (automicrite >50%, all micrite >60%).
    - Boivin: corals are primary; the 70% applies to the intercoral facies.
    - Boivin GPS: read as decimal minutes, ≈43.7775, 3.2550; label it approximate.
    - Baud: Fig. 7E–G is an error in the paper; use 7B/C.
    - Not settleable, so don't quote: Grammer's wavelengths and algal percentages, and Nembrini's type 1 width (quote "45 m thick" only).

## Pictures (Commons API, read 2026-12-14)

All 20 named files were read in one batched API call. Each licence below is the one stated on the file page.

| file                                                                      | licence                                                         | what the description says it shows                                                                                                                                                                                                               | verdict                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chazy Fossil Reef animals.png                                             | Public domain (PD-USGov-NPS)                                    | "Coral reefs first appeared at the dawn of the Ordovician period…". Category: "Prehistoric Life in the National Parks Coloring Book", "Coloring pages".                                                                                          | A **colouring-book drawing**, not a photo, and its text overstates the case. Don't use it as a source or a picture of the reef.                                                                                                                                                                                                                    |
| Fossil mound in limestone (Champlain Black Marble) … 1.jpg / 2.jpg        | CC BY 2.0, James St. John                                       | A polished tile with a "fossil mound ("reef")" of the Crown Point Limestone. Provenance: "attributed to a quarry in Vermont, USA (possibly from the Fisk Quarry or the Goodsell Quarry)". Locality: "floor paving stone in the Ohio Statehouse". | FIX to notes-a: the provenance _is_ given, as "possibly" Fisk or Goodsell. Still not used: decisions.md excludes polished building stone.                                                                                                                                                                                                          |
| Högklint 2019.jpg                                                         | CC BY-SA 4.0, Tulipasylvestris                                  | "Högklint, part of the coastal line on Gotland, Sweden"                                                                                                                                                                                          | Matches the notes. It is a landscape of the type cliff, not a figured reef.                                                                                                                                                                                                                                                                        |
| Windjana Gorge - an ancient reef in the Kimberley Western Australia.jpg   | CC BY-SA 4.0, Naturlinareginea (GPS −17.4068, 124.9532)         | "Windjana Gorge National Park, WA. Today fossils reveal evidence of the beginning of all living animals emerging from the sea onto land"                                                                                                         | Matches the notes. The description is wrong, so don't reuse it. The place is plainly stated.                                                                                                                                                                                                                                                       |
| Windjana Gorge detail.jpg                                                 | CC BY-SA 2.0, Whinging Pom                                      | "a photograph of the Windjana Gorge in the Kimberley region of Western Australia"                                                                                                                                                                | OK as a landscape.                                                                                                                                                                                                                                                                                                                                 |
| Capitan Reef.jpg                                                          | CC BY-SA 4.0, Bathtub brainstormer, 2018                        | "Large massive limestone reef outcrop on the north side of McKittrick Canyon, TX…"                                                                                                                                                               | Matches. Label it as the outcrop.                                                                                                                                                                                                                                                                                                                  |
| Gosaukamm from Gosausee.jpg                                               | CC BY-SA 3.0, Draceane, 2013 (GPS 47.5326, 13.5024)             | "Gosaukamm from Gosausee, Upper Austria"                                                                                                                                                                                                         | Matches. Landscape.                                                                                                                                                                                                                                                                                                                                |
| Gosaukamm West, Donnerkogel.jpg                                           | CC BY-SA 3.0, Herzi Pinki                                       | "North face of Gosaukamm in Upper Austria, with Donnerkogel in the middle; from Gosau"                                                                                                                                                           | Matches. Landscape.                                                                                                                                                                                                                                                                                                                                |
| München Paläontologisches Museum 16.jpg                                   | CC0, Edelmauswaldgeist                                          | "Steinkoralle, Retiophyllia cf clathrata, 210 Mio Jahre alt, Gosau."                                                                                                                                                                             | Matches. A museum specimen, not from Rötelwand.                                                                                                                                                                                                                                                                                                    |
| Lochenfels-Bronnen Massenkalk Jura Schwaebische Alb.jpg                   | CC BY-SA 3.0 de, Ustill                                         | Massenkalk outcrop at Bronnen, Gammertingen, with "Cyanobakterien-Spongien-mud mounds"                                                                                                                                                           | Matches. Not a site the paper names.                                                                                                                                                                                                                                                                                                               |
| Urzulei - Cantoniera Genna Silana (01).JPG                                | CC BY-SA 3.0, Gianni Careddu                                    | "Urzulei - Cantoniera Genna Silana" (a road house)                                                                                                                                                                                               | Landscape only.                                                                                                                                                                                                                                                                                                                                    |
| Pamiroseris silesiaca.jpg                                                 | CC BY-SA 4.0, Ghedoghedo                                        | "Took the picture at Muschelkalkmuseum Ingelfingen"                                                                                                                                                                                              | Matches. A different specimen, locality unstated.                                                                                                                                                                                                                                                                                                  |
| RudistCretaceousUAE.jpg                                                   | Public domain, Wilson44691                                      | "Rudist bivalves (Vaccinites) from the Cretaceous of the Omani Mountains, United Arab Emirates. Scale bar is 10 mm."                                                                                                                             | Matches. Not Saiwan.                                                                                                                                                                                                                                                                                                                               |
| Lapeirousia sp Naturalis Oman rudist.JPG                                  | CC BY-SA 3.0, Ghedoghedo                                        | "Fossil of Lapeirousia, an extinct mollusc- Took the picture at Naturalis, Leiden"                                                                                                                                                               | Matches.                                                                                                                                                                                                                                                                                                                                           |
| Site du Murdjadjo Site Naturel (Oran).JPG                                 | CC BY-SA 3.0, Bachounda                                         | "منظر مرجاجو"                                                                                                                                                                                                                                    | Matches. Landscape of the massif.                                                                                                                                                                                                                                                                                                                  |
| Aldabra Lagoon (32874699360).jpg                                          | CC BY 2.0, David Stanley                                        | "The lagoon of Aldabra Atoll in the Seychelles is is surrounded by limestone outcrops."                                                                                                                                                          | Matches. A modern view.                                                                                                                                                                                                                                                                                                                            |
| Coral Reef Bleaching.jpg                                                  | CC BY 2.0, Jay Galvin, 2016-03-11                               | "Great Barrier Reef Bleaching"                                                                                                                                                                                                                   | Matches. The 2016 event, not GCBE4.                                                                                                                                                                                                                                                                                                                |
| New massive coral bleaching event in the Great Barrier Reef.jpg           | Attribution-Copernicus, Sentinel-2, taken 31 March 2022         | Whitsunday reefs; "the fourth one since 2016" (GBR mass bleaching, not the global GCBE4)                                                                                                                                                         | Matches. Don't present it as GCBE4.                                                                                                                                                                                                                                                                                                                |
| Extensive bleaching in the Great Barrier Reef (Copernicus 2024-03-05).jpg | **Attribution-Copernicus** (`{{Attribution-Copernicus\|2024}}`) | Sentinel-2 image of part of the GBR, taken 6 February 2024, during the 2024 bleaching                                                                                                                                                            | **The licence checks out.** It allows reproduction, distribution and adaptation, including commercial use, under EU Reg. 1159/2013. Conditions: credit "Contains modified Copernicus Sentinel data 2024", say if it was modified, and imply no EU endorsement. Caveat: it is a satellite view, and the bleaching may not be visible at that scale. |

The Waulsortian "High Tor" file was not checked, because Waulsortian is dropped.

---

# Details by area

---

## Area (a): Cambrian to Devonian (notes-a-palaeozoic.md)

Method: every quote run against `pdftotext` text of the PDF (ligatures, line-break hyphens, OCR noise and reference superscripts ignored); pages taken from the PDF page breaks (Zhuravlev, Jeon, Bridge = article pages; Watts pdf p.1 = 979; Kennard pdf p.1 = 1135; Kiessling & Simpson pdf p.1 = 56); Kröger manuscript line numbers read from the line-numbered Helda copy. Crossref read for all DOIs on 2026-12-14 (incl. `update-to`, `relation`, `updated-by`). PBDB numbers and coordinates were not re-checked (not in the papers). Pictures: not checked here (parent does Commons).

| find                                                                                 | verdict                                                           | builder group                                                                                                                                                                           |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a-1+2 `siberia-first-archaeocyath-reefs` + `siberia-oy-muran-reef-massif` (one card) | FIX (minor: "~525 Ma")                                            | 2 sponges (archaeocyaths), with 1 microbes (Renalcis, Tarthinia, Tubomorphophyton) named                                                                                                |
| a-3 `anti-atlas-archaeocyath-mounds`                                                 | DROP (decisions.md: taxonomy paper, no reef data)                 | (2 + 1) not used                                                                                                                                                                        |
| a-4 `flinders-wirrealpa-thrombolites`                                                | DROP (decisions.md: unreviewed MRes thesis)                       | (1) not used                                                                                                                                                                            |
| a-5 `nama-first-metazoan-reefs`                                                      | DROP (decisions.md: First animals covers it; not read)            | n/a                                                                                                                                                                                     |
| a-6+7 `chazy-day-point-bryozoan-reefs` + `chazy-stromatoporoid-reefs` (one card)     | FIX (Jeon quote trimmed so it misleads)                           | 5 (bryozoans) for the older lower Day Point reefs, then 2 (stromatoporoids) for the younger reefs; if one colour, 2, with bryozoans, sparse tabulates (3), lithistids, Solenopora named |
| a-8 `vasalemma-bryozoan-echinoderm-reefs`                                            | PASS                                                              | 5 bryozoans and others (echinoderms); minor 3 tabulates                                                                                                                                 |
| a-9 `ordovician-reef-gap-argued`                                                     | PASS (dispute note)                                               | argued: 2 / 3 / 5                                                                                                                                                                       |
| a-10 `gotland-hogklint-patch-reefs`                                                  | FIX (group justification)                                         | 2 sponges (stromatoporoids), with 3 tabulates (halysitids) and red algae/cyanobacteria named                                                                                            |
| a-11 `canning-basin-reef-complex`                                                    | FIX (misattributed quote)                                         | Frasnian Pillara: 2 (stromatoporoids) with 3 corals and 1 cyanobacteria; Famennian Nullara: 1 microbes                                                                                  |
| a-12 `alberta-leduc-reefs`                                                           | DROP (decisions.md: no source names its builders)                 | none                                                                                                                                                                                    |
| a-13 `frasnian-famennian-reef-collapse`                                              | FIX (Kennard regression misattribution; Bridge correction notice) | 2 + 3 lost (crisis card)                                                                                                                                                                |

Counts: PASS 2, FIX 5 (cards), DROP 4.

---

### a-1+2 Siberian archaeocyath reefs (Zhuravlev et al. 2022) — FIX (minor)

All quotes verbatim and on the stated pages: p. 4 (first reefs at base of Pestrotsvet), p. 2 (525–514 Ma), p. 5 (1.68 × 1.12 m; grainstone setting runs pp. 4–5; mud mounds; 0.5–2.0 m; Tarthinia; 16–21 species; Oy-Muran "over 2 km wide", 1.0–6.0 m), p. 6 (~521–519 Ma; 6 m; Sinsk Event ~513 Ma; "in pulses"), p. 8 ("rather than nutrients"), p. 1 abstract ("archaeocyath sponge reef communities"). "[Retecoscinus zegebarti Zone]" is a correct editorial insertion (p. 5). Hedges kept ("inferred anoxic event").

- **Fix 1 (summary table):** "basal Tommotian (Cambrian Stage 2), ~525 Ma" — the paper gives no Ma for the first reefs. 525–514 Ma is the study span, which it labels "Cambrian stages 2–3 (mid-Tommotian to early Botoman … 525–514 Ma)" (p. 2); its Tommotian 2 is "~523 Ma" (p. 7). Write "basal Tommotian (Cambrian Stage 2)" with no Ma, or "before ~523 Ma".
- Oy-Muran "Atdabanian 1, ~521–519 Ma": the paper uses both "Atdabanian 1 (~521–519 Ma)" (p. 6) and "Atdabanian 1–2 (~521–519 Ma)" (p. 6). Fine as is.
- Crossref: matches (Zhuravlev, Mitchell, Bowyer, Wood, Penny; Nat Commun 13: 7523; 2022-12-06); CC BY 4.0 in Crossref and printed in the PDF. No update-to / relation / correction.

### a-3 Morocco — DROP

Per decisions.md. Spot-check: "are the earliest major metazoan builders of Cambrian reefs" and the Issafen Formation sentence are verbatim. Crossref matches (no licence).

### a-4 Flinders — DROP

Per decisions.md. Spot-check: the WAR/405 sentence and the "up to 8 m high" thrombolite sentence are verbatim in Teece 2017.

### a-5 Nama — DROP

Per decisions.md. Crossref for 10.1126/science.1253393 matches (Penny … Hoffman 2014, Science 344(6191): 1504–1506).

### a-6+7 Chazy reefs (Kröger et al. 2017; Jeon et al. 2025) — FIX

Kröger quotes: all verbatim, and every manuscript line number checks against the line-numbered Helda copy: lines 77–78 (Boat House, 44°50′11″N 73°21′33″W), 78–81 (Fisk, Goodsell Quarry, Goodsell Ridge, Sheldon Lane coordinates all correct), 199 ("Darwillian" [sic] is the manuscript's spelling), 200–202, 206–207, 208–209, 214–219, 224–228, 233–236. Fig. 4B and 4E captions verbatim (manuscript lines 891–892, 898–899).

- **Fix 1 (Jeon quote, find 7 "First coral reef" bullet):** the ellipsis hides that Jeon has tabulates appearing in Siberia at the same time; the priority Jeon gives Laurentia is for building reefs, not for appearing. Full text (Jeon et al. 2025, p. 2): "confirmed tabulate corals first appearing in the late Darriwilian of Laurentia (Billingsaria, Lamottia, and Eofletcheria) (20) and Siberia (Billingsaria and Lyopora) (29). While Laurentian tabulate corals constructed reefs as early as the late Darriwilian (20), Siberian tabulate coral reef development was delayed until the Late Ordovician (29)." Reword "Jeon et al. 2025 do give Laurentian corals priority" to "Jeon et al. 2025 say Laurentian tabulates built reefs earlier than Siberian ones".
- **Better quote for the "first" wording (use it):** Jeon et al. 2025, p. 3: "the Chazy Group, which hosts the earliest diverse stromatoporoid-coral-bryozoan reef assemblage in Laurentia (24), directly overlies this unconformity". This supports "the earliest diverse stromatoporoid–coral–bryozoan reefs in Laurentia" and is narrower than the notes' suggested "among the earliest reefs built by stromatoporoids and corals" (which no source states).
- Minor: the age "late Darriwilian–early Sandbian" for the younger reefs is an inference. Kröger line 199 dates the Chazy Group as a whole ("mid-late Darwillian and early Sandbian"); lines 206–209 say only that the lower Day Point reefs are older. Say "the younger Chazy reefs (upper Day Point, Crown Point and Valcour formations)".
- Minor: Fig. 4D caption says Pachystylostroma sits "above an intraformational karst surface" at Goodsell quarry, while lines 233–234 say the GQ reefs "established on unconsolidated skeletal-rich sediment where hardgrounds or paleokarst surfaces are absent". Lines 228–232 explain this: karst surfaces "cut through the younger Chazy reef cores", so the karst is between growth stages, not under the reef's start. Not a contradiction, but don't caption 4D as "reef growing on karst" without that context.
- "with microbes" for the lower Day Point reefs: lines 205–206 name calcimicrobes (Rothpletzella, Girvanella) for the Chazy reefs in general, not for the lower Day Point reefs in particular. OK as a general note.
- Licence: no licence printed in the Helda manuscript; Crossref has none. Link only, as the notes say. Crossref: matches (Kröger, Desrochers, Ernst; Palaios 32(9): 584–599; 2017). No updates.
- Decisions.md already rules out the NPS/Commons "coral reefs first appeared" text as a side.

### a-8 Vasalemma (Kröger et al. 2017) — PASS

Lines 84–85 (Rummu 59°13′44″N 24°14′09″E; Vasalemma 59°14′07″N 24°19′42″E), 247–252, 255–257, 263–265 all verbatim. Note: the "main reef builders are bryozoans and echinoderms" sentence (lines 251–253) is attributed to Kröger et al. 2014a in the text; the authors' own observation (lines 255–257) agrees.

### a-9 Ordovician burst, real or artefact (Jeon 2025 vs Kröger 2017) — PASS

Jeon p. 1 quotes verbatim (abstract; "appears to mark" hedge kept; "increased ocean oxygenation (9), global cooling (10), and shifts in ocean chemistry (11)"). Kröger lines 22–23 and 367 verbatim. CC BY-NC-ND 4.0 printed in Jeon p. 1 and in Crossref. Crossref matches (Jeon, Li, Lee; PNAS 122(27): e2511406122; 2025-06-30); no updates.

### a-10 Högklint patch reefs (Watts & Riding 2000) — FIX (group justification only)

All quotes verbatim with correct pages: abstract p. 979 ("up to 35 m … 100–150 m … 150–350 m"; four stages; "Lower Wenlock"), p. 980 ("Mid-Silurian (early Wenlock, Sheinwoodian)"; "early Silurian (430 Ma)"; "comparable with some modern scleractinian coral patch reefs"; "locally at least 15 m"), p. 981 ("A ramp setting is indicated"), p. 984 ("typically 35 m thick"; "More than 500 reefs"; "thumb-tack"; composition sentence), p. 985 ("30 m+"; blocks "2–3 m … up to 15 m"). Licence "© 2000 International Association of Sedimentologists" printed. Crossref matches (Sedimentology 47(5): 979–994; Wiley VOR terms); no updates.

- **Fix:** the notes justify colour 2 with "stromatoporoids dominate stages 2–3". Stage 2 is not stromatoporoid-dominated: it is the "Halysitid/laminar stromatoporoid frame" (p. 985), and halysitid communities "dominate the Högklint bioherm phase, but also provided a substrate for laminar stromatoporoids" (p. 982). Only stage 3 ("domical and bulbous stromatoporoids and red algae", p. 979) is stromatoporoid-led. Keep colour 2 on the strength of "primarily composed of stromatoporoids and tabulates" (p. 984, stromatoporoids named first), but name the tabulates as co-builders and drop the "stages 2–3" justification.
- Minor: "up to 35 m" (abstract, and again p. 992: "The reefs are up to 35 m thick, 100–150 m wide") is the safer wording, as the notes say.

### a-11 Canning Basin (Kennard et al. 1992) — FIX

Verbatim (OCR scan; noise ignored): p. 1135 outcrop-model sentence, "~350 km long" belt, "one of the best-exposed Paleozoic reef belts", outer "barrier" reef trend; p. 1136 "maximum 0.5-km progradation", "new model of reef development … significantly different from the outcrop model of Playford et al. (1989, Fig. 12)"; p. 1137 "typically 2-5 km".

- **Fix (important):** the quote "the Pillara-Nullara cycles are separated by a brief regression at the Frasnian-Famennian boundary, and enormous masses of associated terrigenous conglomerate … interfinger with the reefs" is **not Kennard et al.'s finding**. It sits in "PREVIOUS STUDIES" (p. 1135) and describes the "widely accepted model" from outcrop (Playford et al. 1989): "These studies have led to a widely accepted model … The model relates the reef complex to an almost continuous rise in relative sea level; the Pillara-Nullara cycles are separated by a brief regression at the Frasnian-Famennian boundary …". The notes place it under "their sequence model versus the outcrop model" as if it were Kennard's, and find 13 and dispute 3 cite it as Kennard's. Kennard et al.'s own view is a major sea-level fall and prolonged exposure:
  - p. 1136: "The basinward shift of coastal onlap implies prolonged subaerial exposure of the Pillara cycle prior to marine flooding associated with Famennian sequence 1."
  - p. 1136: the cycles "are separated by a major relative sealevel fall that resulted in a marked basinward shift of facies".
  - p. 1138: "the Frasnian-Famennian boundary only coincides with the Pillara-Nullara cycle boundary in areas landward of Meda 1; it is conformable in basinal settings and marks a disconformity of increasing duration on proximal portions of the platform."
    So the dispute is "brief regression (outcrop model, Playford et al. 1989, as Kennard report it)" versus "major sea-level fall, prolonged exposure (Kennard et al.)".
- Also attribute "stromatoporoid-coral-cyanobacterial reefs … cyanobacterial reefs" (p. 1135) to the outcrop model as Kennard report it (the notes already say this; keep it).
- Licence: the scan prints no copyright line; GSA is the publisher. Link only. Crossref matches (title, 7 authors, Geology 20(12): 1135; 1992); no updates.

### a-12 Leduc — DROP

Per decisions.md. Spot-check: "stacked reef complexes (Leduc Formation) that exceed 275 m", "560 km long Leduc-Homeglen-Rimbey-Meadowbrook reef chain", the Duvernay debris sentence and the F–F mass-extinction sentence are verbatim in the saved HTML.

### a-13 Late Devonian reef collapse (Bridge 2022; Kiessling & Simpson 2011) — FIX

Bridge quotes verbatim: p. 1 ("~419–359 Ma … largest development of metazoan reefs"; "vast barrier reef tracts"; abstract "breakdown of photosymbiosis"), p. 2 ("ca. 372 Ma"), p. 3 (Givetian diversity; "Givetian/Frasian" and "Fammenian" misspellings are printed; SST "spikes"). Kiessling & Simpson quotes verbatim: p. 60 (374.5 Ma), p. 62 (Kellwasser; Algeo & Scheckler; "evidence for OA is meagre"; "except for the Late Devonian crisis"), p. 64 ("Only the Late Devonian reef crisis may qualify" — the bracket "[as warming without OA]" is a fair gloss: the test is "reef crises for which there is evidence for global warming but not for OA"). Switzer "abrupt disconformable to unconformable surface" verbatim.

- **Fix 1:** "Regression on the platform … Kennard et al. 1992 (Canning): the cycles 'are separated by a brief regression at the Frasnian-Famennian boundary' (p. 1135)" — misattributed (see a-11). Replace with Kennard p. 1136 "prolonged subaerial exposure of the Pillara cycle prior to marine flooding associated with Famennian sequence 1", and p. 1138 "marks a disconformity of increasing duration on proximal portions of the platform". Same fix in "Disputes recorded" item 3.
- **Fix 2 (citation note):** Crossref shows an **Author Correction** to Bridge et al. 2022 (10.1038/s41598-022-08420-9, 2022-03-15). It concerns only the Supplementary Information: Table S1 omitted the Givetian, Givetian/Frasnian, Frasnian, Famennian and Carboniferous columns; it is now split into Tables S1 and S2. The article text and quotes are unaffected, but if Fig. 3 is redrawn "from the data", use the corrected S1/S2. Cite the correction alongside the paper.
- "~388 Ma": confirmed as printed on p. 1 ("in the latest Frasnian (upper bound: ~ 388 Ma)"). The same abstract dates the Givetian "~ 388–383 Ma", so 388 Ma is a slip. Don't quote it (decisions.md agrees).
- 372 vs 374.5 Ma: both are printed as stated ("ca. 372 Ma", Bridge p. 2; "(374.5 Ma)", KS p. 60, the boundary age, with the crisis "after" it). "because of different timescales (GTS2004-era versus later)" is the notes' explanation, not either paper's; label it as such.
- Crossref: Bridge matches (Sci Rep 12: 1386; CC BY 4.0, also printed p. 10). Kiessling & Simpson match (GCB 17(1): 56–67; issued 2010-12; Wiley TDM licence; "© 2010 Blackwell Publishing Ltd" printed). No retractions.

### Disputes list (notes-a)

1. Chazy "first coral reef": per decisions.md, the NPS text is not a side. Use Kröger 2017 and Jeon 2025 p. 3 (above).
2. Ordovician burst: OK.
3. Late Devonian cause: fix the Kennard attribution (above).
4. Cambrian oxygen pulses: OK; quotes verbatim.
5. Canning sequence model vs outcrop model: the right framing, but the outcrop side is only "as Kennard et al. report Playford et al. 1989", and the "brief regression" belongs to that side.
6. F–F date: OK as two printed numbers.

### Quotes not found

None. All checked quotes were found; the only text problems are the Jeon trim (a-6+7) and the Kennard attribution (a-11, a-13).

---

## Area (b), part 1 (notes-b finds 1–8)

| find                                        | verdict             | builder group                                                                                                                                                                  |
| ------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| b-1 `houchang-gzhelian-coral-reef`          | FIX (wording)       | 3 Palaeozoic corals (rugose _Fomitchevella_), on a base of phylloid algae, _Ivanovia_ and microbialites                                                                        |
| b-2 `kansas-phylloid-algal-mounds`          | FIX                 | 5 others (calcareous algae: phylloid green algae; red algae _Archaeolithophyllum_ in types 2–3), with 1 microbes; built vs swept together is argued                            |
| b-3 Waulsortian (Bertola 2013)              | DROP (decisions.md) | none (source gives no builders)                                                                                                                                                |
| b-4 `capitan-reef`                          | FIX (group)         | argued; source names "bryozoans, calcareous sponges and other organisms" with microbial coatings and cement, and no dominant builder. 2 is not supported over 5 by this source |
| b-5 `jablonna-zechstein-reef`               | FIX                 | 5 others (bryozoans), with aragonite cement, then 1 microbes (stromatolites)                                                                                                   |
| b-6 `ptb-microbialites-south-china`         | FIX                 | 1 microbes                                                                                                                                                                     |
| b-7 `iran-sponge-microbial-buildups`        | FIX                 | 1 microbes, with 2 sponges argued (keratose, "possibly")                                                                                                                       |
| b-8 `rock-canyon-smithian-sponge-microbial` | PASS                | 1 microbes with 2 sponges (keratose, hexactinellid; chaetetids "presumed")                                                                                                     |

Method: every quote was searched in a `pdftotext` (raw and `-layout`) text of the PDF with whitespace, ligature, hyphenation and quote marks normalised, then read in context. Crossref was read for every DOI (`curl -4`); none has `update-to`, `updated-by` or a retraction/correction relation. PBDB collections named in these finds were looked up (data1.2 API) and match the notes.

### b-1 Bianping coral reef (Maillet et al. 2021)

- All quotes are verbatim, and all pages are right (the PDF pages are the article's "Page n of 37" pages): 300.5 Ma (p. 9, section 2, sample MM469, Sr isotopes); builders (p. 5); "80–100 m thick and 700 m wide" and "largest Pennsylvanian …" (p. 2); 37 m core, 10 m base of three patch reefs (p. 17); 7 cm × 60 cm corallites (p. 13); setting (abstract); 15°S (p. 21); phylloid algae "outcompete other organisms" and "to the detriment of less adaptative and less opportunistic corals" (p. 25, same paragraph); CC BY 4.0 (p. 32).
- Crossref: Facies 67(1), article 3, online 2020-11-10, 9 authors match, CC BY 4.0.
- **FIX (wording):** "The authors call the aragonite-sea explanation 'currently not demonstrated' (p. 29)" is loose. On p. 29 the thing "currently not demonstrated" is the hypothesis that all Pennsylvanian coral-reef genera secreted intermediate-Mg calcite skeletons (which would follow from tying coral mineralogy to the calcite-to-aragonite-sea change). Correct quote (p. 29): "This theory would suggest that all Pennsylvanian coral reef genera … precipitated intermediate-Mg calcite skeletons. However, this hypothesis is currently not demonstrated and it cannot be excluded that some of these corals precipitated low-Mg calcite skeletons."
- Pictures note: the Fig. 3 caption says "b Sketch diagram … Modified from Gong et al. (2012)"; this applies to 3b only, so 3a (the outcrop photo) is the authors' own. Fig. 11c caption: "Branching rugose corals (Fomitchevella) formed large colonies (> 50 cm), preserved in their original up-right position".

### b-2 Kansas algal mounds (Samankassou & West 2003; Grammer & Ritter 2009)

- Samankassou & West: every quote is verbatim, and the printed pages check out (219 abstract/intro; 223–224 Frisbie mound; 227 cavities and Fig. 8; 229; 230; 231). The Frisbie site is in the Fig. 8 caption (p. 227).
- **FIX 1:** "Primary cavities stay open: '> 50% of the cavities remain open' (p. 227)" is said of one mound type only. It describes the Captain Creek cups. Correct quote (p. 227): "Captain Creek differs from those described above in that: (1) the cups are scattered … and (2) > 50% of the cavities remain open (Fig. 15B)". In the Type 3 summary (abstract) "most are cement-filled".
- **FIX 2 (small):** "3–24 m" is the thickness where the algal limestones "are especially thick … referred to as algal banks or mound complexes (Heckel and Cocke, 1969)" (p. 219). It is cited, not measured.
- Note: Type 2 builders are "basically red algae … Archaeolithophyllum, and, only rarely, of phylloid green algae" (abstract). The group stays 5 (algae), not phylloid algae alone.
- Crossref: 10.2110/pec.03.78.0219 matches (SEPM SP 78, pp. 219–237, 2003). There is no licence. The PDF header reads "Published in 'SEPM Special Publication No. 78: 219-237, 2003'".
- Grammer & Ritter: these quotes are verbatim: "average mound heights of approximately 10-12m" and "maximum depths of 12-15 metres" (pdf pp. 8–9); "might have been deposited as sand waves or dunes within a tidal channel or pass" (pdf p. 18); "most of the individual algal mounds and mound complexes seem to fit previous interpretations" (abstract, pdf p. 1). "at least locally" is on pdf p. 2 (the abstract runs over), not p. 1. Crossref: Wiley, _Perspectives in Carbonate Geology_ pp. 239–254, print 2009. Desmoinesian is right: the Fig. 2 caption gives the "Desmoinesian age of the studied Desert Creek and Ismay intervals".
- **Contradictions, settled as "cannot be settled; do not quote":**
  - Mound spacing is given three ways: abstract "'wavelengths' that average some 35-50 metres"; text "spacing between individual mounds varying from about 45-60 metres" (pdf p. 8); Fig. 5 caption "Amplitude … 8-14 meters with 'wavelengths' averaging about 50-55 meters". Heights are consistent (10–12 m average, 8–14 m range at the Fig. 5 site).
  - Algal plates: "a varying amount of algal plates (25-55%)" (pdf p. 9) against "8Ft. Rapids: rge. 9-55%, aver. 34%" (pdf p. 15). These differ, and the paper does not explain why.

### b-3 Waulsortian (Bertola et al. 2013): DROP per decisions.md

The quotes check: "Waulsort Formation corresponds to the mound itself" and "light grey dolomitized wackestone with bryozoans and crinoids" (p. 73). Crossref: Bull. Geosci. 88(1): 69–82; online 29 Oct 2012, issued 6 Dec 2012.

### b-4 Capitan (Harris & Kerans, Search and Discovery #60052, 2016)

- The long passage is verbatim, on pdf p. 3; only the quote-mark style differs. The original begins "Starting with Dunham (1969), the debate …". The ellipsis "Still others … observed substantial amounts of organic boundstone … much of the Capitan (1)" joins two sentences. The omitted text is "and concluded that much of the Capitan was an organic reef. Construction of the PRGT … provided convincing arguments that". That is acceptable, but the second ellipsis hides a sentence break.
- The depth quotes are verbatim (pdf p. 3).
- Header: "Search and Discovery Article #60052 (2016) … Adapted from reprint of article published in C. Kerans and J.A. Bellian (conveners), 2012 … SEPM Research Conference, Proceedings and Notes, p. 13-36"; "Datapages © 2016 Serial rights given by author". It has no DOI.
- **FIX (builder group):** the source does not support "2, sponges" as the dominant builder. It lists "bryozoans, calcareous sponges and other organisms in growth position", bound by "microbial coatings and marine cements", with no ranking. Either label it "argued; bryozoans and calcareous sponges (no dominant builder named)" and choose the colour by decision, or find another source.
- **FIX (age):** "Upper Guadalupian" occurs only in the titles of cited works in the reference list, never in the text. The age should come from PBDB (Capitanian; col 106043 checks: −104.761497, 31.987499, "estimated from map") and be labelled as such.

### b-5 Jabłonna Reef (Peryt et al. 2016, 2020)

- The 2016 quotes are verbatim (the PDF font renders ł as "³"): the size quote (abstract, p. 379); "sometimes designated as bryozoan reefs … mostly microbial in origin" (p. 380); "Carboniferous sandstones … Rotliegend ignimbrites" and "topmost edges of tilted blocks and/or on top of uplifted horsts" (p. 381); top at "ca. 2340 m" (p. 381); "whether the marine precipitates were restricted to the pores of a bryozoan framework, or actively formed part of the framework itself" (p. 404); "bryozoans are the main reef-forming organisms" (p. 406).
- **FIX 1 (spliced quote):** the p. 406 quote "In the Jabłonna Reef, bryozoans are the main reef-forming organisms … the early, massive, aragonitic cementation was of prime importance for construction of the buildup" reverses the paper's order and drops the hedge. The cementation sentence comes first (p. 406, "Reef constructors"): "Although the early, massive, aragonitic cementation was of prime importance for construction of the buildup, encrusting foraminifers played an essential role prior to the cementation (Fig. 9A)." Then: "In the Jabłonna Reef, bryozoans are the main reef-forming organisms (cf. Figs 3, 4, 12A, B, 15A)." Quote them as two separate sentences.
- **FIX 2:** "That settles the question …" overstates p. 404. The paper says only "the case of the Jabłonna Reef is important, because as noted by Grotzinger and Knoll (1995), the extensive dolomitization … resulted in uncertainty as to whether the marine precipitates were restricted to the pores of a bryozoan framework, or actively formed part of the framework itself." Say "the paper says the undolomitised reef bears on that question".
- Age hedge: "commenced with flooding of the Rotliegend basin ca. 258 Ma ago … This could have occurred later" (2016, p. 381). Keep "ca.".
- 2020: "some 257 Ma" (p. 2). Subaerial exposure "lasted several 10^5 years and then … the Lower Anhydrite transgression" (abstract, p. 1). The Pope et al. (2000) "no evidence of subaerial exposure" (p. 13) refers to the overlying evaporites in their setting. The paraphrase is acceptable. CC BY 4.0 is printed.
- Crossref: 2016 (no volume or pages in Crossref; the PDF prints 86: 379–413; no licence); 2020 J. Palaeogeogr. 9(1): 18, CC BY 4.0. Both match. PBDB 188310 matches.

### b-6 PTB microbialites (Tang et al. 2017; Kershaw et al. 2021)

- The Tang quotes are verbatim, and the pages check out (Facies "Page n of 23"): "mainly occur in the Hindeodus parvus Zone but may cross the Permian–Triassic boundary" (p. 7); "ca. 0.4 Ma" (p. 19, from Ogg 2012); "up to 11 m" (p. 3); "sponge and coral boundstone" (p. 4); karst (p. 5); the anoxia quote (p. 3); "We thus dispute the previous view" (abstract, p. 1); CC BY 4.0 (p. 21). The Table 1 averages (p. 14) are consistent with the text's averages: microbialite metazoans 2.2 + 1.7 + 0.9 + 0.3 ≈ 5%.
- **FIX 1:** "Wang et al. 2016 read the pyrite framboids as dysoxic (p. 17)" is about a different site. Correct (p. 17): "New work by Wang et al. (2016) reinterpreted Cili PTBMs (China) to form in dysoxic conditions based on pyrite framboids data". This is Cili, not Yudongzi.
- **FIX 2 (dropped hedge):** the Kershaw abstract (p. 1) continues past the quote: "effectively occupying the ecological position of the prior pre-extinction Permian reefs and/or associated carbonates". The subject is "a lobate-form calcium carbonate construction". "Built by a single lobate microbe" overstates it, because the conclusions (p. 14) leave open "whether C. wangshenghaii should be considered a calcimicrobe or a microbial sediment structure". Suggested wording: "dominated by one lobate microbial structure, _Calcilobes_".
- **Contradiction settled (15 vs 30 km):** the text (p. 3) says "Laolongdong site, 15 km NE of Beibei city" and gives 29°53′26.45″N, 106°30′48.55″E. The Fig. 1 caption (p. 2) says "30 km NE from Beibei". The printed coordinates lie roughly 10–15 km NE of central Beibei, and PBDB 211147 (stated in text) also records "15 km NE of Beibei city". Use the coordinates and the text's 15 km; the caption's 30 km is the error.
- The other Kershaw quotes check: sponges "interpreted by some authors (e.g. Baud et al. 2021; Foster et al. 2019; Friesenbichler et al. 2018)" (p. 6, in the Fig. caption, hedged "may instead be evidence of sponges"); _Microcystis_ (p. 7); holotype NIGP176542 (p. 3); CC BY 4.0 (p. 14).
- Crossref: Tang, Facies 63(1): 2, online 2016-11-08 (volume 2017), CC BY 4.0. Kershaw, Facies 67(4): 28, CC BY 4.0. Both match.

### b-7 Central Iran (Baud et al. 2021)

- These quotes are verbatim, at the stated pages: the coordinates (p. 2: Kuh-e Hambast C, 30°54′53.65″N, 53°13′3.94″E; p. 3: Shahreza N32°07′18″, E51°57′33″); the abstract; the four levels; "a 1.60 m thick layer", "up to 35-cm-high and 50 cm in diameter", "pancake-shaped bioherms up to 4 m in length" (p. 6); "2.5 m in length and 0.8 m high" (p. 10); the setting and "about 60 m deep" (p. 19); "about 700-ky" (p. 19); the Griesbachian/Dienerian ages (p. 16); "eliminates these doubts" (p. 6); the oxic quote (p. 15); the Brayard summary (p. 13; Baud spells it "Pahvent"); CC BY (p. 23); "hypothesized" (p. 12).
- **FIX 1 (attribution):** "the keratose-like sponges often/usually co-exist with microbialites and act as stabilizers of the reef framework" (p. 12) is Baud reporting another study. The full sentence is: "As shown by Lee and Hong (2019), the keratose-like sponges often/usually co-exist with microbialites and act as stabilizers of the reef framework." It must not be presented as Baud's own finding at these sites.
- **Contradiction settled (Fig. 7E–G):** the Fig. 7 caption has panels A–C only. The text cites "Figures 5B,C, 7F,G" (p. 12) and "Figures 5, 7E–G, 9C,E, 10B,C" (p. 17), and both are errors in the paper. The sponge-fibre panels that exist are Fig. 7B and 7C ("a mesh of sponge fibers or spicules, possible keratose", sample ISH 50). Do not cite 7E–G.
- **Minor:** PBDB 63893 (30.910, 53.215) is "based on nearby landmark", about 0.6 km from the printed point, not 0.3 km. Kozur's 1.2 m is on pp. 2 and 15.
- Crossref: Front. Earth Sci. 9: 586210, all 8 authors match, CC BY 4.0.

### b-8 Rock Canyon (Olivier et al. 2025; Grosjean et al. 2018): PASS

- Every quote is verbatim. The HAL PDF has a cover page, so printed page = PDF page − 1. The pages match the notes: the locality, ages (UAZ 4–5, _Guodunites_, _Anasibirites_, _Wasatchites_), "3 metres of conglomeratic limestone … followed by 11 metres of microbial-sponge" and the Kaibab base (p. 3); "about 2.5 myr", the sponge list and CC BY 4.0 (p. 1); "several decimetres" (p. 6); "approximately 16 cm in width" (p. 9); Neuweiler 2022 and "limited and debatable" (p. 11); "strongly suggest" (p. 14); "low-relief, locally emersive banks" (p. 16); "~30-myr gap" (p. 16); "inappropriate", "corals … not been reliably reported", the two Brayard quotes (p. 18); "contribute to the framework" (p. 19). The Neuweiler sceptic paraphrase in b-7 is fair: "other authors are more cautious, arguing that the diagnostic criteria for firmly identifying fossil keratose demosponges are not sufficiently supported; … and that various microbial or sedimentary processes can also generate vermicular microfabrics (Neuweiler et al. 2022)" (p. 11).
- Crossref: Lethaia 58(2): 1–23, 8 authors match. Crossref carries no licence; the PDF prints CC BY 4.0.
- Grosjean 2018: "these structures are considered as MISS" (p. 141 or 142; the author copy lacks even page numbers, so it cannot be fixed more exactly) and the "reef gap" framing quote (p. 136) are verbatim. Crossref: Sed. Geol. 363: 136–151 (2018), Elsevier TDM; 11 authors, matching the notes' "et al.".

### Quotes not found

None. Every quote in finds 1–8 was found in its paper, allowing for the extraction artefacts noted (ł shown as ³ in Peryt 2016; hyphen joins such as "lowrelief").

---

## Area (b), Part 2: finds 9–17 (second check)

Method: every quote was searched in `pdftotext` output (raw and `-layout`), allowing for ligatures, hyphenation and whitespace. Printed page numbers were mapped from the running heads and footers. Crossref was queried with `curl -4` for every DOI: none has an `update-to`, `updated-by` or `relation` entry, so there are no retractions or corrections. PBDB collection coordinates cited in the notes were re-fetched from the PBDB API, and all match the notes. Commons was not checked here: the parent does that.

| find                                              | status               | builder group                                                                                             |
| ------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------- |
| b-9 `gbg-anisian-reef-recovery`                   | FIX                  | 1 microbes (_Tubiphytes_ and cement), naming sponges, algae and the first scleractinians (was "2 then 4") |
| b-10 `silesia-anisian-coral-bioherms`             | PASS                 | 2 sponges (scleractinians subordinate)                                                                    |
| b-11 `alpe-di-specie-carnian-patch-reefs`         | PASS                 | 2 sponges (scleractinians subordinate)                                                                    |
| b-12 `dachstein-reef-margin`                      | PASS                 | 2 sponges, with scleractinians (4)                                                                        |
| b-13 `rotelwand-rhaetian-reef`                    | FIX (minor page)     | 4 scleractinians                                                                                          |
| b-14 `reef-crises-acidification` (synthesis card) | PASS                 | n/a (synthesis)                                                                                           |
| b-15 `le-perthus-sinemurian-patch-reef`           | FIX                  | 4 scleractinians as primary framebuilders; microbialites dominate by volume (was "1 with 4")              |
| b-16 `swabian-sponge-reefs`                       | PASS                 | 2 siliceous sponges (with 1 microbial crusts)                                                             |
| b-17 `late-jurassic-coral-reefs`                  | FIX (drop one width) | 4 scleractinians                                                                                          |

---

### b-9 `gbg-anisian-reef-recovery` (Kelley et al. 2023): FIX

- **Quotes.** All are verbatim.
- **Pages: FIX.** The Results quotes are on **p. 1014**, not p. 1013. Page 1013 is a full-page figure. These quotes are affected:
  - "Cement and Tubiphytes dominated the zone 1 reef facies";
  - the sponge sentence ("…365 m above the reef base… typically <1%");
  - "665 m" and "895 m above the reef base";
  - "were larger than all other framework builders (up to ∼60 cm; not shown in Fig. 4S)".
  - Fig. 4 is also on p. 1014, which is correct in the notes.
- Correct pages for the other quotes:
  - abstract, p. 1011;
  - "initiated in the upper Spathian (Payne et al., 2006) and persisted in situ to upper Pelsonian or lower Illyrian strata (Kelley et al., 2020), reaching a stratigraphic thickness of ∼900 m (Lehrmann et al., 1998)", p. 1012;
  - "_Tubiphytes_ is an automicritic fossil…", p. 1012.
- **Builder group: FIX.** The quotes do not support group 2. Sponges made "only a minor volumetric framework contribution (typically <1%)" (p. 1014). Zone 1 was dominated by cement and _Tubiphytes_, and _Tubiphytes_ is "attributed to microbial micrite precipitation associated with uncalcified algae (Payne et al., 2006)" (p. 1012).
  - Use colour 1 (microbes), with _Tubiphytes_ flagged as "of uncertain taxonomic position".
  - On the card, name the sponges (zone 2), the first framework calcareous algae (665 m) and the first scleractinians (895 m).
  - If the story wants the reef coloured as a metazoan reef, that is a choice the source does not support.
- **Citation.**
  - Crossref matches the title and the five authors (Kelley, Yu, Lehrmann, Altıner, Payne). Crossref has no volume, pages or licence, only the online date 2023-08-14. The PDF prints "Volume 51 | Number 11", pp. 1011–1016.
  - Licence as printed on p. 1011: "© 2023 The Authors. Gold Open Access: This paper is published under the terms of the CC-BY license." This is correct.
- **Minor.**
  - The "not … observed in strata older than the Pelsonian" phrase (p. 1011) is about "biodiverse assemblages of metazoans and algae—more broadly recognized as reefs", not about scleractinians alone. The full wording is "have not been observed in strata older than the Pelsonian (middle Anisian) (Morycowa and Szulc, 2010)".
  - notes-d says `kelley-2023-geology-reef-recovery.pdf` is an HTML page. That is wrong: both Kelley files are the same PDF, byte for byte.

### b-10 `silesia-anisian-coral-bioherms` (Morycowa & Szulc 2007): PASS

- **Quotes.**
  - All are verbatim. The OCR misreads some letters ("lang" for "long", "lllyrian" for "Illyrian").
  - All pages are right: 423, 424, 426 and 428. The PDF has pp. 421–433 (pp. 421–433 is right; the pending list's "421–434" is not).
- **"Oldest" quote, exactly as printed (p. 428, Conclusions):** "That means that the Silesian coral bioherms are so far the oldest in situ found Mesozoic buildups in the West Tethyan domain."
  - The next sentences hedge it further: "Other Anisian reefs are either reconstructed after preserved reef debris (e.g. SENOWBARI-DARYAN et al., 1993) or their age is not definite".
  - The abstract (p. 421) is weaker still: "some of the oldest, stratigraphically well-documented Anisian (Pelsonian–early Illyrian) scleractinian corals, occurring in situ".
- **Facts.** All match the paper:
  - sponge bioherms "up to 10 meters in height";
  - Karchowice Beds at most "about 15 m";
  - a 150 km belt;
  - _Volzeia szulci_ "up to 1 m high";
  - a "30-40 cm thick layer" at Kamień Śląski;
  - about 100 specimens, about 18 species, 14 genera.
- **Context for the card.** The paper says "scleractinian corals play a subordinate role … They occur there in life position and platy colonies belonging to Pamiroseris dominate" (p. 424). "Dominate" here means among the corals.
- **Silesia additions.**
  - Fig. 1C (p. 425) is a drawing on the left and a quarry-face photo on the right. I checked this on the rendered page.
  - The caption credits panel C "after SZULC, 2000, simplified and modified". The photo may therefore be Szulc's. Link only, which is what the notes say.
  - PBDB 34729 is at 50.583332, 18.166668, which matches.
- **Citation.** No DOI, and Crossref has none. No licence is printed.

### b-11 `alpe-di-specie-carnian-patch-reefs` (Russo 2005): PASS

- **Quotes.** All are verbatim.
- **Pages.** All are right. PDF page n is printed page 32+n, and the first page is unnumbered (p. 33).
  - pp. 39 and 41 for the patch reefs;
  - p. 33 for the abstract's Anisian sentence;
  - p. 35 for the evinosponges and the 800–900 m;
  - p. 37 for "more than 60%".
  - Note that 800–900 m is given for "The western buildups (e.g. Latemar, Catinaccio, Marmolada Platforms)", not for the Marmolada alone.
- **>50% against >60%: settled. It is not a contradiction.**
  - The abstract (p. 33) says "The automicrites constitute more than 50% of the rock volume". The Italian summary (p. 43) has "automicrite (più del 50%)".
  - p. 37 says "The micrites represent more than 60% of the rock volume (Fig. 1)". The next sentence divides micrites into "two types … automicrites and allomicrites".
  - So micrite in total is >60%, and automicrite is >50%. The conclusions (p. 41) loosely say "micrites (more than 50%)".
  - Quote the abstract wording for automicrite. If total micrite is wanted, quote p. 37.
- **Pictures.** The plate captions are as the notes give them:
  - Pl. 3 Fig. 3: "Coral sponge boundstone with Margarosmilia zieteni (Klipstein) (Alpe di Specie)";
  - Pl. 3 Fig. 1: _Cassianothalamia zardinii_;
  - Pl. 3 Fig. 2: _Atrochaetetes medius_ in aragonite;
  - Pl. 1 Fig. 3: "Field views of a cement crust network ("evinospongiae")", Marmolada.
- **Citation.** No DOI (Crossref search found none). No licence is printed.

### b-12 `dachstein-reef-margin` (Krystyn, Mandl & Schauer 2009): PASS

- **Quotes.** All are verbatim: the abstract, the Gosaukamm 800 m, "small isolated buildups, dominated by calcareous sponges", the Gosausee builders sentence, "about 50% … growth position", "up to 50% framestones", 5 km × 3 km, "2 Ma for the Sevatian", "southwestern rim … openwater", and Hochkönig, Jenner, Hohe Göll and Tonion.
- **Context.**
  - "Northwestern margin of the former Tethys ocean" describes the whole Northern Calcareous Alps: "an approximately 300 km wide and 500 km long sector of the northwestern margin of the former Tethys ocean". That is fine as setting.
  - The 5 km × 3 km figure is cited to Mandl 2001, and "up to 50% framestones" to Schauer 2002.
- **Pages.** The notes cite pdf pages, which is correct as labelled. The journal pages (23–33, from PBDB) were not verified, because the PDF prints none.
- **Builder group.** For the late Lacian margin the paper says sponges "dominated" ("small isolated buildups, dominated by calcareous sponges"). For the early Rhaetian Gosausee margin it says the builders "consist mainly of calcareous sponges, Solenopora, Spongiostromata and corals". So use 2, with corals named.
- **Citation.** No DOI (Crossref search found none). No licence is printed: the PDF prints only "Austrian Journal of Earth Sciences, Volume 102, Vienna 2009".

### b-13 `rotelwand-rhaetian-reef` (Nützel et al. 2023): FIX (minor)

- **Quotes.** All are verbatim. Pages: PDF page n is printed page 264+n.
- **Page: FIX.** The Kiessling sentence is on **p. 301**, not p. 300. The verbatim text: "Kiessling et al. (2007) and Kiessling and Aberhan (2007) suggested that reef-associated taxa and taxa that preferred carbonate substrata have had a significantly higher extinction risk than level-bottom dwellers during the end-Triassic mass extinction, which seems plausible: if reefs disappear, reef dwellers lose their habitats and might also become extinct" (p. 301).
- **Other pages.** All are right:
  - pp. 268–269 for the coordinates and age;
  - p. 271 for the coralline sponges;
  - p. 275 for the _Cycliphyllia_ bafflestone;
  - p. 301 for 73% and "Cycliphyllia and possibly also Retiopyhllia" (sic);
  - p. 302 for the cause.
- **Context of the cause quote (p. 302).** The subject is reef and platform settings, not "the reef collapse" itself: "the end-Triassic mass extinction affected these settings heavily, probably because of an ocean acidification event (Hautmann 2004; Hautmann et al. 2008a). This event was followed by a short-term interruption of carbonate deposition … and a long-lasting reef eclipse (Kiessling et al. 2009; Lathuilière and Marchal 2009)". The hedge "probably" is kept in the notes.
- **Facts.**
  - The coordinates 47° 41′ 50.2″ N, 13° 14′ 53.6″ E, at 1176 m, are verbatim. They agree with PBDB 233865 (47.697224, 13.248056).
  - The other figures are verbatim: about 100 m thick, 12 of 47 genera (25.5%), and 90 × 80 mm.
- **Third-party photo credits (decision: don't crop these).**
  - **Fig. 2** (p. 267), the aerial view: "Photo by G. Moosleitner".
  - **Fig. 19**, the Hungarian type specimen of _Purpuroidea ferenczii_: "photo by courtesy Jànos Szabó".
  - No other figure carries a third-party credit, so Fig. 4 (including 4d) and Figs 5–6 are croppable under CC BY 4.0.
  - The licence is printed on p. 302: "licensed under a Creative Commons Attribution 4.0 International License".
- **Minor.** The Fig. 4 caption is on p. 271. The notes' p. 270 is probably where the image sits; the caption is marked "◂", meaning the figure is on the facing page.
- **Citation.** Crossref matches: PalZ 97(2): 265–309, online 2022-12-09, CC BY 4.0.

### b-14 `reef-crises-acidification` (Kiessling & Simpson 2011): PASS

- **Quotes.** All are verbatim. Pages: PDF page n is printed page 55+n.
  - The crisis list is on p. 60.
  - "Massive for all reef types" is in Table 2, p. 64.
  - The abstract is on p. 56.
  - "major trigger … augmented but not caused by OA" is on p. 64. The sentence before it is hedged: "Admittedly, these tests are quite conjectural but they simultaneously suggest that…". Keep that hedge if the quote is shown.
  - "heat escape rather than a pH escape" is on p. 64.
  - Hautmann/Berner & Beerling and the coralline sponges are on p. 62.
- **Fig. S1.** The legend is printed on p. 67 ("Supporting Information"): "no non-microbial reefs are known in the first stage of the Triassic period (log return = minus infinity)".
  - The Fig. 2 caption (p. 60) also has "(log-return = minus infinity)".
- **Absent phrases.** "reef eclipse" and "eclipse" do not occur in this paper. The notes are correct.
- **Minor.**
  - The copy is the typeset journal PDF, with the footer "© 2010 Blackwell Publishing Ltd", not an "author copy".
  - The two copies in the folder are byte-identical.
- **Citation.** Crossref matches: GCB 17(1): 56–67, issued 2010-12, Wiley TDM licence. Not CC.

### b-15 `le-perthus-sinemurian-patch-reef` (Boivin et al. 2018): FIX

- **Quotes.** All are verbatim. Pages: PDF page n is printed page 536+n.
- **Page: FIX.** The survivors sentence is on **p. 545**, not p. 544: "Two genera at Le Perthus, Chondrocoenia and Phacelostylophyllum, can be certainly be considered as survivors of the T–J crisis in contrast to Lepidophyllia, wich is not known from the Triassic. The latter evolved from the Triassic family of stylophyllids and possibly was an evolutionary by-product of this crisis" (p. 545; "can be certainly be" and "wich" are as printed).
- **GPS: FIX the reading.**
  - The printed text is "GPS coordinates 43°46′650″N/3°15′302″E" (p. 538).
  - The notes read it as "43°46′65.0″, 3°15′30.2″". That reading is impossible, because 65″ is more than 60.
  - The format looks like GPS decimal minutes: **43°46.650′ N, 3°15.302′ E = 43.7775, 3.2550**.
  - PBDB 197898 (43.784721, 3.258333) is about 0.8 km away.
  - Neither reading can be confirmed from the paper. Label the pin approximate, or use the decimal-minute reading and say so.
- **"Main framebuilder": settled from the body text.**
  - The body consistently calls corals the **primary** framebuilders and microbialites the **secondary** framebuilders:
    - "corals are the main framebuilders and are represented by at least three genera" (p. 539);
    - "the proportion of primary framebuilders (corals) versus secondary framebuilders (e.g., microbialites, oysters, serpulids, and sponges)" (p. 542);
    - "corals (primary framebuilders) and microbialites (secondary framebuilders)" (p. 544).
  - The abstract's "microbialites were the main framebuilders" (p. 537) is the odd one out.
  - By volume, microbialites dominate: "Microbialites are abundant in the Le Perthus patch reef, forming up to 50% of the bioconstruction" (p. 542). The conclusions say only "microbialites played a major role in stabilising the reef body" (p. 545).
- **50% against 70%: settled. It is not a contradiction.**
  - 70% is the share of the **intercoral facies**, not of microbialites. The intercoral facies is mostly microbialites, with 20–30% trapped sediment. The paper says: "the reef volume is composed up to 70% of intercoral facies mainly secondary framebuilders (microbialites) and of a small proportion of trapped sediments (approximately 20–30%)" (p. 542).
  - So microbialites are about 50% of the whole, which matches p. 542.
  - The notes' "the abstract says up to 70% 'of an intercoral facies'" is accurate, but don't present it as a microbialite percentage.
- **Builder group: FIX to 4**, with microbialites named as the volumetric bulk (up to 50%). Don't quote the abstract's "main framebuilders" sentence on its own.
- **Facts.** All match the paper:
  - 1.9 m high and 2.1 m wide (p. 539);
  - largest colony "24 cm width and height of 78 cm" (p. 539);
  - "20.83–25.83 °C" (p. 545);
  - T–J "ca. 201 million years ago" (p. 537);
  - "upper part of the Sinemurian Asteroceras obstusum Ammonite Zone" (p. 539).
- **Citation.** Crossref matches: Swiss J Geosci 111(3): 537–548, Springer TDM licence. The PDF prints "© Swiss Geological Society 2018". Not CC.

### b-16 `swabian-sponge-reefs` (Schmid, Leinfelder & Schweigert 2005): PASS

- **Quotes.** All are verbatim. Pages: PDF page n is printed page 25+n.
  - pp. 33, 34 and 35 are right.
  - The Introduction's "north-western Tethyan shelf" is on p. 31.
- **Context.** The Massenkalk "comprises large reef complexes where either siliceous sponges or corals prevail" (p. 35), so it is not sponge-only.
  - The automicrite question has a fuller wording: "there are indications for both (LEINFELDER & KEUPP 1995, SCHMID et al. 2001), but their mutual proportions and growth/accumulation patterns have not been clarified so far" (p. 35).
- **Citation.** No DOI. The PDF prints "Copyright © 2005 by Bayerische Staatssammlung für Paläontologie und Geologie, München". This is correct.

### b-17 `late-jurassic-coral-reefs` (Nembrini et al. 2021; Leinfelder 1997): FIX (width)

- **Nembrini quotes.** All are verbatim, and the pages are right (pp. 1, 2, 12, 15, 22 and 27).
  - Table 1 (p. 12): "Coral colonies (5 cm–2 m, phaceloid, cerioid and thamnasterioid) 60–80%; stromatoporoids < 20%".
  - The visual-estimate method is stated on p. 4.
- **Type 1 width: cannot be settled. FIX: don't quote a width.**
  - The abstract says "45 m thick, 100 m wide" (p. 1).
  - p. 15 says the type 1 build-up "forms the thickest (45 m) and most laterally continuous (few hundred metres) bioconstruction that thins from Genna Silana westward (Codula Orbisi 20 m, Iscra 2 m thick)".
  - Use "45 m thick" only, or give both figures with their pages.
- **Small inconsistency inside the paper (minor).** Type 3 is "1 m thick and a few metres wide" in the abstract, but "about 1 m thick and 1 m wide" on p. 15.
- **Figure captions are confirmed.**
  - 4f: "Outcrop photograph showing type 1 build-up composed of coral–stromatoporoid boundstone (F10) overlying coral–stromatoporoid rudstone (F9)".
  - 4g: "decimetre-size phaceloid coral colony".
  - 5c/5d: the type 2 build-up and a phaceloid colony.
  - 9a: the Genna Silana panorama.
- **Licence.** CC BY 4.0 is printed on p. 28.
- **Citation.** Crossref matches: Facies 67(1), article 6, online 2020-12-24.
- **Leinfelder 1997.** The quotes are verbatim and on the right pages (Ota bank, p. 1740; "still imperfect photosymbiotic relation with zooxanthellae (Nose and Leinfelder 1997)", p. 1741).
  - The p. 1741 passage is about coral diversity being higher in slightly terrigenous settings, explained by "the higher demand of nutrients". The notes' paraphrase is fair.
  - No DOI and no licence. The citation (Proc. 8th Int. Coral Reef Symp. 2: 1737–1742) is printed on p. 1737.
- **PBDB.** Collections 218103 and 25326 match the notes.

### PBDB re-check (all match the notes)

116907, 95180, 25129, 34730, 34729, 155179/155180, 34691, 145142, 145139, 145149, 233865, 197898, 74044, 161869, 218103 and 25326 all match.

---

## Area (c): rudists and Cenozoic (notes-c-rudists-cenozoic.md)

Every quote was searched in `pdftotext -layout` output of the PDF in papers/reefs/. Pages were mapped from the printed running heads (for Webster 2018, the AM's own printed page numbers; for Blanchon 2021, "page x of 12"). Crossref was queried for every DOI on 2026-12-14. No DOI has `update-to`, `updated-by` or a retraction/correction relation. The only `relation` entries are de Winter 2025 (has-preprint 10.5194/egusphere-2025-2308 and its reviews) and Scheibner 2008 (has-part: the supplement).

| find                                    | verdict       | builder group                                                                                          |
| --------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------ |
| c-1 `saiwan-vaccinites-biostromes`      | FIX           | 5 bivalves (rudists) and others                                                                        |
| c-2 `cardenas-coral-rudist-reefs`       | PASS          | 5 bivalves (rudists) and others (corals 4 named; corals are the main builders only in the top unit u5) |
| c-3 `maiella-kpg-rudists-to-corals`     | PASS (minor)  | 4 scleractinians (Danian blocks); 5 for the Maastrichtian rudist blocks below                          |
| c-4 `galala-paleocene-patch-reef`       | PASS (minor)  | 4 scleractinians (coralgal)                                                                            |
| c-5 `murdjadjo-messinian-fringing-reef` | FIX           | 4 scleractinians (Porites)                                                                             |
| c-6 `huon-peninsula-reef-terraces`      | FIX (page)    | 4 scleractinians                                                                                       |
| c-7 `aldabra-limestone`                 | FIX (page)    | 4 scleractinians                                                                                       |
| c-8 `gbr-iodp-325-fossil-reefs`         | PASS          | 4 scleractinians (with coralline algae)                                                                |
| c-9 `barbados-drowned-acropora-reefs`   | FIX (framing) | 4 scleractinians (Acropora palmata)                                                                    |
| c-10 `fourth-global-bleaching`          | PASS          | 4 scleractinians                                                                                       |
| c-11 `rudist-reef-myth` (dispute card)  | FIX           | 5 bivalves (rudists) and others                                                                        |

---

### c-1 Saiwan: FIX

- **Coordinates:** settled. The final paper, p. 2363, prints "(20°39′ N, 57°31′ E; see Fig. 1A)". The EGUsphere preprint (text line 120 of the preprint) prints "30°39 N, 57°31 E". That point would be in Iran, so it is a misprint. Use 20°39′ N, as decisions.md says.
- **Verified verbatim, with correct pages:**
  - p. 2363: locality, "late Campanian (∼ 75 Ma) … Kennedy et al. (2000)", "paleolatitude … 3° S", and "Schumann (1995) … life position".
  - p. 2364: the Fig. 1C caption.
  - p. 2361: "reef-like ecosystems built by rudists".
  - p. 2379: "conservatively less than 1000 years".
  - Skelton & Gili: p. 2 (the Fig. 2 caption, "Campanian Samhan Formation of Saiwan, Haushi-Huqf massif, Central Oman"); p. 10 (Schumann's superstratal argument and the reply); p. 12 (Schumann's concession; Van Steenwinkel's 0.5–2 m layers over 5 by 20 km).
- **FIX 1 (a dropped qualifier).**
  - The notes say: "the shells record 'a strong seasonal variability in temperature of 19.2 ± 3.8 to 44.2 ± 4.0 °C …'".
  - In the abstract (p. 2361) this range comes from a single clumped-isotope specimen: "Based on this specimen alone, we identify a strong seasonal variability in temperature of 19.2 ± 3.8 to 44.2 ± 4.0 °C in the seawater at the Saiwan site."
  - The multi-shell average is given separately: "on average, the Saiwan seawater experienced strong seasonal fluctuations in monthly temperature (18.7 ± 3.8 to 42.6 ± 4.0 °C seasonal range)" (p. 2361).
  - Correction: attribute 19.2–44.2 °C to one _Torreites sanchezi_ specimen (HU-027), or use the averaged 18.7–42.6 °C.
- **FIX 2 (attribution).**
  - The notes call "a 40-50cm high shell of Vaccinites over 20-30 years" a quoted figure of Schumann's.
  - It is Skelton & Gili's own paraphrase of Schumann (p. 10). The only words actually quoted from Schumann there are "approximately 13 meters in about 1000 years".
  - Correction: present it as "Skelton & Gili (2025, p. 10), reporting Schumann (2000)".
- **Minor.**
  - The notes describe de Winter et al. as taking "the middle ground on timing". The <1000-year passage is about whether the sampled shells were contemporaneous. It does not take a side in the superstratal/constratal question, so don't present it as a side in that dispute.
- **Crossref:** matches the authors (all 11), title, _Clim. Past_ 21(11): 2361–2387, 2025, and CC BY 4.0. The PDF prints "Creative Commons Attribution 4.0 License" (p. 2361).
- **Skelton & Gili, Crossref:** matches (_Geologica Acta_ 23, 1–22, 2025; CC BY-SA 4.0). The PDF footer reads "P.W. Skelton, E. Gili, 2025 CC BY-SA".
- **Group 5.** Quote: "Rudist lithosome dominated by the large hippuritid Vaccinites vesiculosus" (S&G p. 2).

### c-2 Cardenas: PASS

- **Verified verbatim, with correct pages:**
  - p. 187: "most important benthic carbonate producers"; "co-exist successfully"; "youngest known"; the use of "reef" in the general sense; Arroyo de la Atarjea, ~3 km north; "Like many other taxa, rudists became extinct at or close to the Cretaceous/Tertiary (K/T) boundary … still controversial".
  - p. 188: Sphenodiscus.
  - p. 190: "One layer comprising … (r2–r24)"; "reef-thickness ranges from 0.5 to 2 m".
  - p. 191: lens-shaped biostromes ~14 m; 40 cm and 15 cm; growth position.
  - p. 192: "they are the main reef builders".
  - p. 193: "low water energy and on soft substrates".
- **Minor.** "They settled in scour marks that are incised into the underlying sandstones" starts on p. 191 and ends on p. 192, so cite pp. 191–192.
- **Minor.** "Although the diversity of corals is very low, they are the main reef builders" is about the coral-dominated reefs r17–r24 of unit u5 (§5.3, p. 192). That supports the notes' "In the top unit".
- **Crossref:** matches (title, _Geologia Croatica_ 56(2): 187–198, 2003; Schafhauser, Goetz [Götz], Baron-Szabo, Stinnesbeck). No licence in Crossref, and none printed in the PDF.
- **Group 5.** Quote: "In late Cretaceous times rudist bivalves became the most important benthic carbonate producers…" (p. 187). Most of the reefs are "mixed coral–rudist reefs" (p. 191); colour 5 with corals named is defensible.

### c-3 Maiella: PASS (minor)

- **Verified verbatim, with correct pages:**
  - p. 181: 400 m west of Pennapiedimonte (42.15°N, 14.18°E).
  - p. 182: VTG1, VTG2 and VTG3 coordinates, and "large blocks (up to 1 m in diameter)".
  - p. 184: VTG4 (42.1542°N, 14.1862°E), the "roughly 10 m high cliff", "appears to extent [sic] only a few tens of meters", and the growth forms.
  - p. 186: upper Maastrichtian.
  - p. 178: "boulders and blocks of coral-boundstone, lying right above Upper Cretaceous, rudist-rich, bioclastic carbonates".
  - p. 193: "stratigraphic hiatus and the successions are not continuous"; "overwhelmingly dominated … 65-66% and 22-24%"; "remarkable increase…".
  - p. 195: "faster recovery".
  - p. 196: "did not recover until the Late Eocene … linked to average global temperatures".
  - p. 177 (abstract): "other factors most likely played a role".
- **Minor (hedge trimmed).** The age quote should read "the boundstone of VTG3 and VTG4, most likely, developed during the early Danian" (p. 187). The notes drop "most". The age rests on taxa that were only "tentatively identified" or attributed (p. 187).
- **Minor (context).** VTG3 and VTG4 are "located in the basal layer of the Santo Spirito Formation, right above the discontinuity surface" (p. 186). That is consistent with the notes' "reworked blocks in a basal breccia". The 10 m cliff is a block or blocks, not an in-place reef, so the card should not call it a reef in place.
- **Licence.** None is printed in the PDF. Crossref gives CC BY-SA 4.0.
- **Crossref.** Matches: _RIPS_ 131(1), DOI, 12 authors. Crossref has the third author as "MUBASHIR A" (given and family names swapped). The PDF's own citation line has "Ali M.", so the notes are right.
- **Group 4.** Quote: "In the Lower Paleocene, the first two groups are absent and colonial corals dominate the skeletal assemblage" (p. 177).

### c-4 Galala: PASS (minor)

- **Verified verbatim, with correct pages:**
  - p. 19: "Between 59 and 55 Ma, three discrete stages…"; "We postulate…"; "Obviously, this topic is highly complex and other factors besides temperature contributed…".
  - p. 20: "200 km southeast of Cairo"; the 2000 km comparison; "height of about 12 m and a width of about 50 m"; the coral and algal end members.
  - p. 21: the Fig. 1 caption, the SBZ3 58.9–56.2 Ma passage, and "Coralgal buildups are absent within platform stage III, except for the Pyrenees".
  - p. 23: framework reefs from the middle Eocene; "Much more difficult to explain…".
- **Fig. 1 checked as an image.** It has an "SBZ" column with 3 and 4 and a "platform stage" 1 and 2 bar. The patch reef sits in the SBZ3 / stage 1 interval, so the SBZ3 assignment is supported.
- **Minor (truncated mid-sentence).**
  - "…newly developing larger foraminifera lineages completely took over" continues "the role as main carbonate-producing organisms in low to middle latitudes" (p. 19).
  - "…as no extreme warming" continues "event correlates with this transition" (p. 23).
  - Quote both in full.
- **Minor (context).** The "highly complex … other factors" sentence sits in the paper's introduction about modern and early Paleogene coral decline in general, not specifically about Galala. That is acceptable as used.
- **Licence.** "Creative Commons Attribution 3.0 License" is printed (p. 19). Crossref lists no licence.
- **Crossref.** Matches (_eEarth_ 3(1): 19–26, 2008).
- **Group 4.** Quote: "coralgal reef associations of various coral types and red algae" (p. 21).

### c-5 Murdjadjo: FIX

**French quotes, all checked verbatim (the pages are right):**

- p. 51: "Surplombant la ville d'Oran … sur 4 à 5 km de largeur". The translation is faithful: Oran lies to the east, and the Sebkha to the south.
- p. 50: "récif frangeant construit par un nombre réduit de coraux (Porites, Tarbellastraea, Siderastraea)". This is verbatim; note the spelling "Siderastraea" here and "Siderastrea" on p. 54.
- p. 54: "des colonies formant de grandes gerbes digitées … complètent l'assemblage". Verbatim, and the translation is faithful.
- p. 53: "le développement sur et autour des parties mortes … caractéristiques des récifs messiniens à Porites". The ellipsis drops "connues dans certains récifs actuels et" ("known in some modern reefs and"). The translation is faithful.
- p. 53: "Le complexe récifal à scléractiniaires … 25 km sur 2 à 3 km de large". Verbatim and faithful.
- p. 53: "chaque corps récifal repose sur un talus bioclastique antérieur, selon une logique de progradation … récif de type keep-up". Verbatim and faithful.
- p. 55: "Aux algues s'associent les bryozoaires … premières colonies coralliennes". Verbatim and faithful.
  - Minor: this is in §VI.3, "Installation de la plateforme". The mats grow on the transgressive bioclastic sandstone that rests on the Mesozoic socle, not directly on the basement.
- p. 50: "Delfaud et al. (1973) proposent un modèle entaché par une erreur d'identification de la construction corallienne". Verbatim and faithful.
- p. 52: the Fig. 2 legend "8 : Gypses ; 9 : Calcaires à stromatolithes et oolithes". Verbatim.
- English abstract: "During the Messinian (-7.2 to -5.3 Ma)" (p. 49) and "before «sinking» into the «salinity crisis»" (p. 50). Both verbatim.
  - The second describes "the history … of the Mediterranean Sea at this time". It is not a statement about the reef's own end, but the notes' paraphrase is acceptable.

**Murdjadjo 20 m verdict: NOT confirmed; do not quote it.** The full passage (p. 53, §V.2 "Caractéristiques du récif") reads:

> "Ainsi, chaque corps récifal repose sur un talus bioclastique antérieur, selon une logique de progradation, c'est-à-dire de déplacement de la construction et ses produits dérivés vers le bassin pour utiliser l'espace sous-marin disponible. Cette configuration correspond à une dynamique sédimentaire avec un récif de type keep-up (Neumann et Macinthyre, 1985) et production bioclastique qui se réalise à niveau marin relativement constant. Vers le sud, les corps récifaux sont plus épais et montrent un développement vertical très bien marqué par des colonies digitées qui peuvent atteindre une hauteur de plus de 20 m, ce qui constitue un phénomène exceptionnel sans équivalent actuel."

The text does print it, with no hedge beyond "peuvent atteindre" ("can reach"). But:

1. The sentence is grammatically ambiguous. "qui peuvent atteindre" most naturally attaches to "colonies digitées" (the nearest noun), but it may describe the vertical development of the thicker "corps récifaux". "Colonies over 20 m" is one reading, not a certain one.
2. No source is cited for the figure. This is a short geoheritage paper, and the primary description (Saint Martin 1990; Cornée et al. 1994) was not read.
3. The paper's own field photos of these finger-like _Porites lobatosepta_ sheaves are labelled "Porites : gerbes sur 1 m" and "Porites sp.: gerbes sur 1 m" (Plate I, figs. 1–2, p. 61). Those show ~1 m sheaves, not 20 m colonies.
4. The English abstract and the French résumé do not mention it.

Correction: drop the ">20 m colonies" claim from any shown text. At most say "to the south the reef bodies are thicker, with marked vertical growth of finger-like _Porites_ colonies" (p. 53).

**Other checks**

- Citation (PDF p. 49 and the HAL cover): Bull. Serv. Géol. Alg. 32(1): 49–62, 2023; 3 figures, 1 plate. The authors as printed are Mostefa Bessedik, Jean-Paul Saint Martin, Lahcene Belkebir, Mansour Bouhameur, Linda Satour, Mohamed El Habib Mansouri and Kheireddine Fayçal Atif, so the notes are correct.
  - The HAL cover inverts one name ("Bouhameur Mansour"); the article's own byline is "Mansour BOUHAMEUR".
- No DOI: a Crossref bibliographic search returns no match. Licence: none printed; the HAL cover says "HAL Authorization". Link only.
- **Group 4.** Quote: "un récif frangeant construit par un nombre réduit de coraux (Porites, Tarbellastraea, Siderastraea)" (p. 50).

### c-6 Huon: FIX (page)

- **FIX.** The sentence "Our new results from Huon Peninsula reefs which formed 30-70 ka (reef complexes II-IV) are better constrained stratigraphically and the seventeen new 230Th/234U ages…" is in the Conclusions on **p. 234**, not p. 233.
  - This applies to both quotes in the notes: "Our new results … better constrained" (Age) and "seventeen new ²³⁰Th/²³⁴U ages" (size).
- **Verified, with correct pages:**
  - p. 227: abstract ("raised coral reef terraces"; "agree closely … 20-40 m lower"); "giant clams (Tridacna gigas) that are preserved in the coral terraces" (citing ref [2]).
  - p. 228: the KANZ/BOBO transects.
  - pp. 228–229: "intersect well-formed flights…".
  - p. 229: "in growth position"; "98-100% aragonite"; the Fig. 2 uplift rates 3.3 / 2.5 / 1.9 m ka⁻¹.
  - p. 231: "122 ± 4 ka"; "H* = 320 m at KANZ and 403 m at BOBO".
  - p. 232: "principally because…"; "largest in the sequence…"; the Fig. 4 caption on KANZ-33.
  - p. 235: "now appear to be in agreement".
- **Licence.** "© 1996 Elsevier Science B.V. All rights reserved" (p. 227).
- **Crossref.** Matches. Crossref's title has the typo "Reconciliaion"; the notes' spelling is the article's.
- **Group 4.** Quote: "Precisely located coral samples, in growth position" (p. 229). No coral taxa are given (as the notes say).

### c-7 Aldabra: FIX (page)

- **FIX.** All Fig. 5 captions are on **p. 3244**, not p. 3242. That covers 5B "Coralgal growth frame…", 5C "Massive Porites microatoll", 5D "rests on the ramp-like marine erosion surface…, here forming cliffs 4 to 5 m high", and 5E "Acropora hyacinthus is conspicuous … sheets up to ca 2 m in diameter, some of which are in situ. Site 15J, Palm Beach, Polymnie (9°22′28″S, 46°16′04″E)".
- **Verified, with correct pages:**
  - p. 3236: the abstract ("formerly regarded…") and the CC BY statement.
  - p. 3237: 9°24′ S, 46°20′ E; ~420 km; 34 km; 155 / 365 km²; "136 to 118 ± 9 ka" (Thompson & Walton 1972); "Regrettably…"; "rise ca 8 m"; "'atoll' is misleading … did not form in reef environments".
  - p. 3239: Table 1, Site 15J.
  - p. 3241: ">8 m thick"; "300 species"; Taylor's seven facies; calcite molluscs vs neomorphosed corals.
- **Crossref.** Matches (_Sedimentology_ 67(6): 3236–3258; CC BY 4.0).
- **Group 4.** Quote: "Diverse corals and over 300 species of molluscs (Taylor, 1978) dominate a rich and varied fauna" (p. 3241).

### c-8 GBR (Webster AM): PASS

- **Page numbers.** The AM prints its own page numbers, and the notes' AM pages match them: p. 2 abstract, p. 3 methods and five reefs, p. 4 ~118 m, p. 6 LGM refugia, p. 7 mix of assemblages, p. 8 MWP-1A and Isopora, p. 9 proto-GBR and pCO₂, p. 10 turn-on, 20 m kyr⁻¹ and "Unlike previous studies", p. 11 0.7 °C and "little evidence".
- **Verified verbatim:** all the quotes.
  - "traced almost continuously over 2,000 km" refers to the "barrier reef-dominated morphologies" of the proto-GBR.
- **Licence.** The HAL cover of the AM says "Distributed under a Creative Commons CC BY 4.0". Crossref lists the Springer TDM licence for the version of record. The notes state this correctly.
- **Crossref.** Matches (17 authors; _Nat. Geosci._ 11(6): 426–432, 2018).
- **Group 4.** Quote: "A (Isopora & Acropora) Shallow < 10 m" (Fig. 1 legend); "Isopora-dominated" (AM p. 8).

### c-9 Barbados: FIX (framing)

- **Verified verbatim, with correct pages:**
  - p. 1: the abstract, including "thick, back-stepping sequences…" and the revised MWP-1b "8–11 m … 11.3 ka".
  - p. 2: "19 m jump from –93 m in 450 years starting at 14.1 ka … 14 m jump from –56 m in 300 years starting at 11.4 ka (Bard et al. 1990; Peltier and Fairbanks 2006)".
  - p. 3: Oistins Bay, 14 cores, 10–80 m; back to 30 ka; 14.6–9.0 ka; 106 Th-230 ages, 79 m, 90 Ap corals.
  - p. 4: "several metre-thick units composed of monospecific Ap".
  - p. 5: "lie directly on…"; "7 to 20 m".
  - p. 8: Mortlock "rejected the idea…"; Abdul "14 ±2 m … 11.45 ka".
  - p. 12: "CC-BY 4.0".
- **FIX (framing).**
  - Blanchon et al. argue that the slope-core _A. palmata_ units "are inconsistent with in-situ reef-crests, but instead formed alongside deeper coral assemblages" (p. 5).
  - They also argue that reef-crest deposits "are mixtures of in-situ and ex-situ corals" (p. 8).
  - The card's title, "drowned _Acropora palmata_ reef crests", should not present all the cored units as in-place drowned reef crests. Suggest "_Acropora palmata_ reef-crest sequences cored off Barbados", and add Blanchon's caveat.
- **Minor.** The notes attribute the 19 m / 14 m figures to "Fairbanks 1989; Bard et al. 1990; Peltier & Fairbanks 2006; Abdul et al. 2016". The p. 2 sentence cites only Bard et al. 1990 and Peltier & Fairbanks 2006. Abdul's own figure is the separate 14 ± 2 m on p. 8.
- **Crossref.** Matches (_Open Quaternary_ 7: 1, 2021; CC BY 4.0).
- **Group 4.** Quote: "the reef-crest coral Acropora palmata" (p. 1).

### c-10 Fourth global bleaching (Spady): PASS

- **Verified, with correct pages:**
  - p. 2915: all of the abstract quotes ("2018 to 2025 … unprecedented 87%"; "84 countries"; "98 of the 102"; "largely been driven…"; "strong El Niño…"; "GCBE4 (2023–present)"); "Coral bleaching occurs when … (Symbiodiniaceae)".
  - p. 2916: "relatively recent…"; "Although local bleaching responses may occur at higher or lower heat stress accumulations depending on reef-specific conditions".
  - p. 2927: the licence.
- **Minor.** The p. 2916 sentence continues "recent analyses suggest that this threshold is generally conservative for predicting bleaching occurrence at the global scale". Don't present the truncated clause as a finding that responses differ widely.
- **Crossref.** Matches: _Coral Reefs_ 45(6): 2915–2930, online 2026-01-29; the 12 authors; CC BY 4.0.
- **Group 4.**

### c-11 Rudist dispute card: FIX

- **Verified verbatim, with correct pages (Skelton & Gili):**
  - p. 2: the Side A summary ("often been portrayed … 'reef frameworks'"); "reprise its argument here in more detail" (Gili et al. 1995).
  - p. 12: Boix et al. 2023, "rigid reef-crest framework".
  - p. 17: "essentially sediment-dwelling … relatively thin tabular, lenticular or low mounded lithosomes"; "Nor is there any evidence…"; "corals remained abundant and diverse…"; "Götz (2003) … entirely speculative and indeed improbable"; "'rudist banks' … preferable"; Kauffman & Sohl 1974, p. 401.
- **Gili, Masse & Skelton 1995 (Crossref):** matches (_Palaeo3_ 118(3–4): 245–267).
- **FIX 1 (misattributed quote).**
  - The notes say: "Photosymbiosis: … rejected. The best case is only a 'tenuous candidate' (pp. 8–9)."
  - "Tenuous candidate" is about _Osculigera_ (p. 8: "Osculigera thus stands only as a tenuous candidate for photosymbiosis"). The paper then says the best case is real: "For rudists, the only well-substantiated case for photosymbiosis made to date is for the Late Cretaceous genus Torreites" (pp. 8–9, citing de Winter et al. 2020). _Torreites sanchezi_ is one of the Saiwan species (find c-1).
  - The widespread claim is called "unsubstantiated", not rejected: "the frequently repeated suggestion that photosymbiosis was widespread among rudists … remains unsubstantiated" (p. 9).
  - Correction: "Skelton & Gili accept photosymbiosis only for _Torreites_; they call the claim that it was widespread 'unsubstantiated' (pp. 8–9)."
- **FIX 2 (not a quote of Steuber).**
  - "annual community carbonate production rates ranging from 4.6 to 28.5kg/m², comparing favourably with those estimated from modern coral reefs (1 to 35kg/m²)" is Skelton & Gili's own sentence reporting Steuber (2000) (p. 15).
  - The next sentences use it to contrast short-term production with long-term accumulation, at 50 kg/m² per 1000 years.
  - Correction: cite it as "Skelton & Gili (2025, p. 15), reporting Steuber (2000)", not as a Steuber quote.
- **Useful for the row 5 label (p. 17):** "Although rudist lithosomes may still qualify as fossil 'reefs' under much more generalized definitions, little is gained from the latter beyond a mere label". This fits "reef-builders as argued".
- **Group 5.** Quote: "the extinct rudist bivalves … have often been portrayed as having displaced corals to become the principal 'reef builders' of the Cretaceous" (p. 2), with Side B on p. 17.

---

## Area (d): syntheses (notes-d-syntheses.md)

Method: every quote searched in `pdftotext` (raw reading order, to beat two-column layout) with ligature/hyphen/whitespace normalised; Ezaki 1997 read as page images (pp. 1, 11); Treatise opening page read as an image. Page = printed page, mapped from the PDF page. Crossref fetched for all 16 DOIs in the file (no `update-to`, `updated-by` or retraction/correction relation on any; Kiessling 2006 has only `has-preprint`). Bibliographic Crossref queries for Ezaki 1997 and Fedorowski 1997 return no matching record: no DOI confirmed.

| item                         | verdict | builder group |
| ---------------------------- | ------- | ------------- |
| d-sources (§0 table)         | FIX     | –             |
| d-1a (definitions, bias)     | PASS    | –             |
| d-1b (builders through time) | FIX     | –             |
| d-crisis-bands (§1c)         | FIX     | –             |
| d-1d (booms and busts)       | PASS    | –             |
| d-key-1 microbes             | PASS    | 1             |
| d-key-2 sponges              | PASS    | 2             |
| d-key-3 Palaeozoic corals    | PASS    | 3             |
| d-key-4 scleractinians       | PASS    | 4             |
| d-key-5 bivalves and others  | PASS    | 5             |
| d-3a stromatoporoids         | FIX     | 2             |
| d-3b scleractinian origins   | FIX     | 3/4           |
| d-3c causes                  | FIX     | –             |
| d-3d recovery pace           | FIX     | –             |
| d-3e were the gaps real      | PASS    | –             |
| d-note-1                     | FIX     | –             |
| d-note-2                     | PASS    | –             |
| d-note-3                     | FIX     | –             |
| d-note-4                     | FIX     | –             |
| d-note-5                     | FIX     | –             |
| d-note-6                     | FIX     | –             |
| d-pictures (§5)              | PASS    | –             |

### Details

**d-sources (FIX)**

- Kiessling 2006: the PDF prints "© 2006 Author(s). This work is licensed under a Creative Commons License." (p. 15, version unnamed). Crossref gives **CC BY-NC-SA 2.5** (`creativecommons.org/licenses/by-nc-sa/2.5/`). Add this: it is non-commercial and share-alike, so any reuse beyond quotation must carry NC-SA.
- Kershaw 2015 DOI 10.17161/to.v0i0.4253: Crossref's record is _Treatise Online_ no. 31, Part E Revised, vol. 4, ch. 13, issued **2012-02-01**, author Kershaw. It is the 2012 online release of the chapter, not the 2015 print volume that was read. Cite as "Kershaw S (2015) in print vol. 4–5, pp. 631ff; online first as Treatise Online 31 (2012), doi:10.17161/to.v0i0.4253".
- Kelley 2023: the note that `kelley-2023-geology-reef-recovery.pdf` "is an HTML page, not a PDF" is **wrong**. Both `kelley-2023-geology-reef-recovery.pdf` and `kelley-2023-geology-metazoan-algal-reef-recovery.pdf` are PDF 1.4 and byte-identical (`cmp` reports no difference). Crossref's Kelley record has no volume/pages/licence; the PDF prints Geology 51(11): 1011–1016 and "Gold Open Access … CC-BY license" (p. 1011), so the citation stands.
- Kiessling & Simpson 2011: Crossref 17(1): 56–67, issued January 2011 online record; PDF prints "© 2010 Blackwell Publishing Ltd" (p. 56). Matches.
- All other rows match Crossref (authors, title, journal, volume, pages/article number): Kiessling 2008 (Fossil Record 11(1): 7–18, no licence), Stolarski 2011 (CC BY 2.0 printed p. 1), Kershaw & Sendino 2020 (CC BY 4.0), Joachimski 2009 (9 authors, EPSL 284: 599–609; "© 2009 Elsevier", author's personal copy), Bond & Grasby 2017 (CC BY 4.0, printed p. 3), Nicholls 2026 (npj Biodiversity 5: 3, CC BY 4.0; note it is a "Perspective" article), Zhuravlev 2022, Kröger 2017 (PALAIOS 32(9): 584–599). Ezaki 1997 (Palaeontology 40(1): 1–14, "© The Palaeontological Association") and Fedorowski 1997 (APP 42(3): 446–456) have no Crossref DOI.
- "Not readable" DOIs checked: Kiessling 2009 Annu. Rev. 40: 173–192; Stanley 2003 ESR 60: 195–225; Romano & Palumbi 1996 Science 271: 640–642; Hönisch et al. 2012 Science 335: 1058–1063. All match.

**d-1a (PASS).** PARED definition verbatim, Kiessling 2008 p. 8 (quoting Flügel & Kiessling 2002a). Kiessling & Simpson pp. 57 quotes verbatim. Kiessling 2006 p. 15 and Kiessling 2008 p. 17 verbatim.

**d-1b (FIX)**

- Row "Cambrian stages 2–4 (~525–514 Ma, Siberia)": Zhuravlev gives 525–514 Ma for **stages 2–3** ("Cambrian stages 2–3 (mid-Tommotian to early Botoman …; 525–514 Ma)", p. 2). Relabel the row "Cambrian stages 2–4 (Siberia)" without the Ma, or "stages 2–3 (525–514 Ma)". The quote itself is verbatim, p. 2.
- Row "Late Triassic, Late Jurassic, Neogene": the p. 10 list "Norian-Rhaetian … Callovian-Kimmeridgian … Neogene" is the list of **major peaks in the raw time series** (Fig. 1; the full list also has Wenlock-Pridoli and Middle Devonian–Frasnian), not sampling-standardized booms. Correct quote, p. 10: "The peaks in the three time series usually overlap, which is especially true for the major peaks in the Wenlock-Pridoli (Silurian 2), Middle Devonian and Frasnian (Devonian 3 and 4), Norian-Rhaetian (Triassic 4), Callovian-Kimmeridgian (Jurassic 5), and Neogene (Cenozoic 5 and 6)." The sampling-standardized list is p. 17: "extensive reef expansions such as those seen in the Middle Devonian-Frasnian, Late Triassic, Late Jurassic and early Neogene". "the second largest in the entire Phanerozoic" (Late Jurassic) is p. 16, correct.
- All other rows verbatim with correct pages (Bond & Grasby p. 5; Kröger MS lines 20–22; Kershaw & Sendino p. 2; Ezaki p. 1; Kershaw 2015 pp. 631–632; Joachimski pp. 599, 606; Kiessling 2008 p. 10; Kelley p. 1011 ×2; Stolarski p. 1; Kiessling & Simpson pp. 60, 56, 58; Bond & Grasby p. 14). Kiessling 2008's quotation marks around "reef" for rudists are his (p. 10), as noted.

**d-crisis-bands (FIX, minor)**

- All five band quotes verbatim, p. 60; Table 2 entries verbatim, p. 64 (Late Devonian "Mostly metazoan (especially corals and sponges)"; Middle–Late Permian "Coral–sponge reef crisis only"; P–T and T–J "Massive for all reef types"; Early Jurassic and Paleocene–Eocene "Coral reef crisis"; Late Ordovician and K–Pg "Not evident"). OA column (None, Weak, None, Strong, Strong, Strong, Weak, Strong) matches. Joachimski p. 606, Bond & Grasby pp. 8 and 11, Kiessling 2008 p. 14 verbatim.
- Late Ordovician/end-Cretaceous row: "There was no notable reef crisis (Fig. 2), extinction of corals was modest" (p. 63) is said **of the end-Cretaceous only**. For the Late Ordovician cite Table 2 "Not evident" (p. 64) and p. 63: "relatively well-developed reefs in the latest Ordovician (Copper, 2001) suggest that OA was not involved in the extinctions".
- "Their ages follow the 2004 timescale": the paper does not say so. The values (374.5, 251, 199.6, 183, 55.8 Ma) are GTS2004 boundary ages; label it as our inference.
- Nicholls quote drops its hedge. Correct, p. 3: "It is widely considered that the final stage of the recovery of ecosystem complexity took place on the continental shelf by the mid-late Anisian, some 8–10 million years after the PTME with the recovery of metazoan reef systems".
- Kelley's "absent for 8–10 m.y." is Kelley citing Martindale et al. 2019 (p. 1011); name Martindale as the source.

**d-1d (PASS).** Both p. 17 quotes verbatim, hedges kept ("appears to be"; "further tests are clearly required").

**d-key-1 (PASS, group 1).** Kiessling & Simpson pp. 57–58 verbatim (sentence starts "In theory, we would expect microbial reefs to be especially sensitive to OA, because microbes precipitate …"; keep "In theory" if quoting more). Joachimski "calcimicrobial reefs" p. 599 (in "replaced by calcimicrobial reefs in the Famennian (Copper, 2002a)") and p. 606 verbatim.
**d-key-2 (PASS, group 2).** Kiessling 2008 p. 8; Kiessling & Simpson Table 1 note p. 59 "*Calcarea, coralline demosponges and stromatoporoids."; Kershaw & Sendino p. 13 "recognition that hypercalcified sponges are polyphyletic (e.g. Vacelet 1985)" verbatim.
**d-key-3 (PASS, group 3).** Ezaki p. 1 verbatim (read from the page image); Fedorowski p. 453 "There is not a single reported occurrence of a rugose coral in situ either above the Permian–Triassic boundary or at the boundary itself" verbatim (OCR "occuffence", "Tńassic").
**d-key-4 (PASS, group 4).** Stolarski p. 1 ("suddenly appear … about 240 Ma") and p. 5 ("Like their extant relatives, at least some Triassic Scleractinia hosted dinoflagellate symbionts") verbatim; Kiessling & Simpson p. 56.
**d-key-5 (PASS, group 5).** "bivalves with coral-like growth forms" p. 63 (said of rudists at the end-Cretaceous); Bond & Grasby p. 14 "the exceptionally diverse, reef-building rudist bivalves"; Kelley p. 1011; Kiessling & Simpson p. 60 verbatim.

**d-3a (FIX)**

- The Treatise diagnosis "Invertebrate organisms of poriferan affinities with calcareous, basal skeletons … normally without preserved spicules" is verbatim, but **not on p. 705**. It is on the unnumbered opening page of "Paleozoic Stromatoporoidea" (Stearn, Webby, Nestor & Stock), PDF p. 77, which follows p. 705 (PDF p. 75) and a blank page: i.e. p. 707 (unnumbered). Cite "p. 707 [unnumbered]" or "opening page of the section". Same correction for the §0 table ("the opening of … p. 705").
- Stearn p. 699 (×2), p. 702, p. 705 (Bogoyavlenskaya & Yelkin) verbatim and in context. Kershaw 2015 pp. 631, 632 verbatim; the cyanobacteria view is correctly given only through the Treatise.
- Kershaw & Sendino pp. 1–2 verbatim; Mistiaen is "(1984, 1994)" in the paper. Stearn 2015a's position correctly marked as reported. Worth adding for balance: the same Treatise diagnosis gives the class range as "Middle Ordovician (Darriwilian)–Lower Carboniferous (Serpukhovian), ?Triassic", i.e. the Treatise itself does not end stromatoporoids at the Devonian.

**d-3b (FIX)**

- Quotes verbatim: Ezaki p. 1 (hypotheses), p. 1 ("Scleractinia have no immediate phylogenetic relationship to Rugosa"), p. 11 (Numidiaphyllum "is neither a rugosan variant, regardless of its occurrence in the Permian, nor a representative of an intermediate group between Rugosa and Scleractinia"); Stolarski p. 1 (×3), p. 2 ("should be reclassified as genuine scleractinians"), p. 5 (×2 caveats, "consistent with an independent origin…"), p. 6 (Fig. 3 caption); Fedorowski pp. 448, 450, 451, 454, 455. Stolarski refs [1–3] = Schindewolf 1942, Cuif 1977, Stolarski 1996; [4–6] = Oliver 1996, Stanley & Fautin 2001, Stanley 2003: correct.
- Stolarski 1996 is correctly characterised: Fedorowski p. 454 says Stolarski 1996 "attempted to show a direct connection between the Rugosa and the Scleractinia via Zardinophyllum" and "linked one of them without doubt to the Late Permian Rugosa", drawn as "a solid line (Stolarski 1996: fig. 11)" (pp. 454–455). Stolarski et al. 2011 list it as rugosan-ancestry ref. [3]. Good.
- "Fedorowski rejects … Ezaki's Numidiaphyllum": supported, p. 451: "The most Recent proposition by Ezaki (1997) to consider Numidiaphyllum gillianum as a Permian scleractinian coral is reviewed by me in a separate review as unsupported." Cite that sentence.
- **425 Ma framing.** 425 Ma is the earliest split _within_ living Scleractinia, so their origin is at or before it, not "~425 Ma". The paper is inconsistent: the abstract ties ~425 Ma to the Complexa/Robusta split ("diverged prior to the Complexa/Robusta coral split around 425 Ma", p. 1), while p. 2 gives the basal (gardineriid–micrabaciid) split "deep in the Paleozoic (ca. 425 Ma)" and Robusta/Complexa "(ca. 415 Ma)". Label the dashed stem "molecular clock: deepest split ≥ ~425 Ma", or quote p. 2 directly.
- **Positions vs decisions.md.** decisions.md asks for three positions: independent / from rugose corals / can't be solved. The notes' recommendation instead lists "independent (soft-bodied)", "from Permian scleractiniamorphs in refuges (Ezaki)", "cannot be solved". Ezaki is an **independent-origin** author (his p. 1 lists Ezaki 1989 under the independent-origin hypothesis and concludes "no immediate phylogenetic relationship to Rugosa"); he must not be placed on the rugose side. The "from rugose corals" side is unread first-hand (Schindewolf, Iljina, Cuif, Stolarski 1996) and must be labelled as reported by Ezaki p. 1, Stolarski et al. p. 1 and Fedorowski p. 454.
- Romano & Palumbi: the "ca. 300 Ma [11,12]" estimate is attributed to refs 11 **and** 12 (Romano & Cairns 2000; Romano & Palumbi 1996), p. 1; only the 16S/insect calibration (p. 2) is pinned on [12] alone. Kilbuchophyllia is "ca. 450" on p. 1 and "ca. 460 Ma" in the Fig. 3 caption (p. 6).

**d-3c (FIX)**

- All quotes verbatim with correct pages (p. 56 abstract; p. 63 geographic patterns; p. 64 heat escape; p. 64 "four out of five"; p. 62 coralline sponges and Kellwasser/Algeo & Scheckler; Bond & Grasby pp. 8, 11, 19; Joachimski pp. 606, 608; Kiessling 2008 p. 14; Nicholls p. 1).
- **Dropped hedge (decisions.md item).** The notes write "They conclude: 'global warming was the major trigger in ancient reef crises, augmented but not caused by OA' (p. 64)". The sentence is hedged and is not in the Conclusions. Full quote, p. 64: "Admittedly, these tests are quite conjectural but they simultaneously suggest that global warming was the major trigger in ancient reef crises, augmented but not caused by OA." Use this in full, as decisions.md requires; replace "They conclude" with "They suggest".
- Bond & Grasby "inconclusive" quote verbatim, p. 19; it is preceded by "A major weakness in extinction scenarios is that …" and followed by "(for instance, the novel use of boron isotopes … has yet to be proved reliable)". Pair it as decided.
- "heat escape": the subject is "earliest Jurassic reefs and reef corals were concentrated in mid-latitudes … and in somewhat deeper water" (pp. 63–64); paraphrase is fair.

**d-3d (FIX, minor)**

- Kelley p. 1011 quotes verbatim (the "geologically rapid" view is correctly marked as the view Kelley tests). Kiessling 2006 p. 23 verbatim.
- Nicholls p. 3 "8–10" needs the hedge "It is widely considered that" (see bands). Nicholls p. 2 "recovery from the PTME took at least 5 million years" is a report of other studies: "Studies that have relied upon the re-attainment of pre-extinction levels of global species (or generic/familial) richness, identify that recovery from the PTME took at least 5 million years" (p. 2). p. 3 "taxonomic and ecological recovery can be decoupled…" verbatim.

**d-3e (PASS).** Kiessling 2008 p. 14 (×2), p. 15, p. 17 verbatim, hedges kept; Kiessling & Simpson p. 62 "the most profound post-Cambrian reef crisis occurred after the Permian–Triassic boundary" verbatim (it is framed "Our analyses support these contentions inasmuch as…").

**d-note-1 (FIX)**

- "Archaeocyath sponges built the first animal reefs": contradicts the Ediacaran _Namapoikia_/_Cloudina_ metazoan reefs (Penny et al. 2014, handled in First animals). Say "built the first large animal reefs of the Cambrian" or "the Cambrian's animal reefs".
- "Scleractinian corals took over from the Middle Triassic, rudists from the Cretaceous (Kiessling 2008, p. 10)": p. 10 says neither. It says metazoan reefs were "depleted relative to microbial and algal reefs" from the Carboniferous to the Middle Triassic, and that rudists were important "reef" builders (his quotes) in much of the Cretaceous, "see Gili et al. 1995 for discussion". "Rudists took over" also breaks the row-5 decision ("reef-builders as argued"). Suggested: "Scleractinian corals joined the reefs in the Middle Triassic ([Kelley et al. 2023], p. 1011: 'the earliest scleractinian corals'); in much of the Cretaceous rudists were important 'reef' builders, a label that is argued ([Kiessling 2008], p. 10)".
- Other quotes verbatim (Zhuravlev p. 2; Kröger MS p. 1; Joachimski p. 599; Kiessling & Simpson p. 56).

**d-note-2 (PASS).** p. 64 and p. 63 verbatim; the p. 63 quote is correctly tied to the end-Cretaceous here.

**d-note-3 (FIX, minor).** Credit "absent for 8–10 m.y." to Martindale et al. 2019 as cited by Kelley (p. 1011). Joachimski p. 606 and Kelley p. 1011 otherwise verbatim.

**d-note-4 (FIX).** Use the full hedged p. 64 sentence (see d-3c). The Late Devonian sentence should say what the paper says: the Late Devonian is the exception **to acidification** ("evidence for OA is meagre", p. 62; "Only the Late Devonian reef crisis may qualify" as warming without OA, p. 64), with anoxia (Kellwasser) and land-plant nutrients as the other candidates (p. 62; Bond & Grasby p. 8).

**d-note-5 (FIX, minor).** Keep the hedge: "The typical pattern of substantial changes in reef abundance appears to be rapid expansions followed by collapse" (p. 17). The list "in the Middle Devonian-Frasnian, Late Triassic, Late Jurassic and early Neogene" names the **expansions** ("extensive reef expansions such as those seen in…", p. 17), not the collapses; word the note so it attaches to the booms.

**d-note-6 (FIX)**

- "Reef corals appear 'about 240 Ma'": the paper says "The Scleractinia suddenly appear in the fossil record about 240 Ma" (p. 1). Its deep-time evidence comes from azooxanthellate deep-sea corals (Gardineriidae, Micrabaciidae), which are not reef corals. Write "Scleractinian corals", not "reef corals".
- "puts their origin … about 425 Ma": write "before about 425 Ma" or "the deepest split among living scleractinians at about 425 Ma (p. 2)" (see d-3b on the paper's internal inconsistency).
- Stolarski p. 1 and Fedorowski p. 455 quotes verbatim.

**d-pictures (PASS).** Kershaw & Sendino Figs. 10–11 (Sedgwick X.50347.187, Wren's Nest, Dudley) and Fig. 13 (NHMUK PI R16758, Bed of Hart; "Photos taken by the authors") confirmed; CC BY 4.0. Stolarski Fig. 3 content and ages (Margarophyllia ca. 230 Ma, Ptychophyllum ca. 380 Ma, Kilbuchophyllia ca. 460 Ma) confirmed; CC BY 2.0.
