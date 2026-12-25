import { layer } from './layer';

/** Mining long before industry: Rome's mines, and the lead in Greenland's ice (#2079). */
export const ancientMining = layer({
  id: 'ancientMining',
  label: 'Ancient mining',
  summary:
    'Rome’s mines, and the lead that they, medieval silver and industry left in Greenland’s ice.',
  about:
    'Each light is a Roman mine in Oxford’s database ([Wilson 2025](oxrepMines2025)): amber for gold, pale blue for silver and lead, red for copper. It is brightest in the years the mine was surely at work; most have no date, and show faint through the Empire’s years. Smelting silver and lead also sent lead into the air, and some fell with the snow on Greenland. A strip under the years’ slider draws it since 1100 BCE from two ice cores, Renland ([McConnell & Chellman 2024](renlandCore2024)) and Hans Tausen ([Chellman & McConnell 2025](hansTausenCore2025)), as how many times the lead that natural dust brings.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'The mines from 750 BCE to 750 CE; the ice from 1100 BCE to 1995.',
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
