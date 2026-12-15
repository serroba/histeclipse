/**
 * What the grasslands story says beside its finds (#1781): what the finds show, the story's plain
 * points, each with its backing; and what could not be read. The disputes, both ways, are
 * `disputes.ts`'s. Three papers whose copies were found only on third-party hosts are cited by
 * their DOIs, never quoted: Cerling et al. 1997, Herbert et al. 2016 and Bond 2008.
 *
 * Pure.
 */

import type { Claim } from './finds';

/** What the finds show: the story's plain points, each with its backing. */
export const SHOWN: readonly Claim[] = [
  {
    text: 'The first grasses were dinosaur food, not grasslands. The oldest grass traces are microscopic: silica bodies of grass leaves in titanosaurs’ dung in India, about 65–67 million years ago ([Prasad et al. 2011](prasad2011), pp. 1–2), and grass skin and silica bodies on the teeth of an early relative of the duck-billed dinosaurs in China, about 101–113 million years ago, a find still argued ([Wu, You & Li 2018](wu2018), pp. 721, 723–726). Nothing yet shows open grassland.',
    sources: ['prasad2011', 'wu2018'],
  },
  {
    text: 'Grasses began in the shade. The first grasses probably grew in the “deep shade of the tropical forest understory” or at forest edges, and moved into open country many times from the Paleocene on, “by several million years” before grass-dominated landscapes ([Gallaher et al. 2022](gallaher2022), p. 523). “Grasses are known from all continents except Antarctica between the early Paleocene and middle Eocene” ([Jacobs, Kingston & Jacobs 1999](jacobs1999), p. 590).',
    sources: ['gallaher2022', 'jacobs1999'],
  },
  {
    text: 'How old grasses are depends on which fossils are trusted. DNA clocks set by whole plant fossils alone put the core grasses at “∼51–55 Ma, but the inclusion of microfossil evidence pushes this age to 74–82 Ma” ([Christin et al. 2014](christin2014), p. 153); with the oldest silica bodies and a second calibration, another estimate “nearly doubled” to 101–103 million years ([Schubert et al. 2018](schubert2018), a preprint, MS p. 10). An origin that early “must be eventually reconciled with the more recent ages for the family” ([Gallaher et al. 2022](gallaher2022), p. 529).',
    sources: ['christin2014', 'schubert2018', 'gallaher2022'],
  },
  {
    text: 'Grasslands came in two waves. First C3: pollen and phytoliths “document the emergence of savannas or woodlands with predominantly C3 grasses in the Early-Middle Miocene (11 to 24 Ma), several million years before C4 grasslands spread” ([Edwards et al. 2010](edwards2010), p. 588). Then C4, from about 10 million years ago in Africa ([Polissar et al. 2019](polissar2019), p. 657); in an older synthesis, C4 grasses “undergo a dramatic expansion … between 9 and 4 Ma” ([Jacobs, Kingston & Jacobs 1999](jacobs1999), p. 590). “The decoupling in time of the transition from forest to C3 grassland and the later expansion of C4 grasses indicate that different drivers were probably involved” ([Edwards et al. 2010](edwards2010), p. 589).',
    sources: ['edwards2010', 'polissar2019', 'jacobs1999'],
  },
  {
    text: 'C4 grass did not rise everywhere at once. Africa’s plant waxes turn at 10 Ma ([Polissar et al. 2019](polissar2019), p. 657); the Siwaliks between 8 and 6.5 Ma ([Karp, Behrensmeyer & Freeman 2018](karp2018), p. 12132); Cappadocia goes C4 by about 7.1 Ma and back to C3 after 3.9 ([Meijers et al. 2026](meijers2026), p. 980); the Indian peninsula takes a second step from 3.5 Ma ([Dunlea, Giosan & Huang 2020](dunlea2020), p. 2537); northwest Australia waits for the Pliocene (p. 2538), and subtropical East Asia for the last million years ([Zhou et al. 2017](zhou2017), p. 1). An early synthesis of horse and elephant teeth from four continents put the rise at 8 to 6 million years ago, earlier near the equator, and found none in Europe ([Cerling et al. 1997](doi:10.1038/38229)). Yet “the roughly correlated C3-C4 shifts across continents differ in many details” ([Edwards et al. 2010](edwards2010), p. 589), and “particular mammals started feeding largely on C4 grasses ≥1 My before these grasses became abundant (>50%) in the ecosystem” (p. 589).',
    sources: ['polissar2019', 'karp2018', 'meijers2026', 'dunlea2020', 'zhou2017', 'edwards2010'],
  },
  {
    text: 'Why C4 won is argued. Falling CO2 is the oldest idea ([Cerling et al. 1997](doi:10.1038/38229)), but “Most CO2 proxy records and model calculations indicate CO2 levels substantially lower than 550 ppm for the past 28 million years” ([Edwards et al. 2010](edwards2010), p. 588), and three CO2 records, [Pagani et al. 1999](doi:10.1126/science.285.5429.876) among them, show “a long period of stasis in the level of atmospheric CO2 during the expansion of C4 grasslands”, as [Osborne](osborne2008) reports them ([Osborne 2008](osborne2008), p. 36). Others point to more seasonal or drier climates (pp. 38–39), or to fire, which kills trees and feeds on dead grass, as [Keeley & Rundel 2005](doi:10.1111/j.1461-0248.2005.00767.x) argued in [Osborne](osborne2008)’s account (p. 39). A late-Miocene cooling of the oceans worldwide ([Herbert et al. 2016](doi:10.1038/ngeo2813)) and African records with no drying have brought CO2 back: “We suggest that declining atmospheric CO2 levels were a direct cause” ([Polissar et al. 2019](polissar2019), p. 657). In West Africa, burnt grass appears long before C4 took over, as [Polissar et al.](polissar2019) report an earlier study of the Niger Delta (p. 659), so there fire may have amplified the change rather than started it.',
    sources: ['edwards2010', 'osborne2008', 'polissar2019'],
  },
  {
    text: 'Teeth are not a clock for grass. High crowns were long read as proof of grassland; in North America, “The first occurrence of hypsodont dentitions pre-dated the appearance of grasslands at ~22 Ma … by over 7 Myr”, and the highest crowns came “at least 4 Myr after the spread of grasslands had begun” ([Jardine et al. 2012](jardine2012), p. 5); the wear on the teeth points to “exogenous grit as the main driver of hypsodonty acquisition prior to the consumption of significant levels of grass” ([Semprebon, Rivals & Janis 2019](semprebon2019), p. 1). In South America high crowns came with little grass at all (see Gran Barranca and Tinguiririca). The other side: [Retallack](retallack2004) reads grasses and grazers evolving together (p. 231), and “moderate hypsodonty in equids is indeed coincident with the appearance of grasslands” ([Damuth & Janis 2011](damuthJanis2011), p. 753). The horses’ story follows the teeth.',
    sources: ['jardine2012', 'semprebon2019', 'retallack2004', 'damuthJanis2011'],
  },
];

