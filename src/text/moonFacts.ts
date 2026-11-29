/**
 * What is known of each moon drawn (#335), for the bar when it is in view: who found it and
 * when, and what it is known for, at the length its story deserves. Europa's and Enceladus's
 * hidden oceans and Titan's seas of methane get the most; a small grey moon a line or two.
 * Every claim comes from the public record (NASA, ESA and JAXA, and the papers behind the
 * findings); what is not settled is said to be so.
 */

import type { MoonName, MoonOrbit } from '../astro/moonOrbits';
import { MOON_NAMES, MOON_RADIUS_KM, moonPlanet, primaryName } from '../globe/moonLook';

export interface MoonFacts {
  /** Who first saw it, and when. */
  readonly found: string;
  /** What it is known for, a sentence or several. */
  readonly about: string;
  /** Where to read more: the registry's keys (`sources/registry.ts`). */
  readonly sources: readonly string[];
}

export const MOON_FACTS: Readonly<Record<MoonName, MoonFacts>> = {
  phobos: {
    found: 'Asaph Hall, August 1877',
    about:
      'The larger of Mars’s two moons, a lumpy body some 27 km long, scarred by the 9 km crater Stickney. It is closer to its planet than any other moon, about 6,000 km above Mars, and goes round in 7 hours 39 minutes, faster than Mars turns: seen from Mars it rises in the west and sets in the east. Tides are drawing it in by about 1.8 m a century; in some 50 million years it will crash into Mars or break up into a ring. Whether it and Deimos are captured asteroids or the debris of a great impact on Mars is still argued. JAXA’s MMX, launched in October 2026, is to bring a sample of it back to Earth in 2031.',
    sources: ['nasaPhobos', 'jaxaMmx'],
  },
  deimos: {
    found: 'Asaph Hall, August 1877',
    about:
      'Mars’s smaller, outer moon, some 15 km long, smoothed by a blanket of dust. It goes round in 30 hours, so from Mars it hangs in the sky for days at a time, a bright star.',
    sources: ['nasaDeimos'],
  },
  io: {
    found: 'Galileo Galilei, January 1610',
    about:
      'The most volcanic body in the solar system, with hundreds of active volcanoes, some throwing plumes hundreds of kilometres high; its yellows and reds are sulphur. Jupiter’s tides knead it from within: its orbit is kept out of round by a resonance with Europa and Ganymede (four turns of Io to two of Europa and one of Ganymede), so it is squeezed and released every 42 hours. Its volcanoes were found in Voyager 1’s images in 1979, by Linda Morabito.',
    sources: ['nasaIo'],
  },
  europa: {
    found: 'Galileo Galilei, January 1610',
    about:
      'Under a shell of ice lies an ocean of salt water, holding perhaps twice the water of all Earth’s oceans: Galileo’s magnetometer found the field such an ocean would carry. With water, the chemistry its rocky floor could supply, and the energy of Jupiter’s tides, it is among the most promising places to look for life beyond Earth. Its surface is young, few craters, criss-crossed by cracks and ridges. Hubble has seen what may be plumes of water vapour, not yet confirmed. NASA’s Europa Clipper, launched in October 2024, is to arrive in 2030 and fly past it dozens of times.',
    sources: ['nasaEuropa', 'kivelson2000', 'nasaEuropaClipper'],
  },
  ganymede: {
    found: 'Galileo Galilei, January 1610',
    about:
      'The largest moon in the solar system, larger than Mercury, and the only moon known to make its own magnetic field (Galileo, 1996). Hubble watched its aurorae rock less than they would over solid ground, a sign of a salty ocean beneath the ice. ESA’s JUICE, launched in 2023, is to orbit it from 2034: the first spacecraft to orbit a moon other than our own.',
    sources: ['nasaGanymede', 'saur2015', 'esaJuice'],
  },
  callisto: {
    found: 'Galileo Galilei, January 1610',
    about:
      'The most heavily cratered body known: its surface has hardly changed in some four billion years. Its largest scar, the Valhalla basin, is a bright centre some 600 km across, ringed out to some 1,500 km from it. Galileo’s magnetometer hinted at an ocean deep below its ice, as at Europa and Ganymede, less certainly.',
    sources: ['nasaCallisto'],
  },
  mimas: {
    found: 'William Herschel, 1789',
    about:
      'The smallest and innermost of Saturn’s major moons, its face marked by the 130 km crater Herschel, a third of its width across, which makes it look like the Death Star. Its pull sets the inner edge of the Cassini Division, the widest gap in Saturn’s rings. In 2024 its slight wobble and orbit were found to fit a young ocean under its ice, likely less than 25 million years old: a surprise on a moon that looks long dead.',
    sources: ['nasaMimas', 'lainey2024'],
  },
  enceladus: {
    found: 'William Herschel, 1789',
    about:
      'The whitest body in the solar system. In 2005 Cassini found jets of water vapour and ice shooting from four long cracks near its south pole, the “tiger stripes”, from a global ocean under the ice; they feed Saturn’s E ring. Flying through the jets, Cassini tasted salts, organic molecules, molecular hydrogen, a sign of hot water reacting with rock at the ocean floor as at Earth’s hydrothermal vents, and phosphates. With liquid water, energy and these ingredients, it is one of the best places in the solar system to look for life.',
    sources: ['nasaEnceladus', 'waite2017', 'postberg2023'],
  },
  tethys: {
    found: 'Giovanni Domenico Cassini, 1684',
    about:
      'Almost all water ice. The crater Odysseus spans some 400 km, nearly two fifths of its width, and the canyon Ithaca Chasma runs some 2,000 km, from near one pole to the other.',
    sources: ['nasaTethys'],
  },
  dione: {
    found: 'Giovanni Domenico Cassini, 1684',
    about:
      'Ice over rock, its trailing side streaked by bright cliffs of ice hundreds of metres high, cracks in its crust. Cassini found a trace of an oxygen atmosphere, and its shape and gravity suggest an ocean deep beneath the ice, less certainly than at Enceladus.',
    sources: ['nasaDione'],
  },
  rhea: {
    found: 'Giovanni Domenico Cassini, 1672',
    about:
      'Saturn’s second-largest moon, a cold ball of ice and some rock. In 2010 Cassini found a tenuous atmosphere of oxygen and carbon dioxide around it.',
    sources: ['nasaRhea'],
  },
  titan: {
    found: 'Christiaan Huygens, March 1655',
    about:
      'Larger than Mercury, and the only moon with a thick atmosphere: mostly nitrogen, its pressure at the ground half again Earth’s, hazy orange with hydrocarbons. Methane plays the part water does on Earth: it rains, carves rivers, and fills lakes and seas of liquid methane and ethane near the poles, Kraken Mare and Ligeia Mare the largest. Titan is the only place besides Earth known to have standing liquid on its surface. Its dunes are grains of hydrocarbons; beneath its ice crust is likely an ocean of water. ESA’s Huygens probe landed there on 14 January 2005, the farthest landing yet; NASA’s Dragonfly, a rotorcraft, is to launch in 2028 and fly from place to place studying its chemistry, the kind that may have led to life on Earth.',
    sources: ['nasaTitan', 'stofan2007', 'nasaDragonfly'],
  },
  hyperion: {
    found: 'William and George Bond, and William Lassell, September 1848',
    about:
      'Not round but a tumbling, sponge-like lump some 410 km long, so porous that much of it is empty space; it turns chaotically, with no steady day.',
    sources: ['nasaHyperion'],
  },
  iapetus: {
    found: 'Giovanni Domenico Cassini, October 1671',
    about:
      'Two-faced: the side it leads with is as dark as coal, the other as bright as snow. Cassini, who found it, could see it on one side of Saturn but not the other, and guessed as much. Around its middle runs a ridge of mountains some 10 km high, giving it the look of a walnut.',
    sources: ['nasaIapetus'],
  },
  miranda: {
    found: 'Gerard Kuiper, February 1948',
    about:
      'The smallest and innermost of Uranus’s five large moons, with one of the strangest landscapes known: three great patches of ridges and valleys, the coronae, set against older cratered ground with sharp edges, like mismatched patches. Its fault canyons are up to twelve times as deep as the Grand Canyon; a rock dropped from its highest cliff would fall for some ten minutes. How it came to look so is argued: broken apart by a collision and put together again, or, perhaps likelier, partly melted from within so that slush rose and froze. Only Voyager 2 has been (January 1986), and saw its southern half.',
    sources: ['nasaMiranda'],
  },
  ariel: {
    found: 'William Lassell, October 1851',
    about:
      'The brightest of Uranus’s large moons, with the youngest surface: few large craters, and fault valleys cutting across it, signs that it was active more recently than the others. Like them it is about half water ice and half rock, and reflects no more than a third of the light on it; carbon dioxide has been found on its surface.',
    sources: ['nasaAriel'],
  },
  umbriel: {
    found: 'William Lassell, October 1851',
    about:
      'The darkest of Uranus’s large moons, reflecting 16% of the light on it, and anciently cratered; what darkened it is not known. Voyager 2 saw a bright ring some 140 km across on it, perhaps frost on a crater’s floor.',
    sources: ['nasaUmbriel'],
  },
  titania: {
    found: 'William Herschel, January 1787',
    about:
      'The largest moon of Uranus, a neutral grey. Voyager 2 found it had once been active: fault valleys up to some 1,600 km long break its crust in two directions, with what may be frost bright on their sunward walls.',
    sources: ['nasaTitania'],
  },
  oberon: {
    found: 'William Herschel, January 1787',
    about:
      'The outermost of Uranus’s five large moons and the second largest, heavily cratered like Umbriel, with at least one mountain some 6 km high. Little was known of it until Voyager 2 passed in January 1986.',
    sources: ['nasaOberon'],
  },
  proteus: {
    found: 'Voyager 2’s images, 1989',
    about:
      'The largest of Neptune’s moons after Triton, yet unseen from Earth until Voyager 2 came: it is close to the planet and among the darkest bodies known, reflecting 6% of the light on it. It is box-shaped and heavily cratered: with only a little more mass its own gravity would have pulled it round.',
    sources: ['nasaProteus'],
  },
  triton: {
    found: 'William Lassell, October 1846, seventeen days after Neptune itself',
    about:
      'The only large moon that goes round against its planet’s spin, which is why it is thought to have been caught by Neptune from the Kuiper belt; it is much like Pluto. It is one of the coldest places known, so cold that its nitrogen lies as frost, reflecting 70% of the light on it. Voyager 2 (August 1989) found a thin nitrogen atmosphere, few craters, and dark plumes rising some 8 km above the surface: it is active now. Its tilted orbit turns each pole to the Sun in turn, in seasons decades long.',
    sources: ['nasaTriton'],
  },
  nereid: {
    found: 'Gerard Kuiper, May 1949',
    about:
      'One of the most stretched orbits of any moon known: in a lap of 360 days it swings from some 1.4 million km of Neptune out to 9.7 million. So odd an orbit suggests it was caught from the Kuiper belt, or thrown about when Neptune caught Triton; which is not settled. Voyager 2’s best view of it (24 August 1989) was from 4.7 million km, a smudge a few pixels wide: its size is roughly known (some 340 km across, give or take 50) and nothing of its ground.',
    sources: ['nasaNereid', 'nasaNereidImage'],
  },
  pluto: {
    found: 'Clyde Tombaugh, February 1930, at Lowell Observatory',
    about:
      'Counted the ninth planet until 2006, when the International Astronomical Union classed it a dwarf planet: it has not cleared its orbit of other bodies, being one of many in the Kuiper belt. Its stretched, tilted orbit brings it nearer the Sun than Neptune for twenty years of its 248 (last from 1979 to 1999), yet the two never meet: Pluto goes round twice for Neptune’s three times. New Horizons flew past on 14 July 2015 and found a world still at work: a bright heart-shaped region whose western half, Sputnik Planitia, is a plain of nitrogen ice a thousand kilometres wide, churning slowly, with no crater found on it; mountains of water ice 3 to 5 km high; and a thin, hazy blue atmosphere of nitrogen. It and Charon each keep one face to the other.',
    sources: ['nasaPluto', 'stern2015', 'moore2016', 'iau2006Planet'],
  },
  charon: {
    found: 'James Christy and Robert Harrington, June 1978, as a bump on images of Pluto',
    about:
      'Half as wide as Pluto and an eighth of its mass, so large beside it that the two turn about a point between them, outside Pluto: a double world. Each keeps one face to the other, so from one side of Pluto Charon hangs still in the sky and from the other it is never seen. New Horizons (July 2015) found a belt of canyons round its middle, in places 5 to 7 km deep, smooth plains to its south, and a dark reddish cap at its north pole (informally Mordor Macula), thought to be methane escaped from Pluto, frozen there in the polar winter and turned dark red by ultraviolet light. The pair are thought to have formed in a giant collision, as the Moon did.',
    sources: ['nasaCharon', 'stern2015', 'moore2016', 'grundy2016', 'canup2005'],
  },
};

