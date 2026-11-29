/**
 * What each comet drawn is known for (#1329), for its card: a sentence or two, each from the
 * public record (NASA, ESA, JPL and the papers behind the findings), with where to read more.
 * Where a claim is only a common description, it is said to be one.
 */

export interface CometNote {
  readonly text: string;
  /** Where to read more: the registry's keys (`sources/registry.ts`). */
  readonly sources: readonly string[];
}

export const COMET_NOTES: Readonly<Record<string, CometNote>> = {
  halley: {
    text: 'The first comet known to come back: Edmond Halley showed that the comets of 1531, 1607 and 1682 were one, and predicted its return in 1758, which came true. It has been recorded for more than 2,000 years; in March 1986 the Giotto spacecraft passed some 600 km from its nucleus.',
    sources: ['nasaHalley', 'nssdcGiotto', 'yeomans1981'],
  },
  encke: {
    text: 'Its lap of 3.3 years was the shortest known in its time. Pierre Méchain found it in 1786, and Johann Encke worked out its orbit. Its debris makes the Taurid meteors.',
    sources: ['nasaEncke'],
  },
  biela: {
    text: 'In 1846 it was seen to have split in two; the pair came back in 1852 and were never seen again. The Andromedid meteor storms of 1872 and 1885 came from its debris.',
    sources: ['jenniskens2007'],
  },
  'tempel-1': {
    text: 'NASA’s Deep Impact struck it with a 370 kg impactor on 4 July 2005; Stardust-NExT photographed the crater in February 2011.',
    sources: ['nssdcDeepImpact', 'nssdcStardust'],
  },
  'pons-brooks': {
    text: 'A Halley-type comet with a lap of about 71 years, known for its outbursts: it flared up again and again before passing nearest the Sun in April 2024.',
    sources: ['jewitt2025'],
  },
  'giacobini-zinner': {
    text: 'The first comet visited by a spacecraft: the International Cometary Explorer flew through its tail on 11 September 1985. Its debris makes the Draconid meteors.',
    sources: ['nasaGiacobiniZinner', 'nssdcIce'],
  },
  'tempel-tuttle': {
    text: 'Its debris makes the Leonid meteors; their great storms, such as those of 1833 and 1966, came around the times of its returns, every 33 years.',
    sources: ['nasaTempelTuttle'],
  },
  'churyumov-gerasimenko': {
    text: 'ESA’s Rosetta went round it from 2014 to 2016, and its lander Philae came down on it in November 2014.',
    sources: ['esaRosettaEnd'],
  },
  'wild-2': {
    text: 'NASA’s Stardust gathered dust from its coma in January 2004 and brought it to Earth in January 2006.',
    sources: ['nssdcStardust'],
  },
  'swift-tuttle': {
    text: 'Its debris makes the Perseid meteors. Its nucleus is some 26 km across: the largest object known to pass near Earth again and again.',
    sources: ['nasaSwiftTuttle', 'apodSwiftTuttle'],
  },
  tycho: {
    text: 'Tycho Brahe measured it from Hven and found it farther away than the Moon: comets are not in the air, as Aristotle had it. (Abū Maʿshar had argued in the ninth century that a comet lay beyond Venus.)',
    sources: ['neuhauser2016', 'jplGreatComets'],
  },
  kirch: {
    text: 'The first comet found with the help of a telescope, on 14 November 1680.',
    sources: ['jplGreatComets'],
  },
  flaugergues: {
    text: 'Followed by observers for some 260 days, as JPL lists it.',
    sources: ['jplGreatComets'],
  },
  'great-march-1843': {
    text: 'A sungrazer: it passed some 130,000 km above the Sun’s surface, was seen in daylight, and its tail stretched some 300 million km (2 AU).',
    sources: ['jplGreatComets', 'jones2000'],
  },
  donati: {
    text: 'The first comet to be photographed, by William Usherwood on 27 September 1858; George Bond at Harvard took the first through a telescope the next night.',
    sources: ['pasachoff1996'],
  },
  'great-september-1882': {
    text: 'A sungrazer and one of the brightest comets on record; it broke into at least four pieces as it passed the Sun.',
    sources: ['jplGreatComets'],
  },
  'great-january-1910': {
    text: 'Seen in daylight in January 1910, months before Halley’s comet returned, and brighter than it; many who thought they had seen Halley’s saw this one.',
    sources: ['jplGreatComets'],
  },
  'ikeya-seki': {
    text: 'A sungrazer that passed nearest the Sun on 21 October 1965, seen beside it by day, and broke into two or three pieces.',
    sources: ['jplGreatComets'],
  },
  kohoutek: {
    text: 'Forecast in the press to be the comet of the century, it fell short; Skylab’s crew watched and sketched it from orbit.',
    sources: ['nasaSkylab4'],
  },
  hyakutake: {
    text: 'Passed 0.10 AU from Earth in March 1996; the Ulysses spacecraft crossed its ion tail, found to be over 500 million km long.',
    sources: ['jones2000'],
  },
  'hale-bopp': {
    text: 'Seen with the naked eye for some 18 months in 1996 and 1997.',
    sources: ['nasaHaleBopp'],
  },
  mcnaught: {
    text: 'The brightest comet in more than 40 years; its great fanned tail was best seen from the southern hemisphere in January 2007.',
    sources: ['eso0705', 'jplGreatComets'],
  },
  neowise: {
    text: 'Found by NASA’s NEOWISE space telescope on 27 March 2020; widely called the brightest comet in northern skies since Hale–Bopp.',
    sources: ['nasaNeowise'],
  },
  'tsuchinshan-atlas': {
    text: 'Bright in October 2024. Its orbit is slightly open, so it may never come back: whether it leaves the Solar System is not settled.',
    sources: ['jplSbdb'],
  },
};
