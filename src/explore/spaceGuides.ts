/** Short reading guides. Record links point at the same permanent fragments as library search. */
import type { Article } from './themes';

const clock = 'cam=0,0.28,3.3e19&layers=';
const missions = ['gcat', 'nssdcaChronology'] as const;

export const SPACE_GUIDES: readonly Article[] = [
  {
    id: 'big-bang',
    title: 'The Big Bang',
    section: 'Cosmology',
    intro:
      'How far back can we see? Follow the cooling of the early universe from a hot plasma to the first light that could travel freely.',
    view: clock + '&ageGyr=0.000372&epoch=nuclei',
    action: 'Start with the first nuclei',
    parts: [
      [
        'The first few minutes',
        'Imagine running the expansion of the universe backwards. Distances between galaxies shrink and the radiation gets hotter. The hot Big Bang describes this early, dense state and its expansion. There is no central point on the sky where it happened. In the opening minutes, protons and neutrons combined to form light nuclei, including helium.',
        ['nasaCosmicHistory', 'nasaWebbBigBang'],
      ],
      [
        'When the fog cleared',
        'For hundreds of thousands of years, free electrons scattered light. As the universe cooled, electrons bound to nuclei and light could travel much farther between collisions. Expansion stretched the wavelengths of that radiation into the microwave range. We can measure this glow today in every direction.',
        ['esaPlanckHistory', 'nasaCosmicHistory'],
      ],
      [
        'Read the clock',
        'Choose Oldest light on the universe’s clock. The mottled pattern comes from Planck observations, with the tiny temperature differences amplified. Move earlier and the display switches to a model of the plasma. That boundary marks the limit of what those photons can show us.',
        ['planckSmicaMap', 'planck2018Cosmology'],
      ],
    ],
    related: ['science/observable-universe/', 'science/cosmic-evolution/', 'science/milky-way/'],
  },
  {
    id: 'observable-universe',
    title: 'The observable universe',
    section: 'Cosmology',
    intro:
      'The farther a telescope looks, the earlier it sees. Why can a galaxy whose light travelled for a billion years be more than a billion light-years away today?',
    view: clock,
    action: 'Explore the universe’s clock',
    parts: [
      [
        'A horizon around each observer',
        'A signal can reach us only if it has had time to cross the intervening space. This gives our observations a horizon. An observer in a distant galaxy has a horizon centred on their own location. The sphere drawn around us marks a limit on our view, and tells us little about what lies beyond.',
        ['nasaCosmicHistory', 'nasaWebbBigBang'],
      ],
      [
        'Two distances for one galaxy',
        'Space expanded while the light was on its way. A galaxy’s distance when it emitted the light can be much smaller than its distance today. Astronomers measure how far familiar spectral lines have shifted towards red, then use a model of expansion to estimate distances and the time of emission.',
        ['planck2018Cosmology', 'curtisLake2023'],
      ],
      [
        'Look through a small window',
        'The Hubble Ultra Deep Field puts objects at many distances in one tiny patch of sky. Compare their apparent neighbours with the three-dimensional view. A close pair in a photograph can be separated by billions of years of light travel.',
        ['beckwith2006Hudf', 'coe2006Hudf'],
      ],
    ],
    related: [
      'library/galaxies-and-deep-sky/#famous-hubble-ultra-deep-field',
      'science/big-bang/',
      'science/telescopes/',
    ],
  },
  {
    id: 'cosmic-evolution',
    title: 'Cosmic evolution',
    section: 'Cosmology',
    intro:
      'How did a nearly uniform early universe become a web of galaxies? Compare the oldest light, early starlight and the great walls and voids we map today.',
    view: clock + '&ageGyr=1',
    action: 'See the first billion years',
    parts: [
      [
        'Seeds of structure',
        'Planck measured tiny temperature differences in the microwave background. They preserve information about differences in density in the young universe. Gravity drew more matter into the denser regions. Gas collected in these growing concentrations, where it could cool and form stars.',
        ['esaPlanckHistory', 'planck2018Cosmology', 'nasaCosmicHistory'],
      ],
      [
        'Evidence from the first galaxies',
        'A faint red patch in an image can suggest a very distant galaxy. A spectrum gives a stronger test. Astronomers used Webb to locate a characteristic break in the light of early galaxies and measure their redshifts. Each observation samples a different object at one stage in its history.',
        ['curtisLake2023', 'nasaWebbBigBang'],
      ],
      [
        'Follow the filaments',
        'Compare the simulated growth of matter in Play the universe with the Sloan Great Wall. The simulation starts from a statistical description of early fluctuations. The wall comes from measuring the positions and redshifts of individual galaxies. Look for stretches of crowded space separated by regions with few galaxies.',
        ['camb2000', 'gott2005Map', 'einasto2011Sgw'],
      ],
    ],
    related: [
      'science/big-bang/',
      'library/galaxies-and-deep-sky/#famous-sloan-great-wall',
      'library/galaxies-and-deep-sky/',
    ],
  },
  {
    id: 'exoplanets',
    title: 'Exoplanets',
    section: 'Astronomy',
    intro:
      'A planet too faint to see can still move its star. Follow 51 Pegasi b from the first measurements of that motion to the orbit in the simulator.',
    view: 'exo=113357~51+Peg+b',
    action: 'Open the 51 Pegasi system',
    parts: [
      [
        'A repeating shift in starlight',
        'A star and its planet orbit their common centre of mass. As the star moves towards us and away again, the lines in its spectrum shift back and forth. [Mayor and Queloz](doi:10.1038/378355a0) detected that repeating signal in 51 Pegasi. One cycle takes just over four days.',
        ['nasaExoplanetArchive'],
      ],
      [
        'What the wobble leaves out',
        'Radial velocity measures motion along our line of sight. An orbit seen nearly face-on hides most of that motion. Without the orbital inclination, the wobble gives a minimum mass for the planet. Treat the orientation of an incompletely measured orbit in a 3D view with care.',
        ['nasaExoplanetArchive', 'nasaExoplanetComposite'],
      ],
      [
        'Follow the published solution',
        'Search the references for 51 Peg b. The discovery paper establishes the detection. A later analysis can refine the orbit or the properties of the host star. The labels beside each paper tell you which of those measurements the simulator uses.',
        ['nasaExoplanetArchive'],
      ],
    ],
    related: ['science/orbits/', 'science/milky-way/', 'references/'],
  },
  {
    id: 'black-holes',
    title: 'Black holes',
    section: 'Astronomy',
    intro:
      'At the centre of the Milky Way, stars trace tight orbits around an unseen mass. What do their paths and a ring of radio light tell us about Sagittarius A*?',
    view: 'centre=sgra',
    action: 'Follow stars around Sgr A*',
    alternate: ['explore=feeding-black-hole', 'Follow gas from a star to a black hole'],
    parts: [
      [
        'Weighing an invisible object',
        'Follow the star S2 through its closest approach to the Galactic centre. Its changing position on the sky and its speed along our line of sight constrain its orbit. The stars move as if about four million solar masses were concentrated in a very small region.',
        ['gillessen2017', 'gravity2019', 'gravity2020'],
      ],
      [
        'What makes the ring bright?',
        'The Event Horizon Telescope combined radio observations from sites around Earth. Hot material around Sagittarius A* emits radio waves, and gravity bends their paths. The bright ring surrounds a darker region called the shadow. The image shows the light that reaches us from the surrounding gas.',
        ['ehtSgrA2022'],
      ],
      [
        'How does a black hole feed on a star?',
        'In V616 Monocerotis (A0620−00), a star circles a black hole every 7 hours 45 minutes. Gas spills from the star and strikes the disc around the black hole. Shifts in the light of hydrogen reveal a hot spot where they meet. The close-up models the path of the gas under the pull of both bodies.',
        ['gonzalez2010V616', 'vanGrunsven2017'],
      ],
      [
        'A different way to listen',
        'When two compact objects spiral together, the changing gravitational field sends waves across space. In the GW150914 recording, the rising pitch marks the last orbits of a pair of black holes far smaller than the one at the centre of our Galaxy.',
        ['abbott2016', 'gwoscGw150914'],
      ],
    ],
    related: [
      'science/feeding-black-hole/',
      'library/galaxies-and-deep-sky/#blackhole-v616-mon',
      'stories/gw150914/',
      'library/galaxies-and-deep-sky/#story-black-hole-winds',
      'science/gravitational-lenses/',
    ],
  },
  {
    id: 'feeding-black-hole',
    title: 'How does a black hole eat a star?',
    section: 'Astronomy',
    intro:
      'In V616 Monocerotis (A0620-00), a black hole is eating a star a little at a time. Follow the gas stream feeding the hot spot on its accretion disc.',
    view: 'explore=feeding-black-hole',
    action: 'Follow the gas in 3D',
    alternate: [
      'cam=45,143.5,360000000000000&topic=black-holes',
      'Browse black holes by distance from the Sun',
    ],
    parts: [
      [
        'Why does the star survive?',
        'The star still circles the black hole every 7 hours 45 minutes. A complete tidal disruption would tear the star apart. Here the star fills its Roche lobe, the region where it can hold on to its gas. A little gas spills out on the side facing the black hole. The gas already shares the star’s sideways motion, so its path curves round and meets a rotating disc.',
        ['vanGrunsven2017', 'eggleton1983Roche', 'gonzalez2010V616'],
      ],
      [
        'Can we see where the stream lands?',
        'As the pair turned, astronomers measured shifts in the light of glowing hydrogen. They mapped the gas by its speed and found a bright patch where the stream strikes the disc, even between X-ray outbursts. During an outburst the gas close to the black hole can brighten enormously. The glow in the close-up suggests one of those rare bright spells.',
        ['gonzalez2010V616', 'marcel2026'],
      ],
      [
        'Watch the clock as you zoom in',
        'Start at the hot spot and zoom towards the shadow. Gas closer in goes round faster, so the clock slows to let you follow it. The model calculates the stream’s path under the gravity of both bodies. It estimates the size of the disc, leaves out gas pressure and magnetic fields along the stream and assumes a black hole with no spin. The colours and streaks help you see the motion.',
        ['vanGrunsven2017', 'eggleton1983Roche', 'bruneton2020BlackHole'],
      ],
      [
        'How common is this near the Sun?',
        'V616 is the nearest feeding black hole in this site’s December 2026 catalogue, about 4,440 light-years away (4,010 to 4,990). Count the stellar black holes seen feeding in X-rays, using each entry’s best distance from the Sun. Within 1,000 light-years the count is 0 of 4 entries. Within 5,000 light-years it is 1 of 29, and within 10,000 light-years it is 8 of 58. This includes pairs like Cygnus X-1 where the black hole captures a star’s wind. Two of the 58, Gaia BH28 and BH29, are disputed and neither is in the feeding group. Distance errors matter too. At 10,000 light-years, five feeding systems fall inside even at the far end of their quoted ranges. Four more could lie inside at the near end.',
        [
          'gaiaDr4Catalogue',
          'marcel2026',
          'corralSantana2016',
          'gaiaCollaboration2026Bh',
          'elBadry2026OpenOrbit',
          'mathur2026',
          'millerJones2021CygX1',
        ],
      ],
      [
        'How many do we miss?',
        'Bright outbursts help astronomers find these pairs. A system that stays faint for decades can escape detection, so the catalogue alone cannot tell us what fraction of black holes feed on stars. Assuming an outburst every 100 years on average, the BlackCAT team estimated about 1,300 such flaring systems across the Milky Way. They considered this a lower limit.',
        ['corralSantana2016', 'marcel2026'],
      ],
    ],
    related: [
      'library/galaxies-and-deep-sky/#blackhole-v616-mon',
      'library/galaxies-and-deep-sky/#blackhole-xte-j1118',
      'library/galaxies-and-deep-sky/#blackhole-cygnus-x1',
      'science/black-holes/',
      'science/milky-way/',
    ],
  },
  {
    id: 'nebulae',
    title: 'Nebulae',
    section: 'Astronomy',
    intro:
      'A dark pillar in a bright cloud can hide young stars. Explore how light, dust and the viewing angle shape what we see in a stellar nursery.',
    view: 't=2026-12-18T05:45Z&cam=-33.9,151.2,360000000000000',
    action: 'Find nebulae in the Milky Way',
    parts: [
      [
        'A silhouette in the Eagle Nebula',
        'The Pillars of Creation are dense columns of gas and dust in the Eagle Nebula, also called Messier 16. Radiation and winds from nearby young stars erode the surrounding cloud. The exposed edges glow while dust blocks some of the visible light coming from behind.',
        ['nasaHubbleMessier'],
      ],
      [
        'Change the wavelength',
        'Longer wavelengths can pass through some of the dust that hides stars in visible light. In the infrared, stars emerge where the optical view seems almost empty. Look at the pillars’ edges as well as their interiors. The glowing gas and the embedded stars tell different parts of the story.',
        ['nasaHubbleMessier', 'nasaWebbNgc346'],
      ],
      [
        'Change the angle',
        'On the Milky Way map, select Carina Nebula and then Pillars of Creation. Compare the telescope image with the Side and Cutaway views. The position of a bright rim in the image is measured. The depth of material behind that rim depends on the reconstruction.',
        ['nasaHubbleMessier', 'esaHubblePictures'],
      ],
    ],
    related: [
      'science/milky-way/',
      'science/telescopes/',
      'library/telescopes-and-observatories/#telescope-webb',
    ],
  },
  {
    id: 'gravitational-lenses',
    title: 'Gravitational lenses',
    section: 'Astronomy',
    intro:
      'One quasar appears four times in the Einstein Cross. Follow the paths of its light and see how a foreground galaxy can make a distant explosion appear again.',
    view: 'cosmos=famous-einstein-cross',
    action: 'Locate the Einstein Cross',
    parts: [
      [
        'One source, four images',
        'Light from a distant quasar travels past a much nearer galaxy. The mass of the galaxy curves the paths the light can take to Earth. In the Einstein Cross, four paths bring us light from the same quasar. The four bright points surround the centre of the foreground galaxy.',
        ['huchra1985EinsteinCross', 'yee1988EinsteinCross'],
      ],
      [
        'Why a ring sometimes appears',
        'The shape of a lens image depends on the alignment of the observer, lens and source, and on the distribution of mass. Compare the four points of the Cross with the almost complete circle around NGC 6505 seen by Euclid.',
        ['oriordan2025Ngc6505', 'yee1988EinsteinCross'],
      ],
      [
        'An explosion seen again',
        'Different paths have different travel times. After observing several images of Supernova Refsdal, astronomers used models of the intervening cluster to predict another appearance. When the delayed image arrived, its timing tested the models of where the cluster’s mass lies.',
        ['kelly2015Refsdal', 'kelly2016Refsdal', 'treu2016Refsdal'],
      ],
    ],
    related: [
      'library/galaxies-and-deep-sky/#famous-ngc-6505',
      'library/galaxies-and-deep-sky/#famous-sn-refsdal',
      'science/observable-universe/',
    ],
  },
  {
    id: 'moon-landings',
    title: 'Moon landings',
    section: 'Space exploration',
    intro:
      'What counts as a lunar landing? Compare the first probes to reach the surface with the descent of Apollo 11 into the Sea of Tranquillity.',
    view: 'focus=moon&cam=0.6875,23.4333,1.80&layers=spacecraft&mission=d00273&t=1969-07-20T20:17Z',
    action: 'See where Apollo 11 landed',
    parts: [
      [
        'Three ways to reach the Moon',
        'A craft can strike the Moon, circle it or slow down enough to work on the ground. Luna 2 hit the Moon in 1959. Luna 9 made a soft landing in 1966 and sent back pictures from the surface. Apollo 8 carried a crew into lunar orbit in 1968 and returned them to Earth.',
        missions,
      ],
      [
        'A landing has its own time',
        'The view opens at 20:17 Universal Time on 20 July 1969, when the lunar module Eagle reached the Sea of Tranquillity. Follow the mission back to launch and then forward again. The landing and the first steps outside the module were separate events.',
        missions,
      ],
      [
        'Reading a site marker',
        'The marker locates a landing on the lunar globe. The lines connecting stages of a mission show the order of the journey. Use the dates and destinations on the mission record to distinguish a landing site from a point along a schematic path.',
        ['gcat', 'nssdcaChronology', 'jplHorizonsCraft'],
      ],
    ],
    related: [
      'library/1960s-missions/#mission-d00100',
      'library/1960s-missions/#mission-d00273',
      'science/apollo-missions/',
    ],
  },
  {
    id: 'apollo-missions',
    title: 'Apollo missions',
    section: 'Space exploration',
    intro:
      'Nine Apollo missions travelled to the Moon. Six put astronauts on its surface. Trace the rehearsals, the landings and the interrupted flight of Apollo 13.',
    view: 'focus=earth&cam=89,-90,200&layers=spacecraft&mission=d00217&t=1968-12-21T16:11Z',
    action: 'Start with Apollo 8',
    parts: [
      [
        'Testing the journey',
        'Apollo 8 took a crew into lunar orbit. Apollo 10 rehearsed the approach to the surface, separating the lunar module from the command module and bringing the two together again. Those steps became part of the landing sequence on Apollo 11.',
        missions,
      ],
      [
        'Why the numbers skip',
        'Apollo 11 and 12 landed in 1969. An oxygen tank failure forced Apollo 13 to abandon its landing attempt. Its crew travelled around the Moon on the way home. Compare its record with Apollo 14, which resumed landings in 1971.',
        missions,
      ],
      [
        'The last three expeditions',
        'Apollo 15, 16 and 17 each carried a lunar rover, letting the astronauts travel farther from the landing site. Apollo 17 ended the series in December 1972. Use the mission catalogue to follow the change from orbit tests to longer surface expeditions.',
        missions,
      ],
    ],
    related: [
      'library/1960s-missions/#mission-d00217',
      'library/1970s-missions/#mission-d00316',
      'library/1970s-missions/#mission-d00463',
      'science/moon-landings/',
    ],
  },
  {
    id: 'planetary-exploration',
    title: 'Planetary exploration',
    section: 'Space exploration',
    intro:
      'What can a spacecraft learn in one pass, a decade in orbit or a stay on the surface? Compare three ways to explore a planet beyond Earth.',
    view: 'focus=sun&cam=66.5607,-90,9061.46&layers=spacecraft&mission=d00574&t=1977-08-20T19:37Z',
    action: 'Follow Voyager 2 from Earth',
    parts: [
      [
        'A flyby of four worlds',
        'Voyager 2 passed Jupiter, Saturn, Uranus and Neptune. A close pass can change the direction and speed of a spacecraft relative to the Sun. The sequence of encounters let a single probe visit all four giant planets, with only a short time near each one.',
        missions,
      ],
      [
        'Returning to the same system',
        'Cassini entered orbit around Saturn in 2004. Repeated passes let the mission revisit the rings and moons over many years. Its passenger, Huygens, took a different path, descending through the atmosphere of Titan to the surface.',
        missions,
      ],
      [
        'Orbit and ground together',
        'Viking 1 carried both an orbiter and a lander to Mars. The orbiter could see the landscape around the landing region. The lander could examine the soil at one place. When reading a mission record, check which part of the spacecraft made the observation.',
        missions,
      ],
    ],
    related: [
      'library/1970s-missions/#mission-d00574',
      'library/1990s-missions/#mission-d00738',
      'library/1970s-missions/#mission-d00544',
      'science/spacecraft/',
    ],
  },
];
