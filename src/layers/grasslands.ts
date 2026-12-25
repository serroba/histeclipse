import { layer } from './layer';

/** Deep time: grasses and grasslands, from the first grasses to today (#1781). */
export const grasslands = layer({
  id: 'grasslands',
  label: 'Grasses and grasslands',
  summary:
    'When and where grasses, then grasslands, spread, from grass on dinosaurs’ teeth to today, region by region.',
  about:
    'Grasses and grasslands, find by find, from grass on a dinosaur’s teeth in the Early Cretaceous of China and in titanosaur dung in India, through the grassy soils, silica bodies, pollen and high-crowned teeth of the Americas, read for and against early grasslands, to C4 grasses rising region by region in the late Miocene and after, and still spreading on the Great Plains after the last glaciation. Each find is marked where the plates had it when it lived and coloured by its kind of evidence: phytoliths, pollen, tooth wear, isotopes, plant macrofossils or fossil soils, its outline dashed where its reading is argued. The figure sets the finds on a row for each region through time. Tap a find for what its papers say, and what is argued.',
  spans: ['all'],
  scales: ['surface'],
  // The Nebraska phytoliths, about 23.5 million years ago, as the plains turned grassy.
  arrive: { ma: 23.5, label: 'Nebraska’s grasses' },
  reach: 'Finds from about 107 million years ago to today.',
  // Three blades of grass.
  icon: ['M4 20h16', 'M12 20C12 13 11 8 9 4', 'M8 20c0-5-2-8-4-10', 'M16 20c0-6 2-10 4-12'],
  story: true,
  why: 'grasslands',
});
