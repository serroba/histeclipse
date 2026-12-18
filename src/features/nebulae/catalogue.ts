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
      'The model focuses on the central bubble in the Roman mosaic. The shell shape, knots and individual cluster stars are schematic.',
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
] as const;
export type Nebula = (typeof nebulae)[number];
