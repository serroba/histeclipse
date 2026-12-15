# The dinosaurs (#1767): independent second check of the research notes

Checked 2026-12-14 against the papers in this folder: `pdftotext -layout` plus reading-order text, ignoring ligatures, hyphenation and whitespace. Also checked: Crossref (`/works/<doi>` and `filter=updates:<doi>`), the PBDB API and the Commons API. Network calls used `curl -4` with its default user agent. Where a site answered with a bot check (si.edu, pnas.org, PMC, royalsocietypublishing.org), I stopped and did not get around it. decisions.md is applied throughout. No repo file was edited.

**Totals.**

- Finds (areas a–c): **22 PASS, 15 FIX, 1 DROP**.
- Syntheses (area d): **8 PASS, 9 FIX**.
- No quote was invented: every quoted string exists in its paper. The FIXes are wrong pages, dropped hedges, misquoted wording, keys that differ from decisions.md, and picture status.

## Summary table

| find / item id                                     | verdict                          | lineage key       |
| -------------------------------------------------- | -------------------------------- | ----------------- |
| **(a) origins**                                    |                                  |                   |
| prorotodactylus-tracks                             | PASS                             | 1                 |
| teleocrater                                        | PASS                             | 1                 |
| asilisaurus                                        | PASS                             | 1                 |
| nyasasaurus                                        | PASS                             | 1                 |
| ischigualasto-dates                                | FIX                              | 1 (context)       |
| eoraptor                                           | FIX                              | 1                 |
| eodromaeus                                         | FIX                              | 1                 |
| herrerasaurus                                      | PASS                             | 1                 |
| buriolestes                                        | FIX                              | 2                 |
| gnathovorax                                        | PASS                             | 1                 |
| saturnalia                                         | PASS                             | 2                 |
| pisanosaurus                                       | FIX                              | 1                 |
| silesaurus-coprolite                               | PASS                             | 1                 |
| carnian-pluvial-tracks                             | FIX                              | 1                 |
| **(b) sauropodomorphs and ornithischians**         |                                  |                   |
| plateosaurus-trossingen                            | PASS                             | 2                 |
| lessemsaurus-ingentia                              | PASS                             | 2                 |
| brachiosaurus-altithorax                           | FIX                              | 2                 |
| patagotitan                                        | PASS                             | 2                 |
| dreadnoughtus                                      | FIX                              | 2                 |
| auca-mahuevo                                       | FIX                              | 2                 |
| courtedoux-sauropod-trackways                      | PASS (flag: trackmaker inferred) | 2                 |
| heterodontosaurus                                  | PASS                             | 3                 |
| lesothosaurus                                      | PASS                             | 3                 |
| psittacosaurus-smf-r-4970                          | FIX                              | 3                 |
| triceratops-hell-creek                             | FIX                              | 3                 |
| maiasaura-nestlings                                | PASS (number 22405)              | 3                 |
| edmontosaurus-dakota-mummy                         | PASS                             | 3                 |
| borealopelta                                       | PASS                             | 3                 |
| **(c) theropods and the end**                      |                                  |                   |
| coelophysis-ghost-ranch                            | PASS                             | 4                 |
| dilophosaurus-kayenta                              | PASS                             | 4                 |
| spinosaurus-kem-kem                                | FIX                              | 4                 |
| tyrannosaurus-hell-creek-juveniles                 | FIX                              | 4                 |
| giganotosaurus-el-chocon                           | DROP (decisions.md)              | (4)               |
| carnotaurus-skin                                   | PASS                             | 4                 |
| hell-creek-last-horn                               | PASS                             | 3                 |
| tanis-event-deposit                                | FIX                              | none (end marker) |
| tanis-spring                                       | PASS                             | none (end marker) |
| dispute card: decline                              | FIX                              | n/a               |
| **(d) syntheses**                                  |                                  |                   |
| d-1.1 classic split                                | PASS                             | n/a               |
| d-1.2 Ornithoscelida                               | PASS                             | n/a               |
| d-1.3 Langer/Baron replies, Parry, Müller & Garcia | FIX                              | n/a               |
| d-1.4 silesaurids                                  | PASS                             | 1                 |
| d-1.5 herrerasaurids                               | FIX                              | 1                 |
| d-1.6 Eoraptor, Eodromaeus                         | PASS                             | 1                 |
| d-1.7 first appearances                            | FIX                              | n/a               |
| d-1.8 proposed rows                                | PASS                             | 1–5               |
| d-2.1 opportunism with luck                        | FIX                              | n/a               |
| d-2.2 Carnian Pluvial Episode                      | PASS                             | n/a               |
| d-2.3 Martinez against replacement                 | PASS                             | n/a               |
| d-2.4 competition inside dinosaurs                 | FIX                              | n/a               |
| d-3 decline                                        | FIX                              | n/a               |
| d-4 Nesbitt trait count                            | FIX                              | n/a               |
| d-5 key groups                                     | PASS                             | 1–5               |
| d-6 story notes                                    | FIX                              | n/a               |
| d-src sources table                                | FIX                              | n/a               |

## The four questions settled

- **Maiasaura: 22405.** The body text gives "YPM-PU 22405" on pp. 3, 4, 22, 23 and 27 and in the Acknowledgements. "44505" appears once, in the Fig. 1 caption on p. 4, and is a typo (details in §b).
- **Eodromaeus horizon.** Martinez 2011 (the type description, note 7, p. 210) places it in the "Valle de la Luna Member (PVSJ 560 to 563), ~200 m from base of the formation". The referred specimens are from the "underlying La Peña and Cancha de Bochas Members". Martinez 2013 (p. 28) says "Cancha de Bochas Member".
  - These are different members of the same scheme (Currie et al. 2009). Martinez 2013 (p. 16) gives their thicknesses as La Peña ~50 m and Cancha de Bochas ~130 m, so ~200 m lies in the Valle de la Luna Member.
  - Strike the notes' "may be the same beds". Show both, sourced (details in §a, find 7).
- **Ischigualasto counts.** These are three different tallies, not a conflict:
  - "nearly 800" logged (Martinez 2011, p. 209);
  - a census of 848 (Martinez 2013, pp. 10 and 19);
  - "approximately 2000 … collected" (Martinez 2013, p. 19).
- **Nesbitt's trait count.** Nesbitt 2011 (p. 243) says "Dinosauria is diagnosed by 12 unambiguous synapomorphies", but the list that follows names 11. Don't state a count (details in §d).

## Citations: corrections, retractions, notes

- **DePalma et al. 2019 (PNAS, 10.1073/pnas.1817407116).**
  - Crossref: no `update-to`, no update relation, and `filter=updates` returns 0. Licence CC BY 4.0, both in Crossref and printed in the PDF.
  - pnas.org answered with a bot check, so the publisher page was not read. Europe PMC lists only a news comment.
- **DePalma et al. 2021 (Sci Rep, 10.1038/s41598-021-03232-9).**
  - Crossref has no record of any update.
  - nature.com shows: "09 December 2022 Editor's Note: Readers are alerted that the reliability of data presented in this manuscript is currently in question. Appropriate editorial action will be taken once this matter is resolved."
  - No retraction or correction is shown. The local PDF predates the note.
- **Parry et al. 2017 (RSOS).** Crossref lists a correction, 10.1098/rsos.180154 (14 Mar 2018), which notes-d misses (§d).
- **Delcourt 2018 (Sci Rep).** Author Correction in Sci Rep 9:10016. It does not touch the Carnotaurus skin passage (§c).
- Every other DOI in the four notes: no update, correction, retraction or expression of concern on Crossref.

## Pictures that must not be used as originals

- **Buriolestes block photo: not cleared.**
  - Its source is a Flickr post by ULBRA under the Public Domain Mark. The PDM labels works already free of copyright and is not a waiver.
  - The photo is credited to a third-party photographer (Flavio Lopes, UFRGS).
  - It names no specimen, and the block held four individuals.
  - The same applies to "Buriolestes teeth.jpg" (§a, find 9).
- **Casts:** the Teleocrater, Asilisaurus, Eoraptor, Eodromaeus, Herrerasaurus, Pisanosaurus, Lessemsaurus, Heterodontosaurus-skull, AMNH titanosaur and MOR "Jane" skull images.
- **Unconfirmed:** the Asilisaurus NMNH image. The si.edu record could not be read because of a bot check.

---

## Area (a): notes-a-origins.md

| find id                | verdict                       | lineage key        |
| ---------------------- | ----------------------------- | ------------------ |
| prorotodactylus-tracks | PASS                          | 1                  |
| teleocrater            | PASS                          | 1                  |
| asilisaurus            | PASS                          | 1                  |
| nyasasaurus            | PASS                          | 1                  |
| ischigualasto-dates    | FIX (count context)           | 1 (context record) |
| eoraptor               | FIX (key)                     | 1                  |
| eodromaeus             | FIX (key, page, horizon note) | 1                  |
| herrerasaurus          | PASS                          | 1                  |
| buriolestes            | FIX (page; photo not cleared) | 2                  |
| gnathovorax            | PASS                          | 1                  |
| saturnalia             | PASS (one typo)               | 2                  |
| pisanosaurus           | FIX (key)                     | 1                  |
| silesaurus-coprolite   | PASS                          | 1                  |
| carnian-pluvial-tracks | FIX (pages)                   | 1                  |

How this was checked: every quote in notes-a was searched in `pdftotext` output (reading order and `-layout`), ignoring ligatures, hyphenation and whitespace. All quotes were found verbatim. Pages were read from the printed folios. PBDB collection coordinates were re-fetched from the PBDB API, and all of them match the notes. All 15 DOIs were checked on Crossref (`/works/<doi>` and `filter=updates:<doi>`). Authors, titles, journals, volumes and pages match. **None has an `update-to`, a correction, a retraction or an expression of concern.** Crossref `relation` holds only `has-review` (Brusatte 2011), `has-part` (Pacheco 2019) and `has-preprint` (Bronzati 2017).