const AU_KM = 149_597_870.7;

/**
 * The bar's line for a moon: whose it is, its size, how it goes round, and how far it is:
 * "A moon of Jupiter · 3,122 km across · goes round every 3.55 days, 671,000 km out · 4.28 AU
 * from Earth".
 */
export function moonLine(moon: MoonName, orbit: MoonOrbit, fromEarthKm: number): string {
  const across = Math.round(2 * MOON_RADIUS_KM[moon]).toLocaleString('en');
  const days = 360 / orbit.longitude[1];
  const period =
    days < 2 ? `${String(Math.round(days * 24 * 10) / 10)} hours` : `${days.toFixed(2)} days`;
  const out = (Math.round(orbit.axisKm / 1000) * 1000).toLocaleString('en');
  if (moonPlanet(moon) === 'sun') {
    // A body of the Sun's own, drawn as the moons are: Pluto.
    return [
      'A dwarf planet',
      `${across} km across`,
      `goes round the Sun every ${String(Math.round(days / 365.25))} years, ${(orbit.axisKm / AU_KM).toFixed(1)} AU out on average`,
      `${(fromEarthKm / AU_KM).toFixed(2)} AU from Earth`,
    ].join(' · ');
  }
  return [
    `A moon of ${primaryName(moon)}`,
    `${across} km across`,
    `goes round every ${period}, ${out} km out`,
    `${(fromEarthKm / AU_KM).toFixed(2)} AU from Earth`,
  ].join(' · ');
}

/** What the bar says of where a moon's story comes from: "Found by …". */
export function moonAbout(moon: MoonName): string {
  const { found, about } = MOON_FACTS[moon];
  return `${MOON_NAMES[moon]} was found by ${found}. ${about}`;
}
