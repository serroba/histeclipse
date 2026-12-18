export const nebulae = [
  {
    id: 'carina',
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
