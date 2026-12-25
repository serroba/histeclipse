import { layer } from './layer';

/** What mining left long before industry: the lead in Greenland's ice since 1100 BCE (#2079). */
export const ancientMining = layer({
  id: 'ancientMining',
  label: 'Ancient mining',
  summary: 'The lead that Rome’s mines, medieval silver and industry left in Greenland’s ice.',
  about:
    'Smelting silver and lead sends lead into the air, and some of it falls with the snow on Greenland. A strip under the years’ slider draws it since 1100 BCE from two ice cores, Renland ([McConnell & Chellman 2024](renlandCore2024)) and Hans Tausen ([Chellman & McConnell 2025](hansTausenCore2025)), as how many times the lead that natural dust brings.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'From 1100 BCE to 1995.',
  covers: { years: [-1099, 1995] },
  // An oil lamp, lit: how a Roman miner saw.
  icon: [
    'M3 15c2 4 12 4 14 0z',
    'M17 15l4-3',
    'M6 15c0-3 7-3 8 0',
    'M21 9c1-1.4 0-2.6-.6-4-1 1.4-1.4 2.8.6 4z',
  ],
  why: 'ancientMining',
});
