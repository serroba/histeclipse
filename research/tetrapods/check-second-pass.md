# Four-limbed animals (#1728): independent second-pass check of the research notes

Checked 2026-12-13 against the PDFs and text files in this folder, Crossref, the Commons API, PBDB and OpenStreetMap. Network access used `curl -4`.

Statuses:

- **PASS**: verified.
- **FIX**: the exact correction is given in the part for that file below.
- **DROP**: unsupported, or the notes already marked it not ready.

The notes files were not edited.

## Summary: find → status

| notes | find id                          | status                  | main reason                                                                                                                                                                                                                        |
| ----- | -------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a     | tungsenia-zhaotong               | PASS                    | the stage is inferred, and the notes say so                                                                                                                                                                                        |
| a     | eusthenopteron-miguasha          | FIX                     | the SI page is p. 4, not p. 3; the "best" picture is a cast                                                                                                                                                                        |
| a     | tinirau-red-hill-nevada          | FIX                     | SI p. 4; "lobe fin" conflicts with notes-a's own key                                                                                                                                                                               |
| a     | gogonasus-gogo                   | DROP                    | no fin description read: stage unsupported                                                                                                                                                                                         |
| a     | panderichthys-lode               | FIX                     | the PBDB point is ~68 km from Lode, so use ~57.39 N, 25.40 E; the Commons skull is a "Reconstitution"; print-page mapping unverifiable                                                                                             |
| a     | elpistostege-miguasha            | DROP                    | the describing paper is unread (agrees with the notes)                                                                                                                                                                             |
| a     | tiktaalik-nunavut                | FIX                     | minor: SI page; the Commons images are casts; Shubin 2014 page numbers still missing                                                                                                                                               |
| a     | qikiqtania-nunavut               | FIX                     | the ulnare _is_ treated as present (Fig. 3a,b p. 565; Discussion p. 567), so the stage is supported and the doubt in the notes should go                                                                                           |
| a     | rhizodus-wardie                  | FIX                     | minor: the pectoral quote is about other specimens, not MCZ 11916                                                                                                                                                                  |
| b     | acanthostega-stensio-bjerg       | FIX                     | the PBDB coordinates are ~80 km off, so use ~73.44 N, 23.16 W; add Porro's own result against terrestrial-style biting (p. 28); the Commons TIF has panels A–K                                                                     |
| b     | ichthyostega-east-greenland      | FIX                     | the p. 125 quote is about other trackmakers; "Famennian" is on p. 115; coordinates should be Sederholm Bjerg, ~73.52 N, 23.30 W                                                                                                    |
| b     | brittagnathus-stensio-bjerg      | FIX                     | same coordinate error as Acanthostega                                                                                                                                                                                              |
| b     | parmastega-sosnogorsk            | PASS                    |                                                                                                                                                                                                                                    |
| b     | ventastega-pavari                | PASS                    |                                                                                                                                                                                                                                    |
| b     | strud-ichthyostegid              | PASS                    |                                                                                                                                                                                                                                    |
| b     | becco-whatcheeriid               | PASS                    | coordinates can be added: ~50.50 N, 5.79 E                                                                                                                                                                                         |
| b     | zachelmie-trackways              | FIX                     | the named Commons quarry photo has no geotag; `File:47A Baba Jaga.jpg` does not exist                                                                                                                                              |
| b     | ujazd-lungfish-trackway          | FIX                     | the stage should be "tracks only" (maker: a lungfish); the cuts in the locality quote are not marked                                                                                                                               |
| c     | blue-beach-horton-bluff          | FIX                     | "five or fewer" is not supported by the bones (it rests on a one-line mention of trackways); femur sizes; CC BY version                                                                                                            |
| c     | burnmouth-five-toed-foot         | PASS                    | PNAS page numbers unverified (the PMC HTML was checked by section)                                                                                                                                                                 |
| c     | willies-hole-tetrapods           | FIX                     | taxon A is Perittodus, so merge it; "scorpions" is lower case                                                                                                                                                                      |
| c     | ossirarus-kierani                | FIX                     | sister to Ossinodus only in the equal-weights and re-weighted analyses (pp. 347–348)                                                                                                                                               |
| c     | crassigyrinus-scoticus           | FIX                     | the "relic taxon" quote drops its "If these specimens do belong to Crassigyrinus" hedge; "reduced limbs" rests on an aside                                                                                                         |
| c     | termonerpeton-makrydactylus      | PASS                    | the second Commons file is NMS G.1992.22.1, not the holotype                                                                                                                                                                       |
| c     | acherontiscus-caledoniae         | PASS                    | minor: "'lepospondyl' polyphyly" is on p. 1                                                                                                                                                                                        |
| c     | whatcheeria-deltae               | DROP                    | not ready (no limbs or age in the readable source)                                                                                                                                                                                 |
| c     | lethiscus-stocki                 | DROP                    | not ready (no locality or age in the manuscript)                                                                                                                                                                                   |
| c     | hylonomus-lyelli                 | DROP                    | not ready; Pardo 2020 p. 9 → p. 8; Commons says Fig. 2H, but it is Fig. 3H; the specimen number is not in the paper                                                                                                                |
| c     | perittodus-apsconditus           | PASS                    | the stage is only "probably pentadactyl"                                                                                                                                                                                           |
| c     | koilops-herma                    | PASS                    | the cross-reference slip is confirmed (Fig. 3C is SPW 4034)                                                                                                                                                                        |
| c     | ossirarus additions (R2-3)       | PASS                    |                                                                                                                                                                                                                                    |
| c     | diploradus-austiumensis          | PASS                    |                                                                                                                                                                                                                                    |
| c     | aytonerpeton-microps             | FIX                     | use the exact 2024 placement wording (p. 348); the digit count is unknown                                                                                                                                                          |
| c     | Otoo / PeerJ / Clack 2016 blocks | PASS                    | trivial: "Aytonerepeton" (sic)                                                                                                                                                                                                     |
| d     | syntheses (56 claims)            | 47 PASS, 11 FIX, 0 DROP | see part D; the important ones: Elginerpeton's limbs are "not certain" at all (Ward 2006); Clack 2016 hedges dropped twice; story note 2 overstates its sources ("never more than five", "can be interpreted as digit homologues") |

**Finds (a–c):** 13 PASS, 15 FIX, 5 DROP. **Synthesis claims (d):** 47 PASS, 11 FIX, 0 DROP. Nothing fabricated was found: every quote checked was found in its paper.

## Limb stage not supported by its quotes

- **tungsenia-zhaotong**: no fin is preserved, so "lobe fin" is inferred from the tree (the notes already say this).
- **gogonasus-gogo**: no fin description was read.
- **tinirau-red-hill-nevada**, **rhizodus-wardie**: notes-a's own key says a lobe fin has "no wrist-like bones (ulnare, intermedium, distal radials)", but both have an ulnare and intermedium quoted. "Lobe fin" holds only under the notes-d (Coates 2002) key. **Use one key**, the notes-d one.
- **eusthenopteron-miguasha**: none of its quotes describes the endoskeleton. The stage rests on the notes-d key quote (Coates p. 393).
- **ujazd-lungfish-trackway**: should be "tracks only" (lungfish maker), not "lobe fin (trace)".
- **blue-beach-horton-bluff**: "five or fewer" is not shown by the bones; the only support is a mention of trackways in Smithson 2012.
- **crassigyrinus-scoticus**: "limbs reduced" rests on an aside in Pardo 2017; the source read is skull-only.
- **ossirarus-kierani**, **aytonerpeton-microps**: limbs, but no digit count, and no key value fits. The key needs "limb, digits unknown".
- **perittodus-apsconditus / willies-hole**: only "probably pentadactyl". Say "probable" on the card.
- **Elginerpeton / Obruchevichthys** (notes-d key note): Ward 2006 says it is "not certain" they had limbs at all, so give them no "many digits" stage.
- **qikiqtania-nunavut** is listed here only to clear it: the stage _is_ supported (see part A).

---

## Part A — notes-a-fishes.md

Method: every quote searched in `pdftotext` output (layout and reading-order) of the PDF in the folder; Shubin et al. 2014 re-fetched as PMC HTML (the `.pmc.html` named in the notes is **not in the folder**); printed page numbers read from each page's running header/footer. All 10 DOIs (plus the 9 "not readable" DOIs) match Crossref for authors, year, title, journal, volume and pages. PBDB collection coordinates re-fetched from the PBDB API: all seven match what the notes say.

| find id                 | status | reason                                                                                                                   |
| ----------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------ |
| tungsenia-zhaotong      | PASS   | all quotes verbatim, pages right; limb stage is inferred (notes say so)                                                  |
| eusthenopteron-miguasha | FIX    | Cloutier 2020 SI page is p. 4 not p. 3; "best" picture is a cast                                                         |
| tinirau-red-hill-nevada | FIX    | SI page p. 4; stage "lobe fin" contradicts the file's own key (ulnare + intermedium + distal radials quoted)             |
| gogonasus-gogo          | DROP   | quotes fine, but no fin description read: limb stage unsupported (agree with notes)                                      |
| panderichthys-lode      | FIX    | PBDB coordinates are ~68 km north of Lode; picture is a "Reconstitution"; SI page p. 4                                   |
| elpistostege-miguasha   | DROP   | main paper unread (agree with notes); supporting quotes check out                                                        |
| tiktaalik-nunavut       | FIX    | minor: SI page p. 4; Shubin 2014 page numbers still missing; Commons photos are casts                                    |
| qikiqtania-nunavut      | FIX    | the paper does treat the ulnare as present (Fig. 3a/b, Discussion), so drop the "ulnare inferred" doubt; stage supported |
| rhizodus-wardie         | FIX    | minor: pectoral quote is about other specimens, not MCZ 11916; same key conflict as Tinirau                              |

### Across the file

- **FIX — Cloutier et al. 2020 SI page.** Every "Cloutier et al. 2020 SI p. 3" (finds 2, 3, 4, 5, 6, 7) should be **SI p. 4** (printed "P a g e 4 | 48", PDF p. 5). Page 3 has only the table heading. All the age ranges quoted are right: Eusthenopteron "middle Frasnian … 379.2-375.7", Tinirau "late Givetian … 384.4-382.7", Gogonasus "early Frasnian … 382.7-379.2", Panderichthys "late Givetian-early Frasnian … 384.4-379.2", Elpistostege "middle Frasnian … 379.2-375.7", Tiktaalik "early Frasnian-middle Frasnian … 382.7-375.7". The SI says these come from the 2018 ICS chart, with each stage split into three equal parts.
- **FIX — limb-stage key conflict.** The file defines **lobe fin** as having "no wrist-like bones" and **fin with a wrist** as having "wrist-like bones (ulnare, intermedium, distal radials)". But its own quotes give Tinirau "an ulnare and intermedium … two additional distal radials" (Swartz p. 6), and give Rhizodus "an ulnare and intermedium" (Jeffery p. 12008), and both are still called lobe fins. Under that key they would be "fin with a wrist". The notes-d key (Coates et al. 2002, a segmented central axis; "fin with a wrist" = Panderichthys-style three distinct segments plus distal radials) does support "lobe fin" for them. **Use the notes-d definitions, and delete the notes-a ones**, so the cards don't contradict each other.

