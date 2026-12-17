/**
 * The reef builders' Mesozoic finds (#1770), from the Middle Triassic to the Late Jurassic: the
 * Great Bank of Guizhou's slow return of reefs after the end-Permian extinction; the sponge
 * bioherms of Upper Silesia with some of the first scleractinian corals in place; the Carnian
 * patch reefs of Alpe di Specie; the Dachstein reef margin, drowned before the end-Triassic
 * extinction; the Rötelwand reef, which grew up to it; the small Sinemurian patch reef of Le
 * Perthus after it; the siliceous sponge reefs of the Swabian Alb; and the coral reefs of eastern
 * Sardinia. The third part of `REEF_FINDS`: see `finds.ts`. Pure.
 */

import type { ReefFind } from './finds';
import { pbdb, stageAge } from './places';

/** The Anisian's middle, for the two Anisian finds, neither dated in years by its paper. */
const ANISIAN = stageAge(244.23, 'Anisian', '247.0–241.464 Ma');

export const MESOZOIC_FINDS = [
  {
    id: 'gbg-reef',
    name: 'The Great Bank of Guizhou’s margin reef',
    builders: 'microbes',
    built: {
      text: 'At first not animals: “Cement and Tubiphytes dominated the zone 1 reef facies” ([Kelley et al. 2023](kelley2023), p. 1014), Tubiphytes being “an automicritic fossil of uncertain taxonomic position (Senowbari-Daryan, 2013), attributed to microbial micrite precipitation associated with uncalcified algae (Payne et al., 2006)” (p. 1012). Sponges came in “365 m above the reef base”, but “made only a minor volumetric framework contribution (typically <1%)”; then “the first framework-contributing calcareous algae (… 665 m above the reef base), and the first scleractinian corals (… 895 m above the reef base)”, which “were larger than all other framework builders (up to ∼60 cm …)” (p. 1014). Drawn here with the microbes, as its first builders were.',
      sources: ['kelley2023'],
    },
    when: {
      text: `“The reef occurs in upper Spathian (upper Lower Triassic) to upper Anisian (lower Middle Triassic) strata” ([Kelley et al. 2023](kelley2023), p. 1011): it “initiated in the upper Spathian (Payne et al., 2006) and persisted in situ to upper Pelsonian or lower Illyrian strata” (p. 1012). ${ANISIAN} The paper gives the reef no age in years.`,
      sources: ['kelley2023'],
    },
    what: {
      text: '“The oldest-known and most stratigraphically extensive Lower to Middle Triassic platform-margin reef”, at the margin of “the Great Bank of Guizhou (GBG) isolated carbonate platform in south China” ([Kelley et al. 2023](kelley2023), p. 1011), “reaching a stratigraphic thickness of ∼900 m (Lehrmann et al., 1998)” (p. 1012).',
      sources: ['kelley2023'],
    },
    argued: {
      text: 'How fast reefs came back after the end-Permian extinction. “Previous work suggests that metazoan-algal reefs were absent for 8–10 m.y. following extinction but were biologically diverse from their Pelsonian (middle Anisian) initiation. This pattern implies that reefs can reassemble rapidly (<< 1 m.y.) when environmental conditions are favorable”; against it, here “biodiverse metazoan-algal reefs were delayed until the late Pelsonian or early Illyrian, postdating broader marine ecosystem recovery and isotopic evidence for carbon-cycle stabilization by 2–4 m.y.” ([Kelley et al. 2023](kelley2023), p. 1011).',
      sources: ['kelley2023'],
    },
    unread: {
      text: '[Payne et al. 2006](doi:10.2110/palo.2005.p05-58e), on the Great Bank of Guizhou, could not be read in full, so is named only as the paper cites it.',
      sources: ['kelley2023'],
    },
    where: pbdb(
      'collection 95180, “Bianyang, Luodian County”, a brachiopod site near the reef, so approximate: the paper prints no coordinates, and the database has no collection for the reef itself',
    ),
  },
  {
    id: 'silesia-anisian-bioherms',
    name: 'The sponge–coral bioherms of Upper Silesia',
    builders: 'sponges',
    built: {
      text: 'Sponges first: “The belt is composed mainly of sponge bioherms that reach up to 10 meters in height” ([Morycowa & Szulc 2007](morycowaSzulc2007), p. 424). “The buildup construction commenced by folded platy hexactinellid sponges which stabilised subaquatic bioclastic dunes”; then “The appearance of the colonies of dendroid-phaceloid corals (Volzeia szulci) is characteristic for the diversification stage”, and “The final stage of ‘reef’ growth is marked by platy colonies, mainly Pamiroseris silesiaca” (p. 424). “Generally, scleractinian corals play a subordinate role as biocomponents of these buildups. They occur there in life position” (p. 424).',
      sources: ['morycowaSzulc2007'],
    },
    when: {
      text: `“The age of the Karchowice Beds, established on the basis of conodonts (ZAWIDZKA, 1975), corresponds to middle Anisian, namely to the interval from Pelsonian to early Illyrian” ([Morycowa & Szulc 2007](morycowaSzulc2007), p. 423). ${ANISIAN} The paper gives no age in years.`,
      sources: ['morycowaSzulc2007'],
    },
    what: {
      text: 'The corals grew in “a 150 km long sponge/crinoid/coral buildup belt stretching from the western Upper Silesia to the western Holy Cross Mts.”, in Karchowice Beds at most “about 15 m” thick ([Morycowa & Szulc 2007](morycowaSzulc2007), p. 424). Their skeletons are “poorly preserved, strongly recrystallized, dolomitized or preserved only as natural casts of calicular surfaces” (p. 423). The reefs “grew up within the photic zone” (p. 426).',
      sources: ['morycowaSzulc2007'],
    },
    argued: {
      text: 'How old, and where: “That means that the Silesian coral bioherms are so far the oldest in situ found Mesozoic buildups in the West Tethyan domain”, the authors write; “Other Anisian reefs are either reconstructed after preserved reef debris (e.g. SENOWBARI-DARYAN et al., 1993) or their age is not definite” ([Morycowa & Szulc 2007](morycowaSzulc2007), p. 428). The claim is for the West Tethys only. Whether these early corals had algae in them is open: Szulc “postulated a possible algae-coral association, denied hitherto for the early scleractinian corals (STANLEY, 1988)” (p. 426).',
      sources: ['morycowaSzulc2007'],
    },
    unread: {
      text: 'Their follow-up, [Morycowa & Szulc 2010](doi:10.1016/j.palwor.2010.08.002), was not read.',
      sources: ['morycowaSzulc2007'],
    },
    where: pbdb(
      'collection 25129, “Tarnow Opolski, Poland”, set to the minute; the paper prints no coordinates',
    ),
  },
  {
    id: 'alpe-di-specie-patch-reefs',
    name: 'The Carnian patch reefs of Alpe di Specie',
    builders: 'sponges',
    built: {
      text: 'For “the first time in Triassic bioconstructions of the Dolomites”, “a well developed skeletal primary framework. This framework is formed by demosponges and subordinately by scleractinians (as Thecosmilia and Margarosmilia)”; “Stromatoporoids (Stromatowendtia, Burgundia, etc.) … together with chetetids (Atrochaetetes medius, etc.) … represent the dominant groups among sponges” ([Russo 2005](russo2005), p. 39). In the patch reefs “the skeletal percentage exceeds the 50%” (p. 41).',
      sources: ['russo2005'],
    },
    when: {
      text: `“Towards the top of Julian Substage (Carnian), at the base of the Heiligkreutz/Dürrenstein Formation” ([Russo 2005](russo2005), p. 39). ${stageAge(232.15, 'Carnian', '237.0–227.3 Ma')} The paper gives no age in years.`,
      sources: ['russo2005'],
    },
    what: {
      text: '“The patch reefs, decimetric to plurimetric in size, have preserved their original mineralogy and microstructures” ([Russo 2005](russo2005), p. 39). Before them the Dolomites’ platforms had no such framework: the Anisian buildups had “limited relief, lacking any primary skeletal framework”, and on the margins of the Cassian platforms “The automicrites constitute more than 50% of the rock volume, the cements the 20%, and the skeletal organisms less than the 10%” (p. 33).',
      sources: ['russo2005'],
    },
    argued: {
      text: 'Why corals later took over, the author’s own reading, no other quoted: on the Norian and Rhaetian reefs of the Northern Calcareous Alps “the shift of scleractinian corals from subordinate to dominant forms in the construction of primary frameworks … was probably correlated to the acquisition of coral photosymbiosis capability” ([Russo 2005](russo2005), p. 41).',
      sources: ['russo2005'],
    },
    where: pbdb(
      'collection 155179, “Alpe di Specie, Heiligkreuz/Dürrenstein Fm., Member A”; the paper prints no coordinates',
    ),
  },
  {
    id: 'dachstein-reef-margin',
    name: 'The Dachstein reef margin',
    builders: 'sponges',
    built: {
      text: 'In the late Lacian, “small isolated buildups, dominated by calcareous sponges” ([Krystyn, Mandl & Schauer 2009](krystyn2009), PDF p. 5); at the early Rhaetian margin by the Gosausee the reef builders “consist mainly of calcareous sponges, Solenopora, Spongiostromata and corals Retiophyllia, Distichophyllia or Actinastrea. Especially the hermatypic Retiophyllia is more common than in the Norian Gosaukamm reef mounds”, and “about 50% of the framebuilders are still in growth position” (PDF p. 7).',
      sources: ['krystyn2009'],
    },
    when: {
      text: `“Reef growth starts in the earliest Norian and reaches a peak in the early Rhaetian” ([Krystyn, Mandl & Schauer 2009](krystyn2009), PDF p. 1), dated by conodonts. ${stageAge(216.5, 'Norian', '227.3–205.7 Ma')} The paper gives no age in years for the reef.`,
      sources: ['krystyn2009'],
    },
    what: {
      text: '“Nearly 1000 metres of limestone accumulated in this time interval” ([Krystyn, Mandl & Schauer 2009](krystyn2009), PDF p. 1). At the Gosaukamm “the more than 800 m thick limestones of the platform margin (Wurm, 1982) prograde during Norian time over the adjacent Hallstatt basin” (PDF p. 1); the Gosausee margin is “a length of 5 km and a width of up to 3 km (Mandl, 2001)” (PDF p. 5).',
      sources: ['krystyn2009'],
    },
    argued: {
      text: 'It did not die in the extinction: “Phases of extended reef growth are found in the Early Norian and Rhaetian before the margin get drowned and covered by the pelagic Donnerkogelkalk in middle Rhaetian time. Reef building at the platform margin of the Dachstein area thus ended well before the top of the Triassic and the end-Triassic extinction event” ([Krystyn, Mandl & Schauer 2009](krystyn2009), PDF p. 1). The Rötelwand reef, younger, grew up to it.',
      sources: ['krystyn2009'],
    },
    where: pbdb(
      'collection 145142, on the Gosaukamm margin, taken from this paper; the paper prints sample heights but no coordinates',
    ),
  },
  {
    id: 'rotelwand-reef',
    name: 'The Rötelwand reef',
    builders: 'scleractinians',
    built: {
      text: 'Corals: “mollusc-rich rudstones, partly boundstones, which contain branched corals (Cycliphyllia and Retiophylia, Pinacophyllum), whereas coralline sponges are absent” at the site studied ([Nützel et al. 2023](nutzel2023), p. 265), though common “in other reef zones of the Rötelwand reef complex” (p. 271). “Cycliphyllia formed robust bafflestone patches of more than 1 m in height and width” (p. 275).',
      sources: ['nutzel2023'],
    },
    when: {
      text: `“The occurrence of duostomids and Trocholina turris confirms the Rhaetian age of the Rötelwand Reef” ([Nützel et al. 2023](nutzel2023), p. 269), in the Upper Rhaetian Reef Limestone. ${stageAge(203.55, 'Rhaetian', '205.7–201.4 Ma')} The paper gives no age in years.`,
      sources: ['nutzel2023'],
    },
    what: {
      text: 'The reef complex is “about 100 m thick” and “started with a preexisting relief in the Kössen beds formed by mechanical accumulation of sandy shoals (oolitic or bivalve shell beds)”, on “a huge, up to 300-km-wide shelf at the passive continental margin of the northwestern Neotethys, located about 30º north of the equator” ([Nützel et al. 2023](nutzel2023), p. 268). Among its large snails, Purpuroidea moosleitneri is “ca. 90 mm high, 80 mm wide” (p. 267).',
      sources: ['nutzel2023'],
    },
    argued: {
      text: 'Did the reef’s dwellers die with the reefs? “Only 12 out of 47 reef-associated mollusc genera became extinct (25.5%). This observation is at variance with earlier suggestions that taxa that were associated with reefs and carbonate substrata had a significantly higher extinction risk than level-bottom dwellers. However, extinction at the species level appears more severe” ([Nützel et al. 2023](nutzel2023), p. 265). The other side, as the authors give it: “Kiessling et al. (2007) and Kiessling and Aberhan (2007) suggested that reef-associated taxa and taxa that preferred carbonate substrata have had a significantly higher extinction risk than level-bottom dwellers during the end-Triassic mass extinction, which seems plausible: if reefs disappear, reef dwellers lose their habitats and might also become extinct” (p. 301); its foraminifera show “73% extinction at the genus level”, and “Cycliphyllia and possibly also Retiopyhllia did not survive” (p. 301). The reef and platform settings were hit, the authors write, “probably because of an ocean acidification event (Hautmann 2004; Hautmann et al. 2008a)” (p. 302).',
      sources: ['nutzel2023'],
    },
    where: {
      text: 'Its point is the one its paper prints for the outcrop, the “Looswand” east of Gaissau: 47° 41′ 50.2″ N, 13° 14′ 53.6″ E, 1,176 m above sea level ([Nützel et al. 2023](nutzel2023), p. 268).',
      sources: ['nutzel2023'],
    },
  },
  {
    id: 'le-perthus-patch-reef',
    name: 'The Le Perthus patch reef',
    builders: 'scleractinians',
    disputed: true,
    built: {
      text: 'Corals as the frame, microbes as the bulk: “corals are the main framebuilders and are represented by at least three genera” ([Boivin et al. 2018](boivin2018), p. 539), the reef read as “corals (primary framebuilders) and microbialites (secondary framebuilders)” (p. 544); “Microbialites are abundant in the Le Perthus patch reef, forming up to 50% of the bioconstruction” (p. 542). Its abstract calls the microbialites the main framebuilders, the odd one out in the paper.',
      sources: ['boivin2018'],
    },
    when: {
      text: `It “spans the upper part of the Sinemurian Asteroceras obstusum Ammonite Zone” ([Boivin et al. 2018](boivin2018), p. 539), some way after the Triassic–Jurassic boundary, “estimated ca. 201 million years ago” (p. 537). ${stageAge(196.2, 'Sinemurian', '199.5–192.9 Ma')} The paper gives the reef no age in years.`,
      sources: ['boivin2018'],
    },
    what: {
      text: 'Small: “approximately 1.9 m high and 2.1 m width, and its base is not visible”; its largest Chondrocoenia colony has “24 cm width and height of 78 cm” ([Boivin et al. 2018](boivin2018), p. 539). It grew in “a shallow mixed siliciclastic-carbonate inner ramp setting” (p. 537), and “The initial settlement of the reef by microbialites occurred most likely during a short phase of non-deposition” (p. 543); its temperatures, from isotopes, average “20.83–25.83 °C” (p. 545).',
      sources: ['boivin2018'],
    },
    argued: {
      text: 'A reef, or trapped mud? “Hamon (2004) considered the intercoral facies of the Le Perthus patch reef to be composed exclusively by allochthonous mud that was trapped by corals. However, the detailed analysis of this bioconstruction does not support this interpretation” ([Boivin et al. 2018](boivin2018), p. 542). The Early Jurassic “is traditionally considered as a ‘reef gap’”; reefs are known, “Nevertheless, the global insight is that Hettangian and Sinemurian reefs were small and scarce on the Earth” (p. 538). Of its corals, “Two genera at Le Perthus, Chondrocoenia and Phacelostylophyllum, can be certainly be considered as survivors of the T–J crisis in contrast to Lepidophyllia, wich is not known from the Triassic” (p. 545).',
      sources: ['boivin2018'],
    },
    where: {
      text: 'Its point is read from the paper’s printed “43°46′650″N/3°15′302″E”, which is malformed, as degrees and decimal minutes, so approximate ([Boivin et al. 2018](boivin2018), p. 538); the Paleobiology Database’s collection 197898 lies about 0.8 km away.',
      sources: ['boivin2018', 'pbdb'],
    },
  },
  {
    id: 'swabian-sponge-reefs',
    name: 'The sponge reefs of the Swabian Alb',
    builders: 'sponges',
    disputed: true,
    built: {
      text: '“The main reef builders were siliceous sponges (both hexactinellids and lithistids), actually owing their reef-building capacity to the intergrowth with thrombolitic to stromatolitic microbial crusts”; “Hermatypic corals do only appear within the reefal facies diachronously from the late Kimmeridgian onwards to become increasingly abundant towards the Tithonian” ([Schmid, Leinfelder & Schweigert 2005](schmid2005), p. 34).',
      sources: ['schmid2005'],
    },
    when: {
      text: `“A reefal facies established in the Middle Oxfordian, being part of an extensive facies belt characterised by frequent siliceous sponge reefs spanning the northern Tethys shelf” ([Schmid, Leinfelder & Schweigert 2005](schmid2005), p. 33). ${stageAge(158.15, 'Oxfordian', '161.5–154.8 Ma')} The paper gives no age in years.`,
      sources: ['schmid2005'],
    },
    what: {
      text: '“Starting with small and isolated patch-reefs, the reefal facies extended through time to form large and continuous reef complexes in the Middle and Upper Kimmeridgian”, in “a deeper ramp setting with a range of approximately 50-150 m water depth” ([Schmid, Leinfelder & Schweigert 2005](schmid2005), p. 34).',
      sources: ['schmid2005'],
    },
    argued: {
      text: 'How deep, and whether reefs at all. “Contrasting this ‘classic’ bathymetric model, there exist ideas suspecting a shallow-water origin of the siliceous sponge facies” ([Schmid, Leinfelder & Schweigert 2005](schmid2005), p. 34). There is “an ongoing debate as to the nature of this facies, including the question whether the term ‘reef’ should be used here at all. After KOCH et al. (1994), the majority of the referring sediments should represent a peloid-lithoclast-ooid sand facies rather than true reefs”; against that, “as MEYER (1994: 52) has already pointed out, the referring sediments are often stabilised by stromatolitic or thrombolitic microbial crusts” (p. 35). Whether the mud was made by microbes or trapped, “there are indications for both … but their mutual proportions and growth/accumulation patterns have not been clarified so far” (p. 35).',
      sources: ['schmid2005'],
    },
    where: pbdb(
      'collection 74044, “Lochen Nordwand, Swabian Alb”; the paper names Lochen among its sites but prints no coordinates',
    ),
  },
  {
    id: 'sardinia-coral-reefs',
    name: 'The Late Jurassic coral reefs of eastern Sardinia',
    builders: 'scleractinians',
    built: {
      text: 'Corals with stromatoporoids: “Type 1 build-ups developed in the proximal middle ramp and consist of 45 m thick … coral-stromatoporoid boundstone”, while “Type 3 lens-shaped calcareous and siliceous sponge–coral–microbialite boundstone build-ups (1 m thick and a few metres wide) formed in lower energy, distal middle-to-outer ramp settings” ([Nembrini, Della Porta & Berra 2021](nembrini2021), p. 1). In the type 1 boundstone, by eye, “Coral colonies (5 cm–2 m, phaceloid, cerioid and thamnasterioid) 60–80%; stromatoporoids < 20%” (Table 1, p. 12).',
      sources: ['nembrini2021'],
    },
    when: {
      text: `The reef-bearing ramp is “late Oxfordian–late Kimmeridgian” ([Nembrini, Della Porta & Berra 2021](nembrini2021), p. 1). ${stageAge(152.0, 'Kimmeridgian', '154.8–149.2 Ma')} The paper gives no age in years.`,
      sources: ['nembrini2021'],
    },
    what: {
      text: 'The type 1 build-up at Genna Silana “forms the thickest (45 m)” of the bioconstructions ([Nembrini, Della Porta & Berra 2021](nembrini2021), p. 15), when “Sardinia was located at tropical palaeolatitude … along the northern coast of the Alpine Tethys” (p. 2). A Kimmeridgian reef of the same time, the Ota bank in Portugal, was “a pure carbonate, coral-reef-rimmed narrow shallow-water carbonate platform which is at least 150 meters thick” ([Leinfelder 1997](leinfelder1997), p. 1740).',
      sources: ['nembrini2021', 'leinfelder1997'],
    },
    argued: {
      text: 'What fed them: the many stromatoporoids are read as a sign of “reduced nutrient availability and terrestrial run-off in eastern Sardinia with respect to the northern Tethys shelves” ([Nembrini, Della Porta & Berra 2021](nembrini2021), p. 27); in Portugal the corals’ “still imperfect photosymbiotic relation with zooxanthellae (Nose and Leinfelder 1997)” is said to have made moderate nutrients help them ([Leinfelder 1997](leinfelder1997), p. 1741).',
      sources: ['nembrini2021', 'leinfelder1997'],
    },
    unread: {
      text: 'The full description of the Ota reef, [Leinfelder 1992](doi:10.1007/BF02539791), was not read.',
      sources: ['leinfelder1997'],
    },
    where: pbdb(
      'collection 218103, “NW Urzulei Supramonte, F10- coral- stromatoporoid boundstone”, taken from this paper, which prints no coordinates',
    ),
  },
] as const satisfies readonly ReefFind[];
