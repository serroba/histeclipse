/**
 * What Flight, four times shows both ways (#1763): where insect wings came from; oxygen and the
 * giant insects; the Palaeozoic nymphs' wings; whether pterosaurs' pycnofibres were feathers; how
 * pterosaurs took off, on four legs or two; whether the giants could fly; Daohugou's age; whether
 * bird flight began in the trees or on the ground; whether bats flew or echolocated first; how
 * well Archaeopteryx, Microraptor and Confuciusornis flew; Rhyniognatha; and Meganeura's wingspan,
 * every figure with its source. A side known only from what its opponents or a review report is
 * said to be so, and its own papers are named as unread, never quoted. Each claim's words checked
 * against its papers a second time.
 *
 * Pure.
 */

import type { Claim } from './finds';

export interface Dispute {
  readonly id:
    | 'insect-wings'
    | 'oxygen'
    | 'nymph-wings'
    | 'pycnofibres'
    | 'launch'
    | 'flightless-giants'
    | 'daohugou-age'
    | 'trees-or-ground'
    | 'bats-flight-or-echolocation'
    | 'bird-flight'
    | 'rhyniognatha'
    | 'meganeura-wingspan';
  readonly title: string;
  readonly claims: readonly Claim[];
}

export const DISPUTES: readonly Dispute[] = [
  {
    id: 'insect-wings',
    title: 'Where insect wings came from: the back, the legs, or both',
    claims: [
      {
        text: 'The two old camps, as a lab that argues for both states them: “The first hypothesis, called the tergal origin hypothesis (also known as the paranotal hypothesis), proposes that wings originated from an expansion of dorsal body wall (tergum), which allowed insects to first glide and later to fly … The second hypothesis, called the pleural origin hypothesis (also known as the gill or exite hypothesis), states that wings were derived from ancestral proximal leg segments and the branches (exites) connected to them” ([Linz & Tomoyasu 2018](linzTomoyasu2018), Introduction).',
        sources: ['linzTomoyasu2018'],
      },
      {
        text: 'From the back: “The tergal lobe of silverfish (apterygotes), T1 pronotal lobes of several extant insect species (such as mantises and cockroaches), and the T1 winglet of Palaeodictyoptera … have been proposed to be wing (serial) homologs in support of the paranotal hypothesis” ([Clark-Hachtel & Tomoyasu 2016](clarkHachtelTomoyasu2016), p. 77); it began with termites, “Müller observed that the thoracic lobes of immature termites resemble wings, but are not initially tracheated and therefore cannot be of tracheal gill origin … This marked the early beginning of the reign of the paranotal hypothesis” (p. 79).',
        sources: ['clarkHachtelTomoyasu2016'],
      },
      {
        text: 'From the legs: “the main switch in popular opinion from a tergal to a pleural origin of wings in the late 1900s came with the advent of molecular tools. Averof and Cohen discovered that the critical wing genes apterous (ap) and nubbin (nub) are expressed in the exites of the brine shrimp” ([Clark-Hachtel & Tomoyasu 2016](clarkHachtelTomoyasu2016), p. 78). All from the legs, one lab finds: “we propose a model wherein much of the body wall of insects, including the entire wing, is derived from these two ancestral proximal leg segments, giving the appearance of a ‘dual origin’” ([Bruce & Patel 2018, a preprint](brucePatel2018), p. 1); its published version could not be read.',
        sources: ['clarkHachtelTomoyasu2016', 'brucePatel2018'],
      },
      {
        text: 'From both: “we were able to visualize both of these two tissues (of tergal and pleural nature) contributing to form a complete wing. These results support the idea that the presence of two distinct sets of wing serial homologs per segment represents an ancestral state … and can therefore further support a dual evolutionary origin of insect wings” ([Linz & Tomoyasu 2018](linzTomoyasu2018), Abstract). The fossil case for it, [Prokop et al. 2017](doi:10.1016/j.cub.2016.11.021), could not be read.',
        sources: ['linzTomoyasu2018'],
      },
      {
        text: 'Unsettled: “Currently, all three hypotheses are valid” ([Linz & Tomoyasu 2018](linzTomoyasu2018), Introduction); “neither hypothesis has been able to surpass the other” ([Clark-Hachtel & Tomoyasu 2016](clarkHachtelTomoyasu2016), p. 77). On land or in water? “hexapods evolved terrestrially, and the extant lineages closest to the winged insects are exclusively terrestrial”, and “the neontological and paleontological data available at present are insufficient to prove unequivocally either of these two hypotheses” ([Dudley et al. 2007](dudley2007), p. 191); the Piesberg nymphs’ flaps point to gills ([Prokop et al. 2023](prokop2023), p. 1).',
        sources: ['linzTomoyasu2018', 'clarkHachtelTomoyasu2016', 'dudley2007', 'prokop2023'],
      },
    ],
  },
  {
    id: 'oxygen',
    title: 'Did rich oxygen let the giant insects grow?',
    claims: [
      {
        text: 'Yes, as one cause: “The giant insects of the late Palaeozoic occurred when atmospheric PO2 (aPO2) was hyperoxic, supporting a role for oxygen in the evolution of insect body size” ([Harrison et al. 2010](harrison2010), p. 1937), though “a critical analysis must conclude that the palaeontological evidence for a link between insect size and atmospheric oxygen levels is, at best, weakly correlational” (p. 1938); other causes too, “niche displacement”, or “size-selection by predators” (p. 1943). In water, perhaps: “oxygen toxicity may have actively selected for gigantism in the aquatic stages of Carboniferous arthropods” ([Verberk & Bilton 2011](verberkBilton2011), p. 1).',
        sources: ['harrison2010', 'verberkBilton2011'],
      },
      {
        text: 'At first only: from “more than 10,500 fossil insect wing lengths”, “size tracked atmospheric oxygen concentrations only for the first 150 Myr of insect evolution”, then fell as birds rose ([Clapham & Karr 2012](claphamKarr2012), p. 10927), though the link “is greatly diminished (P = 0.42) after controlling for collection paleolatitude” (p. 10927).',
        sources: ['claphamKarr2012'],
      },
      {
        text: 'No: a new oxygen curve “contradicts the purported role of oxygen in the evolution of gigantic insects during the late Palaeozoic” ([Schachat et al. 2018](schachat2018), Abstract); “elevated oxygen should not be considered a sufficient explanation in any case” (Discussion).',
        sources: ['schachat2018'],
      },
    ],
  },
  {
    id: 'nymph-wings',
    title: 'The Palaeozoic nymphs: free wings on land, or sheaths in water?',
    claims: [
      {
        text: 'Movable wings, growing moult by moult: “Small, distinctly veined, articulated, movable nymphal wings were curved backward and became slightly longer and straighter with each successive molt until they were fully outstretched laterally in adults” ([Shear & Kukalová-Peck 1990](shearKukalovaPeck1990), p. 1817); the sucking palaeopterans’ nymphs “were strictly terrestrial and fed the same way as the adults” (p. 1819). The same review puts most younger nymphs in water: “All or most Paleozoic young nymphs were aquatic, using as gills the articulated, probably movable, appendages homologous to wings” (p. 1820).',
        sources: ['shearKukalovaPeck1990'],
      },
      {
        text: 'Sheaths, and gills: the Piesberg nymphs’ wing pads are “broadly fused posteriorly” ([Prokop et al. 2023](prokop2023), p. 3), their articulation indicating “limited mobility” (p. 4), and in larvae from Sosnowiec, Poland, “Detailed examination revealed an anteromedial articulation and an anterior and broad posterior fusion … indicating their homology with developing wings” (p. 4). “The widely accepted hypothesis presumed that their immature stages only occupied terrestrial habitats … Here, we show that different species had a disparity of semiaquatic or aquatic specializations in larvae” ([Prokop et al. 2019](prokop2019), p. 1), though “an amphibious lifestyle for larvae and adults cannot be entirely ruled out” (p. 6).',
        sources: ['prokop2023', 'prokop2019'],
      },
    ],
  },
  {
    id: 'pycnofibres',
    title: 'Pterosaurs’ pycnofibres: feathers or not?',
    claims: [
      {
        text: 'Feathers: “the preserved pycnofibres bear key features of feathers” ([Yang et al. 2019](yang2019), accepted manuscript p. 4); “We refute all five of their arguments … the most parsimonious interpretation … remains our original conclusion that they are feathers” ([Yang et al. 2020](yang2020), accepted manuscript pp. 3–4). A Tupandactylus crest bears monofilaments “most plausibly interpreted as stage I feathers”, and branched structures “directly comparable to that in stage IIIa feathers” ([Cincotta et al. 2022](cincotta2022)), as the Feathered animals story quotes it.',
        sources: ['yang2019', 'yang2020', 'cincotta2022'],
      },
      {
        text: 'Not feathers, as their opponents summarise the case, which could not be read in its own words ([Unwin & Martill 2020](unwinMartill2020)): “superposition or decomposition of composite fibre-like structures or aktinofibrils yields branched structures”; the distribution “is consistent with aktinofibrils, but not pycnofibres”; keratin and melanosomes “reflects contamination from epidermal tissue”; branching “is not consistent with exclusively monofilamentous coverings in other anurognathids”; and homology “cannot be demonstrated conclusively” ([Yang et al. 2020](yang2020), accepted manuscript p. 2).',
        sources: ['yang2020', 'unwinMartill2020'],
      },
      {
        text: 'An earlier reading of another anurognathid: “There is no indication of branching structures that are expected for feather precursors” ([Kellner et al. 2010](kellner2010), Discussion).',
        sources: ['kellner2010'],
      },
    ],
  },
  {
    id: 'launch',
    title: 'How pterosaurs took off: on all fours, or on two legs',
    claims: [
      {
        text: 'On all fours: “I suggest that pterosaurs may have utilized a quadrupedal, leaping launch sequence to enter flight, especially when launching from the ground”, a launch that “would bring the flight muscles to bear while leaping, produce relatively high launch velocities (compared to a bipedal launch), and be advantageous to large-bodied pterosaurs”; its conclusion is modest, “a quadrupedal launch model for pterosaurs is no less parsimonious than a bipedal launch model” ([Habib 2008](habib2008), p. 159), from bone strength: “all three representative pterosaur species have estimated structural strength ratios well above those seen in any of the sampled birds” (p. 163). Later, firmer: “There is good evidence that pterosaurs launched from a standing, quadrupedal start in a superficially vampire bat-like fashion, vaulting over their forelimbs and using powerful flapping to gain altitude” ([Witton & Habib 2010](wittonHabib2010), p. 12).',
        sources: ['habib2008', 'wittonHabib2010'],
      },
      {
        text: 'On two legs, read here second-hand only, through Habib, Witton and Griffin, its own papers unread: “The bipedal launch hypothesis draws on the launches of birds where the hindlimbs are used to propel the pterosaur leaving the wings free to assume a flight pose and generate lift …” ([Griffin 2022](griffin2022), p. 16), citing among others [Chatterjee & Templin 2004](doi:10.1130/0-8137-2376-0.1); [Chatterjee & Templin 2004](doi:10.1130/0-8137-2376-0.1) and [Sato et al. 2009](doi:10.1371/journal.pone.0005400), as [Witton & Habib 2010](wittonHabib2010) give them, “assume a bipedal running start” (pp. 11–12); [Chatterjee & Templin 2004](doi:10.1130/0-8137-2376-0.1) used “a running, hindlimb dominated launch cycle” ([Habib 2008](habib2008), p. 165).',
        sources: ['griffin2022', 'wittonHabib2010', 'habib2008'],
      },
      {
        text: 'Tested in a model, a thesis from the four-legged side’s research line: “Pterosaurs are hypothesised to have utilised either a bipedal or quadrupedal launch to become airborne, yet there is no consensus”; “Most quadrupedal launch models were able to successfully launch while out of all the bipedal launch models only the most extreme bipedal burst model was successful” ([Griffin 2022](griffin2022), p. ii). The trackways say nothing of take-off: “none of the several dozen extended trackways … so far provides any indication how these animals took off” ([Mazin et al. 2009](mazin2009), Conclusions).',
        sources: ['griffin2022', 'mazin2009'],
      },
    ],
  },
  {
    id: 'flightless-giants',
    title: 'Could the giant pterosaurs fly?',
    claims: [
      {
        text: 'No, or barely, as [Witton & Habib 2010](wittonHabib2010) report three studies, none read here: Henderson “suggested that Q. northropi was completely incapable of flight due to its mass, which he predicted to be 544 kg”; [Sato et al. 2009](doi:10.1371/journal.pone.0005400) “conclude that the largest pterosaurs were probably flightless without constant, strong winds”; [Chatterjee & Templin 2004](doi:10.1130/0-8137-2376-0.1) let giants fly “only if they were extremely lightweight (16 kg for a 7 m span form; 70 kg for 10 m)” ([Witton & Habib 2010](wittonHabib2010), pp. 1–2).',
        sources: ['wittonHabib2010'],
      },
      {
        text: 'Yes: those views “are found to be based on inaccurate and poorly supported assumptions of structural scaling and launch kinematics”, and “giant pterosaurs were not flightless” ([Witton & Habib 2010](wittonHabib2010), p. 1).',
        sources: ['wittonHabib2010'],
      },
    ],
  },
  {
    id: 'daohugou-age',
    title: 'How old Daohugou is: Middle Jurassic, or later',
    claims: [
      {
        text: 'Middle to Late Jurassic: the anurognathids are of the “Middle–Late Jurassic Yanliao Biota (ca. 165–160 Mya)” ([Yang et al. 2019](yang2019), accepted manuscript p. 4); the Paleobiology Database has Daohugou in the Early Callovian, 165.3–161.5 Ma ([Paleobiology Database](pbdb)).',
        sources: ['yang2019', 'pbdb'],
      },
      {
        text: 'Later: “The age of those strata is controversial, with some authors regarding them as having been formed as early as the Middle Jurassic … while others provide evidence for a younger age (Late Jurassic–Early Cretaceous)” ([Kellner et al. 2010](kellner2010), Introduction); a figure of Jeholopterus captions it “Lower Yixian Formation (Early Cretaceous)” ([Elgin, Hone & Frey 2011](elgin2011), p. 104).',
        sources: ['kellner2010', 'elgin2011'],
      },
    ],
  },
  {
    id: 'trees-or-ground',
    title: 'Bird flight: from the trees down, or the ground up',
    claims: [
      {
        text: 'From the trees: “Microraptor gui … provides strong evidence for an arboreal-gliding origin of avian flight” ([Chatterjee & Templin 2007](chatterjeeTemplin2007), p. 1576); “a diversity of recent biomechanical and paleontological studies support arboreal origins and gliding intermediates for flight in birds” ([Dudley et al. 2007](dudley2007), p. 190); “Some models of the origin of avian flight propose antecedents living in trees and deriving the flight stroke from a parachuting or gliding stage” ([Dececchi et al. 2016](dececchi2016), p. 2).',
        sources: ['chatterjeeTemplin2007', 'dudley2007', 'dececchi2016'],
      },
      {
        text: 'From the ground, by “wing assisted incline running or WAIR ([Dial, 2003](doi:10.1126/science.1078237))” ([Dececchi et al. 2016](dececchi2016), p. 2), in which “forewing-generated aerodynamic forces facilitated hindlimb traction during running ascent on inclined or vertical surfaces” ([Dudley et al. 2007](dudley2007), p. 190); and the earliest birds’ legs were runners’: “nearly all stem avians have hindlimb morphologies that compare most closely to extant cursorial tetrapods” ([Dececchi et al. 2016](dececchi2016), p. 2). [Dial’s own paper](doi:10.1126/science.1078237) could not be read.',
        sources: ['dececchi2016', 'dudley2007'],
      },
      {
        text: 'Neither, as one test finds: “None of these behaviours were found to meet the biomechanical threshold requirements before Paraves”, and “non-locomotory related selection regimes likely expanded wing area well before WAIR and other such behaviors were possible” ([Dececchi et al. 2016](dececchi2016), p. 1). And a middle ground: “the traditional dichotomy between an arboreal and a cursorial origin of avian flight has relaxed towards the consideration of intermediate perspectives” ([Voeten et al. 2018](voeten2018), p. 2).',
        sources: ['dececchi2016', 'voeten2018'],
      },
    ],
  },
  {
    id: 'bats-flight-or-echolocation',
    title: 'Bats: flight first, or echolocation first?',
    claims: [
      {
        text: 'The question, “which came first, echolocation or flight?” ([Anderson & Ruxton 2020](andersonRuxton2020), early-view p. 3), turns on Onychonycteris. Its ear points both ways: “several mammal taxa possess stylohyal-tympanic articulation … but do not echolocate”, and “the animal’s cochlear size does not fall entirely outside the size range in extant echolocating bats ([Simmons et al. 2008](doi:10.1038/nature06549)), so no definitive answer emerges” (early-view p. 4).',
        sources: ['andersonRuxton2020'],
      },
      {
        text: 'Not yet echolocating, then: views run “from the absence of laryngeal echolocation in the 52 mya Onychonycteris finneyi (but see [Veselka et al.](doi:10.1038/nature08737))” ([Hand et al. 2023](hand2023), p. 2), “In non-echolocating pteropodids and Onychonycteris, the petrosal is instead fused or sutured to the basicranium, as in other eutherians” (p. 8).',
        sources: ['hand2023'],
      },
      {
        text: 'Partly: “while paleontological evidence suggests that the oldest known fossil bat, the insect-eating Onychonycteris finneyi (~52.5 mya), possessed the tympanal bone connection necessary for sonar target ranging, the cochlea suggests frequency discrimination and upper frequency sensitivity inferior to that of most extant LE bats” ([Thiagavel et al. 2018](thiagavel2018), p. 6); it is no longer the oldest bat known (Icaronycteris gunnelli’s card). And by 50 million years ago echolocation like today’s is read in Vielasia’s ear ([Hand et al. 2023](hand2023), p. 1).',
        sources: ['thiagavel2018', 'hand2023'],
      },
      {
        text: 'The two primary papers, [Simmons et al. 2008](doi:10.1038/nature06549) for flight first and [Veselka et al. 2010](doi:10.1038/nature08737) for an echolocating Onychonycteris, could not be read: each side is given only as these papers report it.',
        sources: ['andersonRuxton2020'],
      },
    ],
  },
  {
    id: 'bird-flight',
    title: 'How well Archaeopteryx, Microraptor and Confuciusornis flew',
    claims: [
      {
        text: 'Archaeopteryx flapped, its bones say: “Archaeopteryx actively employed wing flapping to take to the air through a more anterodorsally posteroventrally oriented flight stroke than used by modern birds” ([Voeten et al. 2018](voeten2018), p. 1); against, it lacked “three skeletomorphological conditions considered essential for a functional avian flight stroke” (p. 5).',
        sources: ['voeten2018'],
      },
      {
        text: 'Microraptor glided, in a model built of it: it “did not require a sophisticated, ‘modern’ wing morphology to undertake effective glides” ([Dyke et al. 2013](dyke2013), pp. 1–2); or it could take off from the ground, it and Archaeopteryx “estimated to have achieved take-off speeds across all permutations” ([Dececchi et al. 2020](dececchi2020), p. 10).',
        sources: ['dyke2013', 'dececchi2020'],
      },
      {
        text: 'Confuciusornis could flap: “The extent of the pro- and postpatagium and the robust primary feather rachises are evidence that Confuciusornis was capable of powered flight, contrary to previous reports suggesting otherwise” ([Falk et al. 2016](falk2016), p. 1), against the earlier view that “The primary feathers of Confuciusornis were interpreted as thin and weak, and therefore unable to support flapping flight” (p. 2); but not as birds do now: it “also lacked the supracoracoideal pully and sufficient dorsal humeral excursion to permit a modern avian flight stroke” ([Voeten et al. 2018](voeten2018), p. 5).',
        sources: ['falk2016', 'voeten2018'],
      },
    ],
  },
  {
    id: 'rhyniognatha',
    title: 'Rhyniognatha: the oldest flying insect, or a myriapod?',
    claims: [
      {
        text: 'A winged insect, as its 2004 describers had it, given here as a later paper reports them: “[Engel & Grimaldi (2004)](doi:10.1038/nature02291) argued that Rhynignatha [sic] hirsti is an insect ("hexapod") with certainty, most likely a representative of Pterygota” ([Haug & Haug 2017](haugHaug2017), p. 8).',
        sources: ['haugHaug2017'],
      },
      {
        text: 'Probably a myriapod: “The newly observed structures do not support an interpretation as an insect. Instead they make the interpretation as a myriapod more likely, possibly as a centipede” ([Haug & Haug 2017](haugHaug2017), p. 1), perhaps “an early post-embryonic stage of a myriapod” (p. 11).',
        sources: ['haugHaug2017'],
      },
      {
        text: 'Neither shown: “We find no evidence for an anterior mandibular acetabulum, refuting true dicondyly and undermining its placement within Dicondylia”, so “Rhyniognatha cannot be placed within crown-group Insecta and is unsuitable as a calibration fossil for insect evolution, shifting the minimum age of winged insects by approximately 80 million years” ([Long et al. 2026](long2026), p. 1). A 2020 review of bat flight still calls it “the first known winged insect” ([Anderson & Ruxton 2020](andersonRuxton2020), early-view p. 2); that review is used here for bats only.',
        sources: ['long2026', 'andersonRuxton2020'],
      },
    ],
  },
  {
    id: 'meganeura-wingspan',
    title: 'How wide Meganeura’s wings were: every figure, with its source',
    claims: [
      {
        text: 'About 63 cm: “Meganeura monyi, from Commentry, France (Fig. 33), had a wingspan of about 63 cm, according to [Carpenter (1960)](doi:10.1155/1960/35196), and Meganeuropsis permiana reached 71 cm, probably at or near the limit of arthropod body form suitable for flight” ([Shear & Kukalová-Peck 1990](shearKukalovaPeck1990), p. 1820).',
        sources: ['shearKukalovaPeck1990'],
      },
      {
        text: 'Over 70 cm: “Giant dragonflies of the extinct order Protodonata (Meganeura) had wingspans exceeding 70 cm in length” ([Harrison et al. 2010](harrison2010), p. 1937).',
        sources: ['harrison2010'],
      },
      {
        text: 'About 70 cm: “Meganeura monyi with its wingspan of ca. 700 mm” ([Nel et al. 2018](nel2018), p. 3); for its whole family, “With wingspans up to 71 cm” (p. 1), and for the largest insects of all, “wingspans as large as 70 cm” ([Clapham & Karr 2012](claphamKarr2012), p. 10927). None is chosen here.',
        sources: ['nel2018', 'claphamKarr2012'],
      },
    ],
  },
];