### 1. tungsenia-zhaotong — PASS

- Locality quotes (p. 2): PASS. The "Type locality" quote: PASS.
- Age (p. 2, abstract p. 1): PASS. "B409", "B399" and "B10" are the mis-encoded "~", as the notes say.
- "a new finned stem-tetrapod" (p. 2): PASS. The notes are right that this is inferred from the tree, not from fin bones.
- Holotype and referred material (p. 2): PASS, verbatim.
- "A small cosmine-covered stem-tetrapod" (p. 2): PASS. The Fig. 2 scale bar is "1 mm": PASS.
- The Kenichthys and "~10 million years older" quotes (p. 2): PASS. The brain quote (abstract, p. 1): PASS. The sentence goes on "…, much earlier than previously thought."
- Crossref: PASS. Licence "© 2012 Macmillan Publishers Limited. All rights reserved." is on every page: PASS.
- `File:Tungsenia.jpg`: CC BY-SA 4.0, a life restoration (category "Devonian Chordata life restorations"). It is correctly excluded.
- Fig. 2: the caption says b, c and d are "photo" and e, f and g are line drawings; panel a (dorsal) is not labelled either way. **Link "Fig. 2b–d (photos)"** rather than a–d.
- PBDB 196858 = 27.3986 N, 103.8019 E, "Qingmenodus-type area, Zhaotong": PASS.
- Limb stage: not preserved. "Lobe fin" is an inference, and the notes say so (see the limb-stage list).

### 2. eusthenopteron-miguasha — FIX

- Cloutier 2013 quotes: PASS. Printed pages run PDF page n = page 147+n. Locality p. 151, age p. 151, "thousands of specimens" p. 153, Cope p. 150, "nearly one hundred years" p. 154: all right. The "one hundred years" sentence is about _Eusthenopteron foordi_ (Fig. 8a): PASS.
- Stewart 2020 quotes (pp. 1612, 1613, 1616, 1618): PASS, all verbatim, with the pages right. "18.8 cm" is the "approximate total length of CMNH 10926". The 76.9 cm is an _estimate_, made by scaling the radius, and the notes say "estimated": PASS.
- Stewart 2022 p. 567, "spanning more than 40-fold variation in size": PASS.
- Swartz p. 8, "displace Eusthenopteron…": PASS.
- Cloutier 2020 SI: **FIX** the page from p. 3 to p. 4.
- Licences: Cloutier 2013, "All rights reserved © The Geological Association of Canada, 2013" (Érudit cover page): PASS. Stewart 2020 is CC BY-NC-ND 4.0 (p. 1612): PASS.
- Pictures: **FIX.**
  - `File:Eusthenopteron foordi Musée des Confluences 18102015 1.jpg` is CC0, and its description reads "**moulage** du specimen holotype … Moulage exposé au Musée des Confluences". That makes it a **cast**, and nothing independent says which specimen it copies. Don't call it the "best candidate" without labelling it as a cast.
  - The real specimen is `File:Eusthenopteron foordi (fossil lobe-finned fish).jpg`: CC BY-SA 4.0, "TMP 2000.042.0010 (original, not cast) … Escuminac Formation, Miguasha", at the Royal Tyrrell Museum. It is a real fossil from the right locality, but not one of the specimens quoted.
  - Cloutier 2013 Fig. 8a is CMNH 8158: PASS.
- PBDB 179176 = 48.1133 N, 66.4025 W: PASS.

### 3. tinirau-red-hill-nevada — FIX (minor)

- All Swartz quotes are verbatim, and the pages are right (PLoS pages = PDF pages): locality p. 2, "Red Hill I" p. 1, age p. 4, conodont p. 1, marine p. 1, pectoral limb p. 6, fibula p. 8, specimens p. 2, holotype p. 2, "Paired appendages" p. 6, phylogeny p. 6, "I avoid calling" p. 4, Zachełmie p. 7, lungfish gait p. 8, licence p. 1. PASS.
- The lungfish-gait quote is in context: Swartz goes on to recommend caution about the trackmaker, not certainty. PASS.
- Fig. 2 scale bar "10 cm": PASS.
- Cloutier 2020 SI: **FIX**, p. 3 → p. 4.
- Limb stage: see the key conflict above. Under the notes-d (Coates) key, "lobe fin" is defensible, and Swartz calls the limb "generally similar to the 'osteolepiform' condition".
- `File:Tinirau clackae.png`: CC BY 2.5, "Photograph **and interpretive drawing** of the holotype". It is Swartz Fig. 2, panels A and B. Use only the photographic panel A; panel B is a restoration drawing. Licence: the PDF says "Creative Commons Attribution License" with no version; Crossref says 4.0. PASS as CC BY.
- `File:Tinirau clackae NT.jpg` is a life restoration and is correctly excluded.
- PBDB 227659 = 40.10 N, 116.40 W, "UCMP V74084 Red Hill fish quarry", Eureka County: PASS. It is consistent with the Simpson Park Mountains.

### 4. gogonasus-gogo — DROP (limb stage unsupported)

- Hu et al. 2019 quotes: PASS, all verbatim. The thesis PDF pages 86–88 = journal pp. 535–537, as cited.
- "Fig. 1D … on display at Museum Victoria": PASS.
- Stewart 2020 p. 1612 (ray perforations): PASS. It says nothing about wrist or lobe structure.
- Crossref: PASS. The Elsevier "All rights reserved" notice is on the thesis copy: PASS.
- **The limb stage is not supported by anything that was read.** Agree with the notes: leave the find out, or show its stage as "not read".
- Pictures:
  - `File:Gogonasus andrewsae skull and girdle.png`: CC BY 4.0, from Trinajstic et al. 2022 Fig. 4, MV P221807, 275 × 144 px. PASS.
  - `File:Gogonasus andrewsae skull at Melbourne Museum.jpg`: CC BY-SA 4.0. The description gives **no specimen number**, so "probably NMV P221807" is unverified.
  - `File:Gogonasus NMNH.jpg` is USNM 618351, a different specimen: PASS.
- PBDB 225568 = 18.3 S, 126.5 E ("Paddys Valley", Early Frasnian): PASS against PBDB. As a location it is rough, roughly 50 km east of Gogo Station, which is fine for a globe pin.

### 5. panderichthys-lode — FIX

- Boisvert 2008 quotes: PASS, all verbatim (citation superscripts dropped). On the advance-online (AOP) pages: p. 1 has the specimen, the age, the fin endoskeleton, the scales, the excavator damage, the pelvis, the articulated right fin, the abstract and the fin orientation; p. 2 has "digit homologues" and "surprising … more limb-like"; p. 3 has "It is difficult to say…". The notes' AOP pages are right.
- **The AOP → print mapping (p. 1 = 636 …) cannot be confirmed** from this copy. No print copy was available, and Crossref only gives 636–638, three pages like the AOP. It is plausible, but cite as "Boisvert et al. 2008, _Nature_ 456:636–638" without page-level pins, or keep "AOP p. n".
- Context: "like Tiktaalik and other fish members…" is preceded by "Our new data show that Panderichthys is not an anomaly:". Context PASS.
- Daeschler 2006 p. 757 quotes: PASS. Extra support for the Givetian–Frasnian reading, p. 762: "the late Givetian to early Frasnian deposits at the Lode quarry in Latvia that produce Panderichthys".
- Cloutier 2020 SI: **FIX**, p. 3 → p. 4.
- **Coordinates — FIX.**
  - PBDB 225777 ("MDF Gauja", aka "Lode") gives 58.0086 N, 25.3803 E, and says the "Coordinates based on Lode Quarry". But that point is **~68 km north of Lode**, near the Estonian border.
  - The Lode quarry ("Lodes bruņuzivju iegula", a protected natural monument near Liepa) is at about **57.39 N, 25.40 E**. That is the geotag of `File:Lodes bruņuzivju iegula, protected Latvian geological and geomorphological natural monument.jpg`, and it fits Lode/Liepa near Cēsis.
  - Use **57.39 N, 25.40 E** and say where the figure comes from.
- Pictures:
  - `File:Panderichthys skull.JPG`: CC BY-SA 4.0. The photo, viewed here, shows the museum label "Panderichtys – M… / **Reconstitutio[n]…**". So it is a reconstruction or replica, not a fossil, and no specimen is given. **Do not use it.**
  - The Lode site photo is CC BY-SA 4.0 and shows the site, not a specimen: PASS.
- The fin is "oriented anteroposteriorly in line with the body axis" (p. 1): PASS.

### 6. elpistostege-miguasha — DROP (agree with the notes)

- The supporting quotes from papers that were read: Cloutier 2013 pp. 153 and 154, and Daeschler p. 757. PASS.
- The age conflict ("early Frasnian", Daeschler p. 757, against "middle Frasnian", Cloutier p. 151) is real: PASS.
- SI: **FIX**, p. 3 → p. 4.
- The _Nature_ abstract quote could not be checked here (Crossref holds no abstract for this DOI). Don't use it until the paper is read.
- `File:Elpistostege watsoni.jpg`: CC BY-SA 4.0. Viewed here: a long articulated specimen in a case at Miguasha. Its number is not stated, so it is unverified as MHNM 06-2067.
- `File:Elpistostege watsoni1.JPG`: public domain. Its description says "probably is a copy" (a cast) of MHNM 538. It is a cast; don't use it.

### 7. tiktaalik-nunavut — FIX (minor)

- Daeschler 2006: all quotes verbatim. Pages are PDF page n = 756+n: locality and holotype p. 759, age p. 759, palynomorph p. 758, "500 m" p. 758, meandering streams p. 758, non-marine p. 762, Fig. 2 labels p. 758, wrist joint (abstract) p. 757, "Among the features…" p. 760, lower jaws p. 761, "subaerial" p. 762, extrascapular p. 761, Fig. 7 caption p. 761. PASS.
- The abstract wording is "a mobile neck, a functional wrist joint, and other features that presage tetrapod conditions": in context, PASS.
- Coordinates: N77°09.898′ W86°16.151′ = **77.1650 N, 86.2692 W**: PASS. Shubin's figures differ by about 6 m: PASS.
- Shubin 2014: all quotes verbatim in the PMC text, and the sections are right (Abstract; the unheaded introduction; Results; Discussion; Materials and Methods). **The page numbers are still missing.** This pass could not get the PNAS PDF either: the fetch was blocked in this session. Cite by section, or get pp. 893–899 from the PDF.
  - The `shubin-2014-pnas-tiktaalik-pelvis.pmc.html` listed in the notes is **not in the folder**.
  - Licence line "Freely available online through the PNAS open access option.": PASS. There is no CC licence.
