import { layer } from './layer';

/** Sediment cores whose mud holds the year shown, dated by lead-210 and caesium-137 (#1502). */
export const cores = layer({
  id: 'cores',
  label: 'Sediment cores',
  summary: 'Lake and sea mud cored and dated by lead-210 and caesium-137.',
  about:
    'Cores of lake, river and sea mud whose layers reach back to the year shown, from the worldwide compilation by Foucher and colleagues; tap one for where its fallout peaks lie and how it was dated.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'Mud of the last 100 to 150 years before each core was taken, back to the 1820s.',
  // A core: a tube of mud in layers, one band darker.
  icon: ['M8 3h8v18H8z', 'M8 8h8', 'M8 12.5h8', 'M8 13.5h8', 'M8 17h8'],
  why: 'cores',
});