### 1. prorotodactylus-tracks: PASS, key 1

- All 13 quotes are verbatim. The sections are right: §2(a) Stryczowice, §2(c) Baranów, §3(a) "secure", §3(b) "2 and 3 per cent".
- The Fig. 2 panels are right: (l–o) are Sphingopus from Baranów and (p) is a Sphingopus trackway.
- PBDB 175800 is at 50.868347 N, 21.315962 E, as the notes say. The licence "This Journal is © 2010 The Royal Society" is printed. Crossref: print 2011, 278(1708): 1107–1113.
- Commons "File:Prorotodactylus.png": CC BY-SA 4.0, a "Speculative representation". It is a drawing, not usable. This confirms the notes.
- Lineage: "attributed to a quadrupedal basal dinosauromorph closely related to Lagerpeton" (§2(a)). This is close kin, so key 1.

### 2. teleocrater: PASS, key 1

- All quotes are verbatim. The pages are right, with offset +483: pp. 484, 485, 486 and 487. The Fig. 1 caption "Nyasasaurus parringtoni is not included because its stratigraphic position is not clear" is on p. 484.
- Commons "File:Teleocrater rhadinus FMNH.jpg": CC BY-SA 4.0, Jonathan Chen, "Cast of hip and leg … at the Field Museum". **It is a cast**, which confirms the flag.
- Lineage: "Aphanosauria … is resolved as the earliest diverging group on the avian stem lineage" (p. 486). That makes it key 1 kin.

### 3. asilisaurus: PASS, key 1

- "more closely related to Silesaurus opolensis than to dinosaurs" is verbatim but runs across the Abstract's page break, so "pp. 1–2" is right.
- Crossref: 303(4): 813–873, issue April 2020, online 3 Dec 2019. The licence "© 2019 American Association for Anatomy" is printed.
- Commons:
  - "Asilisaurus kongwe FMNH.jpg" (CC BY-SA 4.0): "skeletal cast PR 3062". **Cast.**
  - "Asilisaurus FMNH.jpg" (CC BY-SA 4.0): "Skeletal cast". **Cast.**
  - "Asilisaurus - burke - head focus.jpg" (CC BY-SA 4.0): "Skeletal Reconstruction". **Cast or reconstruction.**
  - "Asilisaurus kongwe Nesbitt et al., 2010.jpg" (CC BY-SA 4.0, credited to the si.edu object page): its description gives no specimen and does not say whether it is a cast. si.edu answered my script with a 403 "request verification" page. I did not try to get past it, so this stays **unconfirmed. Do not use it.**
- Lineage: "more closely related to Silesaurus opolensis than to dinosaurs" (Abstract, pp. 1–2). Silesaurid, so key 1.

### 4. nyasasaurus: PASS, key 1

- All quotes are verbatim and the sections are right. The age quote is in §2(c), "Locality and age". The polytomy and "robust portrayal" quotes are in §4.
- Baron 2017, Extended Data Fig. 5 caption: "when the potential 'massospondylid' sauropodomorph Nyasasaurus parringtoni is included" is verbatim.
- The licence "© 2012 The Author(s) Published by the Royal Society. All rights reserved." is printed.
- Commons "File:Nyasasaurus.jpg": CC BY-SA 3.0, a "Rendition", that is, a known-material diagram. Not usable. This confirms the notes.
- Lineage: "identified as either the earliest known member of, or the sister–taxon to, Dinosauria" (Abstract). Argued, so key 1, as decisions.md says.

### 5. ischigualasto-dates: FIX (context for the counts), key 1

- All quotes are verbatim and the pages are right. Martinez 2011 has offset +204: pp. 206, 209 and 210. Martinez 2013 has offset +8: pp. 10, 17 and 19.
- **Settling the specimen count.** These are not two measurements of one number. They are different censuses, and the card should label each one:
  - Martinez 2011, p. 209: "we logged nearly 800 vertebrate specimens".
  - Martinez 2013, p. 10 (Abstract): "a census of 848 fossil specimens representing 26 vertebrate taxa logged to stratigraphic intervals of 50 m". On p. 19: "The current census includes 848 vertebrate fossils, all of them mapped to the southern outcrops".
  - Martinez 2013, p. 19, gives a third figure for all collected material: "The approximately 2000 vertebrate specimens collected from the Ischigualasto Formation probably represent less than 5% …".
  - **Correction:** add the ~2000 figure. Say that 848 is the later (2013) census of the southern outcrops, not a contradiction of "nearly 800".
- Crossref dates the JVP Memoir issue to 2012-11 and its online release to 2013-10-08. The PDF prints "© 2013 by the Society of Vertebrate Paleontology". Cite it as "2012 (issued 2013)".
- Lineage: n/a (context). Key 1 is fine for colour.

### 6. eoraptor: FIX (key), key 1

- All quotes are verbatim. Martinez 2013 p. 28 is right. "requiring nine additional steps" and "closely related to Panphagia" are on 2011 p. 208, which is right.
- **Correction:** the notes say "Key: 2 by the 2011 placement". decisions.md (area a) puts Eoraptor in **key 1**. The card should still quote the sauropodomorph placement: "More recently, Martínez et al. (2011b) presented new evidence for positioning Eoraptor among basal sauropodomorphs" (Martinez 2013, p. 28).
- Commons:
  - "Eoraptor fossil.jpg" (CC BY-SA 2.0, ★Kumiko★): from the Dinosaur Expo 2015 at the National Museum of Nature and Science, Tokyo. It is a mount in burial pose. **Treat it as a cast.**
  - "Eoraptor Lunensis 20250105.jpg" (CC BY-SA 4.0): in the Commons category "Eoraptor skeletal mounts", at MNHN Chile. **Cast.**
  - "Royal Ontario Museum Eoraptor.JPG" (CC BY-SA 3.0): in "Eoraptor skeletal mounts". **Cast.**

### 7. eodromaeus: FIX (key, page, horizon wording), key 1

- **Page corrections in Martinez 2011:**
  - "positions the contemporaneous and similar-sized Eodromaeus and Eoraptor at the base of Theropoda and Sauropodomorpha, respectively" is on **p. 207**, not 208. Quote it in full, because the ellipsis hides "respectively".
  - The Fig. 2 caption "bone casts and pencil drawings were used" is on **p. 208**, not 207.
- **Key correction:** the notes say 4. decisions.md says **key 1**.
- **The horizon, settled as far as the papers allow:**
  - Martinez 2011, note 7, p. 210: "Horizon: Ischigualasto Formation, Valle de la Luna Member (PVSJ 560 to 563), ~200 m from base of the formation. Two referred specimens (PVSJ 534, 877) were found in the underlying La Peña and Cancha de Bochas Members".
  - Martinez 2013, p. 28: "Cancha de Bochas Member (Currie et al., 2009) in southern outcrops".
  - **Strike the notes' line "These may be the same beds under different member names (Currie et al. 2009)".** Both papers use Currie et al. 2009's members, and these are different units. Martinez 2013, p. 16: "From the base to the top, these include the La Peña (ca. 50 m), Cancha de Bochas (ca. 130 m), Valle de la Luna (ca. 450 m), and Quebrada de la Sal members (ca. 60 m)". On those figures the Cancha de Bochas Member ends about 180 m above the base. So the 2011 paper's "~200 m" puts the holotype low in the Valle de la Luna Member, which agrees with the 2011 paper.
  - The 2013 entry may merge the holotype with the referred specimens from lower members. That is an inference: the papers do not say so.
  - Per decisions.md, show both, sourced. The type description (2011) is the more specific of the two.
- PBDB 102380 is in the Valle de la Luna Member at 30.067778 S, 67.936386 W, which agrees with the 2011 coordinates.
- Commons:
  - "Eodromaeus murphi.jpg" (CC BY 2.0, Kabacchi): dated 2009-10-05, in "Eodromaeus skeletal mounts". **Cast.**
  - "Eodromaeus in Japan.jpg" (CC BY-SA 2.0, ★Kumiko★): in "Eodromaeus skeletal mounts". **Cast.**
- The card should give the placement: "positions … Eodromaeus … at the base of Theropoda" (p. 207). Pacheco 2019 (p. 16) disagrees.

### 8. herrerasaurus: PASS, key 1

- All quotes are verbatim. Martinez 2013 p. 28 is right. The PVSJ 407 note is in Table 1, 2011 p. 206.
- Commons, all **casts or replicas**:
  - "DSC 2929" (GFDL 1.2): "Skeleton replica", Senckenberg.
  - "skull cast" (CC0): Melbourne Museum.
  - "Museo Egidio Feruglio" (CC BY-SA 4.0): "réplica", CaixaForum Sevilla.
  - "skeleton FMNH" (CC BY 2.0): "Herrerasaurus skull, at the Field Museum". It is listed under skulls, and is probably a cast.
- PBDB 52740 is "3 km east-southeast of Aguada de la Peña" (29.216669 S, 68.699997 W). I could not check that it holds PVL 2566, so don't use it as the holotype pin.
- Lineage: "The clade has been positioned among basal theropods (…), as outgroups to other saurischians (…), or as non-dinosaur dinosauriforms (…)" (Martinez 2013, p. 28). Argued, so key 1.

### 9. buriolestes: FIX (page; photo not cleared), key 2