- Stewart 2020 p. 1612 (20 individuals, 1.25–2.75 m) and p. 1614 (fin rays): PASS. Stewart 2022 p. 567 (polytomy) and p. 563 ("533 m"): PASS.
- SI: **FIX**, p. 3 → p. 4.
- Pictures:
  - `File:Tiktaalik Chicago.JPG`: CC BY-SA 3.0, "Tiktaalik in the Field Museum, Chicago", in the Commons category "Tiktaalik skeletal mounts". Viewed here: a skull, shoulder, pectoral fin and scaled trunk whose outline matches Daeschler Fig. 2 (NUFV 108). It is almost certainly a **cast**, and the file does not name the specimen. If used, label it "cast (probably of holotype NUFV 108)".
  - `File:Tiktaalik limb2.jpg` and `File:Tiktaalik skull front.jpg` are, by their own descriptions, casts, 450 px.
  - `File:Ellesmere TiktaalikSite L7 2000-06-16.jpg` is public domain (a NASA Landsat image of the field site). It can be used as the site image.
- PBDB 238424 = 77.1747 N, 86.2708 W: PASS against PBDB. The paper's figures are better, as the notes say.

### 8. qikiqtania-nunavut — FIX

- All Stewart 2022 quotes are verbatim. Pages are PDF page n = 562+n, and all are right: locality p. 564, setting p. 564, "older than T. roseae" p. 563, "453 m" p. 563, Fig. 1 "80 m below" p. 564, fin p. 566, ulna p. 566, "30 lepidotrichia" p. 566, material p. 564, the "only specimen" p. 563, 75 cm p. 567, abstract p. 563, "less suited" p. 567, GSM 104536 p. 567, distribution p. 567, CC BY 4.0 p. 568, Extended Data Fig. 2 on PDF p. 9.
- Coordinates: 77°10.235′ N, 86°11.279′ W = **77.1706 N, 86.1880 W**: PASS.
  - Note: the two sites' coordinates are **~2.1 km apart**, while the text says "1.5 km from NV2K17" (p. 563). That inconsistency is in the paper itself. Don't show the 1.5 km figure as precise.
- **Limb stage — FIX the doubt in the notes.** The notes say the paper "names an intermedium but not a preserved ulnare; the ulnare is inferred". But the paper treats an ulnare as present in the scanned fin:
  - "Dotted lines indicate the boundary between ulna and ulnare." (Fig. 3a,b caption, p. 565; panels a and b are "Volume renderings of µCT scans of the fin", not the reconstruction).
  - "The pectoral fin, lacking a postaxial process on the ulnare and showing accentuated hemitrichial asymmetry, is clearly elpistostegalian" (Discussion, p. 567).
  - "Fin with wrist-like bones" is supported. Only the ulna–ulnare boundary is uncertain (it is drawn dotted). Open question 4 can be closed.
- Pictures:
  - `File:Qikiqtania fossil material.webp`: CC BY 4.0. Its description is the Extended Data Fig. 2 caption ("(a–f) Elements associated with the feeding apparatus…"), i.e. photographs of NUFV 137: PASS.
  - `File:Qikiqtania fins.webp`: CC BY 4.0, Extended Data Fig. 3 (fin blocks): PASS.

### 9. rhizodus-wardie — FIX (minor)

- All Jeffery quotes are verbatim. Pages are PDF page n = 12004+n: locality p. 12005, Fig. 1 caption on p. 12006 (coordinates "55.98N, 3.21W"), age p. 12005, pectoral p. 12008, abstract p. 12005, lepidotrichia p. 12008, nodule p. 12005, size p. 12005, conclusions p. 12009, licence CC BY-NC-ND 4.0 p. 12005. PASS.
- **FIX — context.** The pectoral quote ("general tetrapod pattern … ulnare and intermedium") describes the pectoral fin "known from several specimens (24, 25)". It is **not** MCZ 11916, which is the pelvic specimen. Say so on the card.
- The limb-stage key conflict applies (see "Across the file").
- Pictures: Fig. 2A is a photograph of the MCZ 11916 pelvic region: PASS.
  - `File:Rhizodus (34941308434).jpg`: CC BY 2.0, Oxford. Its category is "Rhizodontida teeth", so it shows a different specimen: PASS.
  - `File:FOS752.jpg`: CC BY-SA 4.0, "cf. Rhizodus sp." from Neuchâtel: PASS.
  - `File:Rhizodus hibberti.JPG`: CC BY-SA 3.0, a tooth: PASS.
- PBDB 230473 = 55.98 N, 3.21 W: PASS. It is Wardie, on the north side of Edinburgh.

### Disputes section (notes-a)

1. Daeschler Fig. 7 (p. 761) and Stewart 2022 p. 567: PASS. The Cloutier 2020 "potentially the sister taxon of all other tetrapods" is abstract-only and not verified: **don't show it** until the paper is read.
2. Boisvert pp. 637–638: PASS for the content. The print pages are unverified; the AOP pages are 2–3.
3. All quotes: PASS.
4. PASS.
5. Hu et al. 2019 p. 536: PASS.
6. PASS.
7. PASS. Panderichthys: "late Middle Devonian period (385 million years ago…)" (Boisvert AOP p. 1).
8. PASS.

### Not-readable table

All nine DOIs resolve on Crossref with the titles, authors and pages given. Holland's Crossref date is 2012-09-29 (online); the issue is 2013. Trinajstic et al. is dated 2021-11-23 online, 2022 issue.

### Limb stage not supported by its quotes (part A)

- **tungsenia-zhaotong**: no fin is preserved, so "lobe fin" is an inference from its place on the tree. The notes already say this.
- **gogonasus-gogo**: no fin description was read.
- **tinirau-red-hill-nevada** and **rhizodus-wardie**: "lobe fin" is contradicted by notes-a's own definition (an ulnare and intermedium are quoted). It is supported only under the notes-d (Coates et al. 2002) key. Settle on one key.
- **eusthenopteron-miguasha**: none of the quotes describes the endoskeleton (they cover rays and use). "Lobe fin" rests on general knowledge plus the notes-d key quote (Coates p. 393, "4" segments). That quote is in notes-d, not this find.
- **qikiqtania-nunavut**: the stage _is_ supported (see the FIX). Remove the doubt.

---

## (b) Devonian tetrapods and trackways — second pass on notes-b-devonian.md

Method: each quote was matched against fresh `pdftotext` output of the PDF in `papers/tetrapods/` (ignoring case, punctuation,
line breaks and reference superscripts) and its page found. Each page label was checked against the PDF's own folios.
Checked as follows:

- page labels: Ahlberg 2018 PDF p.1 = p.115; Coates 2002 PDF p.6 = p.395; Ventastega PDF p.1 = p.1199; Strong 2025 PDF
  p.N = printed p.N−1, because PDF p.1 is a cover page; Sanchez and Beznosov PDF pages = manuscript "Page N"; PLOS, Sci.
  Rep., Sci. Adv. and RSOS PDF pages = printed pages
- DOIs: every one against Crossref, 2026-12-13
- Commons files: one batched API call
- coordinates: PBDB data1.2 and OSM Nominatim

| find id                       | status      | one-line reason                                                                                                                                        |
| ----------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `acanthostega-stensio-bjerg`  | FIX         | PBDB coordinates are ~80 km from Stensiö Bjerg. The feeding "both ways" leaves out Porro's own result. The Commons TIF has panels A–K, not A–I         |
| `ichthyostega-east-greenland` | FIX         | "Famennian" is on p.115, not p.116. The p.125 quote is about other trackmakers, not Ichthyostega. Coordinates are for other hills, not Sederholm Bjerg |
| `brittagnathus-stensio-bjerg` | FIX         | Coordinates: same PBDB 208696 error (73.95 N, 21.30 W is not on Gauss Halvø). All quotes pass                                                          |
| `parmastega-sosnogorsk`       | PASS        | All quotes verbatim, pages = manuscript pages; figshare record confirms CC BY 4.0                                                                      |
| `ventastega-pavari`           | PASS        | All quotes verbatim, pages right; coordinates plausible                                                                                                |
| `strud-ichthyostegid`         | PASS        | All quotes verbatim; coordinates match Strud (Gesves)                                                                                                  |
| `becco-whatcheeriid`          | PASS        | Quotes verbatim. Coordinates can be added: Becco, Theux ≈ 50.50 N, 5.79 E                                                                              |
| `zachelmie-trackways`         | FIX         | `File:Zachełmie quarry.jpg` has **no geotag**; `File:47A Baba Jaga.jpg` does not exist. Coordinates suggested below                                    |
| `ujazd-lungfish-trackway`     | FIX         | Limb stage should be "tracks only". The locality quote cuts words without marking them                                                                 |
| (header / synthesis sections) | FIX (minor) | "Two finds (Parmastega, Ventastega, plus …)" names four finds. Synthesis quotes all PASS                                                               |

Sources: all 15 DOIs used in the finds and the synthesis match Crossref: authors, year, title, journal, volume and pages
(Sanchez 2016, Porro 2015, Strong 2025, Coates 2002, Ahlberg & Clack 2020, Beznosov 2019, Ahlberg 2008, Olive 2016,
Qvarnström 2018, Szrek 2025, Ahlberg 2018, Molnar 2021, Falkingham & Horner 2016, Guo 2023, George & Blieck 2011).

The 20 DOIs in "Not readable" also match Crossref. The one exception is Daeschler 2000 (10.1017/S0022336000031504), which
Crossref doesn't have, as the notes already say.

---

### 1. `acanthostega-stensio-bjerg`

- Locality quote (Sanchez p.2): PASS.
- **Coordinates: FIX.** PBDB col:208696 "southeast side of Stensiö Bjerg" gives 73.95 N, 21.30 W. That point is ~80 km NE of
  Gauss Halvø, and Ahlberg & Clack 2020 p.4 put the site on the Gauss Peninsula. OSM has Stensiø Bjerg at **73.44 N,
  23.16 W** (Gauss Halvø centre 73.49 N, 22.69 W). Use ~73.44 N, 23.16 W and drop the PBDB 208696 figure. Wimans Bjerg
  col:176216 (73.50 N, 23.17 W) is correctly placed.
- Age: PASS. Sanchez p.2 "Upper Devonian, Famennian"; Porro p.1 "Late Devonian (Famennian)"; Guo 2023 Table 1 (PDF p.4) gives
  "363 / Acanthostega gunnari, Ichthyostega sp. indet / Gauss Halvø, Greenland".
  - Caution on Guo as a source of Ma: the same table puts Elpistostege at 380 Ma in the Givetian row.
