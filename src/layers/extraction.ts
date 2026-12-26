import { layer } from './layer';

/**
 * Fossil carbon taken from the ground and burned, since 1750: lights and a halo (#2072, #2076),
 * which runs on to 2100 along five paths (#2178).
 */
export const extraction = layer({
  id: 'extraction',
  label: 'Extraction',
  summary:
    'Coal, oil and gas taken from the ground and burned, since 1750, who digs them up, the wells drilled for them, the fields and mines they come from, and where gas is burned off.',
  about:
    'Each country glows as bright as its fossil CO₂ in the year shown, or, switched, as the coal, oil and gas it dug up since 1900, with the shares of the countries that dug the most (The Shift Data Portal, US Energy Information Administration), or as the wells drilled for oil and gas, decade by decade since the 1850s (Environmental Defense Fund, MethaneSAT), or as today’s oil and gas fields and coal mines, each from the year it opened (Global Energy Monitor), or as the fires where oil and gas fields burn off gas they do not use, seen by satellites since 2012 (Colorado School of Mines); and a halo round the Earth adds up the world’s from 1750 (Global Carbon Project) and runs on to 2100 along five possible paths, dashed; after today it follows the path picked on the years bar, and the lights stay as in 2025; the halo can carry the weight of all we take from the land and the ground each year instead (Krausmann and colleagues), or of all we’ve made, against that of all living things (Elhacham and colleagues), with the countries where it stands as the lights (MAT_STOCKS), or what the gases and aerosols do to the climate, people, city dwellers, world GDP, methane, nitrous oxide or ocean acidity; mines that report what they dig glint from 2000.',
  spans: ['years'],
  scales: ['surface'],
  reach:
    'From 1750 to 2025, then five paths to 2100; who digs the fuel from 1900; wells from the 1850s; today’s fields and mines from the year each opened; what mines report from 2000; gas fires from 2012; all we take from 1900 to 2015; all we’ve made from 1900 to 2037, where it stands to 2016.',
  // The record ends in 2025; the halo runs on along the paths to 2100 (#2189), the lights held.
  covers: { years: [1750, 2100] },
  // A pick over a heap: what is dug.
  icon: ['M4 20h16', 'M6 20l4-6h4l4 6', 'M14 4l6 6', 'M17 7l-8 8'],
  boundary: 'climate',
  why: 'extraction',
});
