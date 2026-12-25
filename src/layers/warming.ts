import { layer } from './layer';

/** Global surface temperature since 1850, every record side by side (#526). */
export const warming = layer({
  id: 'warming',
  label: 'Warming since 1850',
  summary: 'Global temperature since 1850, from six records.',
  about:
    'Global surface temperature since 1850, six records side by side under the years’ slider (HadCRUT5, Berkeley Earth, NOAAGlobalTemp, GISTEMP, ERA5, JRA-3Q), and how far apart they are.',
  spans: ['years'],
  scales: ['surface'],
  curve: true,
  reach: 'From 1850 to 2025, on the 1850–1900 baseline; each record from its own start.',
  covers: { years: [1850, 2025] },
  // A thermometer, and the rise since 1850.
  icon: ['M7 4a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z', 'M9 9v7', 'M18 11V4', 'M15.5 6.5L18 4l2.5 2.5'],
  boundary: 'climate',
  why: 'warming',
});
