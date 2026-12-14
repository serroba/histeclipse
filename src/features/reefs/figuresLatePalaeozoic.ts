/**
 * The pictures of the reef builders' finds from the Pennsylvanian to the Early Triassic (#1770),
 * by the find's id: panels cropped from the finds' own open papers (CC BY), each checked against
 * its caption and the licence printed in its PDF; the Capitan's outcrop from Wikimedia Commons;
 * and a link to the Kansas mound's figure in its closed paper. Part of `REEF_FIGURES`: see
 * `figures.ts`. Pure.
 */

import type { FindFigure } from '../findFigures';

export const LATE_PALAEOZOIC_FIGURES = {
  'kansas-algal-mounds': { paper: 'samankassouWest2003', figure: 'Fig. 8' },
  'bianping-coral-reef': {
    paper: 'maillet2021',
    figure: 'Fig. 11c',
    crop: 'reefs/bianping-coral-reef.webp',
    licence: 'CC BY 4.0',
    shows:
      'Large branching colonies of the rugose coral Fomitchevella in the field, in their original upright position as the caption says, a scale card beside them.',
  },
  'capitan-reef': {
    commons: 'Capitan Reef.jpg',
    shows:
      'The massive limestone of the Capitan Reef on the north side of McKittrick Canyon, a view of the outcrop in which no builder can be made out.',
  },
  'jablonna-reef': {
    paper: 'peryt2020',
    figure: 'Fig. 6a',
    crop: 'reefs/jablonna-reef.webp',
    licence: 'CC BY 4.0',
    shows:
      'A polished section from the Jabłonna 3 borehole: the reef’s last microbial carbonate, dotted at its top, under the anhydrite that buried it, with a 2 cm scale.',
  },
  'ptb-microbialites': {
    paper: 'kershaw2021',
    figure: 'Fig. 2a',
    crop: 'reefs/ptb-microbialites.webp',
    licence: 'CC BY 4.0',
    shows:
      'The boundary microbialite at Laolongdong in the field, a vertical section of its domal upper part, a lens cap for scale; the inset shows its whole thickness.',
  },
  'iran-sponge-microbial-buildups': {
    paper: 'baud2021',
    figure: 'Fig. 4A',
    crop: 'reefs/iran-sponge-microbial-buildups.webp',
    licence: 'CC BY 4.0',
    shows:
      'A bowl-like mound at Kuh-e Hambast in the field, its dark fan-shaped branches of columnar stromatolites beside a 20 cm scale.',
  },
  'rock-canyon-sponge-microbial': {
    paper: 'olivier2025',
    figure: 'Fig. 6A',
    crop: 'reefs/rock-canyon-sponge-microbial.webp',
    licence: 'CC BY 4.0',
    shows:
      'The presumed chaetetid UBGD.030499 seen from above, its small domes, with boxes and lines marking the paper’s close-ups and sections, and a 2 cm scale.',
  },
} as const satisfies Readonly<Record<string, FindFigure>>;
