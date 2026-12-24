import { layer } from './layer';

/**
 * Fossil carbon taken from the ground and burned, since 1750: lights and a halo (#2072, #2076),
 * which runs on to 2100 along five paths (#2178).
 */
export const extraction = layer({
  id: 'extraction',
  label: 'Extraction',
  summary: 'Coal, oil and gas taken from the ground and burned, since 1750.',
  about:
    'Each country glows as bright as its fossil CO₂ in the year shown, and a halo round the Earth adds up the world’s from 1750 (Global Carbon Project) and runs on to 2100 along five possible paths, dashed; mines that report what they dig glint from 2000.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'From 1750 to 2025, then five paths to 2100; mines from 2000.',
  covers: { years: [1750, 2025] },
  // A pick over a heap: what is dug.
  icon: ['M4 20h16', 'M6 20l4-6h4l4 6', 'M14 4l6 6', 'M17 7l-8 8'],
  boundary: 'climate',
  why: 'extraction',
});