- **Page correction:** "reinforcing rapid replacement as a very unlikely scenario for the initial radiation of dinosaurs" is on **p. 3092**, not 3093. Folios: PDF p. 2 = 3090, p. 4 = 3092, p. 5 = 3093.
- The other quotes are verbatim with the right pages (3090, 3091, 3094). The coordinates read 29°39′30.78″S, 53°26′08.97″W, and PBDB 175578 agrees.
- Crossref: Elsevier TDM and open-archive user licence. The PDF prints "© 2016 Elsevier Ltd." Not CC.
- **The Commons photo is NOT cleared. Do not use it (decisions.md, area a):**
  - "File:Foto do bloco com o buriolestes Foto Flavio Lopes (Ufrgs).jpg" carries the Commons tag "PD-author-FlickrPDM". Its source is Flickr photo 30868016345, posted by the "ULBRA" account (ulbracanoas). Flickr's oEmbed gives the licence "Public Domain Mark" (CC PDM 1.0).
  - (a) PDM is a label for works already free of copyright. It is not a waiver by the rights holder.
  - (b) The title credits the photographer as "Flavio Lopes (Ufrgs)", a third party, not the ULBRA account. No dedication by him is shown.
  - (c) The description is generic ULBRA press text ("Descoberta realizada em 2009…") and names no specimen. The paper says the block held four individuals, "two lagerpetids and two dinosaurs" (p. 3090), including Ixalerpeton holotype ULBRA-PVT059. So "the block with Buriolestes" cannot be pinned to ULBRA-PVT280 alone.
  - "File:Buriolestes teeth.jpg" (Flickr 30751537862, "Foto de detalhes da serrilha da dentição buriolestes Foto Flavio Lopes (Ufrgs)") has the same PDM and the same photographer problem, and no specimen number. **Do not use it.**
- Lineage: "a novel phylogenetic analysis shows the new dinosaur as the most basal Sauropodomorpha" (p. 3090). Key 2, as decisions.md says.

### 10. gnathovorax: PASS, key 1

- All quotes are verbatim. PeerJ pp. 4, 5, 13, 16, 17 and 18 are right. "Distributed under Creative Commons CC-BY 4.0" is printed, and Crossref says the same.
- The coordinates read 29°37′52″S, 53°27′02″W, and PBDB 196709 agrees.
- The Langer, Ramezani & Da Rosa 2018 correction (_Gondwana Research_ 57: 133–140, 10.1016/j.gr.2018.01.005) is confirmed on Crossref.
- Commons: the skull and skeleton PNGs are drawings, CC BY-SA 4.0 by Maurissauro. "Gnathovorax cabreirai J..jpg" is a life restoration ("Credits to Scott Hartman"). None is usable. This confirms the notes.
- Lineage: "Herrerasauridae nests external to the Theropoda/Sauropodomorpha dichotomy" (p. 16). Key 1.

### 11. saturnalia: PASS (typo), key 2

- All quotes are verbatim. Both papers print CC BY 4.0: "Creative Commons Attribution 4.0 International License" (2017) and "Creative Commons Attribution License" (2019).
- **Typo:** "MCP 3946-PV9" ends in a reference superscript. Write it "MCP 3946-PV".
- Commons "Saturnalia tupiniquim.jpg" (CC BY-SA 4.0, CaetaMS) is a life restoration. Not usable.
- Lineage: "the nesting of Saturnalia tupiniquim within sauropodomorphs has been consistently confirmed by independent studies" (Bronzati 2017, p. 5). Key 2.

### 12. pisanosaurus: FIX (key), key 1

- All quotes are verbatim. Agnolín & Rozadilla printed pp. 1, 2 and 3 are right. The Abstract quote reads in full "The phylogenetic analysis presented here suggests that Pisanosaurus may be better interpreted…", so keep "suggests" in the card's wording. Müller & Garcia §3 and §4 are right.
- **Key correction:** the notes say "3 (traditional) or 1". decisions.md says **key 1**, with both placements told on the card.
- The locality names (Hoyada de Las Lajas / Hoyada de Cerro Las Lajas; Cerro Bola, Martinez 2013 p. 27; PBDB 26452 "Agua de Las Catas" at 30 S, 68 W) are all confirmed as printed. Show each with its source, as decisions.md says.
- Commons "PisanosaurusROM1.JPG" (CC BY-SA 3.0): "Pisanosaurus on Display at the Royal Ontario Museum". **Cast or reconstruction.** Do not use.

### 13. silesaurus-coprolite: PASS, key 1

- All quotes are verbatim. The pages are right, with offset +3372: 3374, 3378 and 3379. "This is an open access article under the CC BY license" is printed, and Crossref lists CC BY 4.0.
- PBDB 61449 agrees.
- Commons:
  - "Silesaurus opolensis holotype.jpg" (CC BY-SA 3.0, FunkMonk): ZPAL Ab III/361. It is the presumed producer's holotype, not the coprolite. Label it as such or don't use it.
  - "Silesaurus szkielet.JPG" (CC BY 3.0): a dinopark mount. **Cast.**
- Lineage: "likely the dinosauriform Silesaurus opolensis" (p. 3374). Key 1.

### 14. carnian-pluvial-tracks: FIX (pages), key 1

- **Page corrections:**
  - "We hasten to point out that the signature of the CPE in Southern Pangea has yet to be verified" is on **p. 8**, not p. 7. The sentence goes on "…through detailed stratigraphic studies".
  - "More studies are needed to demonstrate a causal link between the CPE and the DDE" is on **p. 8**, not p. 7. It goes on "…but we note that the link is plausible", so keep that balance.
  - The Cabreira quote is on **p. 3092**, as in find 9.
- The Abstract claim is framed in the paper as "We argue then that dinosaurs diversified explosively…". Keep "argue".
- The other quotes are verbatim. The pages (Abstract p. 1; pp. 2, 5, 6 and 7) are right. The licence printed is "Creative Commons Attribution 4.0 International License", and the Fig. 2a exclusion is confirmed on p. 4.
- Lineage: tracks only, with no taxa. Key 1 is fine.

### Not readable / open items (area a)

- Mbiresaurus (Griffin 2022), Langer 2018, the Eoraptor osteology and Nesbitt 2010 were not re-sought. The notes' statements about them are unchanged.

---

# Section B: sauropodomorphs and ornithischians (notes-b)

Checked 2026-12-14. Every quoted passage in notes-b (about 170) was matched against `pdftotext` text of the local PDF or PMC copy. The matching allows for ligature, hyphenation and whitespace differences, and two-column interleaving was resolved for García 2015. Pages were checked against the printed folios. All 19 DOIs were checked on Crossref, including `update-to`, `relation` and `filter=updates:<doi>`: **none has a correction, retraction or expression of concern**. Licences were read in each PDF. 16 PBDB collections were re-fetched by API, and every coordinate and age in the notes matches. All 32 fully named Commons files were read through the API.

| find id                       | verdict                      | lineage key             |
| ----------------------------- | ---------------------------- | ----------------------- |
| plateosaurus-trossingen       | PASS                         | 2                       |
| lessemsaurus-ingentia         | PASS                         | 2                       |
| brachiosaurus-altithorax      | FIX                          | 2                       |
| patagotitan                   | PASS                         | 2                       |
| dreadnoughtus                 | FIX                          | 2                       |
| auca-mahuevo                  | FIX                          | 2                       |
| courtedoux-sauropod-trackways | PASS (flag)                  | 2 (inferred trackmaker) |
| heterodontosaurus             | PASS                         | 3                       |
| lesothosaurus                 | PASS                         | 3                       |
| psittacosaurus-smf-r-4970     | FIX                          | 3                       |
| triceratops-hell-creek        | FIX                          | 3                       |
| maiasaura-nestlings           | PASS (number settled: 22405) | 3                       |
| edmontosaurus-dakota-mummy    | PASS                         | 3                       |
| borealopelta                  | PASS                         | 3                       |

Counts: 9 PASS, 5 FIX, 0 DROP.

## Details

### 1. plateosaurus-trossingen: PASS, key 2

- All Lallensack 2021 quotes (pp. 1–2) and Regalado Fernández & Werneburg 2022 quotes (pp. 771, 773, 780) are verbatim. The "Norian" label on p. 778 is in the table row for _P. 'engelhardti'_ ("Norian terrestrial conglomerate in the Trossingen Formation of Germany").
- Citations:
  - Lallensack: APP 66(1): 1–28 as printed. Crossref gives no pages.
  - Regalado: Crossref lists the first author under the family name "Fernández" (given name "Omar Rafael Regalado"). The notes' "Regalado Fernández" is the correct form.
- Licences: both are CC BY 4.0, as printed.
- Lineage: "the basal sauropodomorph Plateosaurus trossingensis" (Lallensack title). Supported.
- Pictures:
  - Commons confirms "Skelett 1" (GPIT/RE/7288, "nearly complete individual from Trossingen", CC BY-SA 3.0) and "Skelett 2" ("a composite from 2 individuals").
  - The Kassel mount description ("reconstructed from fossils found in Trossingen 1911 … 6 meters") does not say whether the bones are real or cast. Keep the flag.
  - The DKrieger file says only "Trossingen Formation, district Tuttlingen". Keep the flag.

### 2. lessemsaurus-ingentia: PASS, key 2

- All Apaldetti 2018 quotes are verbatim, at p. 1227 = PDF p. 1, p. 1228 = PDF p. 2, PDF p. 3, and supplement PDF pp. 17–18. The only differences are dropped superscript reference numbers ("mid-Norian28", "gravisaurians33,34").
- Licence: no CC licence is printed. The PDF carries only "Publisher's note: Springer Nature remains neutral…". All rights reserved, as the notes say.
- Lineage: "Lessemsauridae, defined here as L. sauropoides … and Antetonitrus ingenipes". Supported.
- Pictures: "Ingentia prima Holotype PVSJ 1086.jpg" is CC0 (Diego Pol, MorphoBank M739720), "cervical vertebrae lateral view, left side". It is a real specimen and is confirmed. "Lessemsaurus Senckenberg.jpg" reads "Copy of a skeleton" (a cast) and is GFDL 1.2. Confirmed.

