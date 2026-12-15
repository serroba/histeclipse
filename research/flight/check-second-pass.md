# Flight, four times (#1763): second check of the research notes

Checked 2026-12-14, independently of the notes' authors. Every quote was searched in the text of the PDF or HTML in this folder (`pdftotext -layout`; the Brauckmann scan was read as page images). Page numbers were checked against the printed page footers. Every DOI was checked on Crossref, including `update-to` and `relation`. Licences were read as printed. Every named Commons file was read through the Commons API (`curl -4`). Stages follow the decisions.md key: 1 body-wall outgrowth, 2 skin on one long finger, 3 feathers, 4 skin across the hand, 5 skin on a rod of bone; a sixth colour is for skin gliders. decisions.md overrides the notes where they differ.

**Totals: 33 finds. 9 PASS, 21 FIX, 3 DROP.** No quote was fabricated. The FIXes are pages, labels, figure types (render or drawing, not photo), picture identities, a few dropped hedges or contexts, and two corrections that Crossref links (Longrich 2018; the Srokalarva 2016 erratum).

## Summary

| area | find id                        | verdict                                  | stage                                           | one-line reason                                                                                                                                                                                                                                                                                                                             |
| ---- | ------------------------------ | ---------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a    | delitzschala-bitterfeldensis   | FIX                                      | 1                                               | Quotes OK. The describing paper has a DOI (the notes say not found). "The oldest winged insect" is challenged by an unread 2005 paper. BGR X 9216 is only in the Commons/Wolfe credit.                                                                                                                                                      |
| a    | rhyniognatha-hirsti            | FIX                                      | none (no wings; not a flier)                    | Quotes OK. `Rhyniognatha specimen.png` is an interpretive drawing, not a photo. The age needs labels: 408 Ma (paper) vs Pragian 413–410.6 Ma (PBDB).                                                                                                                                                                                        |
| a    | meganeura-monyi                | FIX                                      | 1                                               | The 63 cm quote is a caption on a reconstruction. Use the p. 1820 text, which credits Carpenter 1960. Shear also gives Meganeuropsis 71 cm. `Meganeura monyi type.jpg` shows the same slab as R51142, so it is not a cast.                                                                                                                  |
| a    | meganeurites-gracilipes        | PASS                                     | 1                                               | All quotes, pages, licence and Commons file are OK.                                                                                                                                                                                                                                                                                         |
| a    | eugereon-boeckingi             | DROP                                     | (1)                                             | Dropped per decisions.md. The quotes themselves check out.                                                                                                                                                                                                                                                                                  |
| a    | mischoptera-douglassi-larva    | FIX                                      | 1                                               | The copyrighted panels are Fig. 3c and 3e, not 3c and 3f. "Moscovian" in the Fig. 3 caption belongs to panel (c), not to HTP 1232.                                                                                                                                                                                                          |
| a    | katosaxoniapteron-brauneri     | FIX                                      | 1                                               | Find quotes OK. In the nymph dispute, the "anteromedial articulation" quote is about Sosnowiec larvae (ref. 41), not Piesberg. Author Correction exists (grant number only).                                                                                                                                                                |
| a    | srokalarva-berthei             | FIX                                      | 1 (by lineage; wingless larva)                  | Erratum 2016 (BMC Evol Biol 16:169) is the name's available description. It gives size "about 22 mm" and holotype at Field Museum. Commons CC BY-SA label must be credited as CC BY 4.0.                                                                                                                                                    |
| a    | coleopsis-archaica             | PASS                                     | 1                                               | All quotes, pages, licence and Commons file are OK.                                                                                                                                                                                                                                                                                         |
| a    | prosphex-anthophilos           | FIX                                      | 1                                               | Quotes OK. The Zhuang ant measurements are on p. 4, not p. 3. The Feathered animals' Kachin note was not found in src/docs to reuse.                                                                                                                                                                                                        |
| a    | haidilaozhen-cuiae             | PASS                                     | 1                                               | All quotes, pages and licence are OK. There is no Commons image.                                                                                                                                                                                                                                                                            |
| b    | `seazzadactylus-venieri`       | FIX                                      | 2                                               | Quotes verbatim; two page numbers wrong (maxilla p. 9, Bremer p. 50)                                                                                                                                                                                                                                                                        |
| b    | `lagerpetids-pterosaur-kin`    | FIX                                      | none: "nearest kin, no wings"                   | Quotes OK; the Commons crop list wrongly includes panel b, which is a skeletal silhouette                                                                                                                                                                                                                                                   |
| b    | `jeholopterus-wing-membrane`   | FIX                                      | 2                                               | Quotes OK; the Commons Fig. 3B file is confirmed, but its licence tag (BY-SA 4.0) is wrong: APP states CC BY; one section label is wrong                                                                                                                                                                                                    |
| b    | `rhamphorhynchus-dark-wing`    | PASS                                     | 2                                               | All quotes and pages OK; Fig. 3A is a photo; APP's article page states CC BY, so a crop with credit is possible                                                                                                                                                                                                                             |
| b    | `anurognathid-pycnofibres`     | PASS                                     | 2                                               | All quotes OK; Yang 2020 page refs slightly off (PDF pp. 2–4, not 1–2)                                                                                                                                                                                                                                                                      |
| b    | `darwinopterus-modularis`      | PASS                                     | 2                                               | All Lü 2010 quotes OK; the egg count is not settled (see below); the Commons photo is unnumbered                                                                                                                                                                                                                                            |
| b    | `hamipterus-eggs-embryos`      | FIX                                      | 2                                               | Three page numbers wrong (1197, not 1198/1200); "ornithocheirid" is in Results, not Discussion                                                                                                                                                                                                                                              |
| b    | `crayssac-landing-trackway`    | PASS                                     | 2 (trace; pterodactyloid maker)                 | All quotes and sections OK                                                                                                                                                                                                                                                                                                                  |
| b    | `quetzalcoatlus-giants-launch` | FIX                                      | 2 (flight argued)                               | "80 mm" is a shaft diameter, not a length; Fig. 3A and Fig. 1C are drawings; Habib p. 163                                                                                                                                                                                                                                                   |
| b    | `alcione-elainus`              | FIX                                      | 2                                               | Quotes OK; Crossref lists a correction (republished 28 Mar 2018), and the local PDF is the pre-correction copy                                                                                                                                                                                                                              |
| c    | `icaronycteris-gunnelli`       | PASS                                     | 4                                               | Every quote is verbatim with the right page. ±0.34 (p. 5) vs ±0.35 (abstract p. 1) confirmed in the paper. Commons holotype crop is fine; credit it CC0 (the paper's licence).                                                                                                                                                              |
| c    | `icaronycteris-index`          | FIX                                      | 4                                               | Picture note is wrong: the ROM photo (`Icaronycteris index.jpg` / `gunnelli 02.jpg`) is **not** the I. gunnelli paratype ROM 52666 (the pose differs from Rietbergen Fig 3). Its identity is unknown: do not use it.                                                                                                                        |
| c    | `onychonycteris-finneyi`       | FIX                                      | 4 (as a bat only; no wing quote, per decisions) | The locality coordinates come from PBDB 78672 "Finney Quarry", but Rietbergen puts both specimens in the American Fossil Quarry and gives its coordinates. Thiagavel's sentence is mixed (connection yes, cochlea inferior), not a plain "maybe yes".                                                                                       |
| c    | `palaeochiropteryx`            | FIX                                      | 4                                               | Page: "The most abundant of these … Palaeochiropteryx tupaiodon" is on Smith et al. 2024a **p. 871**, not p. 876. The other quotes are OK. Messel echolocation stays unstated (decisions).                                                                                                                                                  |
| c    | `vielasia-sigei`               | FIX                                      | 4                                               | Hand Fig 1A–D are **3D CT surface renders**, not photographs. The licence conflict is confirmed (HAL cover CC BY-NC 4.0; article page and Crossref CC BY 4.0), so treat it as BY-NC per the decisions. Quotes OK.                                                                                                                           |
| c    | `bat-teeth-first`              | DROP                                     | (4)                                             | No describing paper (Tabuce 2009; Smith 2007) is in the folder. It becomes a note, per the decisions. Hand's one line and the PBDB coordinates check out.                                                                                                                                                                                   |
| c    | `archaeopteryx-flight`         | FIX                                      | 3                                               | Voeten Fig 1a–b are **synchrotron virtual renderings**, not photographs. "the smallest Archaeopteryx specimen known" is on p. 5, not p. 6. `Naturkundemuseum Berlin - Archaeopteryx - Eichstätt.jpg` is described as the **"Berliner Exemplar"** (another specimen), not an Eichstätt cast: still avoid it.                                 |
| c    | `microraptor-four-wings`       | FIX                                      | 3                                               | "elongated arm, leg and tail feathers … ('tetrapteryx') phase" is on **p. 2**, not p. 1. The 4.7 legs-down glide ratio holds only "for stable points", and the sprawled-leg setup "performed best … for all values" of SCR. BMNHC PH881 is named in the Fig. 5 caption, not in Methods.                                                     |
| c    | `confuciusornis-flight`        | FIX (minor)                              | 3                                               | "much broader and rounder than previously [suggested]" is on **p. 5**; the aspect ratio is on p. 6. All else is OK.                                                                                                                                                                                                                         |
| c    | `flight-origin-dispute`        | DROP (as a find; becomes a dispute note) | —                                               | Quotes OK. One page slip: "wing assisted incline running or WAIR (Dial, 2003)" is on **p. 2** (the rest of that bullet is on p. 3).                                                                                                                                                                                                         |
| c    | `yi-qi`                        | FIX                                      | 5 (glider)                                      | "limb feathers 35–60 mm long" should read **forelimb** feathers 35–60 mm; hindlimb feathers are "up to 60 mm long" (p. 71). The Xu PDF is Nature's AOP publisher PDF (pp. 1–4 = 70–73), not an author copy. The Commons photo was taken at the 2016 Dinosaur Expo, National Museum of Nature and Science, Tokyo: original or cast unstated. |
| c    | `ambopteryx`                   | PASS                                     | 5 (glider)                                      | All Dececchi 2020 quotes are verbatim, with the right page. PBDB 103743 matches. The Commons file is the "holotype, on temporary display": flag that original or replica is unstated, as the notes do.                                                                                                                                      |

Area (d), the syntheses, is not a find list. Its rows, key and disputes are judged in section (d) below: 4 FIXes (one quote's word order changed, one hedge dropped in the Yi quote, a copy mislabelled, and pages).

## Most important corrections

1. **Darwinopterus egg count: not settled.** The only paper read that mentions it is Unwin & Deeming 2019, Discussion: "Two eggs preserved in association with a specimen of Darwinopterus modularis (ZMNH M8802)". No paper read says "an egg"; that wording comes only from the unread Lü 2011 abstract. Per decisions.md, state no count.
2. **Witton & Habib 2010 Fig. 3A is a drawing**, a stippled illustration "from Witton et al. [121]". Fig. 1C is also a drawing. So no photo of the _Q. northropi_ fossil is available; the Commons cast is the only image, and it must be labelled as a cast.
3. **Renders and drawings called photos:**
   - Hand 2023 Fig 1A–D are CT renders.
   - Voeten 2018 Fig 1a–b are synchrotron renderings.
   - `Rhyniognatha specimen.png` is an interpretation drawing.
4. **Wrong picture identities:**
   - The ROM `Icaronycteris index.jpg`/`gunnelli 02.jpg` is not the I. gunnelli paratype; do not use it.
   - The Berlin Archaeopteryx file is the Berlin specimen, not the Eichstätt one.
   - `Meganeura monyi type.jpg` is the real type slab, not a cast.
   - `Arboroharamiya.jpg` is _A. jenkinsi_, a different species.
   - Both Sharovipteryx files are unverified or probable casts.
5. **Commons licence tags that differ from the source:**
   - Srokalarva and `Jeholopterus fossil.jpg` are credited as CC BY, not BY-SA.
   - The I. gunnelli crop is CC0.
   - The Delitzschala photo's CC BY comes from a bioRxiv preprint; the published Earth-Sci. Rev. version is not CC.
6. **Corrections Crossref links:**
   - Longrich et al. 2018 was republished on 28 Mar 2018 with fixed scale bars and figures; our PDF is the pre-correction copy. Cite 10.1371/journal.pbio.1002627 and re-download before cropping.
   - Srokalarva: a 2016 Erratum (BMC Evol Biol 16:169) makes the name available from 2016, gives the size ("about 22 mm") and puts the holotype at the Field Museum.
7. **Hedges and context:**
   - Xu 2015's "membranous aerodynamic surfaces totally different…" follows "suggesting the intriguing possibility that Yi had" (p. 70). notes-d key stage 5 and story note 3 state it as fact.
   - Prokop 2023's "anteromedial articulation" is about the Sosnowiec larvae, not Katosaxoniapteron.
   - Kukalová-Peck's "strictly terrestrial" is about the sucking Palaeoptera only.
   - Dyke's 4.7 glide ratio holds only "for stable points".
   - Quetzalcoatlus's "80 mm" is a shaft diameter, not a length.
8. **Remove the Rosová 2020 thesis quote** from the nymph dispute (decisions.md).
9. **Onychonycteris coordinates:** use Rietbergen's American Fossil Quarry (41.8645 N, 110.6749 W), not PBDB 78672 "Finney Quarry".
10. **Ezcurra 2020** is the published Nature PDF (p. 1 = p. 445), not an "accepted MS" as notes-d says.
11. **Kachin amber note:** decisions.md says to reuse the Feathered animals wording, but none was found in tracked `src/` or `docs/`. Candidate sources: `papers/feathers/svp-2020-letter-to-editors-myanmar-amber.pdf` and `haug-2020-palz-comment-svp-myanmar-amber.pdf`. This needs a decision before Prosphex ships.

---

## Area (a): details

Method: quotes were searched in `pdftotext -layout` text (whitespace, ligature, hyphenation and superscript citation numbers ignored). Printed page numbers come from the running headers and footers. Brauckmann 1996 is a scan, so its pages were rendered and read as images. Citations were checked on the Crossref API (incl. `update-to` and `relation`), Commons files on the Commons API (extmetadata), and coordinates on the PBDB API, all on 2026-12-14.

Counts (area a): PASS 3 · FIX 7 · DROP 1.

---

## 1. delitzschala-bitterfeldensis: FIX

Quotes (Brauckmann, Brauckmann & Gröning, read from page images):

- p. 49 locality "Boring in the northern part … (close to Bitterfeld), Germany.": OK.
- p. 49 age "Delitzschala bitterfeldensis has been collected from the lower part … Lower Carboniferous.": OK. The elided part is the plant list "- for example, Lyginopteris bartonicii … -".
- p. 49 branch "[Palaeoptera: Palaeodictyoptera: Spilapteridae Handlirsch, 1906]": OK.
- p. 51 "Delitzschala bitterfeldensis is the hitherto first exactly datable Lower Carboniferous pterygote insect.": OK. It sits under "Remarks." in section 2.1.
- p. 47 abstract "The oldest hitherto known species is …": OK. "an early Westphalian age for these species appears more likely": OK.
- p. 47 "the presence of several different orders already in the Namurian clearly suggests that the evolution of pterygotes started much earlier, at least in the early Devonian": OK.
- p. 50 Fig. 2A caption: OK, verbatim. It continues "(from C. Brauckmann & Schneider, 1995)", so it is a drawing taken from the describing paper.
- p. 48 Fig. 1: the Arnsbergian lies between the 325 and 320 m.y. marks. OK.

Facts:

- PBDB 132797: "Bore WISBAW 1315 Depth 517.6–517.78 m", 51.60 N 12.24 E (based on nearby landmark), Sandersdorf, Arnsbergian, 326.9–323.6 Ma. OK.

Citations:

- Not in Crossref (confirmed). Header: "Annales de la Société géologique de Belgique, T. 117, fascicule 1, 1994, pp. 47-56. Février 1996". OK. No licence is printed (checked the first and last pages).
- **FIX:** the describing paper is in Crossref. Brauckmann, C. & Schneider, J. (1996). A Lower Carboniferous insect from the Bitterfeld/Delitzsch area (Pterygota, Arnsbergian, Germany). _N. Jb. Geol. Paläont. Mh._ 1996(1): 17–30. https://doi.org/10.1127/njgpm/1996/1996/17. Add it to "Not readable" with this DOI. Still unread.
- **FIX (wording):** Prokop, Nel & Hoch 2005, "Discovery of the oldest known Pterygota in the Lower Carboniferous of the Upper Silesian Basin…" (_Geobios_ 38(3): 383–387, https://doi.org/10.1016/j.geobios.2003.11.006), claims "oldest" in its title and is unread.
  - Don't call Delitzschala flatly "the oldest winged insect".
  - Say "the oldest known in 1996, per Brauckmann et al." or "one of the oldest".

Pictures:

- Commons `Delitzschala bitterfeldensis BGR X 9216.png` was viewed. It is a real photo of the wings and abdomen and matches Fig. 2A.
  - Description: "BGR X 9216, scale bar 2mm, image credit C. Brauckmann. Cropped after Fig. 18 of Wolfe et al. (2016)". CC BY 4.0, from bioRxiv v2.
  - Crossref: 10.1101/044859 is CC BY 4.0.
  - The published version is Wolfe et al. 2016, "Fossil calibrations for the arthropod Tree of Life", _Earth-Science Reviews_ 160: 43–110, https://doi.org/10.1016/j.earscirev.2016.06.008. Crossref lists only an Elsevier user licence for it, not CC.
  - Use the preprint's CC BY 4.0, which is irrevocable. Credit Wolfe et al. 2016 (bioRxiv) plus "image C. Brauckmann", since the photo is third-party in a CC BY preprint (a small risk).
  - The number BGR X 9216 is not in any paper read. It comes from Wolfe et al. only.

Stage: 1. Brauckmann p. 50: "right wings (length of mesothoracic wing 11 mm)". Brauckmann p. 51: "pterygote insect".

## 2. rhyniognatha-hirsti: FIX (minor)

Quotes:

- Long et al. 2026: p. 1 ×5 OK; p. 8 "places Rhyniognatha outside crown-group Dicondylia…" OK; p. 7 "asymmetrical folds…" OK.
- Long p. 3 "symmetrical, short, triangular mandibles, each bearing four teeth (contra two, three and five" OK, with citation superscripts dropped (text: "two1, three5 and five2,3,10").
- Long Fig. 1 scale bars "50 μm" OK. NHMUK PI In 38234 OK (pp. 1, 10).
- Haug & Haug 2017: p. 1 abstract OK; p. 2 ×2 OK; p. 8 OK (the "Rhynignatha" typo is in the original); p. 10 OK; p. 11 ×2 OK.
- p. 2 "400 million years old" is said of Rhyniella praecursor, as the notes say. OK.

Citations:

- Long, E. J., Edgecombe, G. D., Koch, M. & Ma, X. (2026). _Sci. Rep._ 16: 37059, published 2026-09-18. CC BY 4.0, printed and in Crossref. No update-to or relation. OK.
- Haug & Haug 2017, PeerJ 5: e3402. CC BY 4.0, printed p. 1. OK.
- Engel & Grimaldi 2004, _Nature_ 427(6975): 627–630. OK.

Facts:

- PBDB 172777: 57.337 N, 2.85 W (estimated from map), Dryden Flags, Pragian 413.02–410.62 Ma. OK.
- **FIX:** label the age conflict. The paper says "ca. 408 Ma" (Long p. 1), which is younger than PBDB's Pragian bin. Show the paper's figure and label PBDB's as PBDB.
- Wording: "Flew: argued, and now rejected" is too strong. Long et al. say it "cannot be placed within crown-group Insecta". Haug & Haug say "cannot fully exclude an insect affinity". Prefer "flight no longer supported".

Pictures:

- `Rhyniognatha hirsti BMNH IN. 38234.png` was viewed. It is a real micrograph, crop (D) of Wolfe et al. 2016 bioRxiv Fig. 18, "image credit NHMUK", scale bar 200 µm, CC BY 4.0. It carries the same third-party-credit caveat as Delitzschala.
- `Overview of Rhyniognatha hirsti.png` is Haug & Haug Fig. 1 (A, C anaglyphs; B, D interpretations; E restoration), CC BY 4.0.
- **FIX:** `Rhyniognatha specimen.png` is only the interpretation drawing ("Interpretation of a specimen…", cropped from Fig. 1). It is not a photo and does not count.
- Best crop: Long 2026 Fig. 1a "Light micrograph" (CC BY).

Stage: none. There are no wings. Long p. 1: "cannot be placed within crown-group Insecta". Show it as the argued, wingless "oldest insect" claim, outside the wing colours.

## 3. meganeura-monyi: FIX

Quotes:

- Nel 2018 p. 1 ×3 OK. The "stem relatives" quote sits in the sentence "The largest insects to have ever lived were the giant meganeurids…".
- Nel p. 3 spines OK. Nel p. 3 "Meganeura monyi with its wingspan of ca. 700 mm" OK.
- Nel abstract p. 1 "With wingspans up to 71 cm" OK; it is about meganeurids as a group, as the notes say.
- Yang et al. 2023 Fig. 3 (p. 7) OK; the original has "(Brongniart, 1884) [42]".
- Yang p. 7: the subnodus in Meganisoptera supports stem-Odonata ("present in both Meganisoptera [17,26] (figure 3) and Nodialata"). OK.
- Harrison p. 1937 "Giant dragonflies … exceeding 70 cm in length" OK. In context it is part of their summary of Graham et al. 1995.
- Shear p. 1824 caption, "Gigantic Protodonata…" and "with a maximum wingspan of about 63 cm": verbatim.
  - **FIX:** the caption goes on "(original reconstruction by J. K.-P., based on "Titanophasma fayoli")", so it labels a reconstruction drawing.
  - Use the text instead, Shear & Kukalová-Peck 1990 p. 1820: "Meganeura monyi, from Commentry, France (Fig. 33), had a wingspan of about 63 cm, according to Carpenter (1960), and Meganeuropsis permiana reached 71 cm, probably at or near the limit of arthropod body form suitable for flight."
  - So the 63 cm is Carpenter's figure via Shear. This sentence also gives the Meganeuropsis 71 cm, which the notes thought only unread papers had.

Facts:

- PBDB 103635: Commentry (MNHN Brongniart coll.), 46.29 N 2.75 E (based on nearby landmark), Commentry Shales, Gzhelian 303.7–298.9 Ma. OK.

Citations:

- Yang, Ren & Béthoux 2023, _R. Soc. Open Sci._ 10(10): 230904. CC BY 4.0 printed (Crossref lists only RS TDM). OK.
- Nel, Prokop, Pecharová, Engel & Garrouste 2018, _Sci. Rep._ 8: 12141. CC BY 4.0. OK.
- No corrections on either.

Pictures:

- `Meganeura monyi MNHN R51142 2.jpg`: lectotype per Commons and per GBIF 417171976 (catalogue R51142, typeStatus "Lectotype", media CC BY 4.0). Yang calls it the "holotype". Use "type specimen", as the notes say. OK.
- `…R51142 3.jpg`: the same series and description, CC BY 4.0. Now checked.
- **FIX:** `Meganeura monyi type.jpg` (Ghedo, CC BY-SA 4.0, Galerie de Paléontologie, Paris) was viewed against R51142 2.jpg. It is the same slab, with the same outline, the same round blue label and the same "TYPE" label in the same places. So it shows the type itself on display, not a cast. It is usable but share-alike; still prefer R51142 2.jpg.
- `Meganeura monyi au Museum de Toulouse.jpg`: confirmed to be "Reassembled Arctotypus intermedius paratype imprint specimen LdLAP 392 … wingspan is 68 cm". Never use it for Meganeura (decisions agree).

Stage: 1. Shear p. 1824: "top aerial predators, superbly adapted to catch large prey on the wing".

## 4. meganeurites-gracilipes: PASS

Quotes:

- Nel p. 1: age, holotype and counterpart text, and the "Meganeurula selysii … over preparation" quote are OK.
- Nel p. 2 Fig. 1 "false 'mandibles' carved in matrix" OK.
- Nel p. 3: mandibles, "ca. 320 mm", "hawkers … rather than 'perchers'", nodal flexion, and no paranotal expansions are all OK. Superscripts were dropped (e.g. "canopy11,12").
- Nel p. 4 Erasipteroides: the text says "led previous authors to consider erroneously that this was characteristic of all giant dragonflies". OK as paraphrased.
- Shear p. 1824 Fig. 36 caption OK.

Facts: PBDB 121979: Commentry (MNHN later coll.), Gzhelian. OK.

Pictures: `Meganeurites gracilipes fossil.webp` matches Nel Fig. 3 exactly (holotype MNHN R53005, photo Gaelle Doitteau, scale bar 10 mm), CC BY 4.0. Commons tags it "License review needed", but the paper is CC BY 4.0, so OK. The restoration file is Fig. 4 and does not count.

Stage: 1. Nel p. 3: "meganeurids would have been 'hawkers', patrolling above large rivers…".

## 5. eugereon-boeckingi: DROP (per decisions.md)

Quotes were checked anyway, all verbatim:

- Shear p. 1817: "Four orders…", "wingspan 43 cm, possibly to 56 cm in Mazothairos…", and "permanently horizontally outstretched … gliding, still seen in Recent large dragonflies".
- Shear p. 1819: mouthparts and the beak "0.6 to 31 mm".
- Shear p. 1822 Figs 23–28 caption, including "Lower Permian, East Germany", "beak 31 mm long" and "Figs. 24–28 are all original reconstructions".

Facts: PBDB 127929 "Birkenfeld … Herr Böcking's iron pit at a hut ("Abenteuerhütte")", 49.65 N 7.165 E, Asselian–Sakmarian. This confirms the locality conflict.

Citation: Shear, W. A. & Kukalová-Peck, J. 1990, _Can. J. Zool._ 68(9): 1807–1834, 10.1139/z90-262. OK. **No licence is printed in the copy read.** The notes' "NRC Research Press copyright" is not printed there; Crossref lists only an NRC TDM licence. Treat it as all rights reserved.

## 6. mischoptera-douglassi-larva: FIX

Quotes (Prokop et al. 2019):

- Fig. 3a (p. 5) OK.
- **FIX:** the notes say the same caption dates Mazon Creek "Moscovian". In the caption, "Moscovian" belongs to panel (c), Lameereites sp. ROM 45546 ("ROM 45546, Moscovian, Mazon Creek"). Panel (a), HTP 1232, says only "Late Carboniferous".
- Fig. 2b (p. 4) OK ("HTP no. 1232"; scale bars "(a–e) 5 mm"). The p. 5 text quote is OK.
- Fig. 3 scale bars are "(a–f) 2 mm". OK.
- Shear p. 1819 "Megasecopteran and diaphanopterodean nymphs were shrouded in dense dorsal outgrowths (Fig. 18), but also had articulated wings and older nymphs could probably fly" OK.

Facts: PBDB 124839 ("Pit 11, Benson's"; Mischoptera sp.), 41.216 N 88.21 W, Carbondale Fm., Francis Creek Shale, Westphalian D 309.8–307.4 Ma. OK.

Citation: Prokop, Krzemińska, Krzemiński, Rosová, Pecharová, Nel & Engel 2019, _R. Soc. Open Sci._ 6(9): 190460. CC BY 4.0 printed. No corrections. OK.

Pictures:

- **FIX:** the copyright lines are Fig. 2 "(a) Royal Ontario Museum, (e) Natural History Museum" and Fig. 3 "(c) Copyright © Royal Ontario Museum, Toronto, (e) copyright © Natural History Museum, London". So the panels to avoid are 2a, 2e, 3c and **3e** (not 3f). Fig. 2b and 3a are fine to crop.
- Commons `Larvae and adults of Mischoptera.jpg` is Prokop 2019 Fig. 1. Its M. douglassi panels (b, c) are reconstructions, so it does not count. Confirmed.

Stage: 1, wing pads on a nymph. Prokop Fig. 3a: "meso- and metathoracic wing pads".

## 7. katosaxoniapteron-brauneri: FIX (dispute wording)

Quotes (Prokop et al. 2023):

- p. 8 material, locality and age OK. p. 3 wing-pad quote OK. p. 4 systematic position OK. p. 3 Fig. 1 caption and scale bars OK.
- p. 1 abstract ×3 OK. p. 2 "Nevertheless, the current scenario…" OK (superscripts "pterygotes8,9" dropped).
- p. 2 Holotype "Pal1242ab"; p. 8 material is Pal1242ab plus 9 more; p. 8 Museum am Schölerberg. OK.
- p. 2 "Superfamily Eugereonoidea, Family uncertain". OK.
- **FIX (used in the nymph dispute):** the notes say "(p. 4) the abdominal flaps show 'an anteromedial articulation and an anterior and broad posterior fusion … indicating their homology with developing wings'". In the paper (p. 4) this is about other larvae: "Detailed examination revealed an anteromedial articulation and an anterior and broad posterior fusion in larvae described from Sosnowiec in Poland indicating their homology with developing wings41." For Piesberg it says only: "The similar form and articulation in larvae of K. brauneri from Piesberg (Fig. 1f), indicate limited mobility."

Facts: PBDB 122518, Piesberg quarry, "Flöz Dreibänke" (Museum am Schölerberg coll.), 52.319 N 8.013 E, Westphalian D. OK.

Citation: Prokop, Rosová, Leipner & Sroka 2023, _Commun. Biol._ 6: 1262. CC BY 4.0. Crossref `relation.correction` points to an Author Correction, _Commun. Biol._ 7: 128 (2024), https://doi.org/10.1038/s42003-024-05803-8. It corrects only a grant number ("No. 18-03118S … should have been No. 21-05216S") and affects no fact. List it in the registry.

Pictures: none on Commons (search: 0 hits). Fig. 1a (holotype Pal1242 habitus, photo) and Fig. 2b–e (photos; 2a is line drawings) are CC BY. Fig. 6 is a reconstruction.

Stage: 1. p. 3: "clearly developing articular joint of mesothoracic wing pads".

## 8. srokalarva-berthei: FIX

Quotes (Haug et al. 2015):

- p. 1 ×6 OK.
- p. 2 "Middle Pennsylvanian" OK. p. 2 "The holometabolous identity … repeatedly has been questioned [11–13], but without examination of the fossil" OK; it is split across columns in the layout text. p. 2 "an informal designation provided by Kukalová-Peck [6]" OK.

Citation: Haug, Labandeira, Santiago-Blay, Haug & Brown 2015, _BMC Evol. Biol._ 15: 208. CC BY 4.0 printed p. 1.

- **FIX:** Crossref `relation.correction` points to the Erratum (2016), _BMC Evol. Biol._ 16: 169, https://doi.org/10.1186/s12862-016-0725-x, CC BY 4.0, read in full via Europe PMC PMC5000462.
  - It says the 2015 description "did not fully meet the criteria of availability as defined by the ICZN". The systematics are republished there.
  - It also says: "The date of publication of the nomenclatural acts is the date that this addendum has been published."
  - So the name dates from 2016. Cite the erratum alongside the 2015 paper.
- The erratum adds facts the notes lacked:
  - Size: "Elongate sclerotized arthropod of about 22 mm length".
  - Holotype: "Specimen MCP-322 is deposited in the Geology Department of the Field Museum of Natural History, Chicago".
  - Age: "late Moscovian Age, ca. 311 Ma".

Facts: PBDB 122493, Pit 11, Braidwood, Mazon Creek (FMNH coll.), 41.216 N 88.21 W (estimated from map), Westphalian D 309.8–307.4 Ma. OK.

Pictures:

- `Srokalarva berthei.jpg` is Fig. 1 (anaglyphs plus colour interpretations). Commons says CC BY-SA 4.0, but the source is CC BY 4.0. Credit it as CC BY 4.0 from the paper (decisions agree).
- `…2.jpg` is Fig. 4 reconstructions and does not count.
- For a plain photo, use paper Fig. 2a "Unpolarized, reflected light" (head only). The other panels are anaglyphs or interpretations. Fig. 5 (Metabolarva) is another taxon.

Stage: 1, by lineage only. The larva is wingless. p. 1: "nonreproductive and wingless larvae … from their reproductive and mostly winged adults". Flag: no wing on the specimen itself.

## 9. coleopsis-archaica: PASS

Quotes (Schädel et al. 2022; pdf page n = printed p. 494+n):

- p. 497: locality, age (297.0 ± 3.2; "late Asselian or earliest Sakmarian"), "oldest specimen that can unambiguously be identified as a beetle". OK.
- p. 498: "7.8 mm long … 2.5 mm". OK.
- p. 501: hind wings. OK.
- p. 495: the abstract quotes. OK.
- p. 505: "clearly underestimated". OK.
- "Humberg bed … uppermost part of the Meisenheim Formation (Odernheim Unit, M10 = L-O10) … Rotliegend … Saar-Nahe Basin" (p. 497). OK.

Facts: PBDB 156248, Grügelborn, 49.515 N 7.21 E, Meisenheim, Asselian 298.9–293.52 Ma. OK.

Citation: Schädel, Yavorskaya & Beutel 2022, _Arthropod Syst. Phylog._ 80: 495–510. CC BY 4.0 printed. No corrections. OK.

Pictures: `Coleopsis fossil.jpg` is Fig. 1 (holotype ZfB 3315, photos of part and counterpart), CC BY 4.0. Real specimen.

Stage: 1, hind wings. p. 501: "membranous hind wings … distinctly projects beyond the elytral apex". The paper does not test flight; the notes say so.

## 10. prosphex-anthophilos: FIX (minor)

Quotes:

- Grimaldi et al. 2019: p. 1 ×2 OK; p. 3 "macropterous, with forewing venation complete" OK; p. 3 "body length ca. 4.3 mm, excluding antennae" OK.
- Grimaldi p. 4 Fig. 1b,c caption OK. p. 6 CT quote OK. p. 8 age and "acquired by the AMNH from Burmese amber dealers" OK.
- Zhuang et al. 2022: p. 4 flight-muscle quote OK (the original reads "distinctively shrink-age"); p. 8 myofibrils quote OK.
- **FIX:** the measurements are on **p. 4**, not p. 3, and are given in μm: "head (including eyes) length 492.6 … Mesosoma length 829.1 … Gaster length 1084.2". The mm figures (0.49, 0.83, 1.08) are rounded conversions; say so.
- Zhuang: gyne YKLP-AMB-002; "lower Cenomanian (ca. 98.79 ± 0.62 Ma)" on p. 2. OK.

Facts: PBDB 111688, 26.359 N 96.72 E ("based on nearby landmark"). The comment reads "Coordinates for Noije Bum given by Selden et al. (2016)". OK.

Citations:

- Grimaldi, Peñalver, Barrón, Herhold & Engel 2019, _Commun. Biol._ 2: 408. CC BY 4.0. OK.
- Zhuang et al. 2022, _BMC Ecol. Evol._ 22: 146. CC BY 4.0. OK.
- No corrections on either.

Governance: decisions.md says to reuse the Feathered animals story's Kachin wording. No such wording was found in tracked `src/` or `docs/` (git grep "myanmar|kachin|burmese amber"). Its sources appear to be `papers/feathers/svp-2020-letter-to-editors-myanmar-amber.pdf` and `haug-2020-palz-comment-svp-myanmar-amber.pdf`. Locate the actual wording before building.

Pictures: `Prosphex anthophilos holotype.jpg`, "Microphotograph of the Prosphex anthophilos holotype in Burmese amber", CC BY 4.0. OK.

Stage: 1. p. 3: "macropterous, with forewing venation complete".

## 11. haidilaozhen-cuiae: PASS

Quotes (Yang et al. 2023):

- p. 7: locality, "subnodus decisively…", and "two complementary imprints … wing length 21.8 mm, width 3.5 mm; base narrow". OK.
- p. 1 abstract: "a new, 315 Ma occurrence", "butter knife-shaped wing … predator avoidance", "Conamina therefore likely evolved…". OK.
- Fig. 2: (a) is a drawing, (b) a photograph. OK.

Facts: PBDB 231946, Peacock 1 outcrop, Xiaheyan, 37.4375 N 105.04 E, Yanghugou, Westphalian C 314.6–309.8 Ma. OK. It is consistent with the paper's "early Moscovian (Bolsovian)".

Pictures: no Commons image; only the paper PDF is on Commons. Fig. 2b is a CC BY crop.

Stage: 1. p. 1: "slow speed flight".

---

## Disputes

### Oxygen (Harrison 2010; Clapham & Karr 2012; Nel 2018): PASS

- Harrison, all verbatim:
  - p. 1937: abstract; "all the models agree…" (original "all the models", the notes drop "the"; trivial).
  - p. 1938: "critical analysis … sampling artefact"; "The majority of Permo-Carboniferous insects were not giants".
  - p. 1943: niche displacement and size-selection.
  - p. 1944: Conclusions, "sea gulls" and "wealth of plausible mechanisms by which aPO2…".
- Clapham & Karr:
  - p. 10927: abstract and caveat, verbatim (r = 0.54, P = 0.002; P = 0.42).
  - p. 10928: maneuverability; the 230–200 Ma breakpoint "weakly supported (Akaike weight 0.24)". OK.
- Nel p. 3: the predators quote. OK.
- Crossref:
  - Harrison, Kaiser & VandenBrooks 2010, _Proc. R. Soc. B_ 277(1690): 1937–1946. Printed "This journal is © 2010 The Royal Society". OK.
  - Clapham & Karr 2012, _PNAS_ 109(27): 10927–10930. No licence is printed in the copy read; the notes' "PNAS copyright" is unprinted, so treat it as all rights reserved.
  - No corrections on either.

### Palaeozoic nymph wings: FIX

- Shear p. 1817 and p. 1819 quotes are verbatim.
  - Nuance to add: the same paper also says (p. 1817) of ancestral pterygotes "Younger nymphs were probably originally aquatic or semiaquatic and used the protowing-winglet series for respiration and swimming".
  - And (p. 1820): "All or most Paleozoic young nymphs were aquatic, using as gills the articulated, probably movable, appendages homologous to wings".
  - So Kukalová-Peck's "strictly terrestrial" is a claim about the sucking Palaeoptera (palaeodictyopterids etc.), not about all nymphs. Word the dispute that way.
- Prokop 2023:
  - p. 3 OK.
  - **FIX:** the p. 4 quote is about Sosnowiec larvae (see find 7). Correct it to: "Detailed examination revealed an anteromedial articulation and an anterior and broad posterior fusion in larvae described from Sosnowiec in Poland indicating their homology with developing wings" (p. 4).
- Prokop 2019: abstract p. 1 verbatim; p. 6 "cannot be entirely ruled out" OK; Wootton p. 2 OK.
- **FIX (decisions.md: "Rosová 2020 thesis: not a source"):** delete the Rosová 2020 thesis quote and its _Tchirkovaea_ summary from this dispute. Say only that Prokop et al. 2017 (_Curr. Biol._ 27(2): 263–269, 10.1016/j.cub.2016.11.021, Crossref OK) is unread and is cited through Linz & Tomoyasu 2018.
- No other place in notes-a relies on the thesis.

---

## Area (b): details

## Area (b): pterosaurs (notes-b-pterosaurs.md, finds 1–10)

Method: every quote was matched against `pdftotext` output (layout and raw), ignoring ligatures, hyphenation and whitespace. Printed pages were taken from the page headers and footers. PMC HTML sections were located by heading. All 14 DOIs were checked on Crossref (`curl -4`), including `update-to`, `relation` and `updated-by`. PBDB collections were fetched by `coll_id`. Commons files were read with `prop=imageinfo&iiprop=extmetadata`, and the doubtful ones were viewed as thumbnails.

---

### 1. `seazzadactylus-venieri`: FIX

- **Quotes.** All are verbatim. Pages are OK (PeerJ article pages x/59) except:
  - **FIX.** "The left maxilla is complete and is 33.2 mm long" is on **p. 9**, not p. 10.
  - **FIX.** "the Bremer values for the nodes within it are low" is on **p. 50**, not p. 42. The full sentence: "It is premature to give a name to and a definition of the clade containing Seazzadactylus venieri, because the Bremer values for the nodes within it are low (Fig. 24)."
  - The wing-phalanx quote runs over pp. 37–38. The rest is OK: p. 1 (×3), p. 2 (×2), p. 3, p. 4, p. 5, p. 7 (×2), p. 33 (×2), p. 42 (×2).
- **Facts.** PBDB 205840 is Seazza Brook: 46.398827 N, 12.864845 E, Dolomia di Forni, Norian, 227.3–205.7 Ma. PBDB 59639 is Cene, Zorzino Limestone: 45.783 N, 9.817 E, Alaunian (215.38–211.18 Ma). Both are OK.
- **Citation.** Crossref matches: Dalla Vecchia, PeerJ 7:e7363, 2019-07-25. No updates. **Licence:** "Distributed under Creative Commons CC-BY 4.0" (p. 1). OK.
- **Pictures.**
  - `Seazzadactylus venieri.jpg`: MFSN 21545 holotype photo, 600×532, CC BY 4.0. OK.
  - `Seazzadactylus.png`: Figs 1 and 2 (photo left, drawing right), 7181×3191, CC BY 4.0. OK.
  - `Eudimorphodon.jpg`: "MCSNB 2888, the holotype specimen of Eudimorphodon ranzii", CC BY 2.0, Tommy from Arad via Flickr. OK; a different specimen, as the notes say.
  - `Eudimorphodon ranzii.jpg`: Bergamo, no number, CC BY 3.0 (Luigi Chiesa). OK.
- **Stage 2.** "Wing phalanx 3 is the longest and wing phalanx 1 the shortest … the proximal part of wing phalanx 1 is enlarged and bear a robust extensor tendon process" (pp. 37–38). The paper never discusses flight, so "flew" rests on the pterosaur body plan.

### 2. `lagerpetids-pterosaur-kin`: FIX

- **Quotes.** All are verbatim; superscript citation numbers are dropped silently. Pages are the RERO copy's: p. 1 (×4), p. 2 (×2), p. 4 (×4), p. 5 (×5).
  - Page numbering is settled. The RERO file is the **publisher-typeset version** ("Published in 'Nature 588(7838): 445–449, 2020'", and it carries "© The Author(s), under exclusive licence to Springer Nature Limited 2020"). It is not an accepted manuscript. So RERO pp. 1–5 = Nature pp. 445–449, and notes-b ("p. 1 = Nature p. 445") is right. notes-d's label "accepted MS" is wrong (flag for area d).
- **Facts.** The specimen numbers (ULBRA-PVT059, PVL 4625, PVL 4619, PULR 06, GR 238, TMM 31100-1334, UA 10618) all appear in the captions. PBDB 13271 (Chañares River): −29.823055, −67.820557, Ladinian, 241.464–237 Ma. OK.
- **Citation.** Crossref matches (Nature 588(7838): 445–449, 2020-12-17, 18 authors). No updates. **Licence:** as above, not CC.
- **Pictures.**
  - **FIX.** In `Brazilian Lagerpetidae diversity.jpg` (CC BY 4.0, Garcia & Müller, from An. Acad. Bras. Ciênc. doi:10.1590/0001-3765202520240844), panel **b is a black skeletal silhouette**, not a photo; I viewed it. The _Ixalerpeton_ ULBRA-PVT059 photo panels are **c, d, f, h, i** only. Panel c is "digitally articulated" (a composite), so say so if it is used.
  - `Ixalerpeton models.jpg`: public domain (ULBRA Flickr). The notes call it models; the description does not say. Keep it out, as the notes do.
- **Stage.** None. Show them as "nearest kin, no wings" (decisions.md), backed by "a group of cursorial, non-volant dinosaur precursors" (p. 1) and "Lagerpetid girdles and limbs lack features correlated with the flying behaviour of pterosaurs" (p. 5).

### 3. `jeholopterus-wing-membrane`: FIX

- **Quotes.** All are verbatim (PMC HTML).
  - **FIX, section.** "an almost complete skeleton" is in **1. Introduction**. Only "except for the tail, all bone elements are present (Wang et al. 2002)" is in 3. Description. The notes join them under "Description, General aspects".
  - The 90 cm wingspan is Kellner citing Wang et al. 2002: "a rather large anurognathid with a wing span of 90 cm (Wang et al. 2002)".
  - The pycnofibre thickness "0.2 and 0.5 mm" is said of "type C fibres", which the paper's section "(f). Integumental covering (pycnofibres)" identifies as the pycnofibres. OK.
  - The other sections are OK: Abstract, Introduction, Discussion (Peters; "extends up to the ankle"; actinofibrils; Ji & Yuan), Conclusions (ankle).
- **Facts.** PBDB 27891 is "Daohugou (IVPP collection)": 41.316387, 119.238609, "stated in text", Early Callovian, 165.3–161.5 Ma. PBDB lists the formation as Tiaojishan. Elgin et al. 2011 p. 104 Fig. 3B caption reads "IVPP V 12705, Lower Yixian Formation (Early Cretaceous)". Verbatim, so show it as argued, per decisions.md.
- **Citation.** Crossref matches (Proc R Soc B 277(1679): 321–329, 2010). No updates. **Licence:** "© 2009 The Royal Society" (PMC header). Not CC.
- **Pictures.**
  - `Jeholopterus fossil.jpg` (488×356): I viewed it, and it **is Elgin et al. Fig. 3B (IVPP V 12705)**, confirmed against the rendered p. 104.
  - **FIX, licence.** Commons tags it **CC BY-SA 4.0**. The Elgin PDF prints no licence, but APP's article page (app.pan.pl/article/item/app20090145.html) says: "This is an open-access article distributed under the terms of the Creative Commons Attribution License". Credit it as **CC BY (APP)**, not BY-SA.
  - `Jeholopterus sp.jpg`: I viewed it. It is the greyscale Elgin Fig. 5B1 photograph, _Jeholopterus_ sp. (Ji & Yuan 2002), a different specimen. Same licence note.
- **Stage 2.** "the configuration observed in Jeholopterus might have allowed subtle changes in the membrane tension during flight, resulting in more control of flight movements" (Abstract).

### 4. `rhamphorhynchus-dark-wing`: PASS

- **Quotes.** All are verbatim. The pages are right: APP printed pages = PDF page + 98, giving p. 99 (×2), p. 101, p. 102 (×2), p. 103 (×4), p. 104.
- **Extra context.** Elgin p. 102 names the Marsh specimen as **YPM 1778**: "The Rhamphorhynchus specimen (YPM 1778) of Marsh (1882) is also of little use as the proximal portion of the membrane is not preserved". So the Yale photo shows the other 1882 fossil, and its wing base is not preserved. Caption it accordingly.
- **Facts.** PBDB 29012 is "Solnhofen (Uppsala Collection)": 48.900002, 11.17, Early Tithonian, 149.2–145.06 Ma. It is generic, as the notes flag.
- **Citation.** Crossref matches (APP 56(1): 99–111, 2011-03). No updates. **Licence:** none printed in the PDF; APP's article page states "Creative Commons Attribution License" (no version given). The notes' "none printed" is accurate, but the page licence should be added.
- **Pictures.**
  - Fig. 3A is a **photograph** of the Dark Wing, JME SOS 4784 (caption: "Selected photographs of pterosaur specimens …"). It is usable under APP's CC BY with credit.
  - `Rhamphorhynchus YPM.jpg`: "Marsh Specimen … YPM VP 1778", Yale Peabody, CC BY 4.0, Skye McDavid. OK.
  - `Rhamphorhynchus munsteri.jpg`: "YPM 1778" but photographed at the "Musée d'histoire naturelle de Bruxelles", CC BY-SA 3.0. It is a cast or mislabelled; the flag stands.
- **Stage 2.** The Dark Wing "allows for ultra−violet light to pick out muscle facia and a vascular system within the wing itself" (p. 103).

### 5. `anurognathid-pycnofibres`: PASS

- **Quotes.**
  - Yang 2019 AAM (CORA; PDF page 1 is the cover): all verbatim on PDF pp. 4, 5, 6, 10 and 11, as the notes give them.
  - Yang 2020 AAM: the five arguments are verbatim on PDF **p. 2**; "We refute all five" is on p. 3; "the most parsimonious … feathers" is on p. 4. The notes say "AAM pp. 1–2": correct this to pp. 2–4.
  - The Unwin & Martill side is clearly labelled as Yang's paraphrase, which satisfies decisions.md.
  - Note the hedge context: "This confirms that feather-like structures arose in the Early or Middle Triassic" is immediately followed by "We present these modelling data with caution, however, for two reasons". The notes keep both.
- **Facts.** PBDB 91265 (Mutoudeng): 40.483334, 119.366699, Tiaojishan, Late Bathonian–Early Kimmeridgian. PBDB 27891 as in find 3. OK.
- **Citation.**
  - Crossref matches Yang 2019: Nat Ecol Evol 3(1): 24–30, published online 2018-12-17.
  - Crossref matches Yang 2020: 4(12): 1592–1593.
  - Crossref matches Unwin & Martill: 4(12): 1590–1591.
  - None has updates.
  - **Licence** (both AAMs): "© 2019 Springer Nature …" and "© 2020, The Author(s), under exclusive licence to Springer …". Not CC.
- **Pictures.** None on Commons. Link only.
- **Stage 2.** Anurognathids are pterosaurs. The covering "might have functioned in streamlining the body surface in order to reduce drag during flight" (AAM PDF p. 11).

### 6. `darwinopterus-modularis`: PASS

- **Quotes.** All Lü 2010 quotes are verbatim. Sections:
  - 2(d), Locality and horizon: "Linglengta …"
  - 2(b), Holotype; 2(c), Referred specimen
  - 2(f), Description: forgeries; skull and forelimb lengths
  - 3, Discussion: "aerial predator"; the Monofenestrata clade; the reanalysis
  - The notes' reading of the reanalysis is correct. Coding only head and neck puts it in Pterodactyloidea; removing head and neck puts it next to Rhamphorhynchidae.
- **Facts.**
  - The paper spells the locality **"Linglengta"**; PBDB 92421 is "Daxishan, Linglongta": 40.868057, 119.991112, "stated in text", Late Bathonian–Early Kimmeridgian, 168.2–152.21 Ma. Note the spelling difference.
  - The egg specimen is **ZMNH M8802**, not the holotype ZMNH M8782.
- **Egg count, settled?** **No.**
  - I grepped every read text (all of `papers/flight/` plus the Yang 2019 and 2020 AAMs, Falk 2016 and Cincotta 2022). The **only** paper that mentions a _Darwinopterus_ egg is Unwin & Deeming 2019, 4. Discussion (b): "Two eggs preserved in association with a specimen of Darwinopterus modularis (ZMNH M8802) provide direct evidence for egg size and morphology at oviposition [5, 7]. The EER for these eggs (1.45–1.56) …".
  - Ref 5 is Lü et al. 2011 (Unwin and Deeming are its co-authors). Ref 7 is Wang X et al. 2015, An. Acad. Bras. Ciênc. 87: 1599–1609, doi:10.1590/0001-3765201520150364 (unread).
  - No read paper says "an egg". The singular comes only from the unread Lü 2011 abstract, and the Crossref title "An Egg-Adult Association, Gender, and Reproduction in Pterosaurs" is not a count.
  - Decision stands: state no count. Safe wording: "an egg-adult association, ZMNH M8802 (Lü et al. 2011, unread)".
  - Unwin & Deeming's ref list gives Lü 2011 the title "An egg-adult association and its implications for pterosaur reproductive biology". Crossref has "… Gender, and Reproduction in Pterosaurs". Use Crossref's.
- **Citation.**
  - Crossref matches Lü 2010 (277(1680): 383–389, 2010-02-07) and Unwin & Deeming 2019 (286(1904): 20190409).
  - Crossref matches Lü 2011: Science 331(6015): 321–324.
  - None has updates.
  - **Licence:** Lü 2010 "© 2009 The Royal Society"; Unwin & Deeming "© 2019 The Author(s) Published by the Royal Society. All rights reserved." OK.
- **Pictures.**
  - `Darwinopterus.jpg` (CC BY-SA 4.0, Didier Descouens, 2010): I viewed it. It is a real slab, but there is no number or museum. Lü 2010 notes "a further four more or less complete specimens from the same locality … have not yet been accessioned in public collections". It may be an unaccessioned or commercial specimen. Use it only as "a _Darwinopterus_ specimen", or not at all.
  - `Darwinopterus-Paleozoological Museum of China.jpg`: "Holotype skeleton of Darwinopterus linglongtaensis". A different species, as the notes say.
  - The egg file reads "Cast of a fossil Darwinopterus egg … found in the Yixian Formation … about 125 million years ago". It is a cast with a wrong caption, as the notes say. Do not use it.
- **Stage 2.** "we suggest that Darwinopterus may have been an aerial predator" (Discussion). The fifth toe "supported a flight membrane (cruropatagium)" (Introduction).

### 7. `hamipterus-eggs-embryos`: FIX

- **Quotes.** All are verbatim. The IVPP PDF is the Science reprint, pages "x of 5" with the footer "Science 358, 1197–1201"; PDF p. n = 1196 + n.
  - **FIX.** "a complete lower jaw (~16.89 mm long)" is on **p. 1197**, not 1198.
  - **FIX.** "No teeth were found in any of the embryos" is on **p. 1197**, not 1198.
  - **FIX.** "wing elements show ossified shafts but still unformed articulations" is on **p. 1197** (last lines of the page), not "pp. 1198–1200".
  - "newborns … parental care" is on p. 1200. OK, but the original has a citation inside: "…than advocated for flying reptiles in general (6) and probably needed some parental care." Mark the omission.
  - The rest is on p. 1197. OK.
- **Unwin & Deeming quotes.** All verbatim.
  - **FIX, section.** "an ornithocheirid pterosaur" is in **3. Results (a) Egg size and morphology**, not Discussion. The full text: "More than 300 eggs have been reported for H. tianshanensis, an ornithocheirid pterosaur from the Lower Cretaceous of China".
  - The other quotes are in 4. Discussion, OK. "super-precocial" is also in the Abstract.
- **Facts.** PBDB 58103 (Hami): 42.818501, 93.524918, Shengjinkou, Valanginian, 137.05–132.6 Ma. OK. The eggs counts (215, "up to 300"), the 42 eggs with content, and the 16 with embryos (38%) are OK.
- **Citation.** Crossref matches (Science 358(6367): 1197–1201, 2017-12). No updates. **Licence:** "Copyright © 2017 The Authors, some rights reserved; exclusive licensee American Association for the Advancement of Science". OK.
- **Pictures.**
  - `Hamipterus tianshanensis egg.jpg`: "Fossilized egg of Hamipterus tianshanensis at the Paleozoological Museum of China", CC BY 4.0, Jonathan Chen, uploaded 2026-07-07, no number. Original versus cast is not stated: say "museum specimen, number unstated".
  - `Hamipterus-Paleozoological Museum of China.jpg`: "Paratype skull …", CC BY-SA 4.0. OK.
- **Stage 2.** Can the hatchlings fly? Argued both ways. Adults are pterosaurs. Wang: "newborns were likely to move around but were not able to fly" (p. 1200). Unwin & Deeming: "provide new support for the idea of super-precocial flight ability in pterosaurs" (Discussion).

### 8. `crayssac-landing-trackway`: PASS

- **Quotes.** All are verbatim. Sections:
  - Abstract: stalled to land; the landing sequence.
  - 1. Introduction: Pterosaur Beach; "more than thirty"; "typically walked quadrupedally".
  - 2. Results: CR01.02; pes length; no fifth digit; the Fig. 1 caption's "difficult to photograph".
  - 4. Discussion: swim-landing.
  - 5. Conclusions: "without eliminating other possibilities"; "none of the several dozen …".
  - Small nuance: the paper says the track "generally confirms their predictions, although it differs in some details".
- **Facts.** PBDB 94549 (Crayssac quarries): 44.5, 1.316667, "estimated from map", Cazals, Early Tithonian. OK.
- **Citation.** Crossref matches (276(1674): 3881–3886, 2009-11-07). No updates. **Licence:** "© 2009 The Royal Society". OK.
- **Pictures.** I did not fetch the Fernbank file again for content. Its description is "Atlanta, Georgia, USA. Complete indexed photo collection at WorldHistoryPics.com." (public domain, Gary Todd). It gives no origin for the tracks, so they are not Crayssac, as the notes say.
- **Stage 2.** It is a trace fossil of a pterodactyloid. "The trackway shows that pterosaurs stalled to land, a reflection of their highly developed capacity for flight control and manoeuverability" (Abstract).

### 9. `quetzalcoatlus-giants-launch`: FIX

- **Witton & Habib quotes.** All are verbatim; PLoS printed pages = PDF pages. p. 1 (×3), p. 2 (×4), p. 3 (×2), p. 12. The Chatterjee & Templin sentence starts on p. 1 ("Chatterjee and Templin [19] insist that giant pterosaurs can fly, but") and ends on p. 2.
  - **FIX, meaning.** The notes say that once corrected the _Hatzegopteryx_ humerus "measures '80 mm'". The 80 mm is the **anteroposterior diameter of the humeral shaft**, not a length. Correct quote, p. 3: "When the distortion of the humerus is corrected for, the actual anteroposterior diaphysis dimension measures 80 mm, a figure matching that of Q. northropi and an indication that the two taxa were of very similar size."
- **Habib quotes.** All are verbatim. Printed page = PDF page + 155.
  - **FIX, page.** "all three representative pterosaur species have estimated structural strength ratios well above those seen in any of the sampled birds" is on **p. 163** only, not "pp. 163–164".
  - The rest is OK: p. 159 (×3), p. 165.
  - "no less parsimonious" is on p. 159 (abstract) and also in the Conclusions (p. 165).
  - The three taxa _Anhanguera_, _Zhejiangopterus_ and _Dorygnathus_ are confirmed.
- **Longrich quote.** p. 29, OK.
- **Facts.** PBDB 85190 (TMM 41047, Tornillo Flat): 29.438757, −103.159576, Javelina, Late Maastrichtian, 72.2–66 Ma. OK.
- **Citation.** Witton & Habib: Crossref matches (PLoS ONE 5(11): e13982, 2010-11-15). No updates. **Licence:** "Copyright: © 2010 Witton, Habib … Creative Commons Attribution License". Habib 2008: no DOI; "urheberrechtlich geschützt" printed. OK.
- **Pictures.**
  - **FIX.** **Witton & Habib Fig. 3A is a drawing, not a photograph.** I rendered PDF p. 8 at 120 dpi and viewed it: a stippled pen illustration. The caption, verbatim: "Figure 3. Dorsal views of giant and tiny pterosaur humeri. A, Quetzalcoatlus northropi (10–11 m wingspan); B, Pteranodon (7 m wingspan); C, Pterodactylus (45 cm wingspan). Note that each bears a large deltopectoral crest (dp) and robust extremities. Scale bars represent 100 mm (A and B) and 10 mm (C). A and C, from Witton et al. [121]; B, modified from Bennett [12]."
  - **FIX.** Fig. 1C (_Quetzalcoatlus_ sp. humerus, p. 3) is **also a drawing**, and it is third-party: "C, from Padian and Smith [77]". Do not use it as a specimen photo.
  - So there is **no specimen photo** of _Q. northropi_ among the sources. The only Commons file is `Cast of Quetzalcoatlus northropi humerus 01 …` (CC BY-SA 2.0, Tim Evanson), which says "Cast" in its own description. Use it labelled "cast", or no picture.
- **Stage 2.** Flight argued. "giant pterosaurs were not flightless" (Witton & Habib, p. 1), against Henderson's view, quoted on p. 2.

### 10. `alcione-elainus`: FIX

- **Quotes.** All are verbatim. p. 1 (abstract: "Only a single family …" and "These patterns suggest an abrupt mass extinction …"), p. 2 (Signor-Lipps), p. 4 (×2), p. 10 (×3), p. 14 (×5), p. 16, p. 29. OK.
- **Facts.** PBDB 193774 (Sidi Daoui, middle Couche III): 32.875, −6.620833, Late Maastrichtian. OK.
- **Citation.** Crossref matches (PLoS Biol 16(3): e2001663, 2018-03-13), but there is an **`updated-by` correction**: 10.1371/journal.pbio.1002627 (2018-04-11). The article was "republished on March 28 2018":
  - Fig. 1B's satellite image was replaced ("not available for publication under the Creative Commons Attribution License").
  - **Fig. 6C, Fig. 11C, Fig. 11E and Fig. 11F contained an incorrect scale bar.**
  - Fig. 20 had a typo.
  - The local PDF's CreationDate is 2018-03-24, so it is the **pre-correction** version. **FIX:** cite the correction alongside the paper. Do not take scale bars from Fig. 6C or Fig. 11 of the local PDF; download the current version before cropping.
- **Licence.** "© 2018 Longrich et al. … Creative Commons Attribution License". OK.
- **Pictures.**
  - The Commons Fig. 6 file (FSAC-OB 2 holotype; CC BY 4.0) was uploaded 2018-04-15, after the republication. Panels A and E (recommended) are not among the corrected ones.
  - `Alcione right humerus.PNG` is Fig. 9, FSAC-OB 5, a different specimen. OK as noted.
- **Stage 2.** "Alcione may have been adapted for relatively fast flapping flight compared to other nyctosaurids" (p. 14).

### Decisions.md, area (b): compliance

- **Lagerpetids** are shown without wings. The notes comply.
- **Darwinopterus egg:** the decision stands. Only "Two eggs" appears in any read paper, from Unwin & Deeming, two of the Lü 2011 co-authors, citing Lü 2011 and the unread Wang 2015. The primary paper is unread, so state no count.
- **Pycnofibres:** labelled as Yang 2020's summary. OK.
- **Daohugou age:** shown as argued (Kellner, Elgin caption, Yang; PBDB Early Callovian). OK.
- **Pictures:** casts, the miscaptioned egg and the Brussels "YPM 1778" are flagged. The Yale photo is labelled as another specimen. Add: no _Q. northropi_ photo exists among the sources (Fig. 3A and Fig. 1C are drawings).
- **Out of scope:** notes-d calls the Ezcurra RERO file an "accepted MS". It is the typeset Nature version, and the page numbers 1–5 = 445–449.

---

## Area (c): details

## Area (c): bats, birds, dead ends (notes-c-bats-birds.md)

Method: each quote was searched in `pdftotext` output after normalising whitespace, hyphens, quote marks and ligatures. Page numbers were mapped from each PDF's printed folios: Hand 2023 HAL PDF p. n+2 = article p. n; Dececchi 2020 PDF p. n+1 = p. n; Smith 2024a PDF p. n = p. 858+n; Smith, Rabenstein & O'Keefe 2024 PDF p. n = p. 976+n. Citations were checked on Crossref on 2026-12-14, with `filter=updates:<doi>` for corrections and retractions; none was found for any paper below. Commons files were read through the API (extmetadata). PBDB collections were read from `colls/single`.

Counts: PASS 2, FIX 8, DROP 2.

---

### 1. `icaronycteris-gunnelli`: PASS

- Quotes (Rietbergen 2023; PDF page = printed page, 20 pp.): holotype and paratype descriptions p. 3 OK; locality string p. 5 OK (41°51.872′ N, 110°40.491′ W = 41.8645, −110.6749, conversion OK); "51.98 ± 0.34 Ma" p. 5 OK; "51.98 ±0.35 Ma" abstract p. 1 OK. **The discrepancy is real, inside the paper.** "earliest confirmed records … (Ypresian; 56–47.6 Ma)" p. 2 OK; "oldest two bat skeletons known" p. 16 OK; "well-developed wing skeleton…" p. 11 OK; diagnosis p. 6 OK; "only mammals capable of true powered flight…" p. 2 OK; "smallest known chiropteran…" p. 6 OK; "22.5–28.9 g" p. 15 OK; forearm 40.6 vs 43.5 mm p. 15 OK; "sister to Icaronycteris index", "form a clade distinct…" p. 1 OK.
- Citation (Crossref): Rietbergen TB, van den Hoek Ostende LW, Aase A, Jones MF, Medeiros ED, Simmons NB; PLOS ONE 18(4) e0283505; 2023-04-12. Matches. No updates. Licence: CC0 printed p. 1; Crossref also CC0.
- Pictures: `Fossil holotype of Icaronycteris gunnelli (AMNH FM.145747A) dorsal view.jpg`: "Photograph of fossil FM.145747A … cropped from Figure 1A of Rietbergen et al.", tagged CC BY 4.0 (992×1382). It is the real holotype. The paper is CC0, so credit it as CC0, from Rietbergen et al. 2023. `Icaronycteris gunnelli 02.jpg`: see find 2. It is not the paratype; avoid it.
- Stage 4: "Like other known Eocene bats, I. gunnelli has a well-developed wing skeleton with elongated hand and finger bones" (p. 11).

### 2. `icaronycteris-index`: FIX

- Quotes: "Details of the collection locality … are not clear…", "all three sources agree … 18-inch layer", "Our stratigraphic analysis indicates no overlap…" p. 16 OK; "24–27 g" p. 15 OK (the paper cites ref 47 for it); "~71%" p. 11 OK (that is I. index; I. gunnelli is ~76%); "the definitive geographic distribution … restricted to North America", I. sigei "may in fact be a crown bat", "Chiroptera incertae sedis" p. 14 OK; WDC-CGR-115 p. 7 OK.
- **FIX (pictures):** `Icaronycteris index.jpg` (Andrew Savedra, CC BY-SA 2.0, "Icaronycteris, ROM", 2008) and its derivative `Icaronycteris gunnelli 02.jpg` (CC BY-SA 2.0, "Fossil of Icaronycteris index in the Royal Ontario Museum") show a skeleton in dorsal or ventral view, wings folded at both sides, with a long straight tail. Rietbergen Fig 3 (ROM 52666, the I. gunnelli paratype, p. 6) is in lateral view with both wings to one side. **They are different specimens.** Correct text: "a ROM bat skeleton of unstated number; not the I. gunnelli paratype; identity unverified (Rietbergen lists ROM 52666, I. gunnelli, and ROM 55351, Onychonycteris, at the ROM, but no ROM I. index); do not use."
- `WDC - Icaronycteris index.jpg`: CC BY 4.0, "Two slabs of Icaronycteris index from the Eocene Green River Formation of Wyoming", Wyoming Dinosaur Center. The link to WDC-CGR-115 is an inference; the description names no number. Usable only as "an I. index at the WDC".
- `Icaronycteris index holotype cast.jpg`: CC BY-SA 4.0, "AMNH 39501 … Gift of G. L. Jepsen … 1966". The word "cast" is only in the file name; the holotype is YPM-PU 18150, so this is a cast. OK.
- `Icaronycteris index NHMLAC.jpg`: CC BY-SA 4.0, "Cast of a fossil of Icaronycteris index … LACM 7703/154015". It is a cast. OK.
- `Icaronycteris fossil at AMNH.jpg`: CC0, "Fossil of Icaronycteris index holotype at the American Museum of Natural History". The holotype is at Yale (YPM-PU 18150), so this is a cast or a mislabel. The flag is OK.
- Citation: as find 1. Stage 4: "Bats are also the only mammals capable of true powered flight, an adaptation that evolved early in the history of the chiropteran lineage" (p. 2). The paper gives no wing quote specific to I. index beyond the ~71% ratio.

### 3. `onychonycteris-finneyi`: FIX

- Quotes: Rietbergen "Both known specimens … (ROM:…55351A & AMNH:FM:142467) … were found in the American Fossil Quarry", "16.5 cm below the Tri-ash layers", "below the '13-inch layers' about 91 cm above the 'Red line ash'" p. 16 OK; "more frequently been recovered as the earliest diverging stem bat", "never recovered as the most basal bat…" p. 14 OK. Hand: "the absence of laryngeal echolocation in the 52 mya Onychonycteris finneyi" and "(but see Veselka et al.)" p. 2 OK. In context Hand lists a range of views ("from the absence … to near-modern capabilities…"); it is not Hand's own finding. "In non-echolocating pteropodids and Onychonycteris, the petrosal is instead fused or sutured…" p. 8 OK; "is greater than in Onychonycteris, Icaronycteris, and Archaeonycteris spp." p. 8 OK; "deepest divergence … (95% HPD interval: 66.9–58.9 mya)" p. 8 OK. Thiagavel "(~52.5 mya)" and "possessed the tympanal bone connection necessary for sonar target ranging, the cochlea suggests…" p. 6 OK (a reference number, 11, between the clauses is omitted, which is fine).
- **FIX 1 (locality):** PBDB 78672 is "Finney Quarry" (41.8167, −110.5333; confirmed). The paper places both specimens in the American Fossil Quarry, whose coordinates it prints: "N41˚51.872' W 110˚40.491'" (p. 5) = 41.8645 N, 110.6749 W. Use the paper's quarry and coordinates; if PBDB is kept, label it as PBDB's "Finney Quarry".
- **FIX 2 (Thiagavel framing):** under "Maybe yes", give the whole sentence, which cuts both ways: "while paleontological evidence suggests that the oldest known fossil bat, the insect-eating Onychonycteris finneyi (~52.5 mya), possessed the tympanal bone connection necessary for sonar target ranging, the cochlea suggests frequency discrimination and upper frequency sensitivity inferior to that of most extant LE bats" (p. 6). Do not repeat its "oldest known fossil bat", which Rietbergen 2023 (I. gunnelli) supersedes.
- Citations: Thiagavel J, Cechetto C, Santana SE, Jakobsen L, Warrant EJ, Ratcliffe JM (2018) Nat. Commun. 9: 98, 10.1038/s41467-017-02532-x. Crossref matches; CC BY 4.0 printed and on Crossref; no updates. Hand: see find 5.
- Pictures: `Onychonycteris finneyi Fossil Butte National Monument.jpg`: CC BY 2.0, Matthew Dillon; the description is generic text about the Monument. "Unverified, possibly a cast" is right. `Onychonycteris NT small.jpg`: Nobu Tamura life restoration (CC BY-SA 4.0), so it does not count. Rietbergen Fig 2A is an "Illustrated dentition" (a drawing). OK.
- Stage 4, as a bat only (Rietbergen p. 2 quote above). Per the decisions there is no wing fact until Simmons 2008 is read; flag that no quote speaks to its wing.

### 4. `palaeochiropteryx`: FIX

- Smith et al. 2024a: "a maar lake that formed 48.06 Ma … persisted until at least 47.22 Ma" p. 860 OK; "latest early to earliest middle Eocene maar lake" abstract p. 859 OK. **FIX:** "The most abundant of these is the bat species Palaeochiropteryx tupaiodon" is on **p. 871**, not p. 876. "Combining information from stomach contents and wing shape … higher in the canopy" p. 877 OK; it continues in the same sentence: ", but without specialisations in echolocation, as indicated by the inner ear (Habersetzer et al. 1994)" p. 877 OK.
- Smith, Rabenstein & O'Keefe 2024: "Over 70% of identified specimens pertain to the common, small species Palaeochiropteryx tupaiodon" p. 991 OK; "the smallest and most common bats from Messel … (wingspan 245–298 mm, radius length 38.6–48.7 mm; Habersetzer and Storch 1987)" p. 980 OK. The span is for the family Palaeochiropterygidae and is second-hand (Habersetzer & Storch 1987). Label it so.
- Hand: "Messel bats such as Palaeochiropteryx spp. evidently consuming predominantly small moths and caddisflies" p. 9 OK; "confirmed by gut contents in pups of the Eocene bat Palaeochiropteryx tupaiodon" p. 10 OK; "near-modern capabilities in 48 mya Hassianycteris and Palaeochiropteryx species" p. 2 OK; "more similar to that reported for Hassianycteris and Palaeochiropteryx species" p. 8 OK. The Messel echolocation quotes are accurate and do conflict; per the decisions, state neither side.
- Citations: Smith KT, Collinson M, Folie A, Habersetzer J, Hennicke F, … Wuttke M (19 authors), Palaeobiodivers. Palaeoenviron. 104(4): 859–940, 2024, 10.1007/s12549-024-00633-2. Smith KT, Rabenstein R, O'Keefe J, 104(4): 977–997, 10.1007/s12549-024-00631-4. Both match Crossref, both are CC BY 4.0 (printed and on Crossref), and neither has updates.
- PBDB 22701 Messel 49.9333, 8.7333, MP 11 OK.
- Pictures: `Altfledermaus (Palaeochiropteryx tupaiodon) 01.jpg`: CC BY-SA 4.0, JensKunstfreund, "…Hessian State Museum, Darmstadt, HLMD-Be 202". Original with a catalogue number: OK. `Palaeochiropteryx tupaiodon 6483.jpg`: CC BY-SA 4.0, Ghedoghedo, "Fossil - Took the picture at Museum of Natural History, Freiburg", no number. The flag is OK.
- Stage 4: "the smallest and most common bats from Messel … (wingspan 245–298 mm…)" (Smith, Rabenstein & O'Keefe 2024, p. 980).

### 5. `vielasia-sigei`: FIX

- Quotes (Hand 2023; printed page = HAL PDF page − 2): "cave dwelling otherwise first recorded … Rhinolophidae in the middle Eocene of China" p. 9 OK (ref 34 = Ravel et al. 2014). Holotype "UM-VIE-250 … length 18.29 mm" p. 2 OK; "More than 400 bat specimens…" p. 2 OK; "At least 23 individuals" p. 1 (summary) OK; "Vielase locality, Quercy Phosphorites, southwestern France" and "late Ypresian, early Eocene (MP10, 50–49 mya)" p. 2 OK; "2 million years younger … older than those from Messel" p. 2 OK; "petrosal is relatively isolated … known to echolocate laryngeally" p. 8 OK; "an expanded cochlea representing 25% basicranial width … predates the crown radiation" p. 1 OK; "30–56 kHz with peak energy of 42 kHz" p. 9 OK; "Vielasia lacks the greatly enlarged cochlear basal turn … (e.g., rhinolophids)" p. 8 OK; "appears to have been capable of powered flight … relatively maneuverable flight" p. 8 OK; "relatively small (18.94 g), insect-eating, evidently oral-emitting echolocator" p. 10 OK; "placing it sister to the crown clade" p. 1 OK; "a single, 56 mya lower molar from Portugal" p. 1 OK (refs 25–27 = Tabuce 2009, Hooker 2010, Marandat 2012, as the notes say); "Bats first appeared … PETM at 55.93 mya" p. 9 OK.
- Citation (Crossref): Hand SJ, Maugoust J, Beck RMD, Orliac MJ; Curr. Biol. 33(21): 4624–4640.e21; Nov 2023. Matches; no updates. **Licence:** the HAL cover prints "Distributed under a Creative Commons CC BY-NC 4.0"; the article page prints "open access article under the CC BY license"; Crossref's licence field lists CC BY 4.0 (plus Elsevier TDM). Treat as CC BY-NC per the decisions.
- **FIX (picture):** "Fig 1A–D shows the holotype cranium photographed" is wrong. Fig. 1 is a set of 3D CT surface renders (smooth beige models), and its caption has no "photograph". Correct text: "Fig 1A–D: CT renders of holotype UM-VIE-250 (ventral, dorsal, lateral, petrosal region); not a photo. Fig 1J is a drawing by N.P. Archer." No Commons photo exists.
- PBDB 183396 Vielase 44.1667, 1.7333 OK.
- Stage 4: "Like all other Eocene stem bats so far known, Vielasia sigei appears to have been capable of powered flight" (p. 8).

### 6. `bat-teeth-first`: DROP (becomes a note)

- No describing paper is in the folder; Tabuce 2009 and Smith 2007 are unread. Hand's "a single, 56 mya lower molar from Portugal" (p. 1) and Rietbergen's "Icaronycteris sigei is currently known only from parts of lower dentition" (p. 14) are verbatim and can carry the note.
- PBDB 79200 Silveirinha 40.0139, −8.8222 and PBDB 55494 Vastan 21.3975, 73.0797, Ypresian: both OK. Note that the notes print "8.8222° W"; the correct sign is negative (west), so that is fine.

### 7. `archaeopteryx-flight`: FIX

- Quotes (Voeten 2018; PDF page = printed page): "158, 254 and 456 g" p. 3 OK; "from the Late Jurassic of Germany" p. 1 OK; "recovered from the Solnhofen Plattenkalk" p. 6 OK; the long abstract quote p. 1 OK; "Discriminant classification unanimously groups the specimens of Archaeopteryx with short or burst flyers" p. 5 OK (the fragment "with short or burst flyers" is fine; reference numbers omitted). "Earlier conclusions … were not yet present in Archaeopteryx" p. 5 OK (in context Voeten answers this with an alternative stroke, so it is the other side as Voeten frames it). "the oldest potentially free-flying avialian known" p. 2 OK.
- **FIX (page):** "the smallest Archaeopteryx specimen known" (JM 2257) is on **p. 5** (Methods, Materials). BSP 1999 I 50 and BMMS-BK1a are on p. 6.
- **FIX (picture):** "Fig 1a–b photographs the ninth specimen's humerus and ulna" is wrong. Fig. 1a–b are synchrotron-derived virtual renderings: "Right humerus and b right ulna of the ninth (Bürgermeister–Müller) specimen … with virtual sampling locations" (p. 2). Do not call them photos.
- Citation: Voeten DFAE, Cubo J, de Margerie E, Röper M, Beyrand V, Bureš S, Tafforeau P, Sanchez S; Nat. Commun. 9: 923; 2018-03-13. Matches; CC BY 4.0 (printed p. 9 and on Crossref); no updates.
- Pictures: `Archaeopteryx - Eichstätt Exemplar.jpg`: CC BY 2.0, "digital cat", "Eichstätter Exemplar - Original - Jura Museum Willbaldsburg" (sic). OK, the original fifth specimen. `Archaeopteryx (Chicken Wing).jpg`: CC BY-SA 3.0 (GFDL too), H. Raab, "It shows the original fossil - not a cast", Munich Mineral Show 2009. OK, the ninth specimen. **`Naturkundemuseum Berlin - Archaeopteryx - Eichstätt.jpg`: its description says '"Berliner Exemplar" of Archaeopteryx'** (category "Berlin Archaeopteryx"; CC BY-SA 4.0, Raimond Spekking). So it is the Berlin specimen, a different one not used in Voeten, despite the file name. Still avoid it; correct the reason.
- Stage 3: "Archaeopteryx actively employed wing flapping to take to the air" (p. 1).

### 8. `microraptor-four-wings`: FIX

- Quotes (Dyke 2013; PDF page = printed page): "(Beijing Museum of Natural History, BMNHC PH881) referred to Microraptor" OK, but it is in the **Fig. 5 caption (p. 6)**, not Methods. The model also used the holotype IVPP V13352 ("Primary sources: (a) holotype … V13352 … and (b) … BMNHC PH881"). **FIX (page):** "elongated arm, leg and tail feathers … resurrected an older idea that paravian flight passed through a four-winged ('tetrapteryx') phase" is on **p. 2**, not p. 1. "the Early Cretaceous five-winged paravian Microraptor" p. 1 OK; "most stable when gliding at high-lift coefficients" p. 1 OK; "from moderate heights (ca. 20–30 m)…" p. 3 OK; "did not require a sophisticated, 'modern' wing morphology…" pp. 1–2 OK.
- **FIX (context):** the glide ratios are "For stable points … the legs-down configuration has the higher aerodynamic efficiency (glide ratio 4.7 (:1)) compared with the sprawled-legs configuration (glide ratio 2.8 (:1))" (p. 2). The same paragraph says that overall "Microraptor would have aerodynamically … performed best with the sprawled-leg configuration for all values of speed-specific aerodynamic force coefficient (SCR)". Say "at stable points".
- Dececchi 2020: "are estimated to have achieved take-off speeds across all permutations" p. 10 OK. Dececchi 2016: "can't reject its presence…" p. 1 OK.
- Citation: Dyke G, de Kat R, Palmer C, van der Kindere J, Naish D, Ganapathisubramani B; Nat. Commun. 4: 2489; 2013. Matches; "© 2013 Macmillan … All rights reserved" printed; Crossref has the TDM licence only; no updates. Link only.
- Picture: `Microraptor gui (BMNHC-Ph000881).jpg`: CC BY-SA 4.0, 纳瓦拉的亨利, "Fossil of Microraptor gui (specimen BMNHC-Ph000881), on temporary display at the Shanghai Natural History Museum…" (2025). Same specimen. OK.
- Stage 3: "This dinosaur possessed elongated arm, leg and tail feathers" (p. 2).

### 9. `confuciusornis-flight`: FIX (minor)

- Quotes (Falk 2016; PDF page = printed page): "IVPP V13168, and IVPP V13156" p. 3 OK; "the Early Cretaceous Jehol Biota in northeastern China" p. 1 OK; "The propatagium … as in modern birds" p. 3 OK; **"the wing shape is much broader and rounder than previously suggested" is p. 5** (not p. 6); "between 6.4 (including tertial feathers) and 7.7 (excluding tertial feathers)" p. 6 OK; "The extent of the pro- and postpatagium …" and "an arboreal bird with the capacity for short-term (non-migratory) flight" p. 1 OK; "did have the capability for powered flight" p. 11 OK; "The primary feathers … unable to support flapping flight" p. 2 OK. Voeten "Confuciusornis … to permit a modern avian flight stroke" p. 5 OK.
- Citation: Falk AR, Kaye TG, Zhou Z, Burnham DA; PLOS ONE 11(12): e0167284; 2016-12-14. Matches; CC BY 4.0 printed and on Crossref; no updates. Fig 1 = "Photograph of IVPP V13156" (a photo: OK); Fig 3A is a laser-fluorescence photo. OK.
- Stage 3: "Confuciusornis was capable of powered flight" (p. 1).

### 10. `flight-origin-dispute`: DROP as a find (it becomes a dispute note)

- Dececchi 2016 (PDF page = printed page): **"wing assisted incline running or WAIR (Dial, 2003)" is on p. 2**; "to assist in ascending steep inclines … (Dial, 2003)" and "Low angle WAIR has been hypothesized…" p. 3 OK; "Some models of the origin of avian flight propose antecedents living in trees…" p. 2 OK; abstract quotes p. 1 OK; "nearly all stem avians have hindlimb morphologies…" p. 2 OK. Voeten "the traditional dichotomy … intermediate perspectives" p. 2 OK.
- Citation: Dececchi TA, Larsson HCE, Habib MB; PeerJ 4: e2159; 2016-07-07. Matches; CC BY 4.0 printed and on Crossref; no updates (Crossref lists a preprint and reviews only). The two folder copies are byte-identical (`cmp`).

### 11. `yi-qi`: FIX

- File: `xu-2015-nature-yi-qi.pdf` is Nature's publisher PDF of the advance online version (folios 1–4, "VOL 000"), not an author copy. Each folio maps one-to-one onto the issue's pp. 70–73, so the notes' page mapping is right.
- Quotes: STM 31-2, "collected by a local farmer … confirmed by multiple lines of evidence", "Mutoudeng, Qinglong County, Hebei Province, China", "Callovian–Oxfordian stage", the abstract rod and membrane quote, "slightly curved, distally tapered", "whose length considerably exceeds that of the ulna", the EDS bone quote, "large stiff filamentous feathers…", "approximately 380 g": all p. 70 OK. "styliform element" definition p. 71 OK; "Scansoriopterygidae … posited as the sister taxon to other paravians" p. 71 OK; "Even under our preferred interpretation…" p. 72 OK; "Yi may have been capable of flapping flight or only of gliding … relied more on gliding than on flapping" p. 73 OK.
- **FIX:** "limb feathers '35–60 mm long' (p. 71)" should read: "The feathers attached to the forelimb (35–60 mm long …), and to the hindlimb including the metatarsus (up to 60 mm long…)" (p. 71).
- Dececchi 2020 (printed page = PDF page − 1): "highly unlikely to have any form of powered flight … limited gliding abilities" p. 1 OK; "obligate gliding organisms, likely to be arboreal" p. 13 OK; "show significantly higher glide speed, sinking speed, and circle radius … than either Microraptor or Archaeopteryx" p. 10 OK; "Enhanced white light and LSF images do not reveal the parallel striations…" and "were covered with closely spaced, elongate feather filaments" p. 10 OK; "perhaps the patches are not membranes at all" p. 11 OK; "latest Middle-earliest Late Jurassic Yanliao biota" p. 13 OK; "phylogenetic position within Pennaraptora is uncertain" p. 1 OK. In fairness, Dececchi also finds "borderline powered flight potential for Yi and less so for Ambopteryx" by one criterion (Table 2 discussion, p. 9). The abstract's verdict stands.
- Citations: Xu X, Zheng X, Sullivan C, Wang X, Xing L, Wang Y, Zhang X, O'Connor JK, Zhang F, Pan Y; Nature 521(7550): 70–73; 2015. Matches; "© 2015 Macmillan … All rights reserved"; no updates. Dececchi TA, Roy A, Pittman M, Kaye TG, Xu X, Habib MB, Larsson HCE, Wang X, Zheng X; iScience 23(12): 101574; 2020. Matches; CC BY 4.0 printed (p. 1) and on Crossref; no updates. Fig 4 = "Reconstructed Anatomy of the Left Forelimb and Wrist of Yi qi (A) white light" (a photo: OK).
- PBDB 168798 Mutoudeng 40.4833, 119.3667, Callovian–Oxfordian 165.3–154.8 OK.
- Picture: `Yi qi fossil.jpg`: CC BY-SA 2.0, ★Kumiko★. The description says only "Yi qi fossil", but its category is "The Dinosaur Expo 2016 of the National Museum of Nature and Science, Tokyo". Original or cast is still unstated. Keep it flagged; prefer Dececchi Fig 4A.
- Stage 5 (glider): "a long rod-like bone extending from each wrist, and patches of membranous tissue preserved between the rod-like bones and the manual digits" (Xu p. 70); glider: "obligate gliding organisms" (Dececchi p. 13).

### 12. `ambopteryx`: PASS

- Dececchi 2020: "Yi and Ambopteryx, a recently described taxon from coeval rocks (Wang et al., 2019)" p. 1 OK; "Ambopteryx showing a more developed proximal limb region with the styliform representing only 32% … (both 4.65x femur length)" p. 2 OK; "In Ambopteryx (Wang et al., 2019) the antebrachium is preserved but the carpal regions are either missing (left side) or poorly preserved (right side)" p. 4 OK; "22% in Ambopteryx" p. 8 OK; mass rows 0.23 and 0.38 kg in Table 2 p. 9 OK; "In Ambopteryx the minimum take-off speed is 2.3–3.9 times top sprint speed" p. 10 OK; "Scansoriopterygids therefore appear to have been a failed experimental lineage…" p. 14 OK; "Currently there are no definitive scansoriopterygids outside … short duration for this lineage" p. 13 OK.
- PBDB 103743 "Wubaiding Village" 41.2333, 119.4000, Late Jurassic 161.5–143.1 OK (PBDB only; label it).
- Picture: `Ambopteryx longibrachium holotype.jpg`: CC BY-SA 4.0, 纳瓦拉的亨利, "Fossil of Ambopteryx longibrachium (holotype), on temporary display at the Shanghai Natural History Museum…" (2025-07-22). As the notes say; flag that original or replica is unstated.
- Stage 5 (glider): "skin stretched between elongate fingers that form a potential membranous wing" (Dececchi p. 1); "Ambopteryx showing … the styliform representing only 32% of forelimb length" (p. 2).

### Decisions, area (c), checked

- Onychonycteris: Rietbergen only, with echolocation from Hand + Thiagavel. These are workable; apply the fixes in find 3.
- Hand licence: confirmed. The HAL PDF prints CC BY-NC 4.0; the article and Crossref print CC BY 4.0. Stricter wins: BY-NC.
- Messel echolocation: the two readings are quoted correctly (Smith 2024a p. 877, "without specialisations in echolocation"; Hand p. 2, "near-modern capabilities"). Leave it unstated.
- bat-teeth-first: no readable describing paper, so it becomes a note.

---

## Area (d): syntheses (notes-d-syntheses.md)

notes-d has no finds of its own; it gives tree rows, the key, disputes and story notes. Every quoted passage in it was searched in the extracted text of the named paper. Page numbers were checked against the printed page footers. All 23 DOIs were checked against Crossref: authors, year, title, journal, volume and pages all match, and none has an `update-to` (no corrections or retractions). The only `relation` entries are has-review, has-preprint and has-part.

### Verdicts for the rows and the key

| row / item                | verdict                    | stage               | note                                                                                                           |
| ------------------------- | -------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------- |
| `insects` row             | FIX (small)                | 1                   | Haug & Haug quote is out of order (below). The row should also cite Long et al. 2026, which notes-a uses.      |
| `weigeltisaurids` row     | PASS                       | glider (6th colour) | Pritchard quotes are verbatim (Abstract; Conclusions)                                                          |
| `kuehneosaurs` row        | PASS                       | glider              | the Dudley quote is p. 189, as stated                                                                          |
| `sharovipteryx` row       | PASS                       | glider              | "Hindlimb-supported uropatagium" is Pritchard Table 1 (rightly cited there)                                    |
| `pterosaurs` row          | FIX (label)                | 2                   | quote OK, but the Ezcurra copy is the **published** Nature PDF, not an "accepted MS". Its p. 1 = Nature p. 445 |
| `scansoriopterygids` row  | PASS                       | 5                   |                                                                                                                |
| `birds` row               | PASS                       | 3                   | Clapham & Karr p. 10928, verbatim                                                                              |
| `haramiyidan-gliders` row | FIX (page)                 | glider              | the "evolved independently in two Jurassic groups" quote is on **p. 453**, not 451                             |
| `bats` row                | PASS                       | 4                   | Rietbergen p. 2, both quotes verbatim                                                                          |
| Key 1–5                   | FIX (hedge, page)          | —                   | see Key below                                                                                                  |
| Disputes 3a–3f            | PASS with small page fixes | —                   | see below                                                                                                      |
| Story notes 1–6           | FIX note 3                 | —                   | hedge dropped (Xu 2015)                                                                                        |

### Corrections, each with the correct quote and page

1. **Haug & Haug 2017, the insects row (line 39).** The notes have “more likely … a myriapod, possibly as a centipede”. The paper's word order is different, so the ellipsis reorders the words. The correct quote (abstract, p. 1) is: “Instead they make the interpretation as a myriapod more likely, possibly as a centipede.”
2. **Xu et al. 2015: a hedge was dropped (key stage 5, line 57; story note 3, line 121).** The full sentence (abstract, p. 70) is: “Analogous features are unknown in any dinosaur but occur in various flying and gliding tetrapods, suggesting the intriguing possibility that Yi had membranous aerodynamic surfaces totally different from the archetypal feathered wings of birds and their closest relatives.” Story note 3 presents “membranous aerodynamic surfaces totally different…” as a fact. Keep the hedge, for example: “suggesting the intriguing possibility that Yi had membranous aerodynamic surfaces totally different from the archetypal feathered wings of birds” (p. 70).
3. **Ezcurra et al. 2020, the copy label (lines 31, 40, sources table).** The RERO file is the typeset published article; its header reads “Published in "Nature 588(7838): 445–449, 2020"”. PDF p. 1 = p. 445 and PDF p. 5 = p. 449. Cite “p. 445” for the 219–201.3 Ma quote, the “highly specialized body plan” quote and the “hypertrophied fourth digit” quote. Cite “p. 449” for “implied a long ghost lineage … 18 million years”. Drop “accepted MS”. The licence is the Springer Nature exclusive licence, as notes-b says.
4. **Clark-Hachtel & Tomoyasu 2016, key stage 1 (line 53).** “fused into the body wall” is on **p. 79** (Box 2 area), not p. 77. The full phrase is “thought to have stemmed from ancestral proximal leg segments that have fused into the body wall of extant insects”. In 3a, “The tergal lobe of silverfish …” is p. 77, the Müller/termites passage is p. 79 (Box 2), and “the main switch …” is p. 78. All are verbatim.
5. **Han et al. 2017 (line 45).** “It is also clear that gliding locomotion evolved independently in two Jurassic groups as well as in several therian clades (Fig. 4)” is on **p. 453** (PDF p. 3, Discussion). “gliding locomotion was probably common in euharamiyidans” is p. 451 (abstract), and “extends between the forelimb and hind limb” is p. 452.
6. **Anderson & Ruxton 2020, page base (3d, 3f).** The copy read is the St Andrews repository file of the early-view article, paginated 1–14 (cover page first). Crossref gives the issue pages as _Mammal Review_ 50(4): **426–439**, so early-view p. N = issue p. 425+N. The cited early-view pages are right, except that the three hypotheses run over **pp. 5–7** (the tandem hypothesis is p. 7), not pp. 5–6. Say which pagination is used.
7. **Witton & Habib 2010 (3b, line 78).** “The former authors assume a bipedal running start” refers to Chatterjee & Templin _and_ Sato et al. together; the earlier sentence names “Chatterjee and Templin [19], Sato et al. [17] and Henderson [25]”. Label it “Chatterjee & Templin and Sato et al., as Witton & Habib give them”, not C&T alone. The quote straddles pp. 11–12, and “There is good evidence … vaulting over their forelimbs” is p. 12. Both are verbatim.
8. **Bruce & Patel 2018.** The quote is verbatim (p. 1). The 2020 _Nat. Ecol. Evol._ paper has a different title: “Knockout of crustacean leg patterning genes suggests that insect wings and body walls evolved from ancient leg segments”, 4(12): 1703–1712, Crossref `has-preprint` = 10.1101/244541. Say so if both are cited. The PDF prints the bioRxiv licence “All rights reserved. No reuse allowed without permission.” (bioRxiv API: `cc_no`).

### Checked and correct (verbatim, right page or section)

- **Dudley et al. 2007.** PDF page n = printed page 178+n. All quotes are verbatim and on the pages given: 179, 180, 182 (×5), 187, 189, 190 (×6), 191 (×5) and 193. The “325 Mya” claim is Dudley's, citing Nelson & Tidwell 1987. The licence is printed as “Copyright © 2007 by Annual Reviews. All rights reserved”.
- **Pritchard et al. 2021.** All quotes are verbatim. “Conclusions” for “dermal bones unrelated …” and “dermal elements unknown …” is the abstract's Conclusions paragraph; “the oldest-known example …” is the main Conclusions. The licence is CC BY 4.0 (Crossref).
- **Dececchi et al. 2020.** All quotes are verbatim; article p. 1 = PDF p. 2, p. 10, p. 13 and p. 14. The PDF prints “open access article under the CC BY license”.
- **Dececchi et al. 2016.** Verbatim, pp. 1–2; CC BY 4.0.
- **Linz & Tomoyasu 2018.** All quotes are verbatim. Ref. 17 = Prokop et al. 2017, _Curr. Biol._ 27: 263–269 (confirmed). The PMC page prints “Published under the PNAS license.”
- **Habib 2008.** All quotes are on p. 159 (abstract), and “single primary spar” is on p. 160, all verbatim. The licence is printed as “Copyright © 2008 Bayerische Staassammlung [sic] … urheberrechtlich geschützt”.
- **Griffin 2022.** p. ii (abstract), p. 16 and p. 33 are all verbatim. The licence is printed as CC BY-NC-ND 4.0.
- **Kellner et al. 2010.** Verbatim. “reaching the ankle (Wang et al. 2002)” is in the Description (Plagiopatagium) of _Jeholopterus_, and is preceded by “Although no distinctive trailing edge is discernible”.
- **Sears et al. 2006.** Verbatim (Abstract p. 6581; Introduction; Discussion). PMC prints “© 2006 by The National Academy of Sciences of the USA”.
- **Chatterjee & Templin 2007.** Verbatim (abstract, p. 1576). PMC prints “Freely available online through the PNAS open access option.”
- **Schachat et al. 2018.** All three are verbatim. The PMC prints “© 2018 The Author(s) Published by the Royal Society. All rights reserved.”
- **Harrison 2010, Clapham & Karr 2012 and Verberk & Bilton 2011.** Verbatim, pp. 1937, 10927, 10928 and 1. Neither the Harrison nor the Clapham author copy prints a licence line; “not CC” comes from the publisher, not from the PDF. Verberk prints CC BY.
- **Rietbergen et al. 2023.** Verbatim, p. 2; CC0 (Crossref agrees).
- **Han et al. 2017.** The licence is printed as “© 2017 Macmillan Publishers Limited, part of Springer Nature. All rights reserved.”
- **Anderson & Ruxton 2020, the Rhyniognatha and “Protosauria” cautions.** Confirmed in the text (p. 2: “we see the first known winged insect, Rhyniognatha hirsti (Grimaldi & Engel 2004)”; “the Protosauria … (Peters 2001)”). The PDF prints CC BY.

### Pictures named in notes-d (Commons API read)

| file                                            | what it shows                                                                                        | licence                                   | verdict                                                                                                                                     |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| SMNK-PAL 2882.png                               | Pritchard et al. 2021 Fig. 2, a **photograph** of the real specimen SMNK-PAL 2882 (thumbnail viewed) | CC BY 4.0 (Pritchard, Sues, Scott, Reisz) | usable                                                                                                                                      |
| Holotype skeleton of Weigeltisaurus jaekeli.png | holotype SSWG 113/7, photographed 2010 “following removal of most patagial elements by O. Jaekel”    | CC BY 4.0                                 | a different specimen with the patagials removed; label it so                                                                                |
| Sharovipteryx holotype.jpg                      | description is only “シャロヴィプテリクス” (★Kumiko★, Flickr); no specimen number or museum          | CC BY-SA 2.0                              | **unverified, possibly a cast**; do not caption it as the holotype                                                                          |
| Sharovipteryx mirabilis fossil.JPG              | “Took the picture at Dinosaurium, Prague”                                                            | CC BY-SA 4.0                              | the holotype PIN 2584/8 is in Moscow (not from a paper read here), so this display is probably a cast: **flag, do not use as the original** |
| Arboroharamiya.jpg                              | “Fossil specimen of Arboroharamiya jenkinsi … Baoding Natural History Museum”                        | CC BY 4.0                                 | **a different species** from Han 2017's _A. allinhopsoni_; label it so, and originality is unstated                                         |
