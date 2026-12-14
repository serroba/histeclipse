/**
 * The reef builders' finds from the Pennsylvanian to the Early Triassic (#1770): the algal mounds
 * of eastern Kansas, built or swept together; the Bianping coral reef of Guizhou; the Capitan,
 * its standing as a reef argued; the Jabłonna Reef, bryozoans then microbes, known only from
 * boreholes; and, after the end-Permian extinction, the microbialites on the dead Permian reefs
 * of South China, the stromatolite and sponge mounds of central Iran, and the microbial–sponge
 * limestones of Rock Canyon, standing in for the unread 2011 report of Brayard and colleagues. The second part of
 * `REEF_FINDS`: see `finds.ts`. Pure.
 */

import type { ReefFind } from './finds';
import { mapped, pbdb, stageAge } from './places';

export const LATE_PALAEOZOIC_FINDS = [
  {
    id: 'kansas-algal-mounds',
    name: 'Algal mounds of eastern Kansas',
    builders: 'others',
    disputed: true,
    built: {
      text: 'Calcareous algae, with microbes. Some mounds were built: “Constructional mounds composed of cup-shaped in situ algal growth forms … are basically formed by phylloid green algae”; others are “basically red algae” of Archaeolithophyllum; a third kind is “Mounds of accumulated algae” ([Samankassou & West 2003](samankassouWest2003), p. 219). “Microbes probably played a crucial role in carbonate precipitation and in lithification of algal-dominated buildups” (p. 219).',
      sources: ['samankassouWest2003'],
    },
    when: {
      text: `Limestones “of Missourian age”, in the Upper Pennsylvanian ([Samankassou & West 2003](samankassouWest2003), p. 219, Fig. 2); the paper gives no age in years. ${stageAge(302.95, 'Upper Pennsylvanian', '307.0–298.9 Ma')}`,
      sources: ['samankassouWest2003'],
    },
    what: {
      text: 'Algal buildups from five members of the Pennsylvanian of eastern Kansas, seen in road cuts. In the built kind, “Cup-shaped algal thalli grew near enough to each other to form a framework” ([Samankassou & West 2003](samankassouWest2003), p. 229); the largest Frisbie mound “is 1.4 m thick and 4.2 m across … and is a composite mound composed of smaller mounds (mini-mounds) of centimeter scale” (p. 224). Banks of the red algae run laterally “tens of meters to kilometers” (p. 230). In the Captain Creek cups, “> 50% of the cavities remain open” (p. 227).',
      sources: ['samankassouWest2003'],
    },
    argued: {
      text: 'Built, or swept together? Such buildups “have generally been assigned to a single, simple genetic mode” ([Samankassou & West 2003](samankassouWest2003), p. 219); this paper finds both: in its third kind “Algal thalli seem to have accumulated mechanically in a muddy environment” (p. 231). Of other Pennsylvanian algal mounds, in the Paradox Basin of Utah, another study grants that “most of the individual algal mounds and mound complexes seem to fit previous interpretations”, yet offers “an alternative explanation for the genesis of phylloid algal mounds at least locally” ([Grammer & Ritter 2009](grammerRitter2009), pdf pp. 1–2): those at 8-Foot Rapids “might have been deposited as sand waves or dunes within a tidal channel or pass” (pdf p. 18).',
      sources: ['samankassouWest2003', 'grammerRitter2009'],
    },
    where: mapped(
      'the intersection of Holliday Drive and I-435, Kansas City, where the paper’s Frisbie mound is “exposed in a roadcut” ([Samankassou & West 2003](samankassouWest2003), Fig. 8, p. 227); the paper prints only land-survey descriptions, no coordinates, so the point is approximate',
    ),
  },
  {
    id: 'bianping-coral-reef',
    name: 'Bianping coral reef, Guizhou',
    builders: 'palaeozoic-corals',
    built: {
      text: 'Rugose corals, on algae and microbes: the reef “was constructed by large branching rugose colonial corals (Fomitchevella sp.). Other reef-builders, such as phylloid algae, the corals Ivanovia cf. manchurica and Antheria sp., and microbialites constructed an initial reef facies and substrate for the branching corals to colonize” ([Maillet et al. 2021](maillet2021), p. 5).',
      sources: ['maillet2021'],
    },
    when: {
      text: `Gzhelian, the last stage of the Carboniferous ([Maillet et al. 2021](maillet2021), Table 1). No date was measured on the reef itself; in a nearby section, “a Gzhelian age (300.5 Ma) is obtained from sample MM469 by the Sr isotope dating” (p. 9). ${stageAge(301.3, 'Gzhelian', '303.7–298.9 Ma')}`,
      sources: ['maillet2021'],
    },
    what: {
      text: 'A reef “80–100 m thick and 700 m wide”, “considered to be the largest Pennsylvanian organic carbonate buildup with a coralliferous reefal framework in the world (Zhang et al. 2010)” ([Maillet et al. 2021](maillet2021), p. 2). Its lower part, 10 m thick, “consists of three patch-reefs, built by phylloid algae, calcimicrobes and the coral Ivanovia”, on bioclastic grainstone, under a reef core 37 m thick of Fomitchevella (p. 17). The corals stand “commonly in their original up-right position. Branching corallites reach a maximum of 7 cm in diameter and 60 cm height” (p. 13). It grew “on a deep-shelf margin, in a moderate to low energy depositional environment, below the FWWB” (Abstract), at the edge of the Luodian intraplatform basin, then at about 15° S (p. 21).',
      sources: ['maillet2021'],
    },
    argued: {
      text: 'Why were coral reefs so scarce then? The authors point to phylloid algae, which could “colonize shallow-water areas rapidly and outcompete other organisms”, “to the detriment of less adaptative and less opportunistic corals” ([Maillet et al. 2021](maillet2021), p. 25); here “coral communities were able to colonize a deeper water setting, where they were not in competition with the contemporaneous opportunistic phylloid algal community” (p. 25). Seawater chemistry is another reading, which would mean all Pennsylvanian reef corals “precipitated intermediate-Mg calcite skeletons. However, this hypothesis is currently not demonstrated and it cannot be excluded that some of these corals precipitated low-Mg calcite skeletons” (p. 29).',
      sources: ['maillet2021'],
    },
    where: pbdb(
      'collection 106534, “Bianping, Ziyun County, coral reef”; the paper prints no coordinates',
    ),
  },
  {
    id: 'capitan-reef',
    name: 'The Capitan Reef, Guadalupe Mountains',
    builders: 'others',
    disputed: true,
    built: {
      text: 'Bryozoans and sponges, with no main builder named, bound by microbes and cement: much of the Capitan “(1) has an organic reefal framework with bryozoans, calcareous sponges and other organisms in growth position, (2) is bound by a variety of microbial coatings and marine cements, and (3) contains abundant internal cavities” ([Harris & Kerans 2016](harrisKerans2016), pdf p. 3). Its colour here is a choice, the paper ranking none of them.',
      sources: ['harrisKerans2016'],
    },
    when: {
      text: `Permian. The account read gives no stage in its text; the stage is the Paleobiology Database’s, Capitanian, for its collection 106043 in the Capitan Formation of McKittrick Canyon. ${stageAge(262.07, 'Capitanian', '264.28–259.857 Ma')}`,
      sources: ['pbdb'],
    },
    what: {
      text: 'The Massive Member of the Capitan Formation, exposed in McKittrick, Walnut and Dark canyons. The account read, a history of research on it, gives no size. Where it stood is argued too: whether the Capitan was “a raised barrier-reef profile or a deep-reef-rimmed margin”, one side placing it “in 15-40 m water depth” ([Harris & Kerans 2016](harrisKerans2016), pdf p. 3).',
      sources: ['harrisKerans2016'],
    },
    argued: {
      text: 'Was it a reef at all? “the debate on whether the Massive Member of the Capitian [sic] Formation is even a reef, and if so, whether it is an ‘ecologic reef’, ‘diagenetic reef’, or ‘stratigraphic reef’ continues. Workers who saw a dominance of wackestone concluded that the Capitan was a massive carbonate buildup (‘stratigraphic reef’) but not an ecologic reef … Others saw a dominance of syndepositional cement and concluded that inorganic cement was the critical binding agent in the reef … Still others … observed substantial amounts of organic boundstone and concluded that much of the Capitan was an organic reef” ([Harris & Kerans 2016](harrisKerans2016), pdf p. 3).',
      sources: ['harrisKerans2016'],
    },
    unread: {
      text: 'Only this history of the research was read: the papers on the reef’s ecology it names, among them Wood, Dickson & Kirkland-George 1994 and Fagerstrom & Weidlich 1999, could not be read, so the reef’s size and its builders’ shares are not given.',
      sources: ['harrisKerans2016'],
    },
    where: pbdb(
      'collection 106043, “USNM731j, McKittrick Canyon”, its point “estimated from map”; the account read prints no coordinates',
    ),
  },
  {
    id: 'jablonna-reef',
    name: 'Jabłonna Reef, western Poland',
    builders: 'others',
    built: {
      text: 'Bryozoans, with cement, then microbes. “Although the early, massive, aragonitic cementation was of prime importance for construction of the buildup, encrusting foraminifers played an essential role prior to the cementation” ([Peryt et al. 2016](peryt2016), p. 406). “In the Jabłonna Reef, bryozoans are the main reef-forming organisms” (p. 406), in “two distinct phases of bryozoan reef development … Subsequently, microbial reefs developed” (p. 379); in the end “bryozoans were replaced by stromatolites, which thus became the main reef-forming constituent” (p. 406).',
      sources: ['peryt2016'],
    },
    when: {
      text: 'Wuchiapingian, Late Permian. The Zechstein sea’s flooding “commenced with flooding of the Rotliegend basin ca. 258 Ma ago … This could have occurred later” ([Peryt et al. 2016](peryt2016), p. 381); a later paper says the reefs came into existence shortly after it, “some 257 Ma” ([Peryt et al. 2020](peryt2020), p. 2). 258 Ma here.',
      sources: ['peryt2016', 'peryt2020'],
    },
    what: {
      text: 'Known only from four boreholes: “three separate reef bodies (ca. 0.5–1.5 km2 each; the thickness of the reef complex is usually >60 m)” ([Peryt et al. 2016](peryt2016), p. 379), its top “at a depth of ca. 2340 m” (p. 381). It grew on “Carboniferous sandstones (Jabłonna 1) and Rotliegend ignimbrites (Jabłonna 2, 3, 4)” (p. 381), on the high edges of tilted blocks or uplifted horsts. Its end: the reef top was exposed, which “lasted several 10⁵ years”, and then drowned in “the Lower Anhydrite transgression” ([Peryt et al. 2020](peryt2020), p. 1).',
      sources: ['peryt2016', 'peryt2020'],
    },
    argued: {
      text: 'Bryozoans or microbes? Zechstein reefs are “sometimes designated as bryozoan reefs (e.g., Smith, 1981a, b), although as pointed out by Paul (2010), the reefs are mostly microbial in origin” ([Peryt et al. 2016](peryt2016), p. 380). Elsewhere dolomite has left it uncertain “whether the marine precipitates were restricted to the pores of a bryozoan framework, or actively formed part of the framework itself”; the paper says the largely undolomitised Jabłonna Reef is important for that question (p. 404).',
      sources: ['peryt2016'],
    },
    where: pbdb(
      'collection 188310, “Jablonna Reef, Acanthocladia biofacies, reef core”, set to the minute; the papers print no coordinates',
    ),
  },
  {
    id: 'ptb-microbialites',
    name: 'Microbialites on the dead Permian reefs, South China',
    builders: 'microbes',
    built: {
      text: 'Microbes. After the end-Permian extinction, the microbialites of the South China Block “are dominated by one structure, a lobate-form calcium carbonate construction that created extensive very thin (ca. 2–20 m thick) framework biostromes in shallow marine environments, effectively occupying the ecological position of the prior pre-extinction Permian reefs and/or associated carbonates” ([Kershaw, Zhang & Li 2021](kershaw2021), Abstract), named Calcilobes wangshenghaii: one lobate microbial structure.',
      sources: ['kershaw2021'],
    },
    when: {
      text: 'Just after the extinction: at Yudongzi they “mainly occur in the Hindeodus parvus Zone but may cross the Permian–Triassic boundary” ([Tang et al. 2017](tang2017), p. 7), a zone that lasted “ca. 0.4 Ma” (p. 19). 251.9 Ma here, the Permian–Triassic boundary on the ICS chart, 251.902 Ma.',
      sources: ['tang2017'],
    },
    what: {
      text: 'At Yudongzi in Sichuan the microbialite is “up to 11 m” thick ([Tang et al. 2017](tang2017), p. 3), on the karsted top of the Changxing Formation (p. 5), whose reefs were “sponge and coral boundstone” (p. 4): microbes grew on the dead Permian reefs. The holotype of Calcilobes, NIGP176542, is from Laolongdong, near Beibei ([Kershaw, Zhang & Li 2021](kershaw2021), p. 3).',
      sources: ['tang2017', 'kershaw2021'],
    },
    argued: {
      text: 'Signs of a poisoned sea? Such microbialites “are thus generally regarded as indicators of anoxic, severe environments” ([Tang et al. 2017](tang2017), p. 3); at Yudongzi the authors find that they “developed in oxic seawater. We thus dispute the previous view” (Abstract), while at another site, Cili, “Wang et al. (2016) reinterpreted Cili PTBMs (China) to form in dysoxic conditions” (p. 17). And what Calcilobes was is open: its describers leave “uncertainty as to whether C. wangshenghaii should be considered a calcimicrobe or a microbial sediment structure” ([Kershaw, Zhang & Li 2021](kershaw2021), p. 14); small areas between its branches “may instead be evidence of sponges interpreted by some authors (e.g. [Baud et al. 2021](baud2021) …)” (p. 6).',
      sources: ['tang2017', 'kershaw2021'],
    },
    where: {
      text: 'Its point is Laolongdong, the holotype’s site, “15 km NE of Beibei city”, at 29° 53′ 26.45″ N, 106° 30′ 48.55″ E, as [Kershaw, Zhang & Li (2021)](kershaw2021) print it (p. 3); a caption in the same paper says 30 km, which its printed point does not bear out. Yudongzi, the other site read, has no printed point.',
      sources: ['kershaw2021'],
    },
  },
  {
    id: 'iran-sponge-microbial-buildups',
    name: 'Stromatolite and sponge mounds, central Iran',
    builders: 'microbes',
    built: {
      text: 'Microbes, with sponges argued: “four successive levels of decimeter to meter scale, elongated to form cup-shaped mounds made of branching columnar stromatolites. Sponge fibers from possibly keratose demosponge, are widely present in the lime mudstone matrix” ([Baud et al. 2021](baud2021), Abstract). That keratose-like sponges “often/usually co-exist with microbialites and act as stabilizers of the reef framework” is another study’s finding, “As shown by Lee and Hong (2019)”, which the authors cite (p. 12).',
      sources: ['baud2021'],
    },
    when: {
      text: `Just after the end-Permian extinction: “In the Abadeh sections the microbialites are restricted to the early Griesbachian, whereas in Shahreza the SMBs are … up to the early Dienerian” ([Baud et al. 2021](baud2021), p. 16), at Shahreza “spanning about 700-ky” (p. 19). The paper gives no age in years. ${stageAge(251.35, 'Induan', '251.902–250.8 Ma')}`,
      sources: ['baud2021'],
    },
    what: {
      text: 'At Kuh-e Hambast, “a 1.60 m thick layer of successive mounds”; in its lowest level, bowl-shaped bioherms “up to 35-cm-high and 50 cm in diameter”, and in another “elongated pancake-shaped bioherms up to 4 m in length” ([Baud et al. 2021](baud2021), p. 6). At Shahreza the largest mound is “2.5 m in length and 0.8 m high” (p. 10). They grew in “an open marine distal ramp environment close to or below the storm wave base”, “about 60 m deep” (p. 19).',
      sources: ['baud2021'],
    },
    argued: {
      text: 'Life or crystals? Others had read the bioherms as crystal fans; the authors answer that “a close examination in the field and under microscope eliminates these doubts” ([Baud et al. 2021](baud2021), p. 6). Oxic or not? “Our results are at variance with Heydari et al. (2003) model and their contradictors as well as Foster et al. (2019), indicating, due to pyrite framboid arguments, that both Shahreza and Abadeh were deposited in an oxic environment” (p. 15). Sponges? Their “sponge takeover” is “hypothesized” (p. 12), and the fibres only “possibly keratose” (Abstract); of such fibres, others “are more cautious”, for “various microbial or sedimentary processes can also generate vermicular microfabrics (Neuweiler et al. 2022)” ([Olivier et al. 2025](olivier2025), p. 11).',
      sources: ['baud2021', 'olivier2025'],
    },
    notices: {
      text: 'The paper cites the sponge fibres as Figures 7E–G, panels its Figure 7 does not have; the fibres are in Figure 7B and C ([Baud et al. 2021](baud2021), Fig. 7).',
      sources: ['baud2021'],
    },
    where: {
      text: 'Its point is the Kuh-e Hambast C section, at 30° 54′ 53.65″ N, 53° 13′ 3.94″ E, “80 km SE of Abadeh town”, as [Baud et al. (2021)](baud2021) print it (p. 2).',
      sources: ['baud2021'],
    },
  },
  {
    id: 'rock-canyon-sponge-microbial',
    name: 'Microbial–sponge limestones, Rock Canyon',
    builders: 'microbes',
    built: {
      text: 'Microbes, with sponges argued: “These microbial limestones are associated with a diverse sponge assemblage including keratose demosponges, halichondrids, geodiids, lyssacine hexactinellids, and presumed chaetetids” ([Olivier et al. 2025](olivier2025), p. 1). “These sponges are associated with microbial deposits and contribute to the framework of buildups that developed local and small bioherms. Locally, some microconchids also contributed” (p. 19).',
      sources: ['olivier2025'],
    },
    when: {
      text: 'Smithian, early Olenekian, dated by its ammonoids ([Olivier et al. 2025](olivier2025), p. 3): “Occurring about 2.5 myr after the Permian-Triassic extinction” (p. 1). 249.4 Ma here: 2.5 million years after the boundary’s 251.9.',
      sources: ['olivier2025'],
    },
    what: {
      text: '“3 metres of conglomeratic limestone at the base, followed by 11 metres of microbial-sponge limestones”, the conglomerate resting “on the Permian Kaibab Formation with an erosive, channelized basal surface” ([Olivier et al. 2025](olivier2025), p. 3); “beds that are several decimetres thick and that can locally form small biohermal morphologies” (p. 6), on “low-relief, locally emersive banks surrounded by shallow subtidal areas, typical of a peritidal setting” (p. 16). The presumed chaetetid, UBGD.030499, measures “approximately 16 cm in width” (p. 9).',
      sources: ['olivier2025'],
    },
    argued: {
      text: 'A reef gap broken? Sponges in such buildups “challenged the paradigm of an Early Triassic metazoan reef gap (Brayard et al. 2011; Marenco et al. 2012)”, though corals “have still not been reliably reported from the Early Triassic” ([Olivier et al. 2025](olivier2025), p. 18). The sponges: “All these observations strongly suggest that the observed vermiform microfabrics were originally non-spicular sponges”, the authors write (p. 14), while others “are more cautious, arguing that the diagnostic criteria for firmly identifying fossil keratose demosponges are not sufficiently supported” (Neuweiler et al. 2022, as cited on p. 11); of the chaetetids, “The criteria for a solid diagnosis … remain limited and debatable” (p. 11). If real, they fill “a ~30-myr gap in the fossil record between the latest Permian and the Late Triassic” (p. 16).',
      sources: ['olivier2025'],
    },
    unread: {
      text: 'The first report of sponges in Early Triassic reefs in the western United States, [Brayard et al. 2011](doi:10.1038/ngeo1264), could not be read; this later paper from the same basin stands in for it, and quotes it.',
      sources: ['olivier2025'],
    },
    where: {
      text: 'Its point is the base of the logged section on the south side of Short Creek, just east of Rock Canyon, at 36° 58′ 32.77″ N, 113° 15′ 43.13″ W, as [Olivier et al. (2025)](olivier2025) print it (p. 3).',
      sources: ['olivier2025'],
    },
  },
] as const satisfies readonly ReefFind[];