### 3. brachiosaurus-altithorax: FIX, key 2

- **Correction:** the notes say "Taylor 2009 does not state the formation or age in the text I read … Flag: age from PBDB only." That is wrong. Taylor 2009 gives both in the systematic section for _B. altithorax_ (p. 798):
  > "Occurrence and Distribution—Morrison Formation, North America (Colorado, Utah, Oklahoma). Age—Latest Jurassic (Kimmeridgian-Tithonian), 155.6-145.5 Mya."
  - Use this as the paper's age and keep PBDB (Brushy Basin Mbr, 154.8–143.1 Ma) labelled as PBDB.
  - The Brushy Basin Member itself is PBDB-only.
  - Note that Taylor's age covers the species and its referred material, not the holotype quarry alone.
  - Delete open question 2.
- Other quotes are verbatim:
  - Locality, holotype list, "reaffirming…", "asserted but not…" and "probably immature": all p. 787.
  - "length of 204 cm": p. 796, in Taylor's own text. The same figure also appears in Janensch's quotation of Riggs on p. 790.
  - Mass "28688 kg … 23337 kg": p. 803.
- Citation: JVP 29(3): 787–806, matching Crossref. The licence line "© 2009 by the Society of Vertebrate Paleontology" is printed on p. 787.
- Pictures (Commons API):
  - "Brachiosaurus femur and humerus.jpg": Public domain, Charles Carpenter, 1905, 320×403. Its description says "holotype".
  - "Brachiosaurus Field Museum Archive dorsal.jpg": PD, Carpenter, 1905, "sixth pre-sacral vertebra of P 25107, the holotype".
  - "Brach humerus.jpg": PD, Field Museum, 1900, "Riggs' assistant Menke lying by Brachiosaurus altithorax humerus".
  - All three are confirmed as real-bone archival photos (decisions.md allows them).
- Lineage: "monophyletic Brachiosauridae" (p. 787). Supported.

### 4. patagotitan: PASS, key 2

- All quotes are verbatim, and every PMC section label checks: §1, §2(b), §2(d), §2(e), §5 and §6.
- Licence: "© 2017 The Author(s) Published by the Royal Society. All rights reserved." Confirmed.
- Mass: "69 tonnes (±17 tonnes standard error)" and "45, 51 and 77 tonnes" (§5). This matches decisions.md.
- Lineage: "most closely related to Argentinosaurus" (§6), within Titanosauria. Supported.
- Pictures:
  - The MEF femur file's description is only "Fémur del Titanosauria del Chubut, MEF Trelew, junio de 2015". It names neither the taxon nor original vs cast. Keep the flag and do not use it as Patagotitan.
  - AMNHTitanosaur.jpg says "skeleton's cast". Confirmed as a cast.

### 5. dreadnoughtus: FIX, key 2

- **Correction (misquote):** the placement quote's first half is not in the paper. The notes have:

  > "basal titanosaurians (i.e., Futalognkosaurus, Mendozasaurus) but less derived than all other Campanian–Maastrichtian titanosaurs"

  The text (p. 7) reads:

  > "posits Dreadnoughtus as a non-lithostrotian titanosaur more derived than Andesaurus, Epachthosaurus, Argentinosaurus, and lognkosaurians (i.e., Futalognkosaurus, Mendozasaurus) but less derived than all other Campanian–Maastrichtian titanosaurs"

  Replace the quote with this text. "intermediate in phylogenetic position" (p. 6) is verbatim.

- Other quotes are verbatim (pp. 1, 3, 6, 7). One precision fix: the 785 mm and 910 mm figures are "midshaft circumference" (p. 7), as the notes say. The humerus is "The massive 1.60 m left humerus" (p. 6).
- Bates 2015 quotes are verbatim (pp. 1, 4).
- Licences: Lacovara is CC BY-NC-SA 4.0 and Bates is CC BY 4.0, both as printed and in Crossref.
- Pictures: "Kenneth J. Lacovara and Dreadnoughtus.jpg" is CC BY-SA 4.0, dated 2012-12-13, "the fibula (center) and humerus (right) of Dreadnoughtus schrani". Confirmed (a person is in the frame).
- Lineage: Titanosauria. Supported.

### 6. auca-mahuevo: FIX, key 2

- **Correction (misquote):** the notes give García 2015 p. 38 as "it has been hypothesized that titanosaurs were precocial, as are living crocodiles". The text (p. 38) reads:

  > "Many authors (Moratalla and Powell, 1994; Grellet-Tinner et al., 2006) have hypothesized that titanosaurs were precocial, as are living crocodiles."

  The second half, "García (2008) recently presented evidence supporting the opposite view that titanosaurs –at least those from Auca Mahuevo– were altricial", is verbatim.

- All other García quotes are verbatim once the two columns are separated:
  - p. 30: 1997.
  - p. 31: oviparous; eggs 12–14 cm.
  - p. 33: "hardly buried … contrasts".
  - p. 35: clutches 15–34; "Here we endorse a burial-strategy". Its full context reads: "…incubation based on the interpretation made by Grellet-Tinner et al. (2006)". Add this, so the reader sees the review sides with Grellet-Tinner.
  - p. 36: Anacleto early Campanian; nests 1–1.4 m.
  - p. 39: four horizons, six seasons, embryo skulls.
- Kundrát quotes are verbatim, including "illegally exported". Following decisions.md, the Kundrát embryo is not part of the find.
- Citations match Crossref: Ameghiniana 52(1): 29–68 and Curr Biol 30(21): 4263–4269.e2.
- Licences:
  - García: no licence is printed in the PDF. All rights reserved, as the notes say.
  - Kundrát: the PDF reads "© 2020 Elsevier Inc.". Confirmed.
- Pictures (Commons API):
  - The "Sauropod egg Auca Mahuevo…" file says "from the Allen Formation, Rio Negro Province … Museum of Ancient Life, Utah". Confirmed it is not Auca Mahuevo.
  - "Integumento…png" is CC BY 3.0, "Olga del Valle Giménez (from Chiappe et al., 1998)", "Natural cast of the integument … (Adopted from Chiappe et al., 1998)". It is a copied Nature figure. Avoid, as the notes say.
- Lineage: titanosaur eggs, "confirmed by the discovery of hundreds of eggs containing embryos in Auca Mahuevo" (p. 31). Supported.

### 7. courtedoux-sauropod-trackways: PASS (flag), key 2

- All Sciscio 2022 quotes are verbatim:
  - Coordinates 47°24′13.7″N 7°01′21.6″E (p. 2). They agree with PBDB 88123 (47.408 N, 7.032 E).
  - The 254 trackways (p. 2) and 72 TCH trackways (p. 7) are given as the paper gives them.
- Licence: "Copyright © 2022 … Creative Commons Attribution License (CC BY)" (p. 19).
- Lineage flag: key 2 rests on the ichnotaxon. Parabrontopodus is "commonly believed to have been made by diplodocid sauropods" (p. 3), so the card should say the trackmaker is inferred.
- Pictures: "Dinosaur tracks in Courtedoux, Switzerland 03.jpg" is CC BY-SA 3.0, Tobias1984, 2011, "Circular sauropod tracks are Parabrontopodus". The A16 site is confirmed; the exact tracksite (TCH) is not stated. Keep the flag.

### 8. heterodontosaurus: PASS, key 3

- All Sereno 2012 quotes are verbatim, with PDF page = printed page (pp. 4, 6, 11, 16, 70, 187, 193).
- Table 3 (p. 21) for K1332: skull 115, femur 112, body length "(1080)". Confirmed.
- Licence: "Creative Commons Attribution License 3.0 (CC-BY)", printed on p. 1.
- Lineage: "placed heterodontosaurids within Ornithischia" (p. 193), with the hedge "None of these hypotheses offers substantial character support" kept. Supported.
- Pictures (Commons API):
  - The foot file is SAM-PK-K1328, CC BY 3.0: a real bone, but a different specimen.
  - The juvenile snout is SAM-PK-K10487, CC BY 3.0: a real bone.
  - "Skull of Heterodontosaurus.jpg" reads "Cast of the cranium and lower jaws of adult specimen SAM-PK-K1332". Cast confirmed.
  - The UCMP cast file was named only partially in the notes, so it was not checked.

### 9. lesothosaurus: PASS, key 3

- All Porro 2015 quotes are verbatim (pp. 2, 3, 7, 36).
- Licence: "Distributed under Creative Commons CC-BY 4.0" (p. 1).
- Lineage: "a useful model of the early ornithischian condition" (p. 2). Supported.
- Pictures: "Lesothosaurus diagnosticus.jpg" (CC BY-SA 3.0) reads only "Fossil of Lesothosaurus … Musee d'Histoire Naturelle, Brussels". The specimen and whether it is a cast are not stated, so keep the flag. The PBDB 28570 locality is still unconfirmed by the paper.

### 10. psittacosaurus-smf-r-4970: FIX, key 3

- **Correction (misquote):** the Summary sentence in the notes ends "whereas the chin and the face appear dark". The text (Summary) reads:
  > "This Psittacosaurus was countershaded [16] with a light underbelly and tail, whereas the chest was more pigmented. Other patterns resemble disruptive camouflage, whereas the chin and jugal bosses on the face appear dark."