- Limb stage (limb with many digits): PASS. Ahlberg 2018 p.116 "eight-digit feet" and Coates et al. 2002 p.395
  "octodactylous limbs" are verbatim and support it.
- What it keeps:
  - Sanchez p.2 "This locality … at least 20 animals represented": PASS (superscript ref. 11 dropped).
  - **Humeri quote: FIX (small).** The specimen list is paraphrased inside quote marks. The paper reads "(MGUH and NHMD –
    Natural History Museum of Denmark – MGUH 29019, MGUH 29020, NHMD 74756, UMZC – University Museum of Zoology Cambridge
    – T.1295)" … "These are all the humeri of Acanthostega known so far." (Sanchez p.2). Either quote it in full or move the
    list outside the quote marks.
  - Porro p.2 'Boris' quotes: PASS.
- Size: PASS. Sanchez p.4 "12 cm long skull"; Porro p.9 "111 mm".
- Argued points:
  - Sanchez p.1, p.3 and p.4 juvenile quotes: PASS. The p.4 quote cuts "; this also agrees with … gill skeleton … 1,29," at
    "...". That is acceptable and doesn't change the meaning.
  - **Feeding: FIX (cherry-pick).** "predicted terrestrial-style biting" (Porro p.24) is Porro's summary of Markey &
    Marshall [4], not Porro's own finding. Porro's own result points the other way. Add it:

    > "These findings are consistent with strain patterns in the skull roof of Acanthostega predicted by Markey and
    > Marshall [4] and, in fact, do not match those generated by terrestrial-style biting." (Porro et al. 2015, p.28)

    Also attribute the first half properly: "Markey and Marshall [4] predicted terrestrial-style biting (vs. aquatic suction
    feeding) in Acanthostega" (p.24). The lower-jaw quote (p.24) is PASS.

  - Ahlberg 2018 p.115 (reversals) and p.124 (olecranon): PASS. The p.124 context confirms "Acanthostega was described by
    Coates (1996) as having a primitive elbow without an olecranon process".
  - Molnar 2021 p.5 and p.4: PASS. Context: the p.4 sentence is about shoulder long-axis range of motion (70° vs 90° in
    Iguana).
- Sources:
  - Sanchez: the author manuscript prints the Nature "Users may view, print, copy…" terms, not CC. PASS.
  - **Porro: FIX (small).** The PDF prints only "Creative Commons Attribution License" with no version, so drop "(printed
    p.1)" after "4.0". Crossref's licence field gives CC BY 4.0.
- Pictures:
  - **`File:Acanthostega gunnari (Journal.pone.0118882.g001).TIF`: FIX.** It is CC BY 4.0 and Porro Fig. 1, but its
    description covers **all panels A–K**, including J (the slab with MGUH 29019 'Boris' and MGUH-VP-8161 'Uncle Fred') and
    K (close-up of MGUH 29019). It is not "A–I only", so it already holds the 1K / 1C crops the notes want.
  - `File:Acanthostega gunnari holotype.jpg`: PASS. CC BY-SA 3.0, "NHMD 74758 (aka MGUH VP 6033 …)", a different specimen
    as stated.
  - `Acanthostega MLCS.JPG` (public domain, pencil drawing), `Acanthostega gunnari.jpg` (CC BY-SA 2.0, no specimen data) and
    `Acanthostega skull 845.jpg` (CC BY-SA 4.0, "Museum Mensch und Natur, München", no specimen data): PASS as "not usable".

### 2. `ichthyostega-east-greenland`

- Locality quotes: PASS. Ahlberg 2018 p.129 "Aina Dal … both appear for the first time" and "1174 horizon on Sederholms
  Bjerg" (within the Britta Dal Fm); Ahlberg & Clack 2020 p.7.
- **Coordinates: FIX.** The quoted mass-death deposit is on **Sederholm Bjerg**: OSM 73.52 N, 23.30 W. The notes give PBDB
  Wimans Bjerg and Celsius Berg instead. Use ~73.52 N, 23.30 W for the 1174 horizon, or say the coordinates are for "Gauss
  Halvø, East Greenland" in general.
- Age:
  - Strong p.2 "Late Devonian, ∼360–365 Ma": PASS (PDF p.3 = printed p.2).
  - **"Famennian (Ahlberg 2018, p.116)": FIX → p.115.** The text there is "the description of the genus Ichthyostega from
    Famennian deposits in East Greenland (Säve-Söderbergh 1932)" (p.115). Alternatively, p.129: "the Famennian
    tetrapod-bearing strata of East Greenland".
  - Guo Table 1 (366 / 363): PASS.
- Limb stage (many digits): PASS. Coates 2002 p.395, seven toes, is verbatim, and "In" is at the line start. The cut before
  "the manus is unknown" drops "The humerus resembles … near equal length, but". Fine. Strong p.16 is PASS (ref. 33
  dropped).
- What it keeps: PASS. Strong p.15 key resources table (ref. numbers dropped) and Ahlberg 2018 p.129.
- Size: PASS. Strong p.3 mass, Guo p.1 length.
- Argued points:
  - Strong p.9 (Pierce summary), p.1 (both quotes) and Ahlberg 2018 p.116 ("clearly more terrestrially adapted"): PASS.
  - **"The simplest explanation … Ichthyostega" (Ahlberg 2018 p.125): FIX (context).** The sentence is about Devonian
    trackmakers (Genoa River and so on) having more rotation **than** Ichthyostega. It does not say Ichthyostega was more
    capable. Ahlberg also accepts the general constraint. Replace it, or put next to it:
    > "Pierce et al.'s (2013) general conclusion that the limbs of Devonian tetrapods had tightly constrained movement arcs
    > … is clearly supported by the morphological data. The question is whether Ichthyostega was really quite as tightly
    > constrained as they argue, and whether this also applies to other early tetrapods." (Ahlberg 2018, p.125)
  - The sacrum quote (p.126): PASS. The ellipsis cuts "what would drive the initial selection pressure away from fins
    … and likewise fail to explain", which is acceptable.
- Sources: Strong CC BY-NC-ND 4.0 (printed PDF p.2) and Coates "© BLACKWELL PUBLISHING": PASS. The caveat that Strong is a
  modelling paper stands.
- Pictures: PASS.
  - `Ichthyostega skull in Copenhagen.jpg`: CC BY-SA 3.0, "specimen A.199".
  - `Ichthyostega skull.jpg`: "skull reconstruction".
  - `Ichthyostega sp. - MUSE.jpg`: "life restorations".
  - `Ichthyostega caudal skeleton.jpg`: CC BY-SA 4.0, no data.
  - The Göteborg cast and the Munich photos were not named exactly, so not checked.

### 3. `brittagnathus-stensio-bjerg`

- All quotes are verbatim with correct pages: p.4 locality, holotype NHMD 116368, "late Famennian"; p.2 horizon; p.1
  phylogeny and 44.8 mm; p.9 25 cm, "at least partly aquatic", Romer's Gap. PASS.
- **Coordinates: FIX.** Same as Acanthostega: the quoted locality is "at 800 m on the southeast side of Stensiö Bjerg", on
  the Gauss Peninsula. PBDB 208696 (73.95 N, 21.30 W) is not there. Use ~73.44 N, 23.16 W.
- Limb stage "limbs not preserved": PASS (jaw only, p.4).
- Licence CC BY 4.0 (printed p.1): PASS.
- Picture `File:Holotype of Brittagnathus minutus.png`: PASS. CC BY 4.0, "(NHMD 116368) … cropped from Figure 1"; the
  find's own specimen (750×500 px).

### 4. `parmastega-sosnogorsk` — PASS

- Every quote is verbatim once reference superscripts are ignored. The pages are right: manuscript pp.2, 3, 4, 6, 7 and 9
  (PDF page = manuscript page). Holotype IG KSC 705/1; 106 specimens; minimum 11 individuals; ~130 cm.
- Limb stage "limbs not preserved (girdle implies limbs)": PASS. p.6 "Limbs, pelvis, vertebrae and ribs are not
  preserved"; p.7 girdle inference.
- Coordinates: PBDB col:205829 at 63.60 N, 53.95 E is right by Sosnogorsk (63.59 N, 53.90 E). PASS.
- Licence: the PDF prints none. The figshare API for 24379393 returns "CC BY 4.0". PASS.
  - The file is named "preprint copy.pdf"; the notes call it both "preprint" and "manuscript". Pick one word.
- Picture `File:Parmastega.png`: CC BY-SA 4.0, "Artist's reconstruction". Not usable, as stated. PASS.
- Fig. 1a–c caption (manuscript p.18): "IG KSC 705/1, holotype … in ventral (a), dorsal (b) and lateral (c) views". PASS.

### 5. `ventastega-pavari` — PASS

- All quotes are verbatim on pp.1199 and 1203.
- Licence: "©2008 Macmillan Publishers Limited. All rights reserved" is printed. PASS.
- Fig. 1 (p.1200), LDM G 81/775: panels a–d show the skull roof, cheek and braincase, and e is a lower jaw (LDM G 81/777).
- Fig. 3a has a 10 cm scale bar (p.1201).
- Limb stage, inferred from the girdle, matches p.1203: PASS.
- Coordinates: PBDB col:176220 "Pavari, Ciecere river", 56.70 N, 22.13 E, lies on the lower Ciecere near Skrunda. Plausible.
  Note: OSM's "Pavāri" hits are other villages of that name.
- Commons `Ventastega BW.jpg`: CC BY 3.0, Nobu Tamura reconstruction. Not usable, as stated.

### 6. `strud-ichthyostegid` — PASS

- All quotes are verbatim on HAL PDF pp.4, 5, 6, 8, 17 and 29; "IRSNB A.004" is the paper's own spelling.
- The "two taxa or one is left open" summary is right: "We could thus consider either that there are two tetrapod taxa at
  the Strud locality … or that all these tetrapod remains from Strud are elements of a single new taxon" (HAL p.17).
- Coordinates: PBDB col:131916 at 50.45 N, 5.06 E matches Strud, Gesves (OSM 50.447 N, 5.057 E).
- Licence: the HAL cover has no CC; the Wiley licence field is VOR terms. PASS.

### 7. `becco-whatcheeriid` — PASS

- Quotes verbatim (HAL pp.5, 6, 17, 18).
- Suggested coordinates: Becco, Theux, Liège: OSM **50.50 N, 5.79 E**.

### 8. `zachelmie-trackways`

- All quotes are verbatim with correct pages:
  - Qvarnström pp.1, 2, 5, 7, 8. Fig. 1 caption p.2: "(a) Trackway specimen (Muz. PGI 1728.II.7 …" and "(b) Large manus or
    pes imprint with digit impressions (Muz. PGI 1728.II.1)".
  - Ahlberg 2018 pp.122–126.
  - Guo p.5 and Szrek p.9 (superscripts dropped).
  - Falkingham pp.6, 8.
