import { layer } from './layer';

/** Deep time: the horse family as a bush, from the PETM to today (#1772). */
export const horses = layer({
  id: 'horses',
  label: 'Horses, not a straight line',
  summary:
    'The horse family as a bush, from the PETM to today: toes and tooth crowns, and a ladder or a bush.',
  about:
    'The horse family, find by find, from the early horse-like perissodactyls of the PETM, about 56 million years ago, through the Messel mare and her unborn foal, the three-toed browsers, the high-crowned equines and the three-toed hipparionines that outlasted most of them, to the first Equus, horse DNA in frozen soil after the last bones, Botai, today’s domestic horses and their return to the Americas with people. Each find is marked where the plates had it when it lived and coloured by its toes and tooth crowns, its outline dashed where its place, stage or claim is argued; the figure draws the horse family as a bush, its side branches ending before today. Tap a find for what its papers say, and what is argued.',
  spans: ['all'],
  scales: ['surface'],
  // Messel, about 47.6 million years ago: the mare and her unborn foal.
  arrive: { ma: 47.64, label: 'Messel' },
  reach: 'Finds from 56 million years ago to the 17th century.',
  // A horseshoe.
  icon: ['M7 20c-3-4-3-12 1-15s8-3 11 0 2 11-1 15', 'M7 20h3', 'M14 20h3'],
  story: true,
  why: 'horses',
});