- All other quotes are verbatim:
  - Results ¶2: Jehol, "tumultuous history", "Psittacosaurus sp.", "tail filaments…".
  - Results: melanosomes; "It is debated, however…".
  - Summary: "These studies suggest…".
- Citation: Curr Biol 26(18): 2456–2462, matching Crossref.
- Licence: "This is an open access article under the CC BY license". Confirmed.
- Pictures:
  - "Psittacosaurus SMF R 4970.jpg" (CC BY 4.0, Vinther et al.): the whole specimen under cross-polarised light, panel A, plus a drawing in panel B.
  - "…details.jpg" (CC BY 4.0): details.
  - Both are confirmed as the real specimen.
- Lineage: "a ceratopsian ornithischian". Supported.
- Feathered animals reuse (decisions.md): no find or id for SMF R 4970 or Psittacosaurus exists in `src/` or `public/data/life-stories/`. Only `papers/feathers/` holds the Vinther XML, so there is no existing id to reuse.

### 11. triceratops-hell-creek: FIX, key 3

- **Correction:** the notes say "Scannella's Fig. 2 marks both images as '(cast)'". That is wrong on two counts.
  - The caption is **Fig. 1**.
  - Only **MOR 004** is marked as a cast. MOR 1120 is not:
    > "(G) MOR 1120 nasal horn from L3. (H) MOR 004 young adult Triceratops skull from U3 (cast; image mirrored)."
  - The Commons pictures still need confirming against the MOR display, because the paper's "(cast)" applies to its own figure image of MOR 004. The Commons descriptions say only "Triceratops MOR 1120" and "Triceratops MOR 004" (both CC BY 2.0, James St. John).
- All Scannella quotes (Abstract; Results L3) and Longrich & Field quotes (Abstract, p. 1) are verbatim.
- Licences: Longrich is CC BY, as printed. Scannella's PMC copy shows PNAS copyright only, so link only.
- Lineage: Ceratopsidae. Supported. Following decisions.md, Torosaurus is shown both ways.

### 12. maiasaura-nestlings: PASS, key 3. The specimen number is settled as YPM-PU 22405

- **Settled: 22405.** The type specimen is "YPM-PU 22405" in the body text (p. 3):
  > "the close proximity ('found within 100 m of the nest' according to Horner & Makela, 1979) of the perinatal remains and those of the type specimen of M. peeblesorum (YPM-PU 22405)"
  - 22405 recurs on p. 4 (as a comparison specimen), on pp. 22, 23 and 27 (as an adult comparison), and in the Acknowledgements ("access to the YPM-PU 22400 and 22405 specimens").
  - "44505" occurs only once, in the Fig. 1 caption (p. 4): "the presumably adult type specimen YPM-PU 44505". It is a caption typo.
  - Crossref shows no correction for peerj.4734.
- All other quotes are verbatim (pp. 1, 2, 3, 18).
- Licence: "Distributed under Creative Commons CC-BY 4.0".
- Lineage: "a member of the tribe Brachylophosaurini" (p. 2). Supported.
- Pictures:
  - "Maiasaura nest (2).jpg" (Public domain) is "Skeletal mounts … Wyoming Dinosaur Center".
  - "Maiasaura nest with eggs.jpg" is "Reconstruction".
  - The femora file reads only "Fossil of Maiasaura … Brussels".
  - None shows the 1978 material. Confirmed.

### 13. edmontosaurus-dakota-mummy: PASS, key 3

- All Drumheller 2022 quotes are verbatim, with PDF page = printed page (pp. 1, 2, 3, 13, 14, 15).
- Licence: "© 2022 Drumheller et al. … Creative Commons Attribution License".
- Lineage: "Edmontosaurus sp." (p. 2). Supported.
- Pictures:
  - "Edmontosaurus NDGS 2000 right manus.png" (CC BY 4.0) is "an altered version of photographs provided by Drumheller et al. 2022". Real specimen.
  - "Dakota skin impression.jpg" (CC BY 2.0, 2010) reads "Skin impression of the specimen nicknamed 'Dakota'". Whether it is a replica is not stated, so keep the flag.

### 14. borealopelta: PASS, key 3

- All quotes are verbatim.
- Pagination note: the Bristol PDF of Brown 2017 shows online-first pages "Current Biology 27, 1–8". The notes' p. 2514 and p. 2515 equal online-first pp. 1 and 2, and that mapping is consistent.
- Both age statements are confirmed: "Wabiskaw Member, Clearwater Formation, Aptian stage" (p. 2514) and "The hosting rock is the Albian-aged Wabiskaw Member" (p. 2515).
- Brown 2020 quotes are verbatim:
  - p. 4: "Early Albian".
  - p. 1: leaves 88%, ferns 85%.
  - p. 2: charcoal 6%.
  - p. 16: "single brief event".
  - p. 17: twig season.
- UTM 12U 478446 E, 6315224 N (WGS84) independently converts to **56.9801 N, 111.3546 W**. The notes' 56.980 N, 111.355 W is confirmed.
- Licences: Brown 2017 is CC BY-NC-ND 4.0 and Brown 2020 is CC BY 4.0, both as printed.
- Lineage: Nodosauridae, "in a clade with other Albian-aged nodosaurids" (2017, p. 2515). Supported.
- Pictures (Commons API):
  - The Woodrich photo (CC BY-SA 4.0) reads "original, collected at Fort McMurray". Real specimen.
  - "Nodosaur.jpg" (CC BY-SA 4.0) reads "Borealopelta, the Suncor Nodosaur". Real specimen.
  - The abdominal mass file (CC BY 4.0) is from Brown 2020.
  - All confirmed.

### Not checked

- Three Commons files the notes name only in part ("…UCMP… DSC04696.JPG", "…Riggs Hill … (15395640691).jpg" and "…Naturmuseum Senckenberg - DSC02251.JPG"). The notes reject or flag all three anyway.

---

## Area (c): non-avian theropods and the end (notes-c-theropods-end.md)

| find id                            | verdict                 | lineage key                                                          |
| ---------------------------------- | ----------------------- | -------------------------------------------------------------------- |
| coelophysis-ghost-ranch            | PASS                    | 4                                                                    |
| dilophosaurus-kayenta              | PASS                    | 4                                                                    |
| spinosaurus-kem-kem                | FIX                     | 4                                                                    |
| tyrannosaurus-hell-creek-juveniles | FIX                     | 4                                                                    |
| giganotosaurus-el-chocon           | DROP (per decisions.md) | (4)                                                                  |
| carnotaurus-skin                   | PASS                    | 4                                                                    |
| hell-creek-last-horn               | PASS                    | 3                                                                    |
| tanis-event-deposit                | FIX                     | none: an "end" marker with no lineage colour (no dinosaur described) |
| tanis-spring                       | PASS                    | none: an "end" marker (fish)                                         |
| dispute card: decline              | FIX                     | n/a                                                                  |

Counts: 5 PASS, 4 FIX (including the dispute card), 1 DROP.

How it was checked:

- 117 quoted passages were run against both pdftotext reading-order and layout text.
- Every quote is verbatim, allowing for ligatures, hyphenation, line numbers in the AAMs and reference superscripts. There is one exception: a spelling fix in Fabbri, given below.
- Pages were checked against the printed folios.
- PBDB collections 48422, 13409, 205828, 157189, 28460, 25534 and 227364 were re-queried. The coordinates and units in the notes match.

### Crossref, licences, corrections

- **Crossref.** All 21 DOIs match Crossref on authors, title, journal, volume and pages.
  - `works?filter=updates:<doi>` returns 0 for every DOI except Delcourt 2018. That one has 10.1038/s41598-019-43725-2, an "Author Correction" (Sci Rep 9:10016, 2019).
  - The correction fixes only two things: one Berberosaurus sentence ("cornisauria" → "etrigansaurian") and the Acknowledgements. **It does not touch the Carnotaurus skin passage**, which settles notes open question 9.
- **DePalma et al. 2019, PNAS (10.1073/pnas.1817407116).**
  - Crossref: no `update-to`, no `updated-by`, empty `relation`, and `filter=updates` returns 0.
  - Licence: CC BY 4.0 in Crossref. The PDF prints "This open access article is distributed under Creative Commons Attribution License 4.0".
  - Publisher page: pnas.org returned a Cloudflare "Just a moment..." bot check (HTTP 403) and PMC returned a reCAPTCHA. Neither was got around, so the publisher page was **not read**.
  - Europe PMC (PMID 30936306, PMC6486721) lists only "Comment in: Nature 568:143 (doi 10.1038/d41586-019-01096-8)", a news piece. It lists no correction, retraction or expression of concern.
- **DePalma et al. 2021, Sci Rep (10.1038/s41598-021-03232-9).**
  - Crossref: no `update-to`, no `updated-by`, empty `relation`, and `filter=updates` returns 0. **Crossref does not record the Editor's Note.**
  - nature.com, fetched 2026-12-14 with HTTP 200, shows the note both under the article header and under "Change history": "09 December 2022 Editor's Note: Readers are alerted that the reliability of data presented in this manuscript is currently in question. Appropriate editorial action will be taken once this matter is resolved."
  - The page shows no retraction or correction.
  - The PDF in the folder is CC BY 4.0 and does not carry the note.
  - Europe PMC (PMID 34880389) lists no comment or correction.
  - The notes' wording is correct. Add one sentence: "Crossref carries no record of the note; it is shown only on the publisher page."