/** What could not be read, so is not used: named, never quoted. */
export const UNREAD: Claim = {
  text: 'Not read in full, so not used, or given only as the papers read report them. On the first grasses: the first description of the Lameta grasses ([Prasad et al. 2005](doi:10.1126/science.1118806)), [Prasad et al. 2011](prasad2011) standing in; the C4 origin in the Oligocene ([Christin et al. 2008](doi:10.1016/j.cub.2007.11.058)); the oldest grass macrofossil, from Tennessee ([Crepet & Feldman 1991](doi:10.1002/j.1537-2197.1991.tb14506.x)), left out because the papers that report it disagree on its rocks and age; and Strömberg’s review of 2011 ([Strömberg 2011](doi:10.1146/annurev-earth-040809-152402)). On North America: Strömberg’s phytolith papers of 2002, 2004, 2005 ([Strömberg 2005](doi:10.1073/pnas.0505700102)), 2006 and 2007, given only as [Damuth & Janis](damuthJanis2011), [Jardine et al.](jardine2012) and [Hermans et al.](hermans2026) give them; Strömberg & McInerney 2011 and [McInerney et al. 2011](doi:10.1666/09068.1); Fox & Koch 2003 and 2004, and Fox et al. 2012 on the Meade Basin, given only as [Fox et al. 2015](fox2015) restate it; [Passey et al. 2002](doi:10.1086/338280); Tipple & Pagani 2010; [Mihlbachler et al. 2011](doi:10.1126/science.1196166); Fraser & Theodor 2013, given only as [Frederickson et al.](frederickson2022) report it; Chen et al. 2015; and Thomasson and colleagues’ C4 grass from Kansas, 1986. On South America and Africa: Zucol and colleagues’ phytoliths of 2010 and 2018 ([Zucol et al. 2018](doi:10.5710/AMGH.12.03.2018.3152)), given only as [Bellosi & Krause](bellosiKrause2014) report them; Bellosi and colleagues’ rebuttal of 2021; Cotton and colleagues’ C4 grasses of northwest Argentina, 2014, Latorre and colleagues’, 1997, and Hynek and colleagues’, 2012, so no Late Miocene C4 record for South America could be read; MacFadden and colleagues, 1996; Uno and colleagues’ teeth of 2011; and MacLatchy and colleagues on Moroto, 2023. On Asia and Australia: Quade, Cerling & Bowman 1989; Quade & Cerling 1995; [Behrensmeyer et al. 2007](doi:10.1130/B26064.1); Badgley et al. 2008; Barry et al. 2002; Freeman & Colarusso 2001; [Denk et al. 2018](doi:10.1038/s41559-018-0695-z), given only as [Meijers et al.](meijers2026) report it; Fortelius and colleagues, 2019; Eronen and colleagues, 2009; Passey and colleagues, 2009; An and colleagues, 2005; [Andrae et al. 2018](doi:10.1029/2018GL077833) and [Karp et al. 2021](doi:10.1029/2020GL090964), given only through [Gallagher et al.](gallagher2024) and [Dunlea, Giosan & Huang](dunlea2020); [Tauxe & Feakins 2020](doi:10.1029/2020PA003857), given only through [House, Pickering & Norris](house2023); and [Couzens & Prideaux 2018](doi:10.1126/science.aas8788). On why C4 spread: [Pagani et al. 1999](doi:10.1126/science.285.5429.876) and [Keeley & Rundel 2005](doi:10.1111/j.1461-0248.2005.00767.x), given only as [Osborne](osborne2008) reports them, and the fire model of [Scheiter et al. 2012](doi:10.1111/j.1469-8137.2012.04202.x). Three papers were read only in copies found on third-party hosts, so they are cited by their DOIs and never quoted: [Cerling et al. 1997](doi:10.1038/38229), [Herbert et al. 2016](doi:10.1038/ngeo2813) and [Bond 2008](doi:10.1146/annurev.ecolsys.39.110707.173411).',
  sources: [
    'prasad2011',
    'damuthJanis2011',
    'jardine2012',
    'hermans2026',
    'fox2015',
    'frederickson2022',
    'bellosiKrause2014',
    'meijers2026',
    'gallagher2024',
    'dunlea2020',
    'house2023',
    'osborne2008',
  ],
};