- Context checks:
  - Falkingham p.8 "could be conflated" is a general statement in the Conclusions, not about Zachełmie. It is framed fairly.
  - Szrek p.9 explicitly refers to Zachełmie. PASS.
- Possible discrepancy to flag (optional): Ahlberg 2018 p.124 says the footprints show "no separate phalangeal pads".
  Qvarnström 2018 p.8 says "The tracks were made by paired appendages with digits and discrete sole pads". These are not
  strictly contradictory (sole pads vs phalangeal pads), but don't paraphrase either one as "no pads".
- Limb stage "tracks only": PASS.
- **Coordinates: FIX.**
  - `File:Zachełmie quarry.jpg` has **no geotag** in its Commons metadata, and neither does `Zachełmie quarry 1.jpg`. The
    suggested source doesn't work.
  - Use the village, Zachełmie, gmina Zagnańsk (OSM **50.97 N, 20.70 E**); the quarry is next to it. Label it "approximate"
    until Niedźwiedzki 2010 or Narkiewicz 2015 can be read.
- Pictures:
  - `Zachełmie quarry.jpg`: CC BY-SA 3.0, "Angular unconformity between Middle Devonian dolomites and Lower Triassic red
    sandstones", by Robert Niedźwiedzki. PASS as a site photo.
  - `Zachełmie quarry 1.jpg`: CC BY-SA 3.0. PASS.
  - `Muz PGI 1728-II-16 animated v20150114.svg`: CC0 animation. PASS.
  - `Zachelmie tracks vs selected Devonian fossils.svg`: CC BY-SA 3.0, diagram. PASS.
  - `Zachelmie 16b.jpg`: CC BY-SA 3.0, geotag 50.82 N, 15.66 E (Lower Silesia), unrelated. PASS.
  - **`47A Baba Jaga.jpg`: FIX.** No such file on Commons ("missing"). Delete the mention.
- Licence: Qvarnström CC BY 4.0, printed PDF p.10: PASS. Ahlberg 2018 Fig. 4: "Zachełmie photos by Grzegorz Niedzwiedzki,
  reproduced with permission" (p.122). PASS, correctly excluded.

### 9. `ujazd-lungfish-trackway` (optional)