- **Zanno & Napoli 2025** is `updated-by` 10.1038/s41586-026-10185-4, a "Correction" dated 2026-01-30. The notes are correct.
- **Printed licences** all match the notes' table:
  - Woodward: "CC BY-NC".
  - Hone & Holtz: "CC BY-NC-SA" 4.0, and the PDF prints "24(1):a03".
  - Bonsor: "Creative Commons Attribution License http://creativecommons.org/licenses/by/4.0/".
  - Canale: "©2022 Canale | CC BY-NC 4.0".
  - Persons & Currie 2011 prints an **unversioned** "Creative Commons Attribution License". Crossref lists CC BY 4.0. The notes' "CC BY" is fine.
- **Year label.** Crossref dates Brusatte et al. to 2014, the online year; the issue is 2015, 90:628–642. The notes already say so.

### Per find

**coelophysis-ghost-ranch: PASS, key 4** ("the early theropod Coelophysis bauri", Nesbitt 2006, ¶1).

- All quotes are verbatim. The histology quote is in the Fig. 2 legend, as stated.
- The age mismatch is real: the paper says "(210 Myr old)", and PBDB 48422 says Rhaetian, 205.7–201.4 Ma. Per decisions.md, show both, labelled.
- Commons:
  - "Coelophysis neotype skull.jpg": CC BY 4.0, Skye McDavid. "Closeup of the skull of the Coelophysis bauri neotype AMNH 7224". OK.
  - "Coelophysis with crocodylomorph bones AMNH.jpg": CC BY-SA 3.0, Smokeybjb. No specimen number is given, so it stays flagged as the notes say.
  - "Coelophysis quarry block (Ghost Ranch).png": CC BY 4.0, Margulis-Ohnuma et al. Commons spells the number "YMP VP 41198"; the notes' "YPM VP 41198" is the correct museum acronym. It is a different block from the AMNH specimens, as the notes say.

**dilophosaurus-kayenta: PASS, key 4** ("Dilophosaurus wetherilli is not recovered as a ceratosaur or coelophysoid, but is instead a non-averostran neotheropod", p. 1).

- Pages 1, 2, 6, 7, 23 and 31 match the printed folios.
- "is the most skeletally mature specimen" (p. 31) refers to UCMP 77270, which is correct.
- Commons "Dilophosaurus holotype skull.png": CC BY 4.0, Marsh & Rowe. "Dilophosaurus wetherilli holotype specimen (UCMP 37302): (1–4) articulated right side of the skull …". OK.

**spinosaurus-kem-kem: FIX, key 4** (Spinosauridae; see the Fabbri quote below).

1. **Fabbri 2022 quote, AAM p. 2.** The AAM uses US spelling. Replace "subaqueous foraging behaviour in Spinosaurus and Baryonyx, and non-diving habits in Suchomimus" with "subaqueous foraging behavior in Spinosaurus and Baryonyx, and non-diving habits in Suchomimus".
2. **"Who wrote what" leaves out a key co-author.** Crossref's author list for Ibrahim et al. 2014 is: Ibrahim, Sereno, Dal Sasso, Maganuco, **Fabbri**, Martill, Zouhri, **Myhrvold**, Iurino.
   - So Fabbri, lead author of the 2022 bone-density paper on the "for" side, was also an Ibrahim 2014 co-author.
   - Ibrahim, Dal Sasso, Maganuco and Zouhri are on Fabbri 2022 too.
   - Myhrvold is on Ibrahim 2014, Sereno 2022 (2nd author) and Myhrvold 2024 (1st author). Sereno is the last author of Myhrvold 2024.
   - Add these, so the card is even-handed and does not single out Sereno and Myhrvold.

- Everything else is verified:
  - Ibrahim 2014: "18 km northeast", AAM p. 11. PBDB 205828 says "18 km east of Erfoud".
  - Size: "over 15 m", AAM p. 3, against "under 14 m", Sereno p. 15.
  - Sereno p. 29.
  - Hone & Holtz p. 1.
  - Myhrvold: the quote runs across pp. 1–2.
  - Ibrahim 2020, AAM pp. 4, 6 and 7. "suggestions" carries reference superscript 10 in the text, which is fine.
- Commons:
  - "Spinosaurus aegyptiacus - jaw.JPG": CC BY-SA 3.0, Ghedoghedo. "Fossil of Spinosaurus … Museo di Storia Naturale di Milano". Not the neotype, as the notes say.
  - "Spinosaurus Crane.jpg": CC BY-SA 4.0, Didier Descouens. "Private collection". Avoid it, as the notes say.

