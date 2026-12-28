export const nebulae = [
  {
    id: 'carina',
    structure: 'Gum 31',
    evidence:
      'Radio observations trace an expanding shell of neutral hydrogen roughly 10 parsecs in radius. The stars of NGC 3324 illuminate the cavity. Cut away the near half to look inside.',
    study: {
      label: 'Cappa et al. · The environs of Gum 31',
      href: 'https://doi.org/10.1051/0004-6361:20067028',
    },
    model:
      'The model focuses on the central bubble in the Roman mosaic. The shell shape and knots are schematic.',
    name: 'Carina Nebula',
    telescope: 'Roman',
    band: 'Infrared',
    distance: 7600,
    ra: '10:36:59.0',
    dec: '-58:37:00.0',
    width: 180,
    story:
      'More than two million stars fill this mosaic. Look for the blue opening near the centre and the rusty strands of dust crossing it. Roman assembled this wide field in nine hours.',
    alt: 'A blue cavity between rust-coloured clouds in a dense field of stars.',
    page: 'https://science.nasa.gov/asset/roman/carina-nebula-complex/',
    credit:
      'NASA, STScI, Caltech/IPAC. Processing by Joseph DePasquale and Alyssa Pagan (STScI), Robert Hurt (Caltech/IPAC), Dario Fadda (STScI) and Maxime Rizzo (NASA-GSFC).',
  },
  {
    id: 'pillars',
    structure: 'Four pillars',
    evidence:
      'The tall left column splits into two in three dimensions. Turn to the side to separate 1A and 1B and compare them with pillars 2 and 3.',
    study: {
      label: 'NASA · Pillars of Creation 3D model',
      href: 'https://science.nasa.gov/asset/webb/pillars-of-creation-model-for-3d-printing/',
    },
    model:
      'Sampled from the STScI sculpture by Leah Hustak and Ralf Crawford. The print base is omitted. The sculpture interprets the depth and relative placement of the four pillars.',
    measured:
      'Where the light comes from is measured. The ultraviolet comes from the 13 hottest stars of NGC 6611, placed on the sky by Gaia DR3. [Evans et al. 2005](evans2005Flames) give each star’s type and [Martins et al. 2005](martins2005) how much ultraviolet a star of that type gives. One point stands in for them, set by how much light each star sends the Pillars. It leaves out the two stars that appear on the picture itself, since nothing measures how far they are from the Pillars. How deep the stars lie is modelled: between the two parts of the tall left pillar, since [McLeod et al. 2015](doi:10.1093/mnras/stv680) found its upper part behind the stars and the other pillars in front.',
    name: 'Pillars of Creation',
    telescope: 'Webb',
    band: 'Near infrared',
    distance: 6500,
    ra: '18:18:48.17',
    dec: '-13:48:26.03',
    width: 8,
    story:
      'These towers of gas and dust are a small part of the Eagle Nebula. Look along their edges for red ripples where jets from forming stars strike the surrounding gas.',
    alt: 'Tall, amber pillars of dust against blue gas and bright young stars.',
    page: 'https://science.nasa.gov/asset/webb/pillars-of-creation-nircam-image/',
    credit:
      'NASA, ESA, CSA, STScI. Processing by Joseph DePasquale, Anton Koekemoer and Alyssa Pagan (STScI).',
  },
  {
    id: 'lagoon',
    structure: 'The Hourglass region',
    evidence:
      'Gas moving both towards and away from us suggests an irregular shell around Herschel 36. Turn to the side to see the gap between these fragments and the molecular cloud behind them.',
    study: {
      label: 'Damiani et al. · Lagoon geometry, figure 31',
      href: 'https://doi.org/10.1051/0004-6361/201730986',
    },
    model:
      'The two sides of the shell and the background cloud follow the published interpretation. The exact positions, shapes and gaps are schematic.',
    name: 'Lagoon Nebula',
    telescope: 'Hubble',
    band: 'Visible light',
    distance: 4000,
    ra: '18:03:37.0',
    dec: '-24:23:12.0',
    width: 4,
    story:
      'In the heart of the Lagoon Nebula, ultraviolet light and powerful winds from the young star Herschel 36 hollow out the gas. Trace the bright ridges around the darker clouds of dust.',
    alt: 'Illuminated ridges of gas curl around dark dust near Herschel 36.',
    page: 'https://science.nasa.gov/asset/hubble/lagoon-nebula-visible-light-view/',
    credit: 'NASA, ESA and STScI.',
  },
  {
    id: 'hh47',
    name: 'HH 47',
    telescope: 'Hubble',
    band: 'Visible light',
    distance: 1470,
    ra: '08:25:44.8',
    dec: '-51:03:27.0',
    // The scale bar in NASA's compass and scale image of the same crop: 10,000 AU, 22.2 arcseconds
    // at 450 parsecs, spans 210 of its 830 pixels.
    width: 0.62,
    structure: 'A jet from a young star',
    evidence:
      'Follow the jet from the blue cavity on the left to the bright bow shock on the right. Turn to the side to see why the jet looks shorter from Earth.',
    story:
      'Hubble tracked clumps of gas over several years. The visible jet approaches us at about 37° out of the plane of the sky.',
    study: {
      label: 'Hartigan et al. · Hubble jet motions',
      href: 'https://doi.org/10.1088/0004-637X/736/1/29',
    },
    model:
      'The jet follows the observed bends and published inclination. The cavity, individual knot depths and curvature of the bow are schematic.',
    alt: 'A thin orange jet connects a blue fan of light to a bright curved shock.',
    page: 'https://science.nasa.gov/asset/hubble/hh-47/',
    credit: 'NASA, ESA and P. Hartigan (Rice University).',
  },
  {
    id: 'sn1987a',
    name: 'SN 1987A',
    telescope: 'Webb',
    band: 'Near infrared',
    distance: 163000,
    ra: '05:35:28.03',
    dec: '-69:16:11.8',
    // From the picture's own sky scale, 7.5 arcseconds; the page's 8.5 light-years (10.8) would make
    // the ring 2.4 arcseconds across, not the 1.66 Hubble measured (docs/nebulae.md).
    width: 5.9,
    structure: 'Large Magellanic Cloud',
    evidence:
      'Light from this explosion reached Earth in 1987. Orbit the glowing ring to see the debris inside it and the two faint outer rings above and below it.',
    story:
      'Webb reveals a blue keyhole of ejecta. The bright spots around it trace gas shed long before the explosion and heated by its shock wave.',
    study: {
      label: 'NASA · Measuring the tilted ring',
      href: 'https://science.nasa.gov/missions/hubble/nasas-hubble-space-telescope-establishes-accurate-new-distance-measurement-to-neighboring-galaxy/',
    },
    model:
      'The inner ring is tilted by 43°. The outer rings, hot spots and debris are approximate. This remnant lies outside the Milky Way.',
    alt: 'Blue debris encircled by a luminous orange ring with bright knots and two dimmer outer loops.',
    page: 'https://science.nasa.gov/asset/webb/supernova-1987a-nircam-image/',
    credit:
      'NASA, ESA, CSA, Mikako Matsuura (Cardiff University), Richard Arendt (NASA-GSFC, UMBC), Claes Fransson (Stockholm University) and Josefin Larsson (KTH). Image processing by Alyssa Pagan (STScI).',
  },
] as const;
export type Nebula = (typeof nebulae)[number];