- Age, the limb quote, the licence (CC BY-NC-ND 4.0, printed PDF p.11) and the source: PASS.
- **Locality quote: FIX.** It drops a superscript and two figure references without marking the cuts. Exact text (p.1):

  > "exposed in small, abandoned sandstone quarries4 in the villages of Ujazd (50°42′34.1″N; 21°19′26.1″E; Fig. 1A) and
  > Kopiec (50°42'29.106"N, 21°20'42.514"E, Figs. 1A and 2A)"

  Quote it with "[…]" marks or without the figure references. The coordinates are plausible for the Holy Cross Mountains.

- **Limb stage: FIX.** "lobe fin (trace)" doesn't fit the key. This is a trackway, so the stage should be **tracks only**,
  with the maker given as a dipnoan (lungfish) per the paper. A lungfish fin is not on the tetrapod-line lobe-fin series the
  stage colours imply.

### Header and synthesis sections

- Line 12: "Two finds (Parmastega, Ventastega, plus jaw-only Brittagnathus and the Belgian jaws)" names four or five finds.
  Reword it as "Five finds have no limb bones: …".
- Synthesis quotes: PASS. Ahlberg 2018 p.122 (track-site list); Molnar p.1; Falkingham p.6 "undeniable similarity" (about
  Valentia, Fig. 7A); Guo p.2 Sinostega coordinates; Guo p.1.
- The licences stated (Ahlberg 2018, Molnar, Falkingham, Guo: CC BY 4.0) match the PDFs and Crossref.
- Valentia paragraph: Ahlberg 2018 p.117 and p.126 (both quotes) and Guo p.5 (with ellipsis) PASS. Commons
  `Valentia Island tetrapod trackways.jpg` is CC BY-SA 4.0, geotag 51.93 N, 10.34 W (Valentia Island). `Footprint-1200187,
Valentia Island, Co. Kerry, Ireland.jpg` is CC0. Both as stated.
- Open question 3: Ahlberg 2008 p.1203 "the recent redating of Metaxygnathus as late Frasnian" is verbatim. PASS.
- Not-readable row, Tulerpeton: "The hexadactylous forelimb" and "despite the six-digit pattern" are verbatim in Coates 2002
  p.395. PASS.

### Limb stage not supported by its quotes

- `ujazd-lungfish-trackway`: "lobe fin (trace)". It is a fish trackway, so the stage should be **tracks only** with the maker
  given as a lungfish.
- All other finds' stages are supported:
  - Acanthostega and Ichthyostega: many digits.
  - Brittagnathus, Parmastega, Ventastega, Strud and Becco: limbs not preserved. Parmastega and Ventastega have girdle
    inferences quoted.
  - Zachełmie: tracks only.

---

## Area (c), notes-c-carboniferous.md: second-pass check

How I checked:

- I token-matched every quoted string in the notes against text I extracted myself from the PDFs. Line numbers were stripped, and words split across lines were rejoined.
- Smithson et al. 2012 and Ward et al. 2006 were checked against the PMC HTML, which I fetched with curl and split by section heading. The PMC and Europe PMC PDFs both returned a bot check, so **PNAS page numbers are still unverified**, as the notes already say.
- DOIs were checked against Crossref. Commons files were checked through the API.
- PBDB collections were re-fetched from the PBDB API.
- I converted the grid references again with my own OSGB36→WGS84 script.

Result: every quote outside the items below was found verbatim, on the page the notes give (or in the PMC section they give).

| find id                                       | status               | one-line reason                                                                                                                                                 |
| --------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| blue-beach-horton-bluff                       | FIX                  | quotes PASS; the stage "limb with five or fewer" rests only on a passing mention of trackways (their papers are unread); the PDF prints "CC BY" with no version |
| burnmouth-five-toed-foot                      | PASS                 | all quotes verbatim in the PMC sections named; PNAS pages still unverified                                                                                      |
| willies-hole-tetrapods                        | FIX                  | quotes PASS; taxon A is Perittodus (confirmed), so merge it; "Scorpions" is lower case in the paper                                                             |
| ossirarus-kierani                             | FIX                  | "Ossirarus forms the sister taxon of Ossinodus" holds only in the equal-weights and re-weighted analyses (pp. 347–348)                                          |
| crassigyrinus-scoticus                        | FIX                  | the "relic taxon" quote leaves out its "If these specimens do belong to Crassigyrinus" hedge; the limb stage is secondary only                                  |
| termonerpeton-makrydactylus                   | PASS                 | all quotes and pages verified; one note on the second Commons file                                                                                              |
| acherontiscus-caledoniae                      | PASS                 | minor: the exact words "'lepospondyl' polyphyly" are on p. 1 (abstract), not p. 8                                                                               |
| whatcheeria-deltae                            | DROP (as a find)     | agree NOT READY: no limbs and no Ma age in the readable source; the quotes themselves PASS                                                                      |
| lethiscus-stocki                              | DROP (as a find)     | agree NOT READY: no locality or age in the manuscript; the quotes PASS                                                                                          |
| hylonomus-lyelli                              | DROP (as a find)     | agree NOT READY; two Pardo 2020 page cites are wrong (p. 9 → p. 8); the Commons description cites the wrong figure; the specimen number is not in the paper     |
| perittodus-apsconditus (R2-1)                 | PASS                 | all MS quotes on the stated pages; the stage is only "probable" (flagged in the notes)                                                                          |
| koilops-herma (R2-2)                          | PASS                 | quotes verified; the cross-reference slip is confirmed (PNAS Fig. 2C is the Crassigyrinus-like jaw; Fig. 3C is SPW 4034)                                        |
| ossirarus additions (R2-3)                    | PASS                 | MS pp. 6–7 and 12 verified                                                                                                                                      |
| diploradus-austiumensis (R2-4)                | PASS                 | verified; "two analyses" = equal-weights and re-weighted (Smithson 2024, p. 348)                                                                                |
| aytonerpeton-microps (R2-5)                   | FIX                  | the 2024 placement wording is loose; the digit count is unknown                                                                                                 |
| Otoo 2019 / PeerJ 2019 / Clack 2016 arguments | PASS (1 trivial FIX) | the Otoo heading is spelled "cf. Aytonerepeton microps" in the paper                                                                                            |
| Disputes A–D                                  | PASS (2 FIX)         | Ward 2006 and Smithson 2012 have no "Introduction" heading; Reisz & Modesto 2025 body quotes unverifiable                                                       |
| Coordinates                                   | PASS (1 flag)        | all PBDB values and the grid-reference conversions reproduce; the Gilmerton point is ~8 km S of Gilmerton village                                               |

---

### 1. blue-beach-horton-bluff: FIX

- **Locality:** PASS. Abstract p. 1 and "Lighthouse Point" p. 5 are verbatim.
- **Age:** PASS for the p. 5 quotes ("early Tn3", "late Tn2", the PC/CM correlation). Smithson 2012, section "Results": "late Tournaisian … approximately contemporary with or slightly earlier than the Scottish localities". This is in Results; the HTML puts the paragraph after the Fig. 1 box. Lennie 2021 p. 3 PASS. The flag on differing ages is justified.
- **Pederpes-like pelvis/humerus quotes:** p. 20, PASS.
- **Smithson 2012 trackway quote:** PASS, section "Blue Beach, Nova Scotia".
- **What it keeps:** PASS (p. 1, p. 6, Fig 17 caption p. 22). Table 1 (p. 5) lists those element types, PASS.
- **Size:** PASS with a wording fix. Table 2 (p. 17) is titled "Principle measurements (in mm) of select femora". Its values are 76 (YPM PU 23550), 68, 62.45 and 37.65 (NSM005GF045.048A). FIX: say "measured femora range from 37.65 to 76 mm (Table 2, select femora)".
- **Argued points:** PASS (pp. 23–24 quotes, Lennie p. 1 and p. 9, the rhizodont alternative p. 23). Context check: p. 23 opens "We know however that, notwithstanding the primitive construction…, some of these animals was at least occasionally terrestrial from the footprint data … [46]". Fine.
- **Branch:** PASS (p. 24, p. 20 heading).
- **Licence:** FIX (minor).
  - Anderson's PDF prints "Creative Commons Attribution License" with **no version**. The 4.0 comes from Crossref. Say "CC BY (4.0 per Crossref)".
  - Lennie's PDF p. 1 prints the 4.0 URL. PASS.
- **Sources:** PASS against Crossref. Anderson: PLOS ONE 10(4) e0125446, 2015-04-27, five authors. Lennie: RSOS 8(5) 210281, four authors.
- **Commons:**
  - PASS: "Blue Beach clavicle.jpg" and "Blue BEach jawbone.jpg" are both CC BY-SA 4.0 and both described as **fish** bones.
  - Not checked: "Trace Fossils at Blue Beach" has no full file name in the notes.
- **Crop candidates:**
  - Fig 4 (p. 8) is "Humerus Type 1. NSM005GF045.037". PASS.
  - Fig 17 (p. 22) PASS.
- **Limb stage:** FIX, see the list at the end.

### 2. burnmouth-five-toed-foot: PASS

- Every quote is verbatim in the PMC section named:
  - "Burnmouth": the 10 mm autopod, "a few meters above … CM palynozone", "Its morphology strongly suggests…", the metapodial proportions.
  - "Results": "348 to 347.6 Ma"; "coastal section at Burnmouth north of Berwick on Tweed".
  - "Discussion": "pentadactyly arose about 20 million years earlier…".
  - Fig. 6 caption: "placed outside the tree".
- Ref 3 = Paton, Smithson & Clack 1999 (Casineria). Ref 20 = Gradstein, Ogg & Smith 2004. Both PASS.
- Fig. 2 caption: "(A and B) Pentadactylous autopod (specimen UMZC 2011.8) … (A) Photograph". PASS.
- Licence: the HTML shows only "PMC Copyright notice", with no CC or PNAS-OA statement. PASS.
- Crossref: PNAS 109(12) 4532–4537, Smithson T, Wood S, Marshall J, Clack J. PASS.
- Commons: a search for Burnmouth / Perittodus / Diploradus / Aytonerpeton / Koilops / Ossirarus finds no file of this foot. PASS.
- Outstanding: PNAS page numbers (the PDF is not obtainable by script).

### 3. willies-hole-tetrapods: FIX

- All quotes are verbatim in section "Willie's Hole Near Chirnside" and the Fig. 3/4 captions. This includes "probably pentadactyl manus", "about 75 mm long", taxon B, "about 100 samples" and SPW 4034.
- The "[temnospondyls]" is the notes' own insertion; it is marked with brackets, which is acceptable.
- FIX: the paper has lower-case "scorpions" ("myriapods, crustaceans, scorpions, and eurypterids"). The notes write "Scorpions".
- Anderson 2015, p. 23, "Ribbo": PASS.
- FIX (structural): Clack 2016 (MS p. 4) confirms that taxon A (UMZC 2011.7.2) is the Perittodus holotype. Merge it, as the notes themselves propose.

### 4. ossirarus-kierani: FIX

- PASS:
  - locality p. 335; "340.5 m" p. 334 and p. 335;
  - abstract p. 333; humerus "c. 17 mm" p. 343; "approximately 60%" p. 344;
  - pre-orbital p. 335; skull 54 mm p. 335;
  - palaeosol and diversity quotes p. 348; "provisional" p. 335; branch p. 333.
- **FIX:** "Ossirarus is placed with Ossinodus" overstates the result. The full sentence runs across pp. 347–348: "In both the equal-weights and the re-weighted analyses, Ossirarus forms the sister taxon of Ossinodus." Correction: "In the equal-weights and re-weighted analyses Ossirarus is the sister taxon of Ossinodus (pp. 347–348)".
- **Source:**
  - Crossref: Fossil Record 27(3) 333–352, issued 2024-12-30, Smithson, Ruta & Clack. Both DOI forms resolve. PASS.
  - Licence: "(CC BY 4.0)" is printed on p. 333. PASS.
- **Commons** "Ossirarus holotype UMZC 2016.3.png": CC BY 4.0, by Smithson, Ruta & Clack, credited to fr.pensoft.net. PASS.
  - The paper's own Fig. 1 caption (p. 334) is "Ossirarus kierani UMZC 2016.3. Specimen photograph."
  - "Embedded in siltstone matrix" is the uploader's wording.
  - It is the same specimen.

### 5. crassigyrinus-scoticus: FIX

- PASS (PDF n = e2183134-(n−1); all page labels correct):
  - Gilmerton and Dora, -2;
  - abstract age, -1; holotype age, -1;
  - fragmentary-specimens quote, -2. The first segment is interrupted by Table 1 in the PDF but is verbatim.
  - "No single specimen…", -3; "large aquatic predator…", -28; "uncertain phylogenetic position", -2.
- **FIX** (cherry-pick: the hedge is left out). The full sentence on p. e2183134-2 reads: "Postcranial remains possibly pertaining to Crassigyrinus have also been described from the Visean–Namurian boundary of Greer and Hinton, West Virginia, U.S.A. (Godfrey, 1988). If these specimens do belong to Crassigyrinus, they suggest, along with the presence of various primitive characters, that by the middle Carboniferous Crassigyrinus was a long-lived relic taxon." The card must keep the condition.
- Smithson 2012, section "Burnmouth": the UMZC 2011.9.1 jaw quote PASS.
- Pardo 2017, PDF p. 6: "Crassigyrinus (a basal stem-tetrapod with reduced limbs)" is verbatim, PASS. It is a passing aside citing ref 20, not a description of the limbs.
- **Licence:** PASS. "This is an Open Access article distributed under the terms of the Creative Commons Attribution License (…/by/4.0/)" is on PDF p. 2.
- **Crossref:** JVP 42(4) e2183134, issued 2022-10-28. PASS.
- **Commons** "Crassigyrinus isosurfaces.jpg": CC BY 4.0. PASS.
  - It shows CT isosurfaces of four specimens: NHMUK VP R310, NHMUK VP R10000 'Dora', GSE 4722 and NHMUK PV OR30532.
  - These are not photographs. The notes say so correctly.

### 6. termonerpeton-makrydactylus: PASS

- All quotes verified on the pages given:
  - p. 1 (5-digit pes, the polytomy);
  - p. 2 (locality, "Exact horizon is unknown", Brigantian, "~336 Ma", formula 23454, material);
  - p. 4 (65 mm; the phalangeal formulae);
  - p. 6 (amniote stem);
  - p. 8 (amniote-like pes; graviportal, "appears to us"; cursorial; footprints; Ophiderpeton; polydactyly; ~75 cm and ~48 cm).
- Licence: CC BY 4.0 on p. 10. PASS.
- Crossref: Commun. Biol. 5, 283, 2022-04-14. PASS.
- Commons:
  - "Termonerpeton makrydactylus holotype.webp": CC BY 4.0, Fig. 1 holotype UMZC 2019.1, "a Specimen photograph". PASS.
  - Note: "Termonerpeton makrydactylus partial pes.webp" (CC BY 4.0) is the **attributed specimen NMS G.1992.22.1, not the holotype**. Use it only labelled as such.
- Garza 2025: "341 ± 3 Ma" (p. 1) and the Asbian/Brigantian ranges (p. 14) PASS. PLOS ONE 20(4) e0321714, five authors, CC BY (no version printed; 4.0 per Crossref).
- Pardo 2017 "332.9–330.9 Ma" (PDF p. 6) PASS.

### 7. acherontiscus-caledoniae: PASS

- PASS: pp. 1, 2, 7 and 8 quotes; the locality and Burghlee (p. 2); Pendleian (p. 2); "three times" (p. 8); the branch quote (p. 8); the Fig. 1(a) photograph (p. 3).
- Licence: CC BY 4.0 on p. 1. PASS.
- Crossref: RSOS 6(5) 182087, six authors. PASS.
- Commons "Acherontiscus fossil and CT.jpg": CC BY 4.0, holotype; panel (a) is a photo. PASS.
- Minor: the text says "NMS G 1967.13.1" (p. 2) but the Fig. 1 caption says "NMS 1967.13.1". Either is fine.
- FIX (Disputes D): the exact words "'lepospondyl' polyphyly" are in the abstract, p. 1. The wording on p. 8 is "the polyphyly of 'lepospondyls'".

### 8. whatcheeria-deltae: DROP as a find (agree with notes)

- The quotes PASS (AAM PDF pp. 3, 5, 6).
- Fig. 1 specimens FM PR 1634, 1665 and 1814 confirmed (p. 5).
- The cover page shows "CC BY-NC". PASS.
- Crossref: JVP 41(2) e1927749. PASS.
- Commons "Whatcheeria NT.jpg": CC BY-SA 3.0, by Nobu Tamura, a life reconstruction. It does not count.

### 9. lethiscus-stocki: DROP as a find (agree)

- The quotes PASS (PDF pp. 1, 5, 6).
- Context: "loss of limbs" (p. 1) is in a list of the long-known features of Lethiscus. That is fine for "limbs lost".
- Pardo 2020 p. 9 "middle Visean of Scotland": PASS (printed page 9).
- No licence is printed in the AAM. PASS.
- Crossref: Nature 546(7660) 642–645. PASS.

### 10. hylonomus-lyelli: DROP as a find (agree), with FIXes for the notes

- **FIX (page numbers):**
  - "the relatively fragmentary fossils attributed to Hylonomus lyelli" is on Pardo 2020 **p. 8**, not p. 9.
  - "remains controversial" (Dispute) is also on **p. 8**, not p. 9.
  - I verified the printed folios: PDF p. 8 prints "8".
- PASS: p. 5 "Bashkirian Joggins Formation…" and p. 4 "(320–315.2 Ma)".
- **FIX (Commons file):** "Type specimen of Hylonomus lyelli.png" (CC BY 4.0) says "cropped from Figure 2H".
  - In Pardo 2020 the photo is **Figure 3H**: "(H) type specimen of Hylonomus lyelli", p. 7.
  - Figure 2 is a chart. The paper's p. 5 text itself has the slip "(Figure 2H)", while p. 8 says "(Figure 3H)".
  - The specimen number "NHMUK PV R 4168" comes only from the Commons uploader; it is not in the paper. Verify it before use.
- **Reisz & Modesto 2025:**
  - The two abstract quotes are verbatim, checked against the Crossref abstract. PASS.
  - Note the context: "combined with our recent conclusions elsewhere that there is no support for the hypothesis that recumbirostran 'microsaurs' are amniotes". The "no support" claim refers to their other papers.
  - I could not verify the body quotes ("is represent by…", the "CONCLUSION" quotes): Wiley returns 403 to curl. They remain on the first reader's word.
  - Crossref: Papers in Palaeontology 11(6) e70044, CC BY-NC-ND 4.0. PASS.
- Garza 2025 p. 14 (Joggins Duckmantian/Langsettian): PASS.

### R2-1 Perittodus (MS = PDF page, verified)

- PASS: pp. 4, 5, 11, 12. That covers the holotype, the cross-reference to "new taxon A", the localities, "Early mid Tournaisian", the limb phrases, jaw 68 mm and the habitat.
- The figure legend "Photograph of main specimen block" is MS p. 26.
- No licence is printed in the MS. PASS.
- Crossref: NEE 1(1) 0002, 15 authors in the order given, issued 2016-12-05. PASS.

### R2-2 Koilops: PASS

- PASS: MS pp. 5, 6 and 12.
- The cross-reference flag is **confirmed** from the PNAS figure captions. Fig. 2C is the "Crassigyrinus-like partial lower jaw (specimen UMZC 2011.9.1)". Fig. 3C is the "Skull in natural mould … (SPW 4034)".
- Commons "Koilops NT.png": CC BY 4.0, described only as "Koilops herma Clack et al., 2016". It is an NT life restoration and does not count.

### R2-3 Ossirarus additions: PASS

- MS p. 6 naming; p. 7 locality, 50 mm estimate and exoccipital; p. 12 habitat: all PASS.

### R2-4 Diploradus: PASS

- MS pp. 8, 9 and 12: PASS.
- Smithson 2024 p. 348 confirms "In the equal-weights and re-weighted analyses, Diploradus is nested within baphetids (as sister taxon to Baphetes)".

### R2-5 Aytonerpeton: FIX

- MS p. 9 (holotype, name, locality 340.6 m, skull 50 mm), p. 10 (gracile limb; iliac process; premaxillary teeth) and p. 28 ("Elements of hind limb"): PASS. I verified the p. 10 quotes in the layout text.
- **FIX:** "In 2024 Aytonerpeton sits in a stem-tetrapod clade with colosteids" is too loose. Smithson 2024 p. 348 says: "the (Aytonerpeton + Acherontiscus) clade forms the sister group to adelospondyls, and the group consisting of ((Aytonerpeton + Acherontiscus) + adelospondyls) joins (aïstopods + nectrideans). In turn, this broader clade is the sister group to colosteids".
- Clack 2019 p. 4 "consistently retrieved as the sister taxon…": PASS.

### Clack 2016 / Otoo 2019 / PeerJ 2019 argument blocks

- Clack 2016: all PASS.
  - MS pp. 2, 3, 14, 15, 16;
  - Fig. 6 legend p. 29;
  - "Ribbo" NMS G.2012.39.22 p. 26;
  - BNGR p. 34;
  - "approximately 383 m above the base of the Ballagan Formation" p. 29.
- Otoo 2019 (EV p. = PDF p.):
  - PASS: pp. 1, 2, 12, 13, 15, 23.
  - Crossref: Palaeontology 62(2) 225–253, issued 2018-10-03, six authors. PASS.
  - The CC BY licence is on EV p. 1. PASS.
  - **FIX (trivial):** the heading on EV p. 13 is printed "cf. Aytonerepeton microps" (sic). The notes silently correct it.
- PeerJ 2019:
  - PASS: pp. 1, 4, 9, 11, 12, 36.
  - Fig. 3 is on p. 8, with (E) "Parasphenoid 2017.2.187 … photograph … micro-CT renderings". Fig. 5 is on p. 10.
  - "Distributed under Creative Commons CC-BY 4.0", p. 1. PASS.
  - Crossref: PeerJ 6 e5972, six authors. PASS.

### Disputes

- **A. Ward 2006:**
  - The abstract and discussion quotes PASS.
  - FIX: PNAS 2006 has no "Introduction" heading. The "Although new collections have partly filled Romer's Gap…" quote is in the unheaded opening text after the abstract. Cite it as "opening paragraph", or by page once the PDF is seen.
  - Same for Smithson 2012's "∼365 Ma" sentence, which is in the unheaded opening text. The quote itself is verbatim.
  - Crossref: PNAS 103(45) 16818–16822, four authors. PASS.
- **A. Smithson 2012:** abstract, Discussion and Coldstream quotes PASS.
- **A. Anderson 2015:** p. 2 quotes PASS.
- **A. Clack 2016:** the summary quote (MS p. 2) PASS, and it is in the MS. The notes call it "abstract only", but the full MS has since been read.
- **B. East Kirkton:** all quotes PASS.
- **C. Did they walk:** all PASS. Smithson 2012, section "Dumbarton, Western Scotland": "appears to have had hind limbs adapted for walking on land (26)", where ref 26 is Clack & Finney 2005.
- **D.** See the find 7 FIX (p. 1 vs p. 8). Pardo 2017 p. 5 "recumbirostrans and lysorophians are found to be amniotes": PASS.

### Coordinates: PASS, with one flag

- I reproduced all PBDB lat/lon values via the PBDB API: 195788, 183473, 183474, 194781, 183472, 200573, 216604, 174420, 22725, 22726, 175821, 174421, 68318, 140937, 28069, 106270 and 84940. This includes the faulty 22725 point (55.95, −3.20) and 22726 stp="England".
- My own OSGB36→WGS84 conversion matches the notes:
  - NT964606 centre → 55.83906, −2.05825;
  - BNGR 396000/661000 → 55.84220, −2.06545;
  - NS991690 centre → 55.90396, −3.61463.
- The Burnmouth, Willie's Hole (Chirnside), Blue Beach (Hantsport), East Kirkton (Bathgate), Loanhead, Cowdenbeath, Delta, Wardie, Joggins, Dumbarton and Gullane points all sit at or next to the places named.
- **Flag:** PBDB 175821 "Gilmerton Ironstone" (55.8289, −3.1303) is about 8 km S of Gilmerton village (≈55.905, −3.128). It may mark the ironstone outcrop rather than the village. Low precision; do not present it as the holotype site.

---

### Limb stage not supported (or not mappable to the key) by its quotes

1. **blue-beach-horton-bluff:** "limb with five or fewer" is not supported by the find's own fossils.
   - The bones are isolated stylopods and zeugopods; no digits are counted.
   - The only digit evidence is Smithson 2012's one-line mention of "pentadactyl and tetradactyl tetrapod trackways". The trackway describing papers are unread.
   - Use "limbs, digits not preserved", plus a separate "tracks" note. Or use "tracks only" for the digit claim.
2. **crassigyrinus-scoticus:** "limbs reduced" rests only on Pardo 2017's parenthetical aside. The paper read (Porro 2023) is skull-only. Treat it as "limbs not described in readable source".
3. **ossirarus-kierani** and **aytonerpeton-microps:** limbs are present but no digit count is preserved or stated. None of the seven key values fits: not "five or fewer", not "many digits", not "not preserved". A key value such as "limb, digits unknown" is needed.
4. **willies-hole-tetrapods / perittodus-apsconditus:** "five or fewer" is supported only as "probably pentadactyl" (Smithson 2012). It is acceptable only if the card says "probable". The 2016 description gives no digit count.

Supported:

- burnmouth foot: five, "pentadactylous autopod";
- termonerpeton: five, "5-digit pes";
- acherontiscus and lethiscus: limbs lost;
- koilops and diploradus: limbs not preserved.

---

## notes-d-syntheses.md — second pass

Method: every quote was searched in a fresh reading-order `pdftotext` (no `-layout`; the `-layout` files in `txt/` split the two-column pages and many quotes cannot be found in them) of the PDFs in the folder. PNAS and Proc R Soc B quotes were searched in the PMC HTML, downloaded again on 2026-12-13 (PMC3311392 Smithson, PMC1636538 Ward, PMC2890420 Sallan, PMC5373340 MacIver, PMC3248479 King, PMC3013411 Friedman & Brazeau). PDF pages were mapped to printed pages: Ahlberg = PDF page + 114, Coates = PDF page + 389, Schoch = PDF page + 136. The other papers use article pages (PeerJ, Sci Rep, Sci Adv) or manuscript PDF pages (Pardo, Clack, Sanchez). All 23 DOIs (17 read plus 6 unread) were checked against Crossref. notes-d names no Commons files and no coordinates, so steps 4 and 5 do not apply.

### Summary table

| claim / section id                                                                                              | status           | reason                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| §1 tree rows: lungfishes, tetrapodomorphs (Ahlberg p. 131 ×3)                                                   | PASS             | verbatim, p. 131                                                                                                                  |
| §1 lobe-fins (Ahlberg p. 131; Coates pp. 396, 397)                                                              | PASS             | verbatim; p. 397 says "Most authors would interpret … as a spurious product of convergent fin/limb characters"                    |
| §1 elpistostegalians (Ahlberg pp. 117, 118; Boisvert p. 636)                                                    | PASS             | verbatim, pages right                                                                                                             |
| §1 devonian-tetrapods (Ahlberg pp. 126, 128; Qvarnström p. 1; F&B Introduction)                                 | PASS             | verbatim; F&B "Eifelian, ca 395 Ma" is in section 1, the Introduction                                                             |
| §1 carboniferous-stem (Smithson Results ×2)                                                                     | PASS             | verbatim; "Most" means most of the Scottish sites (Ballagan Fm)                                                                   |
| §1 crown (Qvarnström p. 1)                                                                                      | PASS             | verbatim                                                                                                                          |
| §1 amphibian-side (Clack MS p. 11; Pardo MS p. 6)                                                               | FIX (minor)      | the Clack quote drops a hedge: "Except in the analysis with K=10"                                                                 |
| §1 amniote-side (Pardo MS p. 6; Marjanović p. 159)                                                              | PASS             | the "…" joins one sentence; verbatim                                                                                              |
| §1 disagreement 1 (Coates p. 391; Ahlberg p. 131)                                                               | PASS             |                                                                                                                                   |
| §1 disagreement 2 (Ahlberg p. 130 ×2; Marjanović p. 1)                                                          | PASS             |                                                                                                                                   |
| §1 disagreement 3 (Pardo MS pp. 1, 5; Marjanović p. 1)                                                          | PASS             |                                                                                                                                   |
| §1 disagreement 4 (Clack MS p. 11 ×2)                                                                           | PASS             |                                                                                                                                   |
| §1 disagreement 5 (Coates p. 395; Clack MS p. 14; Pardo MS p. 6)                                                | FIX (minor)      | Clack's molecular-dates sentence is conditional ("If confirmed, our results imply …")                                             |
| §1 disagreement 6 (Marjanović pp. 2, 158; Pardo MS p. 6)                                                        | PASS             |                                                                                                                                   |
| §1 Ahlberg Fig. 7 "is not a phylogenetic hypothesis" p. 132                                                     | PASS             |                                                                                                                                   |
| §2 stage 1 Lobe fin (Coates pp. 392, 393)                                                                       | PASS             |                                                                                                                                   |
| §2 stage 2 Fin with wrist-like bones (Coates pp. 393, 397; Boisvert p. 637; Ahlberg pp. 119, 121)               | PASS             |                                                                                                                                   |
| §2 stage 3 Many digits (Coates pp. 393–395; Smithson intro)                                                     | FIX (minor)      | Smithson says "where known, the limbs were paddle-like and polydactylous": keep "where known"                                     |
| §2 stage 3 note on Elginerpeton (Ward 2006)                                                                     | FIX              | Ward says it is not certain these animals had limbs at all, not that the digits cannot be counted                                 |
| §2 stage 4 Five or fewer (Coates p. 395; Smithson intro)                                                        | PASS             |                                                                                                                                   |
| §2 stage 5 Tracks only (Ahlberg p. 117)                                                                         | PASS             |                                                                                                                                   |
| §2 when five settled (Smithson ×3; Sallan Discussion)                                                           | PASS             |                                                                                                                                   |
| §2 Casineria caution (Marjanović)                                                                               | FIX              | "rather far from amniote origins" is on p. 1 (Abstract), not p. 159                                                               |
| §2 other limb points (Coates pp. 393, 398; Boisvert pp. 636, 637)                                               | PASS             |                                                                                                                                   |
| §3(i) for tracks (Ahlberg pp. 117, 123, 131; Qvarnström p. 1; F&B Abstract)                                     | PASS             |                                                                                                                                   |
| §3(i) against (King Abstract; Ahlberg pp. 117, 123; Qvarnström p. 1)                                            | PASS             | the note's own caveat about "nondigited" is right and should stay                                                                 |
| §3(i) age discrepancy 390 vs 395 Ma                                                                             | PASS             |                                                                                                                                   |
| §3(ii) Ward (Abstract, Discussion)                                                                              | PASS             |                                                                                                                                   |
| §3(ii) Sallan (Discussion)                                                                                      | PASS             |                                                                                                                                   |
| §3(ii) Smithson (Abstract, Discussion)                                                                          | PASS             |                                                                                                                                   |
| §3(ii) Clack charcoal quote "MS p. 14"                                                                          | FIX (minor)      | the quote runs over MS pp. 13–14                                                                                                  |
| §3(ii) Clack "wealth and diversity" MS p. 16                                                                    | PASS             |                                                                                                                                   |
| §3(ii) Ahlberg p. 134 "crowded railway station platform"                                                        | PASS             |                                                                                                                                   |
| §3(iii) mostly aquatic (Coates p. 391; Ahlberg pp. 116, 125; Sanchez MS p. 1; Molnar pp. 1, 7; Strong PDF p. 2) | PASS             |                                                                                                                                   |
| §3(iii) partly on land (Ahlberg pp. 126, 127, 131; Qvarnström p. 8)                                             | PASS             |                                                                                                                                   |
| §3(iii) common ground (Ahlberg pp. 126, 133; Molnar p. 7)                                                       | PASS             |                                                                                                                                   |
| §3(iv) temnospondyls (Schoch p. 137 ×3)                                                                         | PASS             |                                                                                                                                   |
| §3(iv) lepospondyls (Marjanović pp. 1, 1–2, 158, 159)                                                           | PASS             |                                                                                                                                   |
| §3(iv) diphyly (Schoch p. 138)                                                                                  | FIX (minor)      | the original spells it "leopospondyl"; mark it [sic] or note the correction                                                       |
| §3(iv) lepospondyl polyphyly (Pardo MS pp. 5–6)                                                                 | PASS             |                                                                                                                                   |
| §3(v) table: Ahlberg pp. 117, 118, 121 ×2; Sanchez MS pp. 2, 4; Qvarnström p. 8                                 | PASS             |                                                                                                                                   |
| §3(v) MacIver "crocodilian ecotype …" cited as "Significance"                                                   | FIX              | the quote is in the Abstract                                                                                                      |
| §3(v) MacIver "eyes tripled" (Significance) and Fig. 5 legend                                                   | PASS             |                                                                                                                                   |
| §3(vi) Sallan (Abstract, Discussion)                                                                            | PASS             |                                                                                                                                   |
| §3(vi) Smithson Discussion "recovered relatively rapidly"                                                       | PASS             |                                                                                                                                   |
| §3(vi) Clack "origin of the tetrapod crown group occurred soon after …"                                         | FIX              | hedge left out ("If confirmed … It suggests that …"); the page is MS pp. 14–15                                                    |
| §3(vi) Clack "relict fauna" MS p. 14                                                                            | PASS             |                                                                                                                                   |
| §4 story note 1 (Qvarnström p. 1, 14 Myr)                                                                       | PASS             |                                                                                                                                   |
| §4 story note 2 (digits)                                                                                        | FIX              | the wording goes beyond the sources: "five became the rule" should be "never more than five"; "came from fin bones" needs a hedge |
| §4 story note 3 (lateral lines, tail fins)                                                                      | PASS             | Ahlberg p. 126 backs both                                                                                                         |
| §4 story note 4 (eyes)                                                                                          | PASS             |                                                                                                                                   |
| §4 story note 5 (gap)                                                                                           | PASS             |                                                                                                                                   |
| §4 story note 6 (lissamphibian origin)                                                                          | PASS             |                                                                                                                                   |
| §5 bibliographic data, 17 sources                                                                               | PASS             | all match Crossref; one small note on Clack 2016's print year                                                                     |
| §5 licences                                                                                                     | PASS (with note) | all match the PDFs and PMC; also flag Ahlberg Fig. 5's Panderichthys model photo, which is "reproduced with permission"           |
| §6 unread-paper citations (6 DOIs)                                                                              | PASS             | Crossref matches                                                                                                                  |

Counts: **47 PASS, 11 FIX, 0 DROP.**

### Details (FIX items only; every other item was found verbatim on the stated page and in context)

1. **§1 amphibian-side, Clack et al. 2016 MS p. 11.** The text reads: "Except in the analysis with K=10, _Koilops_ and _Aytonerpeton_ emerge as stem amphibians [refs 29–31, but see 32, 33] – with _Aytonerpeton_ close to _Tulerpeton_+colosteids." Add the K=10 exception, or write "in most analyses". "If corroborated by further evidence" (MS p. 11) is correct.

2. **§1 disagreement 5, Clack MS p. 14.** The full sentence reads: "If confirmed, our results imply a deep split between stem amphibians and stem amniotes in the earliest Carboniferous. This accords with most molecular dates for the split that place it at between 360 and 333 Ma, with an average of 355 Ma". The numbers are right. Keep the "If confirmed" framing.

3. **§2 stage 3 note, Smithson et al. 2012 introduction.** The text reads: "and where known, the limbs were paddle-like and polydactylous (1)". Add "where known".

4. **§2 stage 3 note, Ward et al. 2006 (introduction, the paragraph after the abstract).** The full text reads: "Although most of these taxa possessed limbs (although this is not certain for _Elginerpeton_ and _Obruchevichthys_)". Ward doubts that limbs are known at all for these two, not the digit count. Correct the note to: "_Elginerpeton_ and _Obruchevichthys_ are not certainly known to have had limbs (Ward et al. 2006: 'most of these taxa possessed limbs (although this is not certain for _Elginerpeton_ and _Obruchevichthys_)'), so no digit count is possible." This matters for any card that gives _Elginerpeton_ a "many digits" stage.

5. **§2 Casineria caution, Marjanović & Laurin 2019.** "rather far from amniote origins" is on **p. 1 (Abstract)**: "_Casineria_, in which we tentatively identify a postbranchial lamina, emerges rather far from amniote origins in a gephyrostegid-chroniosuchian grade." "we cannot so far distinguish it from _Caerorhachis_" is on p. 159, so cite "pp. 1, 159".

6. **§3(ii) Clack MS charcoal quote.** "fire activity persisted through Romer's Gap and indicate that atmospheric O2 did not fall below 16%" is on MS p. 13, and "directly refuting hypoxia as an explanation for Romer's Gap" is on MS p. 14. Cite "MS pp. 13–14".

7. **§3(iv) Schoch 2019 p. 138.** The original reads "temnospondyl anurans versus leopospondyl salamanders and caecilians". Quote it as "leopospondyl [sic]", or say that the typo was corrected.

8. **§3(v) MacIver et al. 2017.** "a crocodilian ecotype—using the greatly enhanced visual capabilities … —was the gateway" is in the **Abstract**, not the Significance statement. Change the label to "(MacIver et al. 2017, Abstract)". "eyes tripled in size …" is correctly labelled Significance, and "Possibly driven by low oxygen …" is correctly labelled Fig. 5 legend.

9. **§3(vi) Clack MS p. 15.** The full text reads: "This accords with most molecular dates … It suggests that the origin of the tetrapod crown group occurred soon after the extinction event as tetrapods began to recover." (MS pp. 14–15, inside the "If confirmed" passage). Requote it with "It suggests that …" and cite MS pp. 14–15. As it stands, the note presents a conditional suggestion as a finding.

10. **§4 story note 2.** "Five became the rule only after the end of the Devonian" overstates Sallan & Coates, who say digit number "stabilizes with a maximum limit of five among all later forms". Later animals also had four, or fewer (Smithson: "penta- or tetradactylous, or secondarily reduced or lost"). Suggested wording: "After the Devonian, no four-limbed animal had more than five digits." "Fingers came from fin bones" should also be hedged. Boisvert p. 637 says the distal radials "can be interpreted as digit homologues". Suggested wording: "Finger bones probably grew out of bones already in the fin."

11. **§5 Clack 2016 "print 2017".** Crossref gives issue date 2016-12-05 (vol. 1, issue 1, article 0002, pp. 1–11). "2016" alone is safest. The "Leicester figshare All Rights Reserved" licence could not be checked: the PDF itself prints no licence or copyright line.

### Other checks

- **Crossref.** All 17 sources match on authors, year, title, journal, volume, issue and pages. This includes F&B 2011 (online 25 Aug 2010) and Ahlberg 2019 (vol. dated 2018). The 6 unread DOIs in §6 also match.
- **Licences in the PDFs.** Ahlberg is CC BY 4.0 (p. 115). The Fig. 4 caption reads "Zachełmie photos by Grzegorz Niedzwiedzki, reproduced with permission", which confirms the note. Fig. 5's _Panderichthys_ model photo is also "reproduced with permission", so add Fig. 5 to the non-CC exceptions.
- **Other licences.** Coates is "© BLACKWELL PUBLISHING, INC.". Boisvert is "©2008 Macmillan … All rights reserved". Marjanović is CC BY 4.0. Schoch is CC BY ("Creative Commons Attribution licence"). Qvarnström is CC BY 4.0. Molnar is CC BY 4.0. Strong is CC BY-NC-ND 4.0. Sanchez is a Europe PMC funders' manuscript under Nature terms. PMC shows Ward as "© 2006 by The National Academy of Sciences", Sallan, MacIver and King as "Freely available online through the PNAS open access option", F&B as "© 2010 The Royal Society", and Smithson with only the PMC copyright notice. All of these match the notes.
- **Smithson "∼365 Ma" typo (open question 5).** The PMC HTML does print "(∼365 Ma Early Carboniferous, Mississippian)" for the mid-Viséan. The PNAS PDF was not checked, so the open question stays open.