**tyrannosaurus-hell-creek-juveniles: FIX, key 4** (Woodward p. 1: "the synonomization of 'Nanotyrannus' into Tyrannosaurus", with the paper's own spelling).

1. **Picture label.** "Large juvenile T Rex skull - Jane - Museum of the Rockies.jpg" (CC BY-SA 2.0, Tim Evanson) is described on Commons as "**Cast** of a large juvenile Tyrannosaurus rex skull -- known as 'Jane'". Change "probably a cast" to "a cast (per its Commons description)".

- The other pictures:
  - "Jane's skull from the right.jpg": CC BY 2.0. Its description says only "Burpee Museum of Natural History Rockford, Il Dec. 31, 2015".
  - "Jane TRex Burpee.jpg": PD, uploader's own work. "Jane at the Burpee Museum in Rockford, Illinois."
  - Neither says original or cast, so keep the flag.
  - "FMNH PR 2081 Skull.jpg": CC BY-SA 4.0, Tkracinski. "SUE's actual skull on display in the Field Museum". OK.
  - The James St. John series was not named by file, so it was not checked.
- The quotes on pp. 1, 4 and 6 are verbatim, and the femur and age figures match.
- Per decisions.md, name Zanno & Napoli 2025 (with its 2026 correction) as unread.

**giganotosaurus-el-chocon: DROP.** decisions.md: "drop it". Name Coria & Salgado 1995 under "What could not be read".

- The quotes were checked anyway and are verbatim (Canale pp. 335, 337 and 340).
- The Commons files are CC BY-SA 4.0 and their descriptions are as the notes quote. PBDB 28460's name is "Villa El Chocón, 15 km south", without the "(Giganotosaurus type)" in the notes.

**carnotaurus-skin: PASS, key 4** (Abelisauridae, Brachyrostra: "a new clade included in Brachyrostra … the Furileusaura", Delcourt p. 2).

- Delcourt p. 7 and Persons pp. 1, 7 and 8 are verbatim.
- "Total body mass: 1500000 g [11]" is verbatim. Other tables in the same paper cite the same mass as [39].
- The cast caveat (LACM 127704) is stated correctly.
- The locality and age rest on PBDB 25534 only, as the notes say. Its name field reads "Estancia Pocho Sastre, 8th Paleontological Expedition".
- Commons "Carnotaurus skin.jpg": CC BY 4.0, "Published by Rafael Delcourt". "Caudal skin impression of Carnotaurus (MACN-CH 894). Scale bar: 5 cm." OK, and the Author Correction does not affect it.

**hell-creek-last-horn: PASS, key 3** ("A brow horn … from a horned dinosaur (Ceratopsidae)", Lyson Methods).

- 13 cm is from Lyson's abstract ("no more than 13 cm below the palynologically defined boundary"), as decisions.md says.
- Brusatte 2015, p. 637, is verbatim: "about 15 cm below the K–Pg boundary, provides strong evidence that dinosaurs probably witnessed the impact". The quote correctly keeps its "this does not shed light …" clause.

**tanis-event-deposit: FIX, lineage none** (DePalma 2019 describes no dinosaur fossils).

- "dinosaur" appears only in a correspondence e-mail address ("dinosaur@…") and in a funder's name in the acknowledgements, "Rocky Mountain Dinosaur Resource Center". Say so, per decisions.md.

1. **Page fixes** (PDF page N = p. 8189 + N):
   - "The Event Deposit is a ∼1.3-m-thick bed that shows an overall grading upward from coarse sand to fine silt/clay" is on **p. 8192**, not 8191.
   - "the Tanis marine mollusks consist almost exclusively of the ammonite Sphenodiscus lobatus" is on **p. 8193**, not 8192.
2. **Crossref line.** Keep "Crossref shows no correction or retraction of either paper", and add "Crossref also has no record of the 2021 Editor's Note". The note is shown only on nature.com, dated 09 December 2022.

- **"Montana" is confirmed in the abstract.** "describing a rapidly emplaced, high-energy onshore surge deposit from the terrestrial Hell Creek Formation in Montana" (p. 8190). The title and body say North Dakota ("in southwestern North Dakota (Fig. 1)", p. 8190). Per decisions.md, use North Dakota.
- The other pages are right: 8193 (Lagerstätte), 8194 (gill rakers), 8195 (Ar/Ar 65.76 Ma ± 0.15) and 8196 (13 min–2 h).
- DePalma 2021 p. 2 ("entombed the remains of … dinosaurs") is verbatim. Per decisions.md, name it only with its Editor's Note and use none of its data.
- Commons:
  - "Tanis fossil site.jpg": CC0, YellowPanda2001. Its own description calls it a "Paleoartistic depiction", so it is not a specimen.
  - "Goddard Scientific Colloquium, Tanis fossils.jpg": CC BY 2.0, NASA/Taylor Mickal. "Paleontologist Robert DePalma speaks …", so a talk, not a specimen.
  - Neither is usable, as the notes say.

**tanis-spring: PASS, lineage none.**

- During 2022 pp. 91–93 and Methods (PDF p. 5) are verbatim.
- "Although a June timing … have since all been refuted" is on p. 93 and is verbatim; reference superscripts 35 and 36–39 are dropped.
- DePalma 2021 p. 5 ("late Spring or Summer" and "late Spring to mid-Summer") is verbatim. Per decisions.md, the comparison may name the 2021 paper only with its Editor's Note and must not use its data. Present it as a claim in a paper whose data are in question, not as agreement.

**Dispute card (decline): FIX.**

1. **Bonsor 2020 pages.** The printed folio is 6, not 7, for all three quotes:
   - "In general, our results agree with those of Sakamoto et al. [16] but we disagree in our interpretation of those results … it is unfair to say there is 'overwhelming support' for a downturn" (**p. 6**).
   - "Of these, only 518 (approx. 19%) unambiguously favoured the downturn model" (**p. 6**).

- Verified unchanged:
  - Sakamoto: abstract, Discussion, and the theropod line ("from the Late Triassic ∼215 Mya to the Early Cretaceous ∼120 Mya, when extinction rate exceeds speciation rate").
  - Brusatte p. 628.
  - Chiarenza p. 1.
  - Bonsor p. 1.
- decisions.md also asks for the point where Sakamoto and Brusatte clash over hadrosaurs and ceratopsians. The card has Sakamoto's "only exceptions … Hadrosauriformes and Ceratopsidae" and Brusatte's "reduced diversity of large-bodied herbivores". Put them side by side.

---

## Area (d): the tree, the rise, the decline, story notes (notes-d-syntheses.md)

Method: all 135 quotes re-run against reading-order text (`raw/`) and, where page placement mattered, the layout text (`txt/`) and printed folios. Every quote was found verbatim (remaining "not found" hits were reference superscripts, line breaks or two-column interleaving, checked by eye). Crossref record + `filter=updates:<doi>` for all 20 DOIs (saved in `crossref-d/`). No Wikimedia Commons file is named in notes-d, so step 4 does not apply.

| item id                                                              | verdict             | lineage key                |
| -------------------------------------------------------------------- | ------------------- | -------------------------- |
| d-1.1 classic split                                                  | PASS                | n/a                        |
| d-1.2 Ornithoscelida (Baron 2017)                                    | PASS                | n/a                        |
| d-1.3 Langer reply, Baron reply, Parry, Müller & Garcia, status line | FIX                 | n/a                        |
| d-1.4 silesaurids                                                    | PASS                | 1                          |
| d-1.5 herrerasaurids                                                 | FIX                 | 1                          |
| d-1.6 Eoraptor, Eodromaeus                                           | PASS                | 1 (both, per decisions.md) |
| d-1.7 first appearances                                              | FIX                 | n/a                        |
| d-1.8 proposed rows                                                  | PASS                | 1–5 as tabled              |
| d-2.1 opportunism with luck (Brusatte 2008, Benton 2014)             | FIX                 | n/a                        |
| d-2.2 Carnian Pluvial Episode                                        | PASS (one page nit) | n/a                        |
| d-2.3 Martinez 2011 against replacement                              | PASS                | n/a                        |
| d-2.4 competition inside dinosaurs                                   | FIX                 | n/a                        |
| d-3 decline                                                          | FIX                 | n/a                        |
| d-4 what made a dinosaur (Nesbitt count)                             | FIX                 | n/a                        |
| d-5 key groups                                                       | PASS                | 1–5                        |
| d-6 story notes                                                      | FIX                 | n/a                        |
| d-src sources table                                                  | FIX                 | n/a                        |

Counts: 8 PASS, 9 FIX, 0 DROP.

### Settled: Nesbitt's dinosaur trait count

Nesbitt 2011, _Bull. AMNH_ 352, p. 243 (PDF page = printed page): "Dinosauria is diagnosed by 12 unambiguous synapomorphies, many of which were found previously (see below)."

The list that follows (pp. 243 and 246) names **11** unambiguous characters:

- 7 "found here and previously": 144-1 (supratemporal fossa), 186-0 (epipophyses), 230-1 (deltopectoral crest), 241-1 (radius), 316-1 (fourth trochanter a sharp flange), 317-1 (fourth trochanter asymmetrical), 362-1 (astragalus/calcaneum fibular facet).
- 4 "found here for the first time": 115-1 (exoccipitals), 297-2 (ischium surfaces), 328-2 (cnemial crest arcs anterolaterally), 336-1 (tibia ridge).

So the stated count is 12, but only 11 are listed. Per decisions.md, state no count. The notes' own flag ("names 11 … against the stated 12") is correct.

### Brusatte 2008 check

Brusatte 2008 is never cited in notes-d as evidence that dinosaurs out-competed their rivals. The notes cite it correctly as rejecting that view, and this agrees with decisions.md. A hedge is dropped, though (see d-2.1).

### Per item

**d-1.1 PASS.** Baron AM p. 1 ("Since 1887³ …": the 3 is a reference number) and Benton 2014 Box 1, p. R88 are verbatim.

**d-1.2 PASS.** All Baron AM quotes are verbatim, and the AM pages are right: p. 1; p. 2 (74 taxa/457 characters, 21 synapomorphies); p. 3 (Bremer 4, Dinosauria Bremer 1, and the four excluded taxa raising support); p. 4 (20 steps); p. 6 (origin). The AM title is "A novel hypothesis …", as noted. Crossref: Baron, Norman, Barrett, _Nature_ 543: 501–506, 2017. No update-to or relation.

**d-1.3 FIX.**

1. **Parry et al. 2017 has a published correction, which the notes miss.** Crossref lists `relation: correction` and an updating DOI, 10.1098/rsos.180154: "Correction to 'Multiple optimality criteria support Ornithoscelida'", 14 Mar 2018, _R. Soc. Open Sci._ 5: 180154. Its text (Europe PMC, PMC5882754) reads: "The dataset analysed in our paper incorporated the modifications made by Baron et al. [2] to the coding of multiple characters in _Pisanosaurus_, which was not made explicit in our manuscript (results shown in fig. 5)." It also adds the missing Langer et al. citation, and apologises that the paper appeared online before Langer et al.
   - Correction to the text: after "On Langer et al.'s rescored matrix …", add "(as modified by Baron et al.'s Pisanosaurus re-scoring; Parry et al. 2018 correction, doi:10.1098/rsos.180154)".
   - The publisher page for the correction returned a bot check, which was not bypassed. The text was read from Europe PMC.
2. **"Every side agrees support is weak" is overstated.** Baron et al. do not call Ornithoscelida weak. They write "The new clade Ornithoscelida is well supported, with Bremer support of 4" (AM p. 3) and "strongly supported by 21 unambiguous synapomorphies" (AM p. 2). Their reply calls only Langer's result "very weak support" (p. E4).
   - Replace the line with each side's own words on weak support:
     - Langer: "Relationships are, however, not particularly well supported" (p. E1), and the Templeton tests (p. E2).
     - Müller & Garcia: "the branch support and bootstrap values of the present topology are generally low" (§4).
     - Baron's own weak nodes: "Saurischia (new definitions – see below) has a relatively low Bremer support value of 2. Further to this, Dinosauria is also poorly supported, with a Bremer support value of 1" (AM p. 3).
   - For balance, also quote Baron's "well supported, with Bremer support of 4" (AM p. 3).
3. Otherwise PASS:
   - Langer quotes: pp. E1, E2. Reply: pp. E4, E5.
   - Parry: p. 1.
   - Müller & Garcia: "is composed of a traditional Saurischia/Ornithischia arrangement" in §3 Results; "25 steps longer" and "generally low" in §4.
   - Langer Fig. 1 was checked from a page render (see d-1.5).

**d-1.4 PASS.** Lineage key 1, supported by Benton 2014 p. R89: "the immediate sister group to Dinosauria".

- Nesbitt 2011 p. 243 is verbatim: "the placement of silesaurids, especially Silesaurus, is well supported outside Dinosauria". Note that it follows the "12 unambiguous synapomorphies" sentence with "As a consequence".
- Müller & Garcia: §3 for "silesaurids appeared as paraphyletic…", §4 for the definitions, "five steps longer" and "ghost lineages", and the Abstract for "obscure to a well-documented".
- Cabreira 2016 p. 3094 is verbatim.
- Baron reply p. E5 is verbatim (with reference numbers removed).
- Langer Fig. 1 (p. E2, page render checked): silesaurids sit outside the node marked Dinosauria. Pisanosaurus is the first-branching ornithischian.

**d-1.5 FIX.** Lineage key 1, supported by Pacheco p. 16, "Herrerasauridae nests external to the Theropoda/Sauropodomorpha dichotomy", and by Martinez 2013's survey of placements (area a).

- The quote "there is no unequivocal herrerasaurid from post-Carnian rocks" runs across a page break. "Indeed, there is" ends p. 17 and "no unequivocal herrerasaurid from post-Carnian rocks" is on **p. 18** (layout text). Cite **pp. 17–18**, not p. 17.
- The rest checks out:
  - Baron AM p. 4 is verbatim.
  - Benton Fig. 3 caption is on p. R92.
  - Cabreira Fig. 2 (p. 3093) caption numbers "Herrerasauridae (5), Eusaurischia (6)" as separate nodes.
  - Langer Fig. 1 page render: Guaibasaurus, Daemonosaurus, Eodromaeus, Agnosphitys and the herrerasaurids sit in a polytomy inside Saurischia, outside the shaded Theropoda box, as the notes say.
  - Martinez 2011 p. 206: "the basal theropod Herrerasaurus".

**d-1.6 PASS.** Key 1 for both, per decisions.md (argued). Martinez 2011 p. 208 (Eoraptor) and p. 206 (Eodromaeus) are verbatim. Baron AM p. 4, "the early theropod Eoraptor", is verbatim. Langer Fig. 1 (render) has Eoraptor as the first branch of Sauropodomorpha.

**d-1.7 FIX.**

1. **Benton 2014, "Nyasasaurus could be a dinosaur" (p. R89), drops the paper's hedge.** The same paragraph goes on: "The last two characters remain uncertain, however, because the vertebrae assigned to Nyasasaurus may not belong with the holotype humerus. Even if Nyasasaurus is not a dinosaur, it and Asilisaurus are close outgroups of Dinosauria" (p. R89). Add this.
2. **Agnolín & Rozadilla page:** "which may be dated as Hettangian" is on online-first **p. 23** (PDF p. 24; printed p. 2 = PDF p. 3), not p. 24. The p. 23 cites for the other two quotes are right.
3. **Bernardi's tridactyl caveat** (p. 8, Methods) is followed at once by "Dinosaur tracks are however recognised on the basis of several synapomorphies". Quote both, so the caveat is not read as "footprints can't identify dinosaurs".
4. **"Earliest in the north: Tawa … ~214 Ma"** is Martinez 2011's view (p. 210: "The earliest dinosaur from northern Pangaea (Tawa, western North America) has recently been dated to the mid Norian (~214 Ma)"). Bernardi 2018 p. 8 instead concludes from footprints "that dinosaurs were present in northern Pangaea at least from the late Carnian". Label the row by source and show both.
5. Otherwise verbatim and on the stated pages: Bernardi pp. 2 and 8; Benton p. R89; Nesbitt p. 243; Cabreira p. 3090; Martinez pp. 206, 208–210; Pacheco p. 17 ("all uncontroversial theropods are known from post-Carnian beds"); Müller & Garcia Abstract.

**d-1.8 PASS.** This is design, not fact. The keys match decisions.md: silesaurids 1, herrerasaurids 1, sauropodomorphs 2, ornithischians 3, theropods 4, birds 5, and an Ornithoscelida row that exists only as an alternative parent. "247 Ma" is Baron AM p. 6 ("~247 Ma").

**d-2.1 FIX.**

- Brusatte 2008 quotes are verbatim: p. 1485 for the abstract and the two-step model, p. 1486 for the conclusion.
- **The ellipsis in the conclusion drops a hedge.** Between "indistinguishable rates" and "It is likely that…", the paper says: "Nonetheless, our results are consistent with at least two explanations: (i) Crurotarsans died out by chance, despite their larger range of morphospace and similar evolutionary rates to dinosaurs; (ii) dinosaurs prevailed because of one or several key adaptations. The second suggestion is difficult to entertain because …" (p. 1486). Quote this sentence, or at least "consistent with at least two explanations", so the "good luck" line is shown as the authors' preferred reading.
- Benton 2014 quotes are verbatim: pp. R89, R91, R92, R93.

**d-2.2 PASS.**

- Bernardi quotes are verbatim: p. 1 (abstract, "We argue then that…"), p. 2 ("<5 to >90%"), p. 6, p. 8.
- Dal Corso quotes are verbatim, and its p. 1 "uncertainty" hedge is kept. Nit: "Latest dating has confirmed … right after the CPE" runs over **pp. 6–7**.
- The Benton–Bernardi tension note is accurate (R92 "some 225 Ma"; Bernardi p. 1, "234–232 Ma").

**d-2.3 PASS.** Martinez 2011 quotes are verbatim: p. 206, p. 210 (twice), and pp. 209–210 for "had already evolved … competitive advantage".

**d-2.4 FIX.** Pacheco's competition quote is on **p. 18**, not p. 17 (layout text; the whole sentence and the "CONCLUSIONS" heading after it are on p. 18). The quote is verbatim.

**d-3 FIX.**

1. **Sakamoto 2016 (PMC) sections:** the paper has a single "Results and Discussion" section. Cite the "∼24 My", "48–53 My", "at least 40 My" and "cannot positively identify" quotes as "(Results and Discussion)", not "(Results)"/"(Discussion)". The long quote is in the Abstract, as stated; a shorter form is in the Significance statement.
2. **Chiarenza 2019 p. 1: the ellipsis drops the hedge "We suggest".** The source reads: "However, a continent-wide projection demonstrates habitat stability, or even a Campanian-to-Maastrichtian increase, that is not preserved. … We suggest that Maastrichtian North American dinosaur diversity is therefore likely to be underestimated, with the apparent decline a product of sampling bias." Restore "We suggest that".
3. **Brusatte 2015 p. 636 is a review summary**, not a new finding: "Current evidence for a long-term diversity decline prior to the non-avian dinosaur extinction is therefore limited to ornithischian dinosaurs …". Reword "The decline signal they do find" to "the evidence they review".
4. Otherwise verbatim and on the stated pages:
   - Brusatte 2015 p. 628 (PDF p. 2 after the Edinburgh cover).
   - Condamine pp. 1 and 10; "six key dinosaur families" is correct.
   - Bonsor: p. 1 (abstract), p. 2 ("up to 35 Myr"), p. 6 ("518 (approx. 19%)" of 2727 models, "unfair to say").
   - The Sakamoto–Brusatte clash over hadrosaurs and ceratopsians is stated correctly.

**d-4 FIX.**

1. Per decisions.md, **delete "Dinosauria is diagnosed by 12 unambiguous synapomorphies"** and list only the quoted traits. The check settles it: 12 stated, 11 listed (see above).
2. The quoted traits are verbatim and on the right pages: supratemporal fossa, epipophyses, deltopectoral crest, radius and "fourth trochanter a sharp flange" on p. 243; tibia ridge on p. 246. "Ventral margin of the acetabulum of the ilium (273-2)" is a _potential_ synapomorphy (p. 246). Character 273 is "Ilium, ventral margin of the acetabulum: … (2) concave" (character list), so "open hip socket" is a gloss; label it as such. Large anterior trochanter, cnemial crest and astragalar ascending process are on p. 246.
3. Baron AM p. 5 definitions and Benton p. R89 are verbatim.

**d-5 PASS.**

- Lineage definitions: Baron AM Table 1 (AM p. 12): Sauropodomorpha, Ornithischia, Herrerasauridae. The p. 5 text gives the Theropoda definitions.
- Benton Box 1, p. R88 (Dinosauromorpha) and Müller & Garcia §4 (Silesauridae definitions) are verbatim.
- Key assignments agree with decisions.md.

**d-6 FIX (story notes).**

- Note 2: "in other faunas, dinosaurs were '<5%' of specimens" misreads Bernardi p. 2. The figure is a change over time: "the ecological dominance of the group, measured by relative abundance of specimens in well documented faunas, shifted from <5 to >90%". Reword to "before their rise, under 5% of specimens in well-documented faunas, later over 90%".
- Note 3: "it rained for a million years" undersells Bernardi's duration, "an interval of about 1.6/1.7 myr around 234–232 Ma" (p. 5). Say "for more than a million years" or "about 1.6–1.7 million years".
- Note 6:
  - "a long crest on the upper arm for the chest muscle" is not what the cited source says. Benton p. R89 says "an elongate deltopectoral crest on the humerus (a major muscle attachment of the forearm)". Use "a long crest on the upper-arm bone where big arm muscles attach", or quote Benton.
  - "A dinosaur is any descendant of the last common ancestor of a sparrow and Triceratops" is the classic definition. Under the dashed Ornithoscelida tree it would leave out sauropods, which is why Baron AM p. 5 adds Diplodocus. Add "(and Diplodocus, in the 2017 revision)", since both trees are drawn.
- Notes 1, 4 and 5 are backed as cited. Note 1's "130 years" agrees with Baron AM p. 1 ("For nearly 130 years").

**d-src FIX (sources table).** Crossref matches authors, year, title, journal, volume and pages for all 20 DOIs, with these changes:

- **parry2017:** add the correction, doi:10.1098/rsos.180154 (2018), described above. The PDF prints CC BY 4.0. Crossref's licence field lists only the Royal Society TDM terms; the CC BY is as printed.
- **benton2014:** the notes say "Crossref wrongly lists Elsevier's user licence". In fact Crossref lists three licences: the Elsevier TDM user licence, Elsevier TDM-rep, and **CC BY 3.0** (creativecommons.org/licenses/by/3.0/). The PDF prints "This is an open-access article distributed under the terms of the Creative Commons Attribution License" with no version, so use CC BY 3.0 per Crossref.
- **agnolinRozadilla2018:** "None printed beyond T&F terms" is wrong. The PDF prints "© The Trustees of the Natural History Museum, London 2017. All rights reserved." Crossref has no licence field.
- **brusatte2015:** the copy prints "© 2014 The Authors. Biological Reviews © 2014 Cambridge Philosophical Society" on every page, plus the Edinburgh cover's general-rights notice. There is no CC statement. Crossref licence: Wiley TDM VOR terms.
- **dalCorso2020:** the PDF prints "Copyright © 2020 The Authors, some rights reserved; … Distributed under a Creative Commons Attribution License 4.0 (CC BY)". CC BY 4.0 confirmed.
- **condamine2021:** CC BY 4.0 confirmed. Its Fig. 1 dinosaur silhouettes are third-party, credited "© Wikimedia Commons … CC BY-SA 4.0", so don't crop them under CC BY.
- Every other source confirmed as listed: bonsor2020 and chiarenza2019 CC BY 4.0; mullerGarcia2020 "All rights reserved"; langer2017 "© 2017 Macmillan … All rights reserved"; nesbitt2011 "Copyright © American Museum of Natural History 2011"; sakamoto2016 PNAS user licence; brusatte2008 and martinez2011 (none printed / AAAS).
- Fonseca 2024 Crossref: Fonseca, Reid, Venner, Duncan, Garcia, Müller, _JSP_ 22: 2346577. It was not read, as the notes state.
- No `update-to`, retraction or expression of concern on any notes-d DOI except Parry's correction. Pacheco 2019 has only a `has-part` relation (supplementary data).
