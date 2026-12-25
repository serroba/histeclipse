import { layer } from './layer';

/** Deep time: First life, the earliest traces of life and how each is argued (#1765). */
export const firstLife = layer({
  id: 'firstLife',
  label: 'First life',
  summary: 'The earliest traces of life, find by find, and how each is argued.',
  about:
    'The earliest traces of life, from graphite in a 4.1-billion-year-old zircon, through Isua, Nuvvuagittuq and Akilia, the Pilbara’s stromatolites, “microfossils” and hot springs and Barberton’s mats, to Pongola, the Tumbiana, the withdrawn 2.7-billion-year biomarkers and the whiff of oxygen before the Great Oxidation. Nearly every one is argued. Each find is marked where it lies today, since no plate model reaches this far back, coloured by the kind of evidence it offers, its outline dashed where it is disputed and hollow where it was withdrawn. Tap one for what its paper says, and what its critics say.',
  // Its finds are older than every plate model: all of Earth's history only.
  spans: ['eons'],
  scales: ['surface'],
  // The Strelley Pool reef, about 3,430 million years ago.
  arrive: { ma: 3430, label: 'Strelley Pool' },
  reach: 'Finds from 4,100 to 2,495 million years ago.',
  // A stromatolite: layered domes on a floor.
  icon: ['M3 20h18', 'M5 20c0-5 3-8 7-8s7 3 7 8', 'M8 20c0-3 2-5 4-5s4 2 4 5', 'M12 12V7'],
  story: true,
  why: 'firstLife',
});
